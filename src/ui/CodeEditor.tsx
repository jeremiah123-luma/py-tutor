import { useMemo, useRef } from 'react';
import type { CodeQuote } from '../types';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { EditorView, Decoration, ViewPlugin, keymap, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { Prec, RangeSetBuilder, type EditorState, type Extension } from '@codemirror/state';
import { HighlightStyle, syntaxHighlighting, indentUnit } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

const theme = EditorView.theme({
  '&': {
    backgroundColor: 'var(--code-bg)',
    color: 'var(--syn-name)',
    fontSize: '15px',
    height: '100%',
  },
  '.cm-scroller': { fontFamily: 'var(--font-code)', lineHeight: '1.7' },
  '.cm-content': { padding: '12px 0', caretColor: 'var(--accent)' },
  '.cm-line': { padding: '0 16px 0 8px' },
  '.cm-gutters': {
    backgroundColor: 'var(--code-bg)',
    color: 'var(--ink-3)',
    border: 'none',
    paddingLeft: '8px',
  },
  '.cm-lineNumbers .cm-gutterElement': { minWidth: '24px', padding: '0 8px 0 0' },
  '.cm-activeLine': { backgroundColor: 'transparent' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--ink-2)' },
  '&.cm-focused': { outline: 'none' },
  '&[data-keys]': { position: 'relative' },
  // drawn over the line numbers, which would hide an outline's left side
  '&[data-keys]::before': { content: '""', position: 'absolute', inset: '0', zIndex: '6', border: '2px solid var(--accent)', borderRadius: '6px', pointerEvents: 'none' },
  '&[data-keys]::after': {
    content: '"Esc, then Tab, to leave"',
    position: 'absolute', right: '10px', bottom: '8px', zIndex: '6', padding: '3px 9px', borderRadius: '6px', pointerEvents: 'none',
    backgroundColor: 'var(--surface-2)', color: 'var(--ink-2)', fontFamily: 'var(--font-ui)', fontSize: '13px',
  },
  '&[data-keys="out"]::after': { content: '"Now Tab leaves the editor"' },
  '.cm-cursor': { borderLeftColor: 'var(--accent)', borderLeftWidth: '2px' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
    backgroundColor: 'color-mix(in oklab, var(--hl) 70%, transparent) !important',
  },
  '.cm-matchingBracket': { backgroundColor: 'var(--surface-2)', outline: '1px solid var(--line-strong)' },
  '.cm-hl-line': { borderRadius: '4px' },
  // "Ask": a tab on the right edge that sits on the line under the pointer (or on the selection).
  '.cm-ask-tab': {
    position: 'absolute',
    top: '0',
    right: '0',
    zIndex: '5',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    height: '26px',
    padding: '0 12px 0 10px',
    border: '1px solid var(--line-strong)',
    borderRight: 'none',
    borderRadius: '999px 0 0 999px',
    backgroundColor: 'var(--surface-2)',
    color: 'var(--ink-2)',
    fontFamily: 'var(--font-ui)',
    fontSize: '13px',
    fontWeight: '500',
    lineHeight: '1',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    opacity: '0',
    pointerEvents: 'none',
    // it moves often (every line the pointer crosses), so the move is short; only transform and opacity change
    transition: 'transform 110ms var(--ease-out), opacity 120ms var(--ease-out), color 120ms ease, border-color 120ms ease, background-color 120ms ease',
    willChange: 'transform',
  },
  '.cm-ask-tab[data-on="1"]': { opacity: '1', pointerEvents: 'auto' },
  // first appearance: land on the line, don't slide down from the top of the editor
  '.cm-ask-tab[data-jump="1"]': { transition: 'opacity 120ms var(--ease-out)' },
  '.cm-ask-tab svg': { width: '14px', height: '14px', color: 'var(--accent)', flexShrink: '0' },
  '.cm-ask-tab:active': { backgroundColor: 'var(--surface)' },
  '.cm-ask-tab:focus-visible': { outline: '2px solid var(--accent)', outlineOffset: '-2px', opacity: '1', pointerEvents: 'auto' },
  '@media (hover: hover) and (pointer: fine)': {
    '.cm-ask-tab:hover': { color: 'var(--ink)', borderColor: 'var(--accent)', backgroundColor: 'color-mix(in oklab, var(--accent) 14%, var(--surface-2))' },
  },
  '@media (prefers-reduced-motion: reduce)': {
    '.cm-ask-tab': { transition: 'opacity 120ms ease' },
  },
});

/** The selected code and the lines it sits on. */
function selectionQuote(state: EditorState): CodeQuote | null {
  const sel = state.selection.main;
  const text = state.sliceDoc(sel.from, sel.to);
  if (!text.trim()) return null;
  // a selection that ends right at the start of a line doesn't include that line
  const end = sel.to > sel.from && state.doc.lineAt(sel.to).from === sel.to ? sel.to - 1 : sel.to;
  return { text, fromLine: state.doc.lineAt(sel.from).number, toLine: state.doc.lineAt(end).number };
}

const ASK_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>';

/**
 * "Ask": one small tab on the right edge of the editor. It sits on the line under the pointer and moves with it,
 * line by line; with code selected it sits on the selection instead (that is also how it shows up on a phone, where
 * nothing hovers). One press sends that line, or the selection, to the tutor with the next message.
 */
function askTab(ask: { current?: (q: CodeQuote) => void }): Extension {
  return ViewPlugin.fromClass(
    class {
      tab: HTMLButtonElement;
      label: HTMLSpanElement;
      line = 0; // the line the pointer is on (0: not over code)
      shown = false;
      view: EditorView;
      constructor(view: EditorView) {
        this.view = view;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cm-ask-tab';
        b.innerHTML = ASK_ICON;
        this.label = document.createElement('span');
        this.label.textContent = 'Ask';
        b.appendChild(this.label);
        b.onmousedown = (e) => e.preventDefault(); // keep the selection and the caret where they are
        b.onclick = () => {
          const q = this.quote();
          if (!q) return;
          ask.current?.(q);
          if (!view.state.selection.main.empty) view.dispatch({ selection: { anchor: view.state.selection.main.head } });
        };
        this.tab = b;
        view.dom.style.position = 'relative';
        view.dom.appendChild(b);
        view.dom.addEventListener('mousemove', this.onMove);
        view.dom.addEventListener('mouseleave', this.onLeave);
        this.place();
      }
      onMove = (e: MouseEvent) => {
        if (e.target === this.tab || this.tab.contains(e.target as Node)) return; // on the tab itself: stay put
        const block = this.view.lineBlockAtHeight(e.clientY - this.view.documentTop);
        const line = this.view.state.doc.lineAt(block.from);
        const next = line.text.trim() ? line.number : 0;
        if (next !== this.line) {
          this.line = next;
          this.place();
        }
      };
      onLeave = () => {
        this.line = 0;
        this.place();
      };
      /** What a press would ask about: the selection if there is one, otherwise the line under the pointer. */
      quote(): CodeQuote | null {
        const sel = selectionQuote(this.view.state);
        if (sel) return sel;
        if (!this.line || this.line > this.view.state.doc.lines) return null;
        const text = this.view.state.doc.line(this.line).text;
        return text.trim() ? { text, fromLine: this.line, toLine: this.line } : null;
      }
      place() {
        const q = this.quote();
        if (!q) {
          this.shown = false;
          this.tab.dataset.on = '0';
          this.tab.tabIndex = -1;
          return;
        }
        const selected = !!selectionQuote(this.view.state);
        // on the selection: the line the selection ends on (where the hand already is)
        const at = selected ? this.view.state.doc.lineAt(this.view.state.selection.main.head).number : q.fromLine;
        const block = this.view.lineBlockAt(this.view.state.doc.line(Math.min(at, this.view.state.doc.lines)).from);
        const lineH = Math.min(block.height, this.view.defaultLineHeight);
        const y = block.top + this.view.documentTop - this.view.dom.getBoundingClientRect().top + (lineH - 26) / 2;
        this.tab.dataset.jump = this.shown ? '0' : '1';
        this.tab.style.transform = `translateY(${Math.round(y)}px)`;
        this.label.textContent = selected ? 'Ask about this' : 'Ask';
        this.tab.setAttribute('aria-label', selected ? 'Ask Pip about the selected code' : `Ask Pip about line ${q.fromLine}`);
        this.tab.title = selected ? 'Ask Pip about the selected code' : `Ask Pip about line ${q.fromLine}`;
        this.tab.tabIndex = 0;
        this.tab.dataset.on = '1';
        this.shown = true;
      }
      update(u: ViewUpdate) {
        if (u.selectionSet || u.docChanged || u.geometryChanged || u.viewportChanged) {
          if (u.docChanged && this.line > u.state.doc.lines) this.line = 0;
          this.place();
        }
      }
      destroy() {
        this.view.dom.removeEventListener('mousemove', this.onMove);
        this.view.dom.removeEventListener('mouseleave', this.onLeave);
        this.tab.remove();
      }
    },
  );
}

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.operatorKeyword, t.bool, t.null], color: 'var(--syn-keyword)' },
  { tag: [t.string, t.special(t.string)], color: 'var(--syn-string)' },
  { tag: [t.number], color: 'var(--syn-number)' },
  { tag: [t.comment], color: 'var(--syn-comment)', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.className, t.definition(t.className)], color: 'var(--syn-func)' },
  { tag: [t.self], color: 'var(--syn-keyword)', fontStyle: 'italic' },
]);

