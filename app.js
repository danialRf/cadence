const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("dialog");
let stats = {},
  historyRows = [],
  prefs = {},
  tab = 0,
  lesson = 0,
  index = 0,
  list = [],
  result = null,
  focusPhone = "",
  generation = 0,
  busy = false,
  stream,
  ctx,
  processor,
  chunks,
  seconds = 0,
  playing,
  raf,
  timer,
  filter = "",
  page = 0;
const titles = ["Practice", "Lessons", "Review", "Progress", "Talk"],
  symbols = [
    "audio-lines",
    "book-open",
    "layers",
    "chart-no-axes-column",
    "headphones",
  ];
const icon = (n) => '<i data-lucide="' + n + '"></i>',
  esc = (v) =>
    String(v)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const btn = (a, t, c = "", label = "") =>
  '<button type="button" data-action="' +
  a +
  '" class="' +
  c +
  '" ' +
  (label ? 'aria-label="' + label + '" title="' + label + '"' : "") +
  ">" +
  t +
  "</button>";
const pad = (n) => String(n).padStart(2, "0"),
  word = () => (inScene() ? scenes[sceneId].lines[sceneLine()] : list[index]),
  url = (a, t = word()) => "/" + a + "?text=" + encodeURIComponent(t);
const api = localApi;
function notice(msg) {
  clearTimeout(timer);
  $("#toast").textContent = msg;
  $("#toast").hidden = false;
  timer = setTimeout(() => ($("#toast").hidden = true), 5200);
}
window.onunhandledrejection = (e) => notice(e.reason.message);
async function sync() {
  ({ stats, history: historyRows, prefs } = await api("/state"));
  prefs.saved ??= [];
}
function save(v) {
  Object.assign(prefs, v);
  return api("/prefs", JSON.stringify(v));
}
const attempts = (t) => historyRows.filter((r) => r[2] === t),
  best = (t) => Math.max(localBest(t), remote[courseKeys.get(t)] ?? -1),
  done = (l) => l.items.filter((t) => best(t) >= 0).length;
const weak = () =>
  [...new Set(historyRows.map((r) => r[2]))]
    .filter((t) => attempts(t)[0][3] < 85)
    .sort((a, b) => attempts(a)[0][3] - attempts(b)[0][3]);
