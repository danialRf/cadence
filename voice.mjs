import FFT from "./fft.mjs";
import { detect, enhance } from "./speech.mjs";
import * as ort from "./ort.wasm.min.mjs";
ort.env.wasm.numThreads = 1;
let net;
const fft = new FFT(512);
const windowFn = Float32Array.from(
  { length: 400 },
  (_, i) => (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 399)) ** 0.85,
);
const mel = (f) => 1127 * Math.log(1 + f / 700);
const bank = Array.from({ length: 80 }, (_, m) => {
  const weights = [];
  for (let j = 1; j < 256; j++) {
    const w =
      1 -
      Math.abs(
        ((mel(j * 31.25) - mel(20)) * 81) / (mel(8000) - mel(20)) - m - 1,
      );
    if (w > 0) weights.push([j * 2, w]);
  }
  return weights;
});
// Kaldi-compatible 25 ms Povey windows, 10 ms shift, 80 log-Mel bins with mean normalization.
async function embedding(x) {
  if (!net) {
    const parts = await Promise.all(
      ["aa", "ab"].map(async (k) => {
        const r = await fetch("./speaker-" + k);
        if (!r.ok) throw Error("Voice model unavailable. Reopen online once.");
        return new Uint8Array(await r.arrayBuffer());
      }),
    );
    const bytes = new Uint8Array(26534127);
    bytes.set(parts[0]);
    bytes.set(parts[1], parts[0].length);
    if (
      Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("") !==
      "9fea6516d7ad6bf0a76c7689f5a49b65d330fad6dde96c91bb4435ffbfe056a1"
    )
      throw Error("Incomplete speaker model.");
    net = await ort.InferenceSession.create(bytes, {
      executionProviders: ["wasm"],
    });
  }
  const n = Math.floor((x.length - 400) / 160) + 1;
  const f = new Float32Array(n * 80),
    mean = new Float64Array(80),
    frame = new Float32Array(512),
    s = fft.createComplexArray();
  for (let t = 0; t < n; t++) {
    const a = x.subarray(t * 160, t * 160 + 400),
      dc = a.reduce((sum, v) => sum + v, 0) / 400;
    for (let j = 0; j < 400; j++)
      frame[j] =
        (a[j] - dc - 0.97 * (a[Math.max(j - 1, 0)] - dc)) * windowFn[j] * 32768;
    fft.realTransform(s, frame);
    for (let m = 0; m < 80; m++) {
      let e = 0;
      for (const [k, w] of bank[m]) e += w * (s[k] ** 2 + s[k + 1] ** 2);
      mean[m] += (f[t * 80 + m] = Math.log(Math.max(1.192e-7, e))) / n;
    }
  }
  for (let i = 0; i < f.length; i++) f[i] -= mean[i % 80];
  const { embs } = await net.run({
    feats: new ort.Tensor("float32", f, [1, n, 80]),
  });
  return unit([...embs.data]);
}
function unit(a) {
  const norm = Math.hypot(...a);
  if (!(norm > 0)) throw Error("Voice unclear. Please retry.");
  return a.map((v) => v / norm);
}
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
const mix = (x, y, w) => Float32Array.from(x, (v, i) => v * (1 - w) + y[i] * w);
export async function prepare({ x, mode, signature, enroll }) {
  if (x.length < 3200)
    throw Error("Wait for Speak now and say the whole word.");
  if (x.reduce((n, v) => n + (Math.abs(v) > 0.995), 0) > 0.01 * x.length)
    throw Error("Input clipped. Move the mic farther away.");
  // Raise weak input before the absolute VAD thresholds, without
  // changing signal-to-noise ratio. Silence still fails the speech checks.
  const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (peak >= 0.00025 && peak < 0.1) {
    const gain = Math.min(80, 0.12 / peak);
    x = x.map((v) => v * gain);
  }
  const levels = Array.from({ length: Math.floor(x.length / 512) }, (_, i) =>
    rms(x.subarray(i * 512, i * 512 + 512)),
  );
  const sorted = levels.slice().sort((a, b) => a - b);
  const top = sorted[Math.floor(0.95 * sorted.length)],
    base = sorted[Math.floor(0.15 * sorted.length)];
  const ratio = base / Math.max(0.0001, top);
  let check = "";
  if (signature || enroll) {
    const probs = await detect(x, ort);
    const voiced = levels.flatMap((v, i) =>
      probs[i] > 0.48 && v > Math.max(0.0007, top * 0.035) ? [i] : [],
    );
    if (enroll) {
      if (x.length < 16 * 16000 || voiced.length < 240 || ratio > 0.35)
        throw Error(
          "Read for at least 16 seconds in a quiet room with fewer pauses.",
        );
      const voices = [];
      for (let i = 0; i + 96 <= voiced.length; i += 96) {
        const clip = new Float32Array(96 * 512);
        voiced
          .slice(i, i + 96)
          .forEach((j, k) =>
            clip.set(x.subarray(j * 512, j * 512 + 512), k * 512),
          );
        voices.push(await embedding(clip));
      }
      const center = unit(
        voices[0].map((_, i) => voices.reduce((s, v) => s + v[i], 0)),
      );
      if (voices.some((v) => dot(v, center) < 0.45))
        throw Error("Inconsistent voice. Record again with only you speaking.");
      return { signature: center };
    }
    check = "Too short to verify speaker";
    // Verify distinct speech turns. Never infer identity from isolated syllables.
    const turns = [];
    // Bridge detector dropouts in quieter speech, but require VAD support in every turn.
    for (let i = 0; i < levels.length; i++) {
      if (
        levels[i] < Math.max(0.0007, top * 0.015, base * 2.2) &&
        probs[i] < 0.48
      )
        continue;
      if (!turns.length || i - turns.at(-1).at(-1) > 13) turns.push([]);
      turns.at(-1).push(i);
    }
    const matches = [];
    for (const turn of turns) {
      if (turn.length < 28 || turn.filter((i) => probs[i] > 0.48).length < 8)
        continue;
      const a = Math.max(0, turn[0] * 512 - 1024),
        b = Math.min(x.length, (turn.at(-1) + 3) * 512);
      matches.push({
        a,
        b,
        value: dot(signature, await embedding(x.subarray(a, b))),
      });
    }
    if (matches.length) {
      const best = Math.max(...matches.map((m) => m.value));
      if (best < 0.19)
        throw Error(
          "Voice Profile could not confirm your voice. Try closer or turn the profile off.",
        );
      check = best >= 0.32 ? "Voice matched" : "Speaker uncertain";
      if (best < 0.32 && mode === "crowded")
        throw Error(
          "Voice unclear in Crowded mode. Move closer and try again.",
        );
      if (
        mode === "crowded" &&
        best >= 0.32 &&
        matches.some((m) => m.value < 0.19)
      ) {
        x = x.slice();
        for (const m of matches) if (m.value < 0.19) x.fill(0, m.a, m.b);
        check = "Other speech filtered";
      }
    }
  }
  if (mode === "studio" || (mode === "everyday" && ratio < 0.008))
    return { input: x, replay: x, check, filtered: false };
  const clean = await enhance(x, ort);
  const strong = mode === "crowded";
  const w = strong
    ? Math.min(0.95, 0.75 + ratio)
    : Math.min(0.75, 0.45 + ratio);
  return {
    input: mix(x, clean, strong ? 0.42 : 0.3),
    replay: mix(x, clean, w),
    check,
    filtered: true,
  };
}
