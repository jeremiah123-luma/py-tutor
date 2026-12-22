// Safari on iPhone and iPad only plays a video when the server can send it in pieces ("Range" requests). The static
// file server answers those with the whole file, so videos go through here.

/** The piece asked for, as first and last byte. null: no (or an odd) request, send it all. 'bad': outside the file. */
export function byteRange(header: string | undefined, size: number): { from: number; to: number } | 'bad' | null {
  const m = header?.trim().match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return null;
  if (!m[1]) {
    const last = Number(m[2]); // "the last N bytes"
    return last && size ? { from: Math.max(0, size - last), to: size - 1 } : 'bad';
  }
  const from = Number(m[1]);
  const to = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (m[2] && Number(m[2]) < from) return null;
  return from < size ? { from, to } : 'bad';
}

export async function serveVideo(assets: Fetcher, req: Request): Promise<Response> {
  const headers = new Headers(req.headers);
  headers.delete('range');
  const range = req.headers.get('range') ?? undefined;
  // a piece has to be cut from the whole file, so it can't be answered with "you already have it"
  if (range) for (const h of ['if-none-match', 'if-modified-since', 'if-range']) headers.delete(h);
  const res = await assets.fetch(new Request(req.url, { method: req.method, headers }));
  if (!res.ok || !res.headers.get('content-type')?.startsWith('video/')) return res;
  const out = new Headers(res.headers);
  out.set('accept-ranges', 'bytes');
  if (!range || req.method !== 'GET') return new Response(res.body, { status: res.status, headers: out });
  const file = await res.arrayBuffer();
  const piece = byteRange(range, file.byteLength);
  out.delete('content-length');
  if (!piece) return new Response(file, { status: 200, headers: out });
  if (piece === 'bad') {
    out.set('content-range', `bytes */${file.byteLength}`);
    return new Response(null, { status: 416, headers: out });
  }
  out.set('content-range', `bytes ${piece.from}-${piece.to}/${file.byteLength}`);
  return new Response(file.slice(piece.from, piece.to + 1), { status: 206, headers: out });
}