function streak() {
  const days = new Set(
      historyRows.map((r) => new Date(r[1] * 1000).toDateString()),
    ),
    d = new Date();
  let n = 0;
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
function header() {
  $("header").innerHTML =
    '<div class="bar"><strong class="logo"><b>' +
    icon("audio-lines") +
    "</b>Cadence</strong><nav>" +
    [0, 1, 4, 2, 3]
      .map((i) =>
        btn(
          "tab:" + i,
          icon(symbols[i]) + titles[i],
          tab === i ? "active" : "",
        ),
      )
      .join("") +
    '</nav><div class="user"><span title="Consecutive practice days">' +
    icon("flame") +
    streak() +
    " day" +
    (streak() === 1 ? "" : "s") +
    "</span>" +
    btn(
      "profiles",
      esc(profile[0].toUpperCase()),
      "avatar",
      "Profiles and sync",
    ) +
    "</div></div>";
}
function stop() {
  replayTicket++;
  const whole = $('[data-action="whole"].playing');
  if (whole) {
    if ($(".followAlong")) $(".followAlong").hidden = true;
    whole.innerHTML =
      icon("play") + "Play conversation · " + scenes[sceneId].duration + " sec";
    document
      .querySelectorAll(".transcript .now")
      .forEach((e) => e.classList.remove("now"));
    icons();
  }
  if (replaySource) {
    replaySource.onended = null;
    try {
      replaySource.stop();
    } catch {}
    replaySource = null;
  }
  clearTimeout(echoTimer);
  const echo = document.querySelector('[data-action="echo"]');
  if (echo) echo.textContent = "Echo";
  if (lessonAudio) {
    lessonAudio.onloadedmetadata =
      lessonAudio.onpause =
      lessonAudio.onplay =
      lessonAudio.ontimeupdate =
      lessonAudio.onended =
        null;
    lessonAudio.pause();
    lessonAudio = null;
  }
  window.speechSynthesis?.cancel();
  if (source) {
    try {
      source.stop();
    } catch {}
    source = null;
  }
  if (playing) {
    playing.pause();
    playing = null;
  }
  cancelAnimationFrame(raf);
  document.querySelectorAll(".playing").forEach((el) => {
    el.classList.remove("playing");
    el.removeAttribute("aria-pressed");
  });
}
function render() {
  const pack = $("#install");
  if (pack) {
    document.querySelector("header").after(pack);
    pack.className = "ready";
    pack.hidden = tab !== 0 && !inScene() && !task && !hasModel;
  }

  stop();
  generation++;
  header();
  document.querySelector("nav .active")?.setAttribute("aria-current", "page");
  if (tab === 0) practice();
  if (tab === 1) lessons();
  if (tab === 2) review();
  if (tab === 3) progress();
  if (tab === 4) showDialogue();
  icons();
}
function start(l, i = 0, items) {
  lesson = l;
  list = l >= 0 ? course[l].items : items;
  index = i;
  tab = 0;
  result = null;
  focusPhone = "";
  save({ position: [lesson, index, list] });
  render();
  scrollTo(0, 0);
}
function diagram(k) {
  const r = k === "R" || k === "ER";
  const high = "IY IH Y UW UH G NG K".split(" ").includes(k);
  const front = ["TH", "DH", "L", "N", "D", "T", "S", "Z"].includes(k);
  const tongue = r
    ? "M159 144 Q160 109 137 97 C124 89 114 99 104 96 Q92 92 94 102 C100 122 131 111 134 144"
    : front
      ? "M159 144 Q159 107 125 105 Q96 106 75 91 Q65 90 72 102 Q83 117 117 119 L134 144"
      : high
        ? "M159 144 Q158 87 134 86 Q108 84 94 105 L79 110 Q84 121 116 122 L134 144"
        : "M159 144 Q152 106 127 110 Q92 114 81 108 Q73 116 103 123 Q127 128 134 144";
  return `<svg class="art" viewBox="0 0 250 168" aria-label="Simplified side view of the tongue" role="img">
 <defs><clipPath id="disc"><circle cx="125" cy="84" r="80"/></clipPath><linearGradient id="skin" x2="1" y2="1"><stop stop-color="#fff5e9"/><stop offset="1" stop-color="#f8c5ac"/></linearGradient><linearGradient id="t" x2="0" y2="1"><stop stop-color="#ff9881"/><stop offset="1" stop-color="#ed5d62"/></linearGradient></defs>
 <circle cx="125" cy="84" r="80" fill="#e1dcff"/><g clip-path="url(#disc)" stroke="#593d61" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
 <path fill="url(#skin)" d="M75 -10 Q71 14 75 27 Q76 33 53 53 Q45 62 63 63 Q71 64 66 76 L59 83 Q55 91 70 91 L71 99 Q54 99 64 108 Q69 112 67 119 Q62 138 87 139 Q109 136 111 146 L113 176 H196 L182 95 Q222 -3 140 -9Z"/>
 <path fill="#f3a79a" stroke="none" d="M75 58 Q103 32 139 45 Q160 52 162 89 Q136 62 115 64 Q95 64 75 58"/>
 <path d="M63 87 Q80 91 84 79 Q107 64 137 78 Q159 85 161 107 L168 170 H138 L127 130 Q107 119 89 120 Q76 118 72 106 L63 103Z" fill="#612f4c"/>
 <path d="M74 85 L74 96 Q83 98 83 92 L86 79Z M75 104 L75 112 L85 117 L83 104Z" fill="white"/>
 <path fill="#ef887a" d="M65 76 Q78 78 74 90 Q52 93 65 76 M74 100 Q51 97 66 110 L76 110Z"/>
 <path fill="url(#t)" d="${tongue} L141 170 H161Z"/>
 <path fill="none" d="M57 62 Q64 57 68 60 M81 32 Q88 37 96 31"/>
 </g>${r ? '<path d="M110 101 Q136 92 148 110" fill="none" stroke="#fff4e8" stroke-width="3" stroke-linecap="round"/><path d="M105 81 Q118 75 132 82 M126 76 L133 82 L124 84" stroke="white" fill="none" stroke-width="2"/>' : ""}
 <g fill="#8165da"><path d="M39 39l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM208 109l2 9 9 2-9 2-2 9-2-9-9-2 9-2z"/><circle cx="217" cy="57" r="3"/><circle cx="38" cy="111" r="2"/></g></svg>`;
}
function coach(k) {
  return teacher(k);
}
function practice() {
  const l = course[lesson],
    saved = prefs.saved.includes(word()),
    id = focusPhone || l?.id || "R";
  if ($("#install")) document.querySelector("header").after($("#install"));
  main.innerHTML = `<div class="heading"><div><h1>${l?.title || "My practice set"}</h1><div class="lesson-meta">${l ? "Lesson " + (lesson + 1) + " of " + course.length : "Personal practice"} · American English</div></div>${btn("custom", icon("plus") + 'Custom<span class="wide"> practice</span>', "outline")}</div>
 ${l ? lessonPath(l) : ""}
 <div class="grid"><section class="card studio">
 <div class="line"><span class="tag">${icon("headphones")}${word().includes(" ") ? (/[.?!]$/.test(word()) ? "Sentence" : "Phrase") : "Word"} practice</span>${btn("bookmark", icon("bookmark"), "bare " + (saved ? "saved" : ""), saved ? "Remove from saved" : "Save to review")}</div>
 <div class="target"><div class="prompt ${word().length > 20 ? "sentence" : word().length > 9 ? "phrase" : ""}">${highlight(word(), l?.id)}</div><div id="ipa"></div></div>
 <div class="playrow">${btn("listen", icon("volume-2") + "Listen", "pill")}${btn("slow", icon("turtle") + "Slow", "pill")}${Object.hasOwn(bank, word()) ? btn("echo", "Echo", "pill", "Listen, repeat in the gap, then hear it again") : ""}</div>
 ${modelRow()}
 ${l && !result ? '<p class="repeatCue">' + (index === 0 ? "Compare the two examples. Tap Echo and say “" + esc(word()) + "” in the pause." : index < 3 ? "Listen once. Look away and repeat the word from memory." : index === 3 ? "Say the two words together, without a pause." : "Listen for the rhythm. Repeat the sentence in one breath.") + "</p>" : ""}
 <div id="visual"><canvas aria-label="Audio waveform"></canvas></div>
 <div id="feedback" aria-live="polite"></div><div id="controls" aria-live="polite"></div>
 <div class="foot">${btn("prev", icon("chevron-left") + "Previous", "bare " + (index ? "" : "dim"))}<span>${index + 1} of ${list.length}</span>${btn("next", (index === list.length - 1 ? "Finish" : "Next") + icon("chevron-right"), "bare violet")}</div>
 </section><aside class="card" id="coach">${coach(id)}</aside></div>
 <section class="queue"><div class="line"><h2>In this ${l ? "lesson" : "set"}</h2><span>${list.filter((t) => best(t) >= 0).length} / ${list.length} practiced</span></div>
 <div class="steps">${list.map((t, i) => btn("step:" + i, "<b>" + (best(t) >= 0 ? icon("check") : pad(i + 1)) + "</b><span>" + esc(t) + "</span>", i === index ? "selected" : "")).join("")}</div></section>`;
  document.querySelector('[data-action="prev"]').disabled = !index;
  controls();
  loadPrompt(generation);
  if (result) feedback();
}
function highlight(w, k) {
  if (!k || w.includes(" ")) return esc(w);
  const written = {
    R: "rr|r",
    TH: "th",
    DH: "th",
    SH: "sh",
    CH: "ch",
    JH: "j|ge",
    NG: "ng",
    IH: "i",
    IY: "ea|ee",
    AE: "a",
    EH: "e",
    AH: "u",
    AA: "o",
    UH: "oo|u",
    UW: "oo|ue",
    ER: "ir|or",
    EY: "ay|ai|a",
    AY: "i|y",
    OW: "oa|o",
    AW: "ow|ou",
    OY: "oy|oi",
    HH: "h",
    AO: "aw|a",
    ZH: "s",
    Z: "z|s",
  };
  return esc(w).replace(new RegExp(written[k] || k, "i"), "<em>$&</em>");
}
let wave = [];
async function loadPrompt(g) {
  const words = await api(url("lookup"));
  if (g !== generation) return;
  $("#ipa").innerHTML =
    "/" +
    words
      .map(([w, s]) =>
        s
          .map((phone) =>
            !inScene() && phone.replace(/[012]/g, "") === course[lesson]?.id
              ? "<strong style='color:var(--purple)'>" +
                sound(phone) +
                "</strong>"
              : sound(phone),
          )
          .join(""),
      )
      .join(" ") +
    "/";
  if (!inScene() && lesson < 0 && !result) {
    $("#coach").innerHTML = coach(words[0][1][0].replace(/[012]/g, ""));
    icons();
  }
  if (g === generation && !stream) {
    wave = [];
    const c = $("canvas");
    c.style.display = "none";
  }
}
function bins(a) {
  return Array.from({ length: 97 }, (_, i) =>
    Math.sqrt(
      a
        .subarray((i * a.length) / 97, ((i + 1) * a.length) / 97)
        .reduce((s, v) => s + v * v, 0) / Math.max(1, a.length / 97),
    ),
  );
}
function draw(p = 0) {
  const c = $("canvas");
  if (!c) return;
  c.width = 970;
  c.height = 124;
  const b = c.getContext("2d"),
    m = Math.max(...wave, 0.0001);
  wave.forEach((v, i) => {
    const h = 7 + 106 * Math.pow(v / m, 0.68);
    b.fillStyle = stream ? "#ef7155" : i / 97 < p ? "#6246eb" : "#b4a1f7";
    b.beginPath();
    b.roundRect(i * 10 + 2, 62 - h / 2, 6, h, 3);
    b.fill();
  });
}
const play = playback;
function stage(message, allowCancel = true) {
  const label = $("#analysisStage");
  if (label) label.textContent = message;
  const button = $('[data-action="cancelAnalysis"]');
  if (button) button.hidden = !allowCancel;
}
function controls() {
  const bar = $("#install");
  if (!hasModel && !stream && !busy && !result) {
    $("#controls").replaceChildren(bar);
    bar.className = "primary";
    bar.hidden = false;
    const hint = document.createElement("small");
    hint.textContent = task
      ? "Keep Cadence open until setup finishes."
      : "One-time download. Works offline after installation.";
    $("#controls").append(hint);
    return;
  }
  if (bar) {
    document.querySelector("header").after(bar);
    bar.className = "ready";
  }

  $("#controls").innerHTML = busy
    ? '<p id="analysisStage" role="status">' +
      (enrolling ? "Building Voice Profile…" : "Preparing recording…") +
      "</p>" +
      btn("cancelAnalysis", "Stop analysis", "bare")
    : stream
      ? btn(
          "record",
          icon("square") + 'Stop <span id="time">0:00</span>',
          "primary red",
        )
      : btn(
          "record",
          icon("mic") +
            (result ? "Try again" : hasModel ? "Record" : "Set up recording"),
          "primary",
        ) +
        (result
          ? btn(
              "mine",
              icon("play") + (result.original ? "Cleaned" : "My voice"),
              "outline",
            ) + (result.original ? btn("raw", "Original", "bare") : "")
          : "<small>Hold to record or tap to start and stop</small>");
  if (!busy && !stream && result?.retryAudio)
    $("#controls").insertAdjacentHTML(
      "beforeend",
      btn("retryTake", "Retry this recording", "outline"),
    );
  if (!busy && !stream)
    $("#controls").insertAdjacentHTML(
      "beforeend",
      btn(
        "micSettings",
        icon("settings-2") +
          rooms[micMode] +
          (activePrint() ? " · Voice Profile on" : " · Microphone"),
        "bare micSetting",
        "Microphone settings",
      ),
    );
  if (stream)
    $("#controls").insertAdjacentHTML(
      "beforeend",
      '<small id="meter">Waiting for audio…</small>',
    );
  if (stream && enrolling) {
    $("#controls").insertAdjacentHTML(
      "afterbegin",
      '<p class="reading">' + reading + "</p>",
    );
    $("#controls").scrollIntoView({ block: "center" });
  }
  icons();
}
const rooms = { studio: "Studio", everyday: "Everyday", crowded: "Crowded" };
const voiceKey = () =>
  "cadence.speaker.v1." +
  (account ? "uid:" + account.uid : encodeURIComponent(profile));
let micMode = Object.hasOwn(rooms, localStorage.cadenceRoom)
    ? localStorage.cadenceRoom
    : localStorage.cadenceRoom === "quiet"
      ? "studio"
      : "everyday",
  micChoice = localStorage.cadenceMic || "",
  enrolling = false;
const voicePrint = () => JSON.parse(localStorage.getItem(voiceKey()) || "null");
const activePrint = () =>
  localStorage.getItem(voiceKey() + ".off") ? null : voicePrint();
const reading =
  "Every morning, I walk down the street to a small coffee shop near the river. Today, the sky was clear and a cool breeze came through the trees. I ordered a cup of tea, found a quiet table by the window, and called my friend to plan our weekend trip.";
function preprocess(front) {
  return analyze({ front });
}
async function micSettings() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const mics = devices.filter(
    (d) => d.kind === "audioinput" && d.deviceId && d.deviceId !== "default",
  );
  popup(
    '<h2>Microphone</h2><label>Input<select id="mic"><option value="">System default</option></select></label><label>Surroundings<select id="room"><option value="studio">Studio · quiet spaces</option><option value="everyday">Everyday · light noise</option><option value="crowded">Crowded · traffic and chatter</option></select></label><p id="roomInfo"></p>' +
      btn("saveMic", "Save settings", "primary") +
      '<section class="voiceSetup"><h3>Voice Profile</h3><p>Checks longer speech against your voice. Short words may be too brief. Overlapping voices can still get through.</p>' +
      (voicePrint()
        ? btn(
            "toggleVoice",
            activePrint() ? "Turn off" : "Turn on",
            "outline",
          ) + btn("eraseVoice", "Delete profile", "bare")
        : "") +
      "<p>Read aloud for 25 seconds in a quiet room. Only a voice signature is saved in this browser for this profile. It stays off sync. Anyone using this profile can access it.</p>" +
      btn(
        "enroll",
        voicePrint() ? "Record a new profile" : "Create Voice Profile",
        "outline",
      ) +
      "</section>",
  );
  const explain = () =>
    ($("#roomInfo").textContent = {
      studio: "No added denoising. Preserves soft consonants.",
      everyday: "Adaptive noise reduction with a lighter touch for scoring.",
      crowded:
        "Stronger replay cleanup. With Voice Profile, filters distinct turns from other speakers.",
    }[$("#room").value]);
  $("#room").onchange = explain;
  mics.forEach((v, i) =>
    $("#mic").add(new Option(v.label || "Input " + (i + 1), v.deviceId)),
  );
  $("#mic").value = mics.some((m) => m.deviceId === micChoice) ? micChoice : "";
  $("#room").value = micMode;
  explain();
}
async function resample(a, rate) {
  if (!a.length) throw Error("Wait for the microphone before speaking.");
  if (rate === 16000) return a;
  const offline = new OfflineAudioContext(
    1,
    Math.ceil((a.length * 16000) / rate),
    16000,
  );
  const buffer = offline.createBuffer(1, a.length, rate);
  buffer.copyToChannel(a, 0);
  const node = offline.createBufferSource();
  node.buffer = buffer;
  node.connect(offline.destination);
  node.start();
  let timer;
  try {
    return (
      await Promise.race([
        offline.startRendering(),
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(Error("Audio conversion stalled")),
            4000,
          );
        }),
      ])
    )
      .getChannelData(0)
      .slice();
  } catch {
    // Windowed sinc fallback when the browser's offline renderer is suspended.
    const out = new Float32Array(Math.ceil((a.length * 16000) / rate)),
      cut = Math.min(1, 15000 / rate);
    for (let i = 0; i < out.length; i++) {
      const t = (i * rate) / 16000;
      let sum = 0,
        total = 0;
      for (
        let j = Math.max(0, Math.ceil(t - 24));
        j <= Math.min(a.length - 1, t + 24);
        j++
      ) {
        const d = t - j,
          v = Math.PI * d * cut,
          w =
            (v ? Math.sin(v) / v : 1) *
            (0.5 + 0.5 * Math.cos((Math.PI * d) / 24));
        total += w;
        sum += a[j] * w;
      }
      out[i] = sum / total;
    }
    return out;
  } finally {
    clearTimeout(timer);
  }
}
let captureSource,
  firstFrameTimer,
  press,
  opening = false,
  ending = false,
  pendingStop = false;
