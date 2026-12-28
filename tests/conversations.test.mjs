import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const file = (name) => readFileSync(new URL("../" + name, import.meta.url));
const data = file("dialogs.js").toString();
const code = file("dialogue.js").toString();
const dictionary = JSON.parse(file("dict.json"));
const audio = file("voices.bin");
const { scenes, bank, reviewPlan, historyRows } = runInNewContext(
  data + "\n" + code + "\n;({scenes,bank,reviewPlan,historyRows})",
  { bank: {}, historyRows: [] },
);
test("all role lines have unique prompts, offline speech and valid pronunciation entries", () => {
  assert.equal(scenes.length, 8);
  assert.equal(Object.keys(bank).length, 112);
  const keys = new Set();
  scenes.forEach((s, i) => {
    assert.equal(s.lines.length, 14);
    assert.equal(s.roles.length, 2);
    assert.ok(s.starts.at(-1) < s.duration);
    assert.ok(s.track[1] <= audio.length);
    assert.ok(s.lines.some((t) => t.toLowerCase().includes(s.stress.toLowerCase())));
    s.lines.forEach((t, j) => {
      const words = t.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g);
      assert.ok(
        words.length <= 12 &&
          t.length <= 120 &&
          words.every((w) => dictionary[w]),
        t,
      );
      assert.ok(t.toLowerCase().includes(s.beats[j].toLowerCase()));
      const [start, end] = bank[t].f;
      assert.ok(start < end && end <= s.track[0]);
      assert.equal(audio.subarray(start, start + 3).toString(), "ID3");
      const key = 100 + i + "-" + j;
      assert.match(key, /^[0-9]{1,3}-[0-9]{1,2}$/);
      keys.add(key);
    });
  });
  assert.equal(keys.size, 112);
});
test("immediate review for weak scores, delayed recall for confident attempts", () => {
  const now = Date.UTC(2026, 1, 1, 12),
    second = now / 1000;
  historyRows.push(
    [1, second, "Right", 70],
    [2, second, "Rain", 95],
    [3, second, "Rain", 86],
  );
  assert.equal(reviewPlan(now).join(), "Right");
  assert.equal(reviewPlan(now + 86400000).join(), "Right,Rain");
});
