import FFT from "./fft.mjs";
let detector;
const quantile = (a, q) =>
  a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * q)];
const rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
export async function detect(x, ort) {
  detector ??= await ort.InferenceSession.create("./vad.onnx", {
    executionProviders: ["wasm"],
  });
  let state = new ort.Tensor("float32", new Float32Array(256), [2, 1, 128]);
  const sr = new ort.Tensor("int64", BigInt64Array.of(16000n), []);
  let probs = [];
  const padded = new Float32Array(x.length + 64 + 1024);
  padded.set(x, 64);
  for (let i = 0; i < x.length + 512; i += 512) {
    const input = new ort.Tensor(
      "float32",
      padded.subarray(i, i + 576),
      [1, 576],
    );
    const { output, stateN } = await detector.run({ input, state, sr });
    state = stateN;
    probs.push(output.data[0]);
  }
  return probs;
}
let enhancer;
export async function enhance(x, ort) {
  enhancer ??= await ort.InferenceSession.create("./gt.onnx", {
    executionProviders: ["wasm"],
  });
  const fft = new FFT(512),
    win = Float32Array.from({ length: 512 }, (_, i) =>
      Math.sin((Math.PI * i) / 512),
    );
  const frame = new Float32Array(512),
    spec = fft.createComplexArray(),
    tmp = fft.createComplexArray();
  const zero = (dims) =>
    new ort.Tensor(
      "float32",
      new Float32Array(dims.reduce((a, b) => a * b, 1)),
      dims,
    );
  let conv_cache = zero([2, 1, 16, 16, 33]),
    tra_cache = zero([2, 3, 1, 1, 16]),
    inter_cache = zero([2, 1, 33, 16]);
  const out = new Float32Array(x.length);
  for (let i = -256; i < x.length; i += 256) {
    for (let j = 0; j < 512; j++) frame[j] = (x[i + j] || 0) * win[j];
    fft.realTransform(spec, frame);
    const mix = new ort.Tensor(
      "float32",
      Float32Array.from(spec.slice(0, 514)),
      [1, 257, 1, 2],
    );
    const r = await enhancer.run({ mix, conv_cache, tra_cache, inter_cache });
    conv_cache = r.conv_cache_out;
    tra_cache = r.tra_cache_out;
    inter_cache = r.inter_cache_out;
    for (let j = 0; j < 514; j++) spec[j] = r.enh.data[j];
    fft.completeSpectrum(spec);
    fft.inverseTransform(tmp, spec);
    for (let j = 0; j < 512; j++)
      if (i + j >= 0 && i + j < x.length) out[i + j] += win[j] * tmp[j * 2];
  }
  return out;
}
export async function isolate(raw, ort, short, prepared) {
  if (raw.length < 3200)
    throw Error("Wait for the microphone, then say the whole word.");
  let x = new Float32Array(raw.length),
    peak = 0,
    clips = 0;
  for (let i = 1; i < x.length; i++) {
    x[i] = raw[i] - raw[i - 1] + 0.975 * x[i - 1];
    peak = Math.max(peak, Math.abs(x[i]));
    if (Math.abs(raw[i]) > 0.995) clips++;
  }
  if (peak < 0.004)
    throw Error("Too quiet. Check your selected microphone or move closer.");
  if (clips > raw.length * 0.01)
    throw Error("The microphone overloaded. Move it a little farther away.");
  const rawLevels = Array.from({ length: Math.floor(x.length / 512) }, (_, i) =>
    rms(x.subarray(i * 512, i * 512 + 512)),
  );
  const noisy = quantile(rawLevels, 0.18) > quantile(rawLevels, 0.94) * 0.008;
  let boundarySignal = x;
  if (noisy && !prepared) {
    const denoised = await enhance(x, ort);
    if (quantile(rawLevels, 0.18) > quantile(rawLevels, 0.94) * 0.12)
      boundarySignal = denoised;
    for (let i = 0; i < x.length; i++) x[i] = 0.7 * x[i] + 0.3 * denoised[i];
  }
  const blocks = Array.from({ length: Math.floor(x.length / 512) }, (_, i) =>
    boundarySignal.subarray(i * 512, i * 512 + 512),
  );
  const levels = blocks.map(rms),
    base = quantile(levels, 0.18),
    high = quantile(levels, 0.94);
  const probs = await detect(x, ort);
  const starts = [];
  for (let i = 0; i < levels.length; i++)
    if (probs[i] > 0.35 && levels[i] > Math.max(0.0005, base * 1.6))
      starts.push(i);
  if (!starts.length || Math.max(...probs) < 0.5) {
    if (!(
      short &&
      high > base * 10 &&
      high > 0.009 &&
      Math.max(...probs) > 0.1
    ))
      throw Error(
        "No clear speech detected. Pause briefly, then speak close to the mic.",
      );
    for (let i = 0; i < levels.length; i++)
      if (levels[i] > high * 0.25) starts.push(i);
  }
  if (!starts.length)
    throw Error("Could not separate speech from the background.");
  let first = starts[0],
    last = starts.at(-1);
  if (short) {
    // Find the dominant speech burst independently of the expected word.
    const strength = levels.map(
      (v, i) => v * (0.35 + 0.65 * Math.max(...probs.slice(i, i + 4))),
    );
    const anchor = strength.indexOf(Math.max(...strength));
    const limit = Math.max(base * 2.35, levels[anchor] * 0.095);
    first = last = anchor;
    for (let i = anchor - 1; i >= 0 && first - i <= 6; i--)
      if (levels[i] > limit) first = i;
    for (let i = anchor + 1; i < levels.length && i - last <= 6; i++)
      if (levels[i] > limit) last = i;
  }
  if (base > high * 0.37)
    throw Error(
      "Background is too loud for a reliable score. Hold the mic closer and retry.",
    );
  const filtered = x;
  const l = blocks.map((_, i) =>
    rms(filtered.subarray(i * 512, i * 512 + 512)),
  );
  const gate = Math.max(high * 0.032, quantile(l, 0.18) * 2.1);
  let from = Math.max(0, first - 4),
    to = Math.min(last + 4, l.length - 1);
  while (from < first && l[from] < gate) from++;
  while (to > last && l[to] < gate) to--;
  // A quiet onset may precede the VAD trigger. Preserve more of the raw
  // sentence before the first detected vowel, including weak consonants.
  const start = Math.max(0, from * 512 - (short ? 1280 : 3840)),
    end = Math.min(x.length, (to + 1) * 512 + 1600);
  let audio = filtered.slice(start, end);
  if (audio.length < 2800)
    throw Error("Too little speech. Try again without cutting off the ending.");
  const scale = Math.min(
    12,
    0.87 / audio.reduce((a, v) => Math.max(a, Math.abs(v)), 0.001),
  );
  for (let i = 0; i < audio.length; i++) audio[i] *= scale;
  return { audio, noisy };
}
