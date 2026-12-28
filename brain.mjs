import { link, sentence } from "./sentence.mjs";
import { prepare } from "./voice.mjs";
import { isolate } from "./speech.mjs";
import * as ort from "./ort.wasm.min.mjs";
ort.env.wasm.numThreads = 1;
const key = "/hubert-v6",
  size = 121921968;
let session, labels, conflicts;
async function init(cachedOnly) {
  if (session) return;
  const cache = await caches.open("cadence-hubert-v6"),
    chunk = 4 * 1024 * 1024;
  let r = await cache.match(key),
    bytes;
  if (!r) {
    if (cachedOnly) throw Error("Storage was cleared. Download again.");
    bytes = new Uint8Array(size);
    let n = 0;
    for (let i = 0; i < size; i += 16000000) {
      const response = await fetch("./hubert6-" + i, { cache: "no-store" });
      if (!response.ok)
        throw Error("Missing local model part. Check your installation.");
      const block = new Uint8Array(await response.arrayBuffer());
      bytes.set(block, i);
      n += block.length;
      postMessage({
        status: "Loading model · " + Math.floor((100 * n) / size) + "%",
      });
    }
    postMessage({ status: "Verifying download…" });
    if (
      n !== size ||
      Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (v) => v.toString(16).padStart(2, "0"),
      ).join("") !==
        "87d0debefeef6ebbc2b5e5bcdafeeebf171714c424abe517c66cedac198eba06"
    )
      throw Error("Incomplete model. Download again.");
    for (let i = 0; i < size; i += chunk) {
      postMessage({
        status: "Saving offline · " + Math.floor((i / size) * 100) + "%",
      });
      await cache.put(key + "-" + i, new Response(bytes.slice(i, i + chunk)));
    }
  } else {
    bytes = new Uint8Array(size);
    for (let i = 0; i < size; i += chunk) {
      if (i % (chunk * 20) === 0)
        postMessage({
          status:
            "Loading offline model · " + Math.round((i / size) * 100) + "%",
        });
      const part = await cache.match(key + "-" + i);
      if (!part) {
        await cache.delete(key);
        throw Error("Storage was cleared. Download again.");
      }
      bytes.set(new Uint8Array(await part.arrayBuffer()), i);
    }
  }
  postMessage({ status: "Starting local speech engine…" });
  const vocab = await (await fetch("./vocab.json")).json();
  conflicts = new Set(await (await fetch("./guide-confusions.json")).json());
  labels = Array(43).fill("");
  for (let [k, i] of Object.entries(vocab))
    if (i >= 0 && i < 39) labels[i] = k.replace(/[012]$/, "");
  const loaded = await ort.InferenceSession.create(bytes, {
    executionProviders: ["wasm"],
    enableCpuMemArena: false,
  });
  if (!r) await cache.put(key, new Response("complete"));
  session = loaded;
  // A failed download or session creation never retires the prior installation.
  await caches.delete("cadence-chunks-v2").catch(() => {});
}
function align(expected, heard) {
  let row = Array.from({ length: heard.length + 1 }, (_, j) => [
    j,
    heard.slice(0, j).map((_, k) => [-1, k]),
  ]);
  expected.forEach((s, i) => {
    const next = [[i + 1, expected.slice(0, i + 1).map((_, k) => [k, -1])]];
    heard.forEach(({ heard: h }, j) => {
      const opts = [
        [row[j], Number(s !== h), [i, j]],
        [row[j + 1], 1, [i, -1]],
        [next[j], 1, [-1, j]],
      ];
      const [[cost, path], add, pair] = opts.sort(
        (a, b) => a[0][0] + a[1] - b[0][0] - b[1],
      )[0];
      next.push([cost + add, [...path, pair]]);
    });
    row = next;
  });
  return row.at(-1);
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
function contour(x) {
  const out = [];
  for (let i = 0; i + 640 < x.length; i += 320) {
    let power = 0;
    for (let k = 0; k < 640; k += 2) power += x[i + k] ** 2;
    if (power / 320 < 0.000015) continue;
    let best = 0,
      lag = 0;
    for (let d = 36; d <= 228; d += 2) {
      let aa = 0,
        bb = 0,
        ab = 0;
      for (let k = 0; k < 410; k += 2) {
        const a = x[i + k],
          b = x[i + k + d];
        aa += a * a;
        bb += b * b;
        ab += a * b;
      }
      const score = (ab / Math.sqrt(aa * bb)) * (1 - d / 2000);
      if (score > best) {
        best = score;
        lag = d;
      }
    }
    if (best > 0.58)
      out.push([
        (i + 320) / 16000,
        12 * Math.log2(16000 / lag),
        10 * Math.log10(power / 320),
      ]);
  }
  return out;
}
function prosody(x, words, detail) {
  const pitch = contour(x),
    p = {
      mine: [],
      ref: [],
      tone: "Try a longer voiced phrase.",
      rhythm: "Try a sentence with at least three clear vowel sounds.",
      stress:
        words.length > 1
          ? "Not enough clear syllables to compare stress."
          : "Try a word with multiple clear syllables.",
    };
  if (pitch.length < 6) return p;
  const start = pitch[0][0],
    end = pitch.at(-1)[0],
    mid = mean(pitch.map((a) => a[1]));
  p.mine = pitch.map(([t, h]) => [(t - start) / (end - start), h - mid]);
  const last = pitch.filter((a) => a[0] > end - 0.32).map((a) => a[1]);
  if (last.length >= 8 && end - start > 0.35) {
    let d = mean(last.slice(-3)) - mean(last.slice(0, 3));
    p.tone =
      "Your ending was " +
      (d > 1.5 ? "rising" : d < -1.5 ? "falling" : "level") +
      " (" +
      d.toFixed(1) +
      " semitones). Try a fall for a finished thought or a rise to check something.";
  }
  const phones = detail.filter((a) => a.index >= 0),
    beats = [],
    stress = [];
  let i = 0;
  for (const [w, seq] of words) {
    let vals = [],
      goal = 0,
      count = 0;
    for (const s of seq) {
      const j = i++,
        a = phones[j];
      if (!/\d$/.test(s)) continue;
      count++;
      if (s.endsWith("1")) goal = count;
      if (
        a.uncertain ||
        a.time == null ||
        a.confidence < 0.3 ||
        !/^A[AEHOWY]$|^E[HRY]$|^I[HY]$|^O[WY]$|^U[HW]$/.test(a.heard)
      )
        continue;
      let t = a.time + 0.05;
      let l = Math.min(
          0.14,
          phones[j - 1]?.time != null
            ? (a.time - phones[j - 1].time) / 2
            : 0.09,
        ),
        r = Math.min(
          0.14,
          phones[j + 1]?.time != null
            ? (phones[j + 1].time - a.time) / 2
            : 0.09,
        );
      let frames = pitch.filter((f) => f[0] >= t - l && f[0] <= t + r);
      if (frames.length < 2) continue;
      beats.push(t);
      vals.push(
        mean(frames.map((f) => f[2] + 0.65 * (f[1] - mid))) +
          4 * Math.log2(l + r),
      );
    }
    if (count > 1 && goal && vals.length === count) {
      let sorted = [...vals].sort((a, b) => b - a),
        peak = vals.indexOf(sorted[0]) + 1;
      stress.push(
        w +
          " · " +
          (sorted[0] - sorted[1] < 2
            ? "No clear peak."
            : "Syllable " + peak + " stood out.") +
          " Aim for syllable " +
          goal +
          ".",
      );
    }
  }
  if (stress.length) p.stress = stress.join(" ");
  if (beats.length >= 3) {
    const gaps = beats.slice(1).map((t, j) => t - beats[j]),
      ratio = Math.max(...gaps) / mean(gaps);
    p.rhythm =
      beats.length +
      " detected beats · " +
      (1 / mean(gaps)).toFixed(1) +
      " per second. " +
      (ratio > 1.7
        ? "Long gap after beat " +
          (1 + gaps.indexOf(Math.max(...gaps))) +
          ". Try linking across it if the pause was unintentional."
        : "Try repeating with the same beat spacing.");
  }
  return p;
}
async function decode(x, start = 0) {
  const center = mean(x);
  const y = x.map((v) => v - center),
    sd = Math.sqrt(y.reduce((a, v) => a + v * v, 0) / y.length);
  for (let i = 0; i < y.length; i++) y[i] /= sd + 1e-7;
  const { logits } = await session.run({
    input_values: new ort.Tensor("float32", y, [1, y.length]),
  });
  if (logits.dims.at(-1) !== labels.length)
    throw Error("Incompatible speech model.");
  let heard = [],
    lateral = null,
    prev = "";
  for (let i = 0; i < logits.data.length; i += labels.length) {
    const row = logits.data.subarray(i, i + labels.length),
      max = Math.max(...row),
      sums = {};
    let total = 0;
    for (let j = 0; j < labels.length; j++) {
      let v = Math.exp(row[j] - max);
      total += v;
      sums[labels[j]] = (sums[labels[j]] || 0) + v;
    }
    const [h, v] = Object.entries(sums).sort((a, b) => b[1] - a[1])[0];
    const time = start / 16000 + (i / labels.length) * 0.02;
    // A dark L can be the dominant nonblank through the vowel-to-stop
    // transition without ever beating CTC blank. Collect it without using the prompt.
    if (
      !h &&
      /^(OW|AO|UW|UH|IH|IY|AA|AE|EH|AH|AY|EY|AW|OY)$/.test(heard.at(-1)?.heard)
    ) {
      const mass = sums.L / total,
        share = sums.L / Math.max(1e-10, total - v);
      if (mass >= 0.035 && share > 0.7 && mass > (lateral?.confidence || 0))
        lateral = { heard: "L", time, confidence: mass, secondary: true };
    }
    if (h) {
      if (
        lateral &&
        /^(D|T|K|P|B|G|F|V|S|Z|M|N)$/.test(h) &&
        time - lateral.time <= 0.5
      )
        heard.push(lateral);
      lateral = null;
      if (
        prev !== h &&
        !(heard.at(-1)?.heard === h && time - heard.at(-1).time < 0.075)
      )
        heard.push({
          heard: h,
          time,
          confidence: v / total,
          posterior: sums,
          total,
        });
      else if (v / total > heard.at(-1).confidence)
        Object.assign(heard.at(-1), {
          confidence: v / total,
          time,
          posterior: sums,
          total,
        });
    }
    prev = h;
  }
  return heard;
}
async function assess(x, options, mode) {
  const { audio, noisy } = await isolate(x, ort, options.length === 1, mode);
  x = audio;
  postMessage({ status: "Recognizing speech…" });
  let heard = await decode(audio);
  const short = options.length === 1;
  if (short && audio.length < 40000) {
    // Require corroboration for ambiguous insertions and substitutions.
    const padded = new Float32Array(audio.length + 3200);
    padded.set(audio, 1280);
    postMessage({ status: "Checking individual sounds…" });
    const second = await decode(padded, -1280);
    const [, pairs] = align(
      heard.map((a) => a.heard),
      second,
    );
    const consensus = [];
    for (const [i, j] of pairs) {
      let a = heard[i],
        b = second[j];
      if (a && b && a.heard === b.heard) {
        consensus.push({
          ...a,
          secondary: !!(a.secondary || b.secondary),
          confidence: (a.confidence + b.confidence) / 2,
        });
        continue;
      }
      if (!a || !b) {
        const only = a || b;
        if (only.confidence > 0.78)
          consensus.push({ ...only, uncertain: true });
        continue;
      }
      consensus.push({
        ...(a.confidence > b.confidence ? a : b),
        uncertain: true,
      });
    }
    heard = consensus.filter((a) => !(a.secondary && a.uncertain));
  } else heard = heard.filter((a) => !a.secondary);
  let words = options.map(([w, s]) => [w, s[0]]);
  const phones = (w) => w.flatMap((a) => a[1].map((s) => s.replace(/\d$/, "")));
  let target = phones(words);
  if (
    !heard.some((a) => a.confidence > 0.45) ||
    heard.length > target.length * 2 + 2
  )
    throw Error("Could not isolate the prompt. Try a quieter spot.");
  let [cost, path] = align(target, heard);
  for (const [i, [w, seqs]] of options.entries())
    for (const seq of seqs.slice(1)) {
      let alt = words.slice();
      alt[i] = [w, seq];
      let t = phones(alt),
        [c, p] = align(t, heard);
      if (c < cost) {
        words = alt;
        target = t;
        cost = c;
        path = p;
      }
    }
  function details(path, decoded) {
    return path.map(([i, j]) => {
      const { posterior, total, ...observed } = decoded[j] || {
        heard: "",
        time: null,
        confidence: null,
      };
      return {
        index: i,
        phone: target[i] || "",
        ...observed,
        support: posterior ? (posterior[target[i]] || 0) / total : 0,
      };
    });
  }
  const detail = details(path, heard);
  let assessment;
  if (!short) {
    link(words, detail);
    let second;
    if (
      audio.length <= 96000 &&
      detail.filter((a) => !a.phone).length <= 1 &&
      detail.some(
        (a) => a.phone !== a.heard && a.confidence >= 0.55 && a.support <= 0.1,
      )
    ) {
      postMessage({ status: "Checking connected speech…" });
      const padded = new Float32Array(audio.length + 3840);
      padded.set(audio, 1440);
      const other = (await decode(padded, -1440)).filter((a) => !a.secondary);
      second = link(words, details(align(target, other)[1], other));
    }
    assessment = sentence(words, detail, second, conflicts);
  }
  const unstable = detail.filter(
    (a) =>
      a.uncertain ||
      (!a.secondary && a.confidence !== null && a.confidence < 0.45),
  );
  const extras = detail.filter((a) => !a.phone);
  const missing = detail.filter((a) => a.phone && !a.heard);
  const hits = detail.filter((a) => a.phone === a.heard && !a.uncertain);
  // In isolation the model often transcribes a devoiced final /d/ as /t/.
  // Do not turn that ambiguity into either a pass or a progress penalty.
  const last = detail.at(-1);
  const ending =
    short &&
    target.length >= 2 &&
    !extras.length &&
    last?.phone === "D" &&
    last.heard === "T" &&
    hits.length === target.length - 1 &&
    detail.slice(0, -1).every((a) => a.confidence >= 0.45 && !a.uncertain);
  const unclear =
    ending ||
    (short &&
      (unstable.some((a) => a.phone !== a.heard) ||
        unstable.length > 1 ||
        extras.length > 0 ||
        missing.length > 0 ||
        hits.length < target.length * 0.45)) ||
    (noisy &&
      (hits.length < target.length * 0.55 ||
        extras.length > 0 ||
        missing.length > target.length * 0.25));
  return {
    words,
    detail,
    unclear,
    ending,
    quality: mode
      ? mode === "filtered"
        ? "Noise reduced"
        : "Speech isolated"
      : noisy
        ? "Noise reduced"
        : "Speech isolated",
    clean: audio,
    score: unclear ? null : Math.round(100 * (1 - cost / path.length)),
    ...assessment,
    prosody: prosody(x, words, detail),
  };
}
self.onmessage = async ({ data }) => {
  try {
    if (data.front) return postMessage({ value: await prepare(data.front) });
    await init(data.warm || data.x);
    postMessage({
      value: data.x ? await assess(data.x, data.options, data.mode) : true,
    });
  } catch (e) {
    postMessage({
      error: e.message || String(e),
      fatal: !session && !data.front,
    });
  }
};
