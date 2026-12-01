import { useMemo, useRef } from 'react';
import type { CodeQuote } from '../types';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { EditorView, Decoration, showTooltip, type DecorationSet, type Tooltip } from '@codemirror/view';
import { RangeSetBuilder, StateField, type EditorState, type Extension } from '@codemirror/state';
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
  '.cm-cursor': { borderLeftColor: 'var(--accent)', borderLeftWidth: '2px' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
    backgroundColor: 'color-mix(in oklab, var(--hl) 70%, transparent) !important',
  },
  '.cm-matchingBracket': { backgroundColor: 'var(--surface-2)', outline: '1px solid var(--line-strong)' },
  '.cm-hl-line': { borderRadius: '4px' },
  '.cm-tooltip.cm-ask-tip': { border: 'none', backgroundColor: 'transparent', zIndex: '20' },
  '.cm-ask-tip button': {
    margin: '6px 0',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    height: '32px',
    padding: '0 12px',
    borderRadius: '999px',
    border: '1px solid var(--line-strong)',
    backgroundColor: 'var(--surface-2)',
    color: 'var(--ink)',
    fontFamily: 'var(--font-ui)',
    fontSize: '13.5px',
    fontWeight: '500',
    cursor: 'pointer',
    boxShadow: '0 6px 24px rgb(0 0 0 / 0.45)',
    whiteSpace: 'nowrap',
  },
  '.cm-ask-tip button:hover': { borderColor: 'var(--accent)' },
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

/** Selecting code brings up "Ask about this" next to it. */
function askAboutSelection(ask: { current?: (q: CodeQuote) => void }): Extension {
  const tip = (state: EditorState): Tooltip | null => {
    const sel = state.selection.main;
    if (!selectionQuote(state)) return null;
    return {
      pos: sel.head,
      above: sel.head < sel.anchor,
      strictSide: false,
      arrow: false,
      create: (view) => {
        const dom = document.createElement('div');
        dom.className = 'cm-ask-tip';
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = 'Ask about this';
        b.setAttribute('aria-label', 'Ask the tutor about the selected code');
        b.onmousedown = (e) => e.preventDefault(); // keep the selection
        b.onclick = () => {
          const q = selectionQuote(view.state);
          if (q) ask.current?.(q);
          view.dispatch({ selection: { anchor: view.state.selection.main.head } });
        };
        dom.appendChild(b);
        return { dom };
      },
    };
  };
  return StateField.define<Tooltip | null>({
    create: tip,
    update: (value, tr) => (tr.docChanged || tr.selection ? tip(tr.state) : value),
    provide: (f) => showTooltip.from(f),
  });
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
  /** He selected some code and tapped "Ask about this". */
  onAsk?: (quote: CodeQuote) => void;
}

export function CodeEditor({ value, onChange, readOnly, highlightLines = [], focus, label, minHeight = '12rem', onAsk }: CodeEditorProps) {
  const ask = useRef(onAsk);
  ask.current = onAsk;
  const canAsk = !!onAsk;
  const key = highlightLines.join(',');
  const extensions = useMemo(
    () => [
      python(),
      theme,
      syntaxHighlighting(highlight),
      indentUnit.of('    '),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': label }),
      lineDecorations(highlightLines, !!focus),
      ...(canAsk ? [askAboutSelection(ask)] : []),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, focus, label, canAsk],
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