let replayContext,
  replaySource,
  replayTicket = 0;
document.addEventListener("pointerdown", (e) => {
  if (
    !e.isPrimary ||
    e.button !== 0 ||
    !e.target.closest('[data-action="record"]') ||
    busy ||
    press ||
    !hasModel
  )
    return;
  e.preventDefault();
  document.documentElement.setPointerCapture(e.pointerId);
  press = { id: e.pointerId, start: e.timeStamp, starting: !stream };
  record();
});
function releaseMic(e) {
  if (!press || press.id !== e.pointerId) return;
  const held = press;
  press = null;
  if (
    !held.starting ||
    (e.type === "pointerup" && e.timeStamp - held.start < 320)
  )
    return;
  if (opening || (stream && !chunks.length)) pendingStop = true;
  else if (stream && !busy) record();
  if (pendingStop && stream && !opening) {
    pendingStop = false;
    cleanup();
    enrolling = false;
    controls();
    notice(
      "No audio arrived before release. Tap Record and wait for Speak now.",
    );
  }
}
document.addEventListener("pointerup", releaseMic);
document.addEventListener("pointercancel", releaseMic);
document.addEventListener("lostpointercapture", releaseMic);
async function scoreTake(audio, rate) {
  let samples, processed;
  result = null;
  busy = true;
  controls();
  try {
    if (audio.length < rate * 0.12)
      throw Error("Wait for Speak now before speaking.");
    samples = await resample(
      audio.slice(0, rate * (enrolling ? 25 : 15)),
      rate,
    );
    processed = await preprocess({
      x: samples,
      mode: micMode,
      enroll: enrolling,
      signature: enrolling ? null : activePrint(),
    });
    if (enrolling) {
      localStorage.setItem(voiceKey(), JSON.stringify(processed.signature));
      localStorage.removeItem(voiceKey() + ".off");
      notice("Voice Profile saved on this device.");
      return;
    }
    stage("Recognizing speech…");
    result = await api(
      url("assess") + "&front=" + (processed.filtered ? "filtered" : "raw"),
      processed.input,
    );
    result = {
      ...result,
      temporary: processed.replay,
      original: processed.filtered ? samples : null,
      quality: [result.quality, processed.check].filter(Boolean).join(" · "),
    };
    stage("Updating progress…", false);
    await sync();
    focusPhone = "";
  } catch (error) {
    if (samples && !result && !enrolling)
      result = {
        unclear: true,
        detail: [],
        temporary: processed?.replay || samples,
        original: processed?.filtered ? samples : null,
        retryAudio: samples,
        reason: error.message,
      };
    notice(error.message);
  } finally {
    enrolling = false;
    busy = false;
    render();
    if (
      result &&
      $("#feedback")?.getBoundingClientRect().bottom > innerHeight - 30
    )
      $("#feedback").scrollIntoView({ block: "start" });
  }
}
async function record() {
  if (!hasModel) {
    await installPack();
    return;
  }
  if (busy) return;
  stop();
  if (stream) {
    busy = ending = true;
    $("#meter").textContent = "Finishing…";
    // Collect input still in transit from the device and flush the last partial block.
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (processor.port)
      await new Promise((resolve) => {
        const timeout = setTimeout(resolve, 150);
        processor.port.addEventListener("message", function flushed(e) {
          if (e.data !== null) return;
          clearTimeout(timeout);
          resolve();
        });
        processor.port.postMessage("flush");
      });
    ending = false;
    const rate = ctx.sampleRate;
    const audio = new Float32Array(chunks.reduce((n, a) => n + a.length, 0));
    let offset = 0;
    for (const a of chunks) {
      audio.set(a, offset);
      offset += a.length;
    }
    chunks = [];
    cleanup();
    controls();
    return scoreTake(audio, rate);
  }
  busy = opening = true;
  pendingStop = false;
  $("#controls").innerHTML = "<p>Opening microphone…</p>";
  try {
    ctx = new AudioContext();
    const recordingContext = ctx;
    const ready = Promise.all([
      ctx.resume(),
      ctx.audioWorklet.addModule("./capture.js"),
    ]);
    let failed = false;
    const request = navigator.mediaDevices
      .getUserMedia({
        audio: {
          channelCount: { ideal: 1 },
          autoGainControl: { ideal: false },
          echoCancellation: { ideal: false },
          noiseSuppression: { ideal: !enrolling && micMode === "crowded" },
          ...(micChoice ? { deviceId: { exact: micChoice } } : {}),
        },
      })
      .then((mic) => {
        if (failed || recordingContext !== ctx)
          mic.getTracks().forEach((t) => t.stop());
        else stream = mic;
      });
    try {
      await Promise.all([ready, request]);
      if (recordingContext !== ctx) return;
    } catch (error) {
      failed = true;
      throw error;
    }
    chunks = [];
    $("canvas").style.display = "block";
    processor = new AudioWorkletNode(ctx, "capture");
    captureSource = ctx.createMediaStreamSource(stream);
    captureSource.connect(processor);
    processor.connect(ctx.destination);
    const original = processor;
    const openedMic = stream;
    stream.getAudioTracks()[0].onended = () => {
      if (stream === openedMic && !ending) {
        press = null;
        if (chunks.length && !busy) record();
        else {
          cleanup();
          enrolling = false;
          controls();
          notice("The mic disconnected. Choose another input.");
        }
      }
    };
    const receive = (a) => {
      if (!stream) return;
      if (!a?.length) return;
      chunks.push(a);
      if (ending) return;
      if (chunks.length === 1)
        $("#meter").textContent = "Speak now · release or tap Stop";
      seconds = (chunks.length * 1024) / ctx.sampleRate;
      if (chunks.length % 6 === 0) {
        const level = Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
        $("#meter").textContent =
          level > 0.48
            ? "Too loud · move back"
            : level > 0.008
              ? "Speak now · release or tap Stop"
              : "Speak now · keep the mic close";
      }
      wave = [...wave.slice(4), ...bins(a).filter((_, i) => i % 25 === 0)];
      draw();
      $("#time").textContent = "0:" + pad(Math.floor(seconds));
      if (enrolling)
        $("#meter").textContent =
          "Read aloud · " +
          Math.ceil(Math.max(0, 25 - seconds)) +
          " seconds left";
      if (seconds >= (enrolling ? 25 : 15)) record();
    };
    original.port.onmessage = (e) => {
      if (processor === original) receive(e.data);
    };
    // Some browsers start a live stream but never deliver worklet frames.
    // Reconnect that same source without another permission prompt.
    function fallback() {
      if (processor !== original || ending || chunks.length) return;
      try {
        const bridge = ctx.createScriptProcessor(1024, 1, 1);
        captureSource.disconnect();
        original.disconnect();
        processor = bridge;
        bridge.onaudioprocess = (e) => {
          if (processor === bridge)
            receive(e.inputBuffer.getChannelData(0).slice());
        };
        captureSource.connect(bridge);
        bridge.connect(ctx.destination);
      } catch {
        noInput();
        return;
      }
      clearTimeout(firstFrameTimer);
      firstFrameTimer = setTimeout(noInput, 3500);
    }
    function noInput() {
      if (!stream || chunks.length || ending) return;
      enrolling = false;
      cleanup();
      controls();
      notice(
        "The selected mic sent no audio. Choose another input under Microphone.",
      );
    }
    original.onprocessorerror = fallback;
    firstFrameTimer = setTimeout(fallback, 850);
    seconds = 0;
    wave = Array(97).fill(0);
  } catch (e) {
    enrolling = false;
    cleanup();
    if (
      e.name === "OverconstrainedError" ||
      (micChoice && e.name === "NotFoundError")
    ) {
      micChoice = "";
      localStorage.removeItem("cadenceMic");
      notice("Microphone disconnected. Try again with the system default.");
      return;
    }
    notice(
      e.name === "NotAllowedError"
        ? "Allow microphone access in your browser and system settings."
        : "Microphone could not start (" +
            e.name +
            "). Check the selected input and try again.",
    );
  } finally {
    opening = busy = false;
    controls();
    if (stream && pendingStop) {
      pendingStop = false;
      cleanup();
      enrolling = false;
      controls();
      notice(
        "The mic was still opening. Tap Record, wait for Speak now, then tap Stop.",
      );
    }
  }
}
function cleanup() {
  clearTimeout(firstFrameTimer);
  captureSource?.disconnect();
  captureSource = null;
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  processor?.disconnect();
  processor = null;
  ctx?.close();
  ctx = null;
}
function feedback() {
  if (result.unclear) {
    const stable = result.detail
      .filter(
        (a) =>
          a.phone &&
          a.phone === a.heard &&
          !a.uncertain &&
          a.confidence >= 0.45,
      )
      .map((a) => "/" + sound(a.phone) + "/");
    if (result.ending) {
      $("#feedback").innerHTML =
        '<div class="retryCue"><b>Final sound unclear · No score saved</b><p>' +
        esc("Matched " + stable.join(" ") + ". ") +
        (word().toLowerCase() === "code"
          ? "“Code” sounded close to “coat”. "
          : "") +
        "The model heard /t/, but a final /d/ can sound similar. Try linking the /d/ to the next vowel, then repeat the word alone.</p>" +
        btn("linking", "Practice “" + esc(word()) + " again”", "outline") +
        "</div>";
      return;
    }
    const msg =
      result.reason ||
      (stable.length
        ? "I could verify " + stable.join(" ") + ", but not the whole prompt."
        : "I couldn’t separate the sounds reliably.");
    $("#feedback").innerHTML =
      '<div class="retryCue"><b>Unclear take · No score saved</b><p>' +
      esc(msg) +
      (result.retryAudio
        ? "</p>Replay your take or retry it without recording again.</div>"
        : "</p>Play back your voice. Pause briefly before speaking and keep the microphone close.</div>");
    return;
  }
  const d = result.detail;
  let endIndex = 0,
    segments = [];
  for (const [w, seq] of result.words) {
    const begin = endIndex;
    endIndex += seq.length;
    const phones = d.filter((a) => a.index >= begin && a.index < endIndex);
    const bad = phones.find((a) => !a.uncertain && a.phone !== a.heard);
    const unsure = phones.find((a) => a.uncertain);
    segments.push(
      btn(
        "phone:" + d.indexOf(bad || unsure || phones[0]),
        esc(w),
        bad ? "warn" : unsure ? "unrated" : "good",
      ),
    );
  }
  const focus = inScene() ? null : course[lesson]?.id;
  const item =
    d.find((a) => !a.uncertain && a.phone === focus && a.heard !== focus) ||
    d.find((a) => !a.uncertain && a.phone && a.phone !== a.heard) ||
    d.find((a) => a.uncertain) ||
    d.find((a) => a.phone === focus) ||
    d.find((a) => a.phone);
  $("#feedback").innerHTML =
    '<div class="line"><strong>' +
    (result.total
      ? result.matches + " of " + result.total + " sounds confirmed"
      : result.score + "% sound match") +
    "</strong>" +
    btn("about", icon("info") + "Scoring", "bare") +
    "</div>" +
    (segments.length > 1
      ? '<div class="segments">' + segments.join("") + "</div>"
      : "") +
    '<div class="phones">' +
    d
      .map((a, i) =>
        btn(
          "phone:" + i,
          sound(a.phone) ||
            "+" + esc(a.heard.includes("<") ? "?" : sound(a.heard)),
          a.uncertain ? "unrated" : a.phone === a.heard ? "good" : "warn",
        ),
      )
      .join("") +
    '</div><div id="detail"></div>';
  if (result.quality)
    $("#feedback").insertAdjacentHTML(
      "afterbegin",
      "<small>" + esc(result.quality) + " · Estimated sound match</small>",
    );
  selectPhone(d.indexOf(item));
  if (result.total) {
    const notes = [];
    if (d.some((a) => a.guideConflict))
      notes.push("A gray sound also confused the model in a guide recording.");
    if (result.provisional)
      notes.push(
        "No score saved. Some sounds were unclear. Try again with the mic closer.",
      );
    else if (result.checked < result.total)
      notes.push(
        "Gray sounds were unclear. They’re not marked as mistakes. Progress shows the percentage confirmed.",
      );
    if (d.some((a) => a.linked))
      notes.push(
        "A consonant links two words here. One continuous sound counts once.",
      );
    if (
      focus &&
      d.some((a) => a.phone === focus) &&
      d
        .filter((a) => a.phone === focus)
        .every((a) => a.heard === focus && !a.uncertain)
    )
      notes.unshift("Matched /" + sound(focus) + "/ throughout the sentence.");
    if (notes.length)
      $("#feedback").insertAdjacentHTML(
        "beforeend",
        '<div class="retryCue">' + esc(notes.join(" ")) + "</div>",
      );
  }
  if (d.some((a) => a.secondary))
    $("#feedback").insertAdjacentHTML(
      "beforeend",
      "<small>Both passes picked up a weak /l/. Treat this match as tentative.</small>",
    );
  if (
    !item.uncertain &&
    focus &&
    item.phone === focus &&
    (!result.total || item.heard !== focus) &&
    (item.phone !== item.heard || d.every((a) => a.phone === a.heard))
  ) {
    const matched = item.phone === item.heard;
    const [target, contrast] = pairs[focus];
    const advice = matched
      ? "The model heard /" +
        sound(focus) +
        "/. Replay your voice, then try the next prompt at a natural pace."
      : "The model was unsure about /" +
        sound(focus) +
        "/. Compare “" +
        target +
        "” with “" +
        contrast +
        ".” " +
        tips[focus][0] +
        " Repeat “" +
        esc(word()) +
        "” and listen back.";
    $("#feedback").insertAdjacentHTML(
      "beforeend",
      '<div class="retryCue">' +
        advice +
        (!matched && result.words.length === 1
          ? "<small>Short words can be misheard. Compare your recording with both voices before changing the sound.</small>"
          : "") +
        "</div>",
    );
  }
  const p = result.prosody;
  if (!p) return;
  if (p.error) {
    $("#feedback").insertAdjacentHTML(
      "beforeend",
      "<p>Prosody unavailable for this recording.</p>",
    );
    return;
  }
  const points = (arr) =>
    arr
      .map(([t, h]) =>
        [6 + t * 388, 39 - Math.max(-9, Math.min(9, h)) * 4].join(","),
      )
      .join(" ");
  const plot = p.mine.length
    ? `<svg viewBox="0 0 400 78" role="img" aria-label="Relative pitch over normalized time"><path d="M0 39H400" stroke="#deddee" stroke-dasharray="4 4"/><polyline fill="none" stroke="#168877" stroke-width="2" points="${points(p.ref)}"/><polyline fill="none" stroke="#6845e2" stroke-width="2.5" points="${points(p.mine)}"/></svg><small><b style="color:#6845e2">Your pitch</b> · relative to your median</small>`
    : "";
  $("#feedback").insertAdjacentHTML(
    "beforeend",
    `<details class="prosody" ${result.words.length > 1 || result.words[0][1].filter((s) => /\d/.test(s)).length > 1 ? "open" : ""}><summary>Stress, rhythm & intonation</summary><h4>Word stress</h4>${esc(p.stress)}<h4>Rhythm</h4>${esc(p.rhythm)}<h4>Intonation</h4>${esc(p.tone)}${plot}<small>Acoustic estimates · Other speaking patterns can also sound natural.</small></details>`,
  );
}
function selectPhone(i) {
  const a = result.detail[i],
    k = a.phone || a.heard,
    heard = esc(sound(a.heard));
  document
    .querySelectorAll(".phones button")
    .forEach((el, j) => el.classList.toggle("picked", i === j));
  $("#detail").textContent = a.guideConflict
    ? "The model also misread /" +
      sound(k) +
      "/ in a guide recording. No correction suggested."
    : a.uncertain && a.phone
      ? "I couldn’t verify /" +
        sound(k) +
        "/ reliably. Listen back before changing it."
      : a.linked || a.bridge
        ? "Linked /" + sound(k) + "/ · one continuous sound across both words."
        : !a.phone
          ? "Possible extra sound /" + sound(a.heard) + "/"
          : !a.heard
            ? "No clear /" + sound(k) + "/ detected."
            : a.heard.includes("*") || a.heard.includes("<")
              ? "Unclear /" + sound(k) + "/. Try it slowly."
              : (a.uncertain || a.confidence < 0.55
                  ? "Low confidence · "
                  : "") +
                (a.phone === a.heard
                  ? "Matched /" + sound(k) + "/"
                  : "Expected /" +
                    sound(k) +
                    "/ · Possible match /" +
                    sound(a.heard) +
                    "/");
  const idx = course.findIndex((l) => l.id === k);
  if (!a.uncertain && idx >= 0 && a.phone !== a.heard && lesson !== idx)
    $("#detail").insertAdjacentHTML(
      "beforeend",
      btn(
        "lesson:" + idx,
        "Practice /" + sound(k) + "/ " + icon("arrow-right"),
        "bare violet",
      ),
    );
  if (!inScene() && !a.uncertain && tips[k]) {
    $("#coach").innerHTML = coach(k);
    icons();
  }
}
function heading(title, sub, action = "") {
  return (
    '<div class="heading"><div><h1>' +
    title +
    '</h1><div class="lesson-meta">' +
    sub +
    "</div></div>" +
    action +
    "</div>"
  );
}
function lessons() {
  const recommendation = weak()[0],
    next = course.findIndex((l) => done(l) < 6);
  main.innerHTML =
    heading(
      "Sound library",
      "American English / 39 lessons",
      btn(
        "suggest",
        icon("target") +
          (recommendation ? "Review weakest" : "Continue course"),
        "primary",
      ),
    ) +
    '<div class="extra">' +
    btn("prosody", icon("audio-lines") + "Stress & melody", "outline") +
    btn("baseline", icon("mic") + "8-prompt assessment", "outline") +
    btn("ear", icon("headphones") + "Listening challenge", "outline") +
    '</div><input id="search"  placeholder="Search lessons or practice words" aria-label="Search lessons"><div class="library"></div>';
  function show(q) {
    $(".library").innerHTML =
      course
        .map((l, i) =>
          [l.title, ...l.items, ipa[l.id]]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase())
            ? btn(
                "lesson:" + i,
                "<b>/" +
                  ipa[l.id] +
                  "/</b><div><small>LESSON " +
                  pad(i + 1) +
                  "</small><h3>" +
                  l.title +
                  "</h3><span>" +
                  done(l) +
                  " / 6 practiced · " +
                  l.items.filter((t) => best(t) >= 85).length +
                  " mastered</span></div>" +
                  icon("chevron-right"),
                "card lesson",
              )
            : "",
        )
        .join("") || "No matching lessons.";
    icons();
  }
  show("");
  $("#search").oninput = (e) => show(e.target.value);
}
const contrasts = [
  "Right Light",
  "Thin Tin",
  "Then Den",
  "Very Wary",
  "Vest West",
  "Sip Zip",
  "Ship Chip",
  "Cheap Jeep",
  "Seat Sit",
  "Bed Bad",
  "Full Fool",
  "Cap Cab",
  "Fan Van",
  "Back Bag",
  "Coat Goat",
  "Sing Sin",
  "Bet Bit",
  "Rice Rise",
];
let pair, answer;
function ear() {
  pair = contrasts[Math.floor(Math.random() * contrasts.length)].split(" ");
  answer = Math.floor(Math.random() * 2);
  popup(
    "<h2>Which word did you hear?</h2><p>Listen for the difference between the two sounds.</p>" +
      btn("hear", icon("volume-2") + "Listen", "primary") +
      '<div class="extra">' +
      pair.map((w, i) => btn("choice:" + i, w, "outline")).join("") +
      '</div><p id="verdict" aria-live="polite"></p><div id="after" hidden>' +
      btn("ear", "Next pair", "primary") +
      btn("pair", "Practice both", "outline") +
      "</div>",
  );
  $('[data-action="hear"]').click();
}
function soundStats(review) {
  const mean = (arr) =>
    Math.round((100 * arr.reduce((a, b) => a + b, 0)) / arr.length);
  const data = course
    .map((l, i) => [l, i, stats[l.id] || []])
    .filter(([l, i, r]) => r.length && (!review || mean(r.slice(0, 10)) < 85))
    .sort((a, b) => mean(a[2].slice(0, 10)) - mean(b[2].slice(0, 10)));
  if (!data.length) return "";
  return (
    '<section class="card block"><h2>' +
    (review ? "Focus sounds" : "Sound trends") +
    '</h2><p>Matches in the last 10 occurrences of each sound across up to 200 attempts. Select a sound to practice it.</p><div class="chips">' +
    data
      .slice(0, review ? 5 : 39)
      .map(([l, i, r]) => {
        const recent = r.slice(0, 10),
          previous = r.slice(10);
        return btn(
          "lesson:" + i,
          "/" +
            ipa[l.id] +
            "/ · " +
            recent.reduce((a, b) => a + b, 0) +
            " of " +
            recent.length +
            (previous.length ? " · previously " + mean(previous) + "%" : ""),
          "pill",
        );
      })
      .join("") +
    "</div></section>"
  );
}
function review() {
  main.innerHTML =
    heading(
      "Review",
      "Personal practice",
      btn("custom", icon("plus") + "Custom practice", "outline"),
    ) +
    dailyBlock() +
    soundStats(true) +
    [weak(), prefs.saved]
      .map(
        (arr, i) =>
          '<section class="card block"><div class="line"><h2>' +
          (i ? "Saved prompts" : "Needs practice") +
          "</h2>" +
          (arr.length
            ? btn(
                "set:" + i,
                "Practice all " + icon("arrow-right"),
                "bare violet",
              )
            : "") +
          "</div><p>" +
          (i
            ? "Bookmark a prompt or add your own words and phrases."
            : "Your latest sound matches below 85%, lowest first.") +
          '</p><div class="chips">' +
          arr
            .map((t, j) =>
              btn(
                "set:" + i + ":" + j,
                esc(t) +
                  (attempts(t).length ? " · " + attempts(t)[0][3] + "%" : ""),
                "pill",
              ),
            )
            .join("") +
          "</div></section>",
      )
      .join("");
}
function progress() {
  const h = historyRows,
    avg = (r) => Math.round(r.reduce((a, b) => a + b[3], 0) / r.length) + "%";
  const days = [...new Set(h.map((r) => new Date(r[1] * 1000).toDateString()))]
    .slice(0, 10)
    .reverse();
  main.innerHTML =
    heading(
      "Your progress",
      "Practice history",
      btn("about", icon("info") + "Scoring", "outline"),
    ) +
    '<div class="library">' +
    [
      [h.length, "Attempts"],
      [h.length ? avg(h) : "—", "Average sound match"],
      [course.filter((l) => done(l) === 6).length, "Lessons completed"],
    ]
      .map(
        ([n, s]) => '<div class="card block"><h1>' + n + "</h1>" + s + "</div>",
      )
      .join("") +
    '</div><div class="card block"><h2>Daily sound match</h2>' +
    (days.length
      ? '<div class="chart">' +
        days
          .map((day) => {
            const val = avg(
              h.filter((r) => new Date(r[1] * 1000).toDateString() === day),
            );
            return (
              "<div>" +
              val +
              '<b style="height:calc(' +
              val +
              ' * .65 + 2px)"></b>' +
              day.slice(4, 10) +
              "</div>"
            );
          })
          .join("") +
        "</div>"
      : "<p>Record a prompt to start your chart.</p>") +
    "</div>" +
    soundStats(false) +
    '<div class="card block"><div class="line"><h2>Recordings</h2><div>' +
    (page ? btn("page:-1", icon("chevron-left"), "bare", "Newer") : "") +
    ((page + 1) * 15 < h.length
      ? btn("page:1", icon("chevron-right"), "bare", "Older")
      : "") +
    "</div></div>" +
    h
      .slice(page * 15, page * 15 + 15)
      .map(
        ([id, date, t, s]) =>
          '<div class="row">' +
          (book[id]?.syncedOnly
            ? icon("cloud")
            : btn("audio:" + id, icon("play"), "pill", "Replay recording")) +
          "<div>" +
          (book[id]?.syncedOnly
            ? esc(t) + " · Synced"
            : btn("past:" + id, esc(t), "bare")) +
          "<small>" +
          new Date(date * 1000).toLocaleString() +
          "</small></div><strong>" +
          s +
          "%</strong>" +
          btn("delete:" + id, icon("trash-2"), "bare", "Delete attempt") +
          "</div>",
      )
      .join("") +
    "</div>";
}
modal.onclose = () => stop();
function popup(html) {
  modal.innerHTML = btn("close", icon("x"), "bare close", "Close") + html;
  modal.showModal();
  icons();
}
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const [a, b, c] = el.dataset.action.split(":"),
    n = Number(b);
  if (a === "record" && e.detail > 0 && (stream || busy)) return;
  if (a === "cancelAnalysis") {
    cancelAnalysis?.();
    return;
  }
  if (!busy && !stream && a === "retryTake" && result?.retryAudio) {
    stop();
    return scoreTake(result.retryAudio, 16000);
  }
  if (busy || (stream && a !== "record")) {
    notice(stream ? "Stop recording first." : "Please wait…");
    return;
  }
  if (dialogueAction(a, n, el)) return;
  if (a === "profiles") return profiles();
  if (a === "install") return hasModel ? profiles() : installPack();
  if (lessonAction(a, b, c, el)) return;
  if (a === "micSettings") return micSettings();
  if (a === "eraseVoice" || a === "toggleVoice") {
    if (a === "eraseVoice") {
      if (!confirm("Delete the voice signature for this local profile?"))
        return;
      localStorage.removeItem(voiceKey());
      localStorage.removeItem(voiceKey() + ".off");
    } else if (activePrint()) localStorage.setItem(voiceKey() + ".off", "1");
    else localStorage.removeItem(voiceKey() + ".off");
    controls();
    return micSettings();
  }
  if (a === "saveMic" || a === "enroll") {
    localStorage.cadenceRoom = micMode = $("#room").value;
    localStorage.cadenceMic = micChoice = $("#mic").value;
    modal.close();
    if (a === "enroll") {
      enrolling = true;
      return record();
    }
    controls();
    return;
  }
  if (a === "record") return record();
  if (a === "listen" || a === "slow")
    return play(url("voice"), a === "slow" ? 0.72 : 1, el);
  if ((a === "mine" || a === "raw") && result?.temporary) {
    const same = el.classList.contains("playing");
    stop();
    if (same) return;
    const samples = a === "raw" ? result.original : result.temporary,
      ticket = replayTicket;
    el.classList.add("playing");
    try {
      if (!replayContext || replayContext.state === "closed")
        replayContext = new AudioContext();
      await replayContext.resume();
      if (ticket !== replayTicket) return;
      const buf = replayContext.createBuffer(1, samples.length, 16000);
      const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0.001);
      const gain = Math.min(10, 0.9 / peak);
      buf.copyToChannel(
        samples.map((x) => x * gain),
        0,
      );
      const node = (replaySource = replayContext.createBufferSource());
      node.buffer = buf;
      node.connect(replayContext.destination);
      node.onended = () => {
        if (ticket === replayTicket) {
          replaySource = null;
          el.classList.remove("playing");
        }
      };
      node.start();
      el.setAttribute("aria-pressed", "true");
      const finish = node.onended;
      node.onended = () => {
        el.removeAttribute("aria-pressed");
        finish();
      };
    } catch (error) {
      if (ticket === replayTicket) {
        el.classList.remove("playing");
        notice("Playback failed. Check your audio output.");
      }
    }
    return;
  }
  if (a === "mine" || a === "audio")
    return play("/audio?id=" + (n || result.id), 1, el);
  if (a === "phone") return selectPhone(n);
  if (a === "bookmark") {
    await save({
      saved: prefs.saved.includes(word())
        ? prefs.saved.filter((t) => t !== word())
        : [word(), ...prefs.saved],
    });
    render();
    return;
  }
  stop();
  if (a === "close") return modal.close();
  if (a === "prosody")
    return start(-1, 0, [
      "Tomorrow",
      "Banana",
      "Computer",
      "Important",
      "Information",
      "We leave tomorrow.",
      "Are you ready?",
      "I need a little more time.",
      "Can you call me in the morning?",
    ]);
  if (a === "baseline")
    return start(-1, 0, [
      "Red light",
      "Think about this.",
      "We have five minutes.",
      "Please sit in this seat.",
      "She chose a small bag.",
      "The boy drove home early.",
      "My new book is on the desk.",
      "I enjoy singing with friends.",
    ]);
  if (a === "ear") return ear();
  if (a === "hear") return play(url("voice", pair[answer]), 1, el);
  if (a === "choice") {
    $("#verdict").textContent =
      (n === answer ? "Correct! " : "Listen again. ") +
      "The word was “" +
      pair[answer] +
      ".”";
    modal
      .querySelectorAll('[data-action^="choice"]')
      .forEach((x) => (x.disabled = true));
    $("#after").hidden = false;
    return;
  }
  if (a === "pair") {
    modal.close();
    return start(-1, 0, pair);
  }
  if (a === "tab") {
    if (n === 4 && tab !== 4) {
      savedPractice = result;
      result = null;
    }
    if (tab === 4 && n !== 4) {
      result = savedPractice;
      savedPractice = null;
    }
    if (n === 4 || tab === 4) scenePage = "library";
    tab = n;
    page = 0;
    scrollTo(0, 0);
    render();
    return;
  }
  if (a === "step") return start(lesson, n, list);
  if (a === "prev" && index) return start(lesson, index - 1, list);
  if (a === "next") {
    if (index < list.length - 1) return start(lesson, index + 1, list);
    const pending = list.findIndex((t) => best(t) < 0);
    return popup(
      "<h2>Practice summary</h2><p>" +
        list.filter((t) => best(t) >= 0).length +
        " of " +
        list.length +
        " practiced · " +
        list.filter((t) => best(t) >= 85).length +
        " mastered</p>" +
        (pending >= 0
          ? btn("resume:" + pending, "Practice skipped prompts", "primary")
          : lesson >= 0 && lesson < course.length - 1
            ? btn("advance", "Next lesson", "primary")
            : btn("library", "View lessons", "primary")) +
        btn("resume:0", "Repeat set", "outline") +
        (lesson >= 0
          ? btn(
              course[lesson].id in sceneForSound ? "preview:" + sceneForSound[course[lesson].id] : "tab:4",
              "Practice in a conversation",
              "bare violet",
            )
          : ""),
    );
  }
  if (["advance", "resume", "library"].includes(a)) {
    modal.close();
    if (a === "advance") return start(lesson + 1);
    if (a === "resume") return start(lesson, n, list);
    tab = 1;
    render();
  }
  if (a === "lesson")
    return start(
      n,
      Math.max(
        0,
        course[n].items.findIndex((t) => best(t) < 0),
      ),
    );
  if (a === "set") return start(-1, Number(c) || 0, n ? prefs.saved : weak());
  if (a === "suggest") {
    if (weak().length) return start(-1, 0, weak());
    let l = Math.max(
      0,
      course.findIndex((l) => done(l) < 6),
    );
    return start(
      l,
      Math.max(
        0,
        course[l].items.findIndex((t) => best(t) < 0),
      ),
    );
  }
  if (a === "past") {
    const t = historyRows.find((r) => r[0] === n)[2],
      v = await api("/result?id=" + n);
    start(-1, 0, [t]);
    result = { id: n, ...v };
    feedback();
    icons();
  }
  if (a === "page") {
    page += n;
    render();
  }
  if (a === "delete")
    popup(
      "<h2>Delete this attempt?</h2><p>This removes the attempt from this profile and its synced history.</p>" +
        btn("confirm:" + n, "Delete recording", "primary red"),
    );
  if (a === "confirm") {
    await api("/delete", String(n));
    modal.close();
    await sync();
    if (result?.id === n) result = null;
    page = 0;
    render();
  }
  if (a === "linking" && result?.ending)
    return start(-1, 0, [word() + " again", word()]);
  if (a === "about")
    popup(
      "<h2>Local profile</h2><p>Signed-in profiles sync lesson scores and dates. Recordings, custom practice, sound details and bookmarks stay in this browser. Delete individual recordings in Progress.</p><h3>How scoring works · v7</h3><p>A speech model identifies sounds in your recording. For sentences, progress shows confirmed sounds divided by expected sounds. Linked consonants can count as one. Gray sounds are unconfirmed and excluded from individual sound statistics. A possible substitution needs strong evidence on two passes. Unclear recordings can be retried without saving a score. Stress, rhythm and pitch are reported separately. Stress estimates use vowel energy, pitch and approximate duration. The synthesized voice demonstrates one possible speaking style. A best match of 85% earns mastery. Review uses the latest attempt.</p><p>Scores are practice signals. Noise, regional variants and natural reductions can affect them. The guide illustrates a general mouth position. Listen back to verify feedback.</p>",
    );
  if (a === "custom") {
    popup(
      '<h2>Custom practice</h2><p>Enter up to 12 English words. Your prompt will be saved in Review.</p><form><input required maxlength="120" placeholder="What would you like to practice?" aria-label="Practice text"><button class="primary">Start practice</button></form>',
    );
    $("form input").focus();
    $("form").onsubmit = async (ev) => {
      ev.preventDefault();
      const t = $("form input").value.trim().replaceAll("’", "'");
      try {
        await api(url("lookup", t));
        await save({ saved: [...new Set([t, ...prefs.saved])] });
        modal.close();
        start(-1, 0, [t]);
      } catch (e) {
        $("dialog p").textContent = e.message;
      }
    };
  }
});
let keyboardNavigation = false;
document.addEventListener("pointerdown", () => {
  keyboardNavigation = false;
});
document.onkeydown = (e) => {
  if (e.code === "Tab") keyboardNavigation = true;
  if (
    modal.open ||
    e.target.matches("input,textarea,select") ||
    (e.code === "Space" &&
      keyboardNavigation &&
      e.target.matches("button") &&
      !stream) ||
    (tab && !inScene()) ||
    busy ||
    e.repeat
  )
    return;
  if (e.code === "Space") {
    e.preventDefault();
    record();
  }
  if (!stream && ["ArrowLeft", "ArrowRight"].includes(e.code))
    $(
      '[data-action="' + (e.code === "ArrowLeft" ? "prev" : "next") + '"]',
    ).click();
};
window.addEventListener("pagehide", () => {
  press = null;
  stop();
  if (stream || opening) {
    cleanup();
    busy = opening = ending = enrolling = pendingStop = false;
  }
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted && !busy) render();
});
sync().then(() => {
  if (prefs.position) [lesson, index, list] = prefs.position;
  else list = course[0].items;
  cloudSync();
  render();
});
