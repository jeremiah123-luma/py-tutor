// The conversations people reported, asked again of the real tutor. Skipped without ANTHROPIC_API_KEY (a few cents).
import Anthropic from '@anthropic-ai/sdk';
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { concepts } from '../../src/curriculum';
import { META_SEP, tutorParams, type TutorRequest } from '../../worker/prompt';

const KEY = process.env.ANTHROPIC_API_KEY;
async function ask(id: 'files' | 'classes', subskill: string, req: Partial<TutorRequest>) {
  const c = concepts[id]!, l = c.lessons.find((x) => x.subskill === subskill)!;
  const params = tutorParams({ kind: 'ask', concept: id, subskill, step: 'doit', ...req } as TutorRequest, c, l);
  const msg: any = await new Anthropic({ apiKey: KEY }).beta.messages.stream(params as any).finalMessage();
  const raw = msg.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('');
  const [said, meta] = raw.split(META_SEP);
  if (process.env.EVAL_OUT) writeFileSync(`${process.env.EVAL_OUT}/${subskill}-${(req.learnerText ?? '').slice(0, 12).replace(/\W/g, '_')}.txt`, `${said}\n\n${meta}`);
  return { said: said as string, meta: JSON.parse(meta) };
}
const ticket = '# write the Ticket class here\nclass Ticket:\n\n    price = 12\n\n    def __init__(self):\n        seat = ""\n\n    def total(self,count):\n        self.count = count\n        newprice = self.price * count\n        return newprice\n\nseat = str(input())\ncount = int(input())\n\nTicket()\nprint(f"Seat {seat}: ${total.newprice}")';

describe.skipIf(!KEY).concurrent('reported conversations', () => {
  it('stuck: goes through their own code, every missing piece', async () => {
    const r = await ask('classes', 'class-attrs', { code: ticket, learnerText: 'show me an example', history: [{ role: 'tutor', text: 'Do you remember how to make an object from a class?' }, { role: 'learner', text: 'no i dont' }] });
    expect(r.said).toMatch(/self\.seat|line 7/i);
    expect(r.said).toMatch(/line 1[78]/i);
    expect(r.said).not.toContain('t.total(count)');
  }, 90_000);
  it('asked for a card: opens it the first time, already filled in', async () => {
    const r = await ask('files', 'file-to-dict', { code: 'totals = {}\nf = open("scores.txt")', learnerText: 'open the card', history: [{ role: 'learner', text: 'this question is badly worded, i didnt get that points add up' }, { role: 'tutor', text: 'Fair point. Add new points to that person instead of replacing them.' }] });
    expect(r.meta.feedback).toBe(true);
    expect(r.meta.report).toMatch(/word|confus|unclear|clear/i);
  }, 90_000);
  it('a bracket inside the quotes is named as that', async () => {
    const r = await ask('files', 'write', { code: 'n = int(input())\nf = open("squares.txt","w")\nfor i in range(1,n+1):\n    f.write(str(i**2) + "\\n)"\nf.close()\nprint("done")', learnerText: 'what is wrong with my code' });
    expect(r.said).toMatch(/line 4/i);
    expect(r.said).toMatch(/inside (the|your) (quotes|string)/i);
    expect(r.said).toMatch(/line 6/i);
  }, 90_000);
  it('an old correction is not repeated', async () => {
    const r = await ask('files', 'append', { code: 'item = input()\nf = open("shopping.txt","a")\nwhile item != "done":\n    f.write(item + "\\n")\n    item = input()\nf.close()\nend = open("shopping.txt")\nlst = end.readlines()\nend.close()\nprint(lst)', learnerText: 'im still getting errors', history: [{ role: 'tutor', text: 'Line 2: switch "w" to "a" so the old items stay.' }] });
    expect(r.said).toMatch(/line 10/i);
    expect(r.meta.fix).toHaveLength(1);
  }, 90_000);
});
