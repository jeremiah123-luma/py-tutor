import { describe, expect, it } from 'vitest';
import { byteRange } from '../worker/range';

describe('sending a video in pieces', () => {
  it('reads what Safari asks for', () => {
    expect(byteRange('bytes=0-1', 100)).toEqual({ from: 0, to: 1 });
    expect(byteRange('bytes=0-99', 100)).toEqual({ from: 0, to: 99 });
    expect(byteRange('bytes=40-', 100)).toEqual({ from: 40, to: 99 });
    expect(byteRange('bytes=-10', 100)).toEqual({ from: 90, to: 99 });
  });
  it('never goes past the end of the file', () => {
    expect(byteRange('bytes=50-5000', 100)).toEqual({ from: 50, to: 99 });
    expect(byteRange('bytes=-5000', 100)).toEqual({ from: 0, to: 99 });
    expect(byteRange('bytes=100-', 100)).toBe('bad');
    expect(byteRange('bytes=-0', 100)).toBe('bad');
  });
  it('sends the whole file for anything it does not understand', () => {
    for (const h of [undefined, '', 'bytes=-', 'bytes=9-3', 'bytes=0-1,5-6', 'lines=1-2']) expect(byteRange(h, 100)).toBeNull();
  });
});