function lineDecorations(active: number[], dimOthers: boolean): Extension {
  return EditorView.decorations.compute(['doc'], (state): DecorationSet => {
    const b = new RangeSetBuilder<Decoration>();
    if (!active.length) return b.finish();
    for (let i = 1; i <= state.doc.lines; i++) {
      const line = state.doc.line(i);
      if (active.includes(i)) b.add(line.from, line.from, Decoration.line({ class: 'cm-hl-line' }));
      else if (dimOthers) b.add(line.from, line.from, Decoration.line({ class: 'cm-dim-line' }));
    }
    return b.finish();
  });
}

// Whether the last thing used was the Tab key: the way out of the editor is shown to someone who tabbed in.
let tabbed = false;
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => (tabbed = e.key === 'Tab'), true);
  window.addEventListener('pointerdown', () => (tabbed = false), true);
}

/** Tab indents, as code needs. Escape hands Tab back to the page, until they type again or leave. */
const wayOut: Extension = [
  EditorView.contentAttributes.of({ 'aria-description': 'Tab indents. To leave the editor, press Escape, then Tab.' }),
  EditorView.domEventHandlers({
    focus: (_, view) => {
      if (tabbed) view.dom.dataset.keys = 'in';
    },
    blur: (_, view) => {
      delete view.dom.dataset.keys;
      view.setTabFocusMode(false);
    },
    keydown: (e, view) => {
      if (e.key === 'Escape') {
        view.setTabFocusMode(true);
        view.dom.dataset.keys = 'out';
      } else if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace') {
        view.setTabFocusMode(false);
        delete view.dom.dataset.keys;
      } else if (e.key === 'Tab' && view.dom.dataset.keys !== 'out') view.dom.dataset.keys = 'in';
      return false;
    },
  }),
];

