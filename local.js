let profile = localStorage.cadenceProfile || "Guest",
  ownerKey = profile,
  pending = {};
let ready = false,
  hasModel = false,
  worker,
  task,
  book = {},
  devicePrefs = {},
  remote = {},
  dictionary;
const db = new Promise((resolve, reject) => {
  const op = indexedDB.open("cadence-local-v1", 1);
  op.onupgradeneeded = () => {
    op.result.createObjectStore("progress");
    op.result.createObjectStore("audio");
  };
  op.onsuccess = () => resolve(op.result);
  op.onerror = () => reject(op.error);
});
async function disk(store, method, id, value) {
  let d = await db;
  return new Promise((ok, no) => {
    let tx = d.transaction(store, method === "get" ? "readonly" : "readwrite"),
      s = tx.objectStore(store),
      r =
        method === "put"
          ? s.put(value, [ownerKey, id])
          : s[method]([ownerKey, id]);
    const timeout = setTimeout(() => {
      try {
        tx.abort();
      } catch {}
      no(
        Error(
          "Local storage is not responding. Close other Cadence tabs and retry.",
        ),
      );
    }, 12000);
    tx.oncomplete = () => {
      clearTimeout(timeout);
      ok(r.result);
    };
    tx.onabort = () => {
      clearTimeout(timeout);
      no(tx.error || Error("Local storage unavailable."));
    };
  });
}
function persist() {
  return disk("progress", "put", 0, { book, devicePrefs, remote, pending });
}
const initLocal = (async () => {
  account = await current;
  if (account) {
    profile = account.email;
    ownerKey = ["uid", account.uid];
  }
  Cloud.onAuthStateChanged(auth, (u) => {
    if (u?.uid !== account?.uid) location.reload();
  });
  const state = await disk("progress", "get", 0);
  if (state) ({ book, devicePrefs, remote, pending } = state);
  pending ??= {};
  dictionary = await (await fetch("./dict.json")).json();
})();
const cached = (async () => {
  try {
    await navigator.serviceWorker.register("./sw.js");
    await navigator.serviceWorker.ready;
    ready = true;
    hasModel = !!(await (
      await caches.open("cadence-hubert-v6")
    ).match("/hubert-v6"));
    updateInstall();
    if (hasModel) prepareModel();
  } catch {
    updateInstall("Offline storage unavailable");
  }
})();
function updateInstall(msg) {
  const el = document.querySelector("#install");
  if (!el) return;
  if (!msg && document.querySelector("#controls") && !stream && !busy)
    controls();
  el.disabled = !!task;
  el.setAttribute("aria-busy", String(!!task));
  const n = msg?.match(/(\d+)%/);
  el.style.setProperty("--progress", n ? n[1] + "%" : "0%");
  el.textContent =
    msg ||
    (hasModel && ready
      ? "Offline ready · Profiles · v7"
      : hasModel
        ? "Saving lessons…"
        : "Install HuBERT · 122 MB");
}
let warming, cancelAnalysis;
function prepareModel() {
  if (!hasModel || task || warming || worker) return;
  warming = runJob({ warm: true })
    .catch((e) => e)
    .finally(() => {
      warming = null;
    });
}
async function analyze(payload) {
  if (warming) {
    stage("Starting speech engine…");
    const issue = await warming;
    if (issue instanceof Error) throw issue;
  }
  if (payload.front) stage("Checking microphone audio…");
  return runJob(payload);
}
function runJob(payload) {
  if (task) return Promise.reject(Error("Speech engine busy"));
  return new Promise((resolve, reject) => {
    const w = (worker ??= new Worker("./brain.mjs", { type: "module" }));
    task = true;
    let timer,
      finished = false;
    const install = !payload.front && !payload.x && !payload.warm;
    function finish(error, value, reset = false) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      task = false;
      cancelAnalysis = null;
      w.onmessage = w.onerror = w.onmessageerror = null;
      if (reset) {
        w.terminate();
        worker = null;
      }
      if (!error && !payload.front) hasModel = true;
      updateInstall();
      if (error) reject(Error(error));
      else resolve(value);
    }
    function arm() {
      clearTimeout(timer);
      timer = setTimeout(
        () =>
          finish(
            install
              ? "Download stalled. Check your connection and retry."
              : "The speech engine stopped responding. Retry this recording.",
            null,
            true,
          ),
        install ? 90000 : payload.front?.enroll ? 60000 : 30000,
      );
    }
    cancelAnalysis = () =>
      finish("Analysis stopped. Your take is available below.", null, true);
    w.onerror = w.onmessageerror = () =>
      finish("The speech engine stopped. Retry this recording.", null, true);
    w.onmessage = ({ data }) => {
      if (data.status) {
        arm();
        stage(data.status);
        updateInstall(data.status);
        return;
      }
      if (data.error) {
        if (data.error.includes("Storage was cleared")) hasModel = false;
        return finish(data.error, null, !!payload.warm || !!data.fatal);
      }
      finish(null, data.value);
    };
    arm();
    try {
      w.postMessage(payload);
    } catch (e) {
      finish(e.message, null, true);
    }
  });
}
function lookup(t) {
  const ws = t.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g) || [];
  if (!/^[a-zA-Z ',.?!-]{1,120}$/.test(t) || !ws.length || ws.length > 12)
    throw Error("Use 1–12 English words and spell out numbers.");
  return ws.map((w) => {
    if (!Object.hasOwn(dictionary, w))
      throw Error("Unknown word “" + w + "”. Try another spelling.");
    const phrase = ws.join(" ");
    if (
      (w === "excuse" && phrase.startsWith("excuse me ")) ||
      (w === "perfect" && phrase.startsWith("perfect see ")) ||
      (w === "live" &&
        [
          "they live together near the lake",
          "the kids live near the river",
        ].includes(phrase)) ||
      (w === "close" && phrase === "close your eyes")
    )
      return [w, [dictionary[w][1]]];
    const variants =
      "the a to and was are for your our can with either often family different every camera orange again because tomorrow on has yours them him just will we'll we're actually report monday saturday new address forget as does"
        .split(" ")
        .includes(w)
        ? dictionary[w]
        : dictionary[w].slice(0, 1);
    const weak = {
      at: ["AH0", "T"],
      you: ["Y", "AH0"],
      of: ["AH0", "V"],
      him: ["AH0", "M"],
    };
    return [
      w,
      ws.length > 1 && Object.hasOwn(weak, w)
        ? [...variants, weak[w]]
        : variants,
    ];
  });
}
async function localApi(path, data) {
  await initLocal;
  const u = new URL(path, location.href),
    t = u.searchParams.get("text"),
    id = Number(u.searchParams.get("id"));
  switch (u.pathname) {
    case "/state": {
      let stats = {},
        history = Object.values(book)
          .sort((a, b) => b.id - a.id)
          .map((a) => [a.id, a.date, a.prompt, a.score]);
      for (let [k] of history.slice(0, 200))
        for (let a of book[k].detail)
          if (a.phone && !a.uncertain && !a.linked) {
            const r = (stats[a.phone] ??= []);
            if (r.length < 20) r.push(Number(a.phone === a.heard));
          }
      return { history, stats, prefs: devicePrefs };
    }
    case "/prefs":
      Object.assign(devicePrefs, JSON.parse(data));
      return persist();
    case "/lookup":
      return lookup(t).map(([w, s]) => [w, s[0]]);
    case "/result":
      return book[id];
    case "/delete":
      if (account && book[data] && courseKeys.has(book[data].prompt))
        pending[data] = null;
      delete book[data];
      await disk("audio", "delete", Number(data));
      await persist();
      cloudSync();
      return;
    case "/assess": {
      const { clean, ...value } = await analyze({
        x: data,
        options: lookup(t),
        mode: u.searchParams.get("front"),
      });
      if (value.unclear || value.provisional)
        return { ...value, temporary: clean };
      const key = Date.now() * 1000 + Math.floor(Math.random() * 1000);
      stage("Saving this attempt…", false);
      await disk("audio", "put", key, clean);
      book[key] = {
        ...value,
        id: key,
        prompt: t,
        date: Math.floor(Date.now() / 1000),
      };
      queueScore(book[key]);
      await persist();
      cloudSync();
      return book[key];
    }
  }
}
function localVoice() {
  return (
    window.speechSynthesis
      ?.getVoices()
      .find(
        (v) =>
          v.localService &&
          /^en[-_]US/i.test(v.lang) &&
          /samantha|daniel|alex/i.test(v.name),
      ) ||
    window.speechSynthesis
      ?.getVoices()
      .find((v) => v.localService && /^en[-_]US/i.test(v.lang))
  );
}
window.speechSynthesis?.getVoices();
let source, player;
async function playback(src, rate, el) {
  if (src.startsWith("/voice")) {
    const t = new URL(src, location.href).searchParams.get("text");
    if (Object.hasOwn(bank, t)) return clip(t, rate, el);
  }
  const same = el.classList.contains("playing");
  stop();
  if (same) return;
  el.classList.add("playing");
  const finish = () => el.classList.remove("playing");
  if (src.startsWith("/voice")) {
    const v = localVoice();
    if (!v) {
      finish();
      return notice(
        "Install an offline English (US) system voice in your device settings, then reopen Cadence.",
      );
    }
    const u = new SpeechSynthesisUtterance(
      new URL(src, location.href).searchParams.get("text"),
    );
    u.voice = v;
    u.lang = v.lang;
    u.rate = rate * 0.92;
    u.onend = finish;
    u.onerror = finish;
    speechSynthesis.speak(u);
    return;
  }
  player ??= new AudioContext();
  await player.resume();
  const a = await disk("audio", "get", Number(src.split("=")[1]));
  if (!a) {
    finish();
    return notice("Recording is unavailable on this device.");
  }
  if (!el.classList.contains("playing")) return;
  let buf = player.createBuffer(1, a.length, 16000);
  buf.copyToChannel(a, 0);
  source = player.createBufferSource();
  source.buffer = buf;
  source.connect(player.destination);
  source.onended = finish;
  source.start();
}
const courseKeys = new Map(
  course.flatMap((l, i) => l.items.map((t, j) => [t, i + "-" + j])),
);
scenes.forEach((s, i) =>
  s.lines.forEach((line, j) => courseKeys.set(line, 100 + i + "-" + j)),
);
function localBest(t) {
  return Math.max(-1, ...attempts(t).map((r) => r[3]));
}

async function profiles() {
  const names = JSON.parse(localStorage.cadenceNames || '["Guest"]');
  popup(
    accountPanel() +
      (account
        ? ""
        : "<h2>" +
          esc(profile) +
          '</h2><p>Lessons, recordings and history stay in this browser. Profiles share this device and have no password. Clearing site data removes local progress.</p><div class="chips">' +
          names.map((p, i) => btn("switch:" + i, esc(p), "pill")).join("") +
          '</div><form id="newuser"><input required maxlength="28" placeholder="New profile name"><button class="outline">Create profile</button></form><p>Progress stays on this device.</p>') +
      "<hr><h3>Offline setup</h3><p>Install from your browser menu using Add to Home Screen. Open the installed app and install HuBERT once on this device. Lessons include two Kokoro AI voices. Custom prompts use a local US English system voice. " +
      (localVoice()
        ? "Voice available."
        : "No compatible local voice detected.") +
      "</p>" +
      btn(
        "download",
        hasModel ? "Check speech engine" : "Download · 122 MB",
        "outline",
      ) +
      '<p id="syncstate" role="status"></p>',
  );
  wireAccount();
  if (!account)
    $("#newuser").onsubmit = (e) => {
      e.preventDefault();
      const n = $("#newuser input").value.trim();
      if (!n || names.includes(n)) return;
      localStorage.cadenceNames = JSON.stringify([...names, n]);
      localStorage.cadenceProfile = n;
      location.reload();
    };
  modal.onclick = async (e) => {
    const action = e.target.closest("button")?.dataset.action || "";
    if (["logout", "resetPassword", "retrySync"].includes(action))
      return accountAction(action);
    if (action.startsWith("switch:")) {
      localStorage.cadenceProfile = names[+action.split(":")[1]];
      location.reload();
    }
    if (action === "download") {
      modal.close();
      await installPack();
    }
  };
}
async function installPack() {
  if (task) return;
  navigator.storage?.persist?.().catch(() => {});
  try {
    const downloading = analyze({});
    updateInstall("Preparing download…");
    if ($("#controls") && !hasModel) controls();
    await downloading;
    notice(
      ready
        ? "Speech engine ready offline."
        : "Engine installed. Waiting for the lesson cache.",
    );
  } catch (e) {
    notice(e.message);
  }
}
