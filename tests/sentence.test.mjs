import { test } from "node:test";
import assert from "node:assert/strict";
import { sentence, link } from "../sentence.mjs";
const words = [
  ["please", ["P", "L", "IY", "Z"]],
  ["call", ["K", "AO", "L"]],
  ["later", ["L", "EY", "T", "ER"]],
];
const take = () =>
  words.flatMap(([, seq]) =>
    seq.map((phone) => ({ phone, heard: phone, confidence: 0.96 })),
  );
test("shared L counts once, never across a missing pair", () => {
  const d = take();
  d[6].heard = "";
  const result = sentence(words, link(words, d));
  assert.equal(result.total, 10);
  assert.equal(result.matches, 10);
  const gaps = take();
  gaps[6].heard = gaps[7].heard = "";
  assert.equal(link(words, gaps)[6].heard, "");
});
test("clipping and off-prompt speech cannot enter history", () => {
  for (const size of [2, 4, 11]) {
    const d = take();
    for (const a of d.slice(0, size)) a.heard = "";
    const result = sentence(words, link(words, d));
    assert.equal(result.score, null);
    assert.ok(result.unclear);
  }
});
test("a competing vowel is unresolved, never awarded credit", () => {
  const d = take();
  Object.assign(d[8], { heard: "EH", support: 0.12, confidence: 0.71 });
  const r = sentence(words, d, structuredClone(d));
  assert.equal(r.matches, 10);
  assert.equal(r.score, 91);
  assert.ok(d[8].uncertain);
  d[9].heard = "";
  const partial = sentence(words, d);
  assert.ok(partial.provisional);
  assert.equal(partial.score, null);
});
test("strong repeated contrast can still be flagged", () => {
  const d = take();
  d[1].heard = "R";
  sentence(words, d);
  assert.ok(d[1].uncertain);
  sentence(words, d, structuredClone(d));
  assert.equal(d[1].uncertain, false);
});
test("guide conflicts suppress corrections without inventing matches", () => {
  const d = take();
  d[8].heard = "EH";
  const result = sentence(
    words,
    d,
    structuredClone(d),
    new Set(["later:1:EY:EH"]),
  );
  assert.equal(result.matches, 10);
  assert.equal(d[8].heard, "EH");
  assert.ok(d[8].guideConflict && d[8].uncertain);
  assert.equal(result.score, 91);
});
test("an isolated intrusion preserves partial feedback without saving", () => {
  const d = take();
  d.splice(4, 0, { phone: "", heard: "AH", confidence: 0.91 });
  const r = sentence(words, d);
  assert.ok(r.provisional && !r.unclear);
  assert.equal(r.score, null);
});
