const version = "cadence-shell-recognition-7b";
const files = [
  "/",
  "/app.js",
  "/dialogs.js",
  "/dialogue.js",
  "/cloud.js",
  "/config.js",
  "/sync.js",
  "/voices.bin",
  "/course.js",
  "/icons.js",
  "/style.css",
  "/font.woff2",
  "/capture.js",
  "/local.js",
  "/brain.mjs",
  "/sentence.mjs",
  "/guide-confusions.json",
  "/speech.mjs",
  "/voice.mjs",
  "/speaker-aa",
  "/speaker-ab",
  "/fft.mjs",
  "/vad.onnx",
  "/gt.onnx",
  "/vocab.json",
  "/dict.json",
  "/ort.wasm.min.mjs",
  "/ort-wasm-simd-threaded.mjs",
  "/ort-wasm-simd-threaded.wasm",
  "/icon192.png",
  "/icon512.png",
  "/manifest.webmanifest",
].map((f) => new URL("." + f, self.registration.scope).pathname);
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      await (
        await caches.open(version)
      ).addAll(files.map((path) => new Request(path, { cache: "reload" })));
      await self.skipWaiting();
    })(),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("cadence-shell-") && k !== version)
          await caches.delete(k);
      await clients.claim();
    })(),
  );
self.onfetch = (e) => {
  let u = new URL(e.request.url);
  if (
    e.request.method === "GET" &&
    u.origin === location.origin &&
    files.includes(u.pathname)
  )
    e.respondWith(
      caches
        .open(version)
        .then(async (c) => (await c.match(u.pathname)) || fetch(e.request)),
    );
};