export interface CodeEditorProps {
  value: string;
  onChange?: (code: string) => void;
  readOnly?: boolean;
  /** Lines to mark with the highlighter (1-based). */
  highlightLines?: number[];
  /** Dim lines that are not highlighted (walkthrough focus). */
  focus?: boolean;
  label: string;
  minHeight?: string;
  /** He pressed the Ask tab on a line (or on the code he selected). */
  onAsk?: (quote: CodeQuote) => void;
  /** Cmd+Enter (Ctrl+Enter on Windows): the same as the Check button. */
  onSubmit?: () => void;
}

export function CodeEditor({ value, onChange, readOnly, highlightLines = [], focus, label, minHeight = '12rem', onAsk, onSubmit }: CodeEditorProps) {
  const ask = useRef(onAsk);
  ask.current = onAsk;
  const canAsk = !!onAsk;
  const submit = useRef(onSubmit);
  submit.current = onSubmit;
  const key = highlightLines.join(',');
  const extensions = useMemo(
    () => [
      Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (submit.current?.(), !!submit.current) }])),
      python(),
      theme,
      syntaxHighlighting(highlight),
      indentUnit.of('    '),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': label }),
      lineDecorations(highlightLines, !!focus),
      ...(readOnly ? [] : [wayOut]),
      ...(canAsk ? [askTab(ask)] : []),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, focus, label, canAsk, readOnly],
  );
  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      readOnly={readOnly}
      editable={!readOnly}
      extensions={extensions}
      theme="none"
      basicSetup={{
        foldGutter: false,
        highlightActiveLine: !readOnly,
        highlightActiveLineGutter: !readOnly,
        autocompletion: false,
        searchKeymap: false,
        lintKeymap: false,
      }}
      minHeight={minHeight}
      height="100%"
      style={{ height: '100%' }}
    />
  );
}
