// A Final practice problem's text on the Try it screen. Her own questions use the "indent" layout (a line starting
// with four spaces is code or output, "- " starts a bullet, the rest is reading text); the sets written for the site
// use the practice exam's layout.
import type { ReactNode } from 'react';
import { ProblemText } from '../screens/DrillScreen';

type Part = { prose: string } | { bullets: string[] } | { code: string[] };

function parts(text: string): Part[] {
  const out: Part[] = [];
  for (const line of text.split('\n')) {
    const last = out[out.length - 1];
    if (line.startsWith('    ') || (line === '' && last && 'code' in last)) {
      if (last && 'code' in last) last.code.push(line.slice(4));
      else if (line !== '') out.push({ code: [line.slice(4)] });
    } else if (/^- \S/.test(line)) {
      const item = line.slice(2);
      if (last && 'bullets' in last) last.bullets.push(item);
      else out.push({ bullets: [item] });
    } else if (line !== '') out.push({ prose: line });
  }
  // a blank line kept at the end of a code block is only spacing
  for (const p of out) if ('code' in p) while (p.code.at(-1) === '') p.code.pop();
  return out;
}

/** "Part A." and the like, at the start of a paragraph, in bold. Her text is shown as it is: no automatic code
 * chips, which would cut an email address or a file name in two. */
function lead(line: string): ReactNode {
  const m = /^(Part [A-Z]\.)\s+(.*)$/s.exec(line);
  return m ? (
    <>
      <strong className="font-semibold text-ink">{m[1]}</strong> {m[2]}
    </>
  ) : (
    line
  );
}

export function FinalPrompt({ text, layout }: { text: string; layout?: 'indent' }) {
  if (layout !== 'indent') return <ProblemText text={text} richText />;
  return (
    <div data-problem className="flex max-w-[68ch] flex-col gap-3">
      {parts(text).map((p, k) =>
        'prose' in p ? (
          <p key={k} className={k === 0 ? 'text-md leading-relaxed text-ink' : 'text-[0.9375rem] leading-relaxed text-ink-2'}>
            {lead(p.prose)}
          </p>
        ) : 'bullets' in p ? (
          <ul key={k} className="flex list-disc flex-col gap-1.5 pl-5 text-[0.9375rem] leading-relaxed text-ink-2 marker:text-ink-3">
            {p.bullets.map((b, j) => (
              <li key={j}>{b}</li>
            ))}
          </ul>
        ) : (
          <pre key={k} className="overflow-x-auto rounded-lg bg-code-bg px-3 py-2 font-code text-[13px] leading-relaxed" translate="no">
            {p.code.join('\n')}
          </pre>
        ),
      )}
    </div>
  );
}
