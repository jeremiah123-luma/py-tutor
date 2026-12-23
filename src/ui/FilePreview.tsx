import { FileText } from 'lucide-react';

/** Shows the data files a program reads, so file I/O problems are never guesswork. */
export function FilePreview({ files, caption, ends }: { files?: Record<string, string>; caption?: string; /** show where each line ends: the answer can depend on it */ ends?: boolean }) {
  const entries = Object.entries(files ?? {});
  if (!entries.length) return null;
  return (
    <div className="flex flex-col gap-2">
      {caption && <p className="text-sm text-ink-2">{caption}</p>}
      {entries.map(([name, text]) => (
        <figure key={name} className="overflow-hidden rounded-lg border border-line bg-code-bg">
          <figcaption className="flex items-center gap-1.5 border-b border-line px-3 py-1.5 text-xs font-medium text-ink-2">
            <FileText className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            {name}
          </figcaption>
          <pre className="max-h-40 overflow-auto px-3 py-2 font-code text-[13px] leading-relaxed whitespace-pre">
            {ends
              ? text.split(/(?<=\n)/).map((line, i) => (
                  <span key={i}>
                    {line.replace(/\n$/, '')}
                    {line.endsWith('\n') && (
                      <>
                        <span className="ml-0.5 text-accent select-none" role="img" aria-label="newline">
                          ↵
                        </span>
                        {'\n'}
                      </>
                    )}
                  </span>
                ))
              : text}
          </pre>
        </figure>
      ))}
      {ends && entries.some(([, t]) => t.includes('\n')) && (
        <p className="text-sm text-ink-3">
          <span className="font-code" aria-hidden="true">↵</span> is a newline, <code className="font-code">\n</code>, saved in the file. {entries.some(([, t]) => t && !t.endsWith('\n')) ? 'The last line has none.' : ''}
        </p>
      )}
    </div>
  );
}

/** Files from the first visible test that has any (falls back to any test). */
export function sampleFiles(tests: { files?: Record<string, string>; hidden?: boolean }[]) {
  const files = (tests.find((t) => t.files && !t.hidden) ?? tests.find((t) => t.files))?.files;
  if (!files) return files;
  // a .py file is code the problem imports (often the answer to an earlier part), not data to look at
  const shown = Object.fromEntries(Object.entries(files).filter(([name]) => !name.endsWith('.py')));
  return Object.keys(shown).length ? shown : undefined;
}
