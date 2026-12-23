import { prepare } from "./voice.mjs";
self.onmessage = async ({ data }) => {
  try {
    postMessage(await prepare(data));
  } catch (e) {
    postMessage({ error: e.message });
  }
};
