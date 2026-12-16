import test from "node:test";
import assert from "node:assert/strict";
import { parseLocal, quote, samples, amount, type Member } from "../lib/plan";
const members: Member[] = Array.from({ length: 5 }, (_, i) => ({
  id: String(i),
  name: String(i),
  limit: 28000,
  status: "in",
  demo: true,
}));
for (const [i, s] of samples.entries())
  test("parse " + s, () => {
    const p = parseLocal(s);
    assert.equal(p.count, [5, 6, 8, 10, 4, 3][i]);
    assert.equal(p.cap, [28000, 35000, 40000, 15000, 12000, 8000][i]);
  });
const p = { ...parseLocal(samples[0]), members };
test("losing a guest replaces the preferred dinner with a cheaper one", () => {
  const a = quote(p),
    b = quote({ ...p, members: members.slice(1) });
  assert.equal(a.best.total, 126000);
  assert.equal(a.best.share, 25200);
  assert.equal(b.best.index, 1);
  assert.equal(b.best.share, 20500);
  assert.equal(amount(b.best.total), 820);
});
test("private budget blocks settlement", () =>
  assert.equal(
    quote({ ...p, members: [{ ...members[0], limit: 1 }, ...members.slice(1)] })
      .ready,
    false,
  ));
test("empty group cannot pay", () =>
  assert.equal(quote({ ...p, members: [] }).ready, false));
test("waiting guests cannot be charged", () =>
  assert.equal(
    quote({ ...p, members: [{ ...members[0], status: "waiting" }] }).ready,
    false,
  ));
test("no split can exceed a limit by rounding", () => {
  const q = quote({ ...p, cap: 21499, members: members.slice(0, 3) });
  assert.equal(q.ready, false);
});
test("a manual choice never overrides a budget", () =>
  assert.equal(quote({ ...p, selected: 2 }).best.index, 0));
