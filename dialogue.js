// Each role gets seven turns. Saved results use the same history as sound lessons.
for (const scene of scenes)
  scene.lines.forEach((text, i) => {
    bank[text] = { f: scene.offsets[i], m: scene.offsets[i] };
  });
let savedPractice = null;
let sceneId = 0,
  role = 0,
  turn = 0,
  scenePage = "library",
  hideLine = false;
const inScene = () => tab === 4 && scenePage === "speak";
const sceneLine = () => turn * 2 + role;
const roleLines = (s, r) => s.lines.filter((_, i) => i % 2 === r);
const scored = (lines) => lines.filter((t) => best(t) >= 0).length;
const sceneSaved = () =>
  prefs.dialoguePos?.length === 3 && scenes[prefs.dialoguePos[0]];
function showScene(id, mode = "preview", part = 0, step = 0, cue = false) {
  stop();
  if (tab !== 4) savedPractice = result;
  tab = 4;
  sceneId = id;
  scenePage = mode;
  role = part;
  turn = step;
  result = null;
  focusPhone = "";
  if (inScene()) save({ dialoguePos: [id, part, step] });
  render();
  scrollTo(0, 0);
  if (cue && sceneLine() > 0)
    clip(scenes[id].lines[sceneLine() - 1], 1, $('[data-action="cue"]'));
}
function sceneLibrary() {
  const saved = sceneSaved();
  main.innerHTML =
    '<div class="heading"><div><h1>Conversations</h1><p class="lesson-meta">Listen to both speakers, then take either part.</p></div></div>' +
    (saved
      ? btn(
          "continueScene",
          "<span>Resume as " +
            esc(saved.roles[prefs.dialoguePos[1]]) +
            "</span><b>" +
            esc(saved.title) +
            "</b>" +
            icon("arrow-right"),
          "resumeScene",
        )
      : "") +
    ["Everyday errands", "Making plans", "Solving problems", "Negotiating"]
      .map(
        (name, g) =>
          '<section class="sceneGroup"><h2>' +
          name +
          "</h2>" +
          scenes
            .slice(2 * g, 2 * g + 2)
            .map((s, k) =>
              btn(
                "preview:" + (2 * g + k),
                '<span class="number">' +
                  pad(2 * g + k + 1) +
                  '</span><span class="sceneName"><b>' +
                  esc(s.title) +
                  "</b><small>" +
                  esc(s.topic) +
                  " · " +
                  s.duration +
                  ' sec</small></span><span class="actors">' +
                  s.roles.join(" and ") +
                  '</span><span class="sceneCount">' +
                  scored(s.lines) +
                  " / 14 scored</span>" +
                  icon("chevron-right"),
                "sceneRow",
              ),
            )
            .join("") +
          "</section>",
      )
      .join("");
}
function showDialogue() {
  if (scenePage === "library") return sceneLibrary();
  const s = scenes[sceneId],
    lines = roleLines(s, role),
    current = sceneLine();
  const back = btn(
    "allScenes",
    icon("chevron-left") + "Conversations",
    "bare backScenes",
  );
  const title =
    '<div class="sceneHead">' + back + "<h1>" + esc(s.title) + "</h1></div>";
  const tip =
    '<div class="sceneNote"><h2>' +
    esc(s.topic) +
    "</h2><p>" +
    esc(s.tip) +
    "</p>" +
    btn(
      "demo:" + s.lines.findIndex((x) => x.toLowerCase().includes(s.stress)),
      icon("volume-2") + "Hear the example",
      "bare violet",
    ) +
    "</div>";
  const transcript =
    '<section class="transcript"><h2>Script</h2>' +
    s.lines
      .map((t, i) =>
        btn(
          "demo:" + i,
          "<span>" +
            s.roles[i % 2] +
            "</span><span>" +
            esc(t) +
            "</span>" +
            icon("volume-2"),
          (i % 2 ? "second " : "") + (inScene() && i === current ? "now" : ""),
        ),
      )
      .join("") +
    "</section>";
  if (scenePage === "preview") {
    main.innerHTML =
      title +
      '<div class="sceneGrid"><div class="brief"><h2>Listen to the exchange</h2><p>Follow the highlighted line. Tap any sentence to hear it again.</p>' +
      btn(
        "whole",
        icon("play") + "Play conversation · " + s.duration + " sec",
        "primary",
      ) +
      '<section class="followAlong" hidden><div class="line"><strong></strong><span></span></div><p></p><input type="range" min="0" step="0.1" value="0" aria-label="Conversation position"><div class="line">' +
      btn("backLine", "Previous line", "bare") +
      btn("pauseTalk", "Pause", "outline") +
      btn("nextLine", "Next line", "bare") +
      "</div></section><h2>Choose your part</h2>" +
      s.roles
        .map((r, i) =>
          btn(
            "role:" + i,
            "<span>" +
              esc(r) +
              "</span><small>" +
              scored(roleLines(s, i)) +
              " of 7 scored</small>" +
              icon("arrow-right"),
            "role",
          ),
        )
        .join("") +
      tip +
      "</div>" +
      transcript +
      "</div>";
    prepareConversation(main.querySelector('[data-action="whole"]'));
    return;
  }
  if (scenePage === "summary") {
    const count = scored(lines),
      weakest = lines
        .map((t, i) => [i, attempts(t)[0]?.[3] ?? -1])
        .filter((x) => x[1] < 85)
        .sort((a, b) => a[1] - b[1]);
    main.innerHTML =
      title +
      '<section class="recap"><h2>' +
      count +
      " of 7 lines scored as " +
      s.roles[role] +
      "</h2><p>Latest results for this role. Lines without a score stay available for practice.</p>" +
      lines
        .map((t, i) =>
          btn(
            "turn:" + i,
            "<span>" +
              esc(t) +
              "</span><b>" +
              (attempts(t).length ? attempts(t)[0][3] + "%" : "Practice") +
              "</b>",
            "role",
          ),
        )
        .join("") +
      '<div class="chips">' +
      (weakest.length
        ? btn("turn:" + weakest[0][0], "Practice again", "primary")
        : "") +
      btn("role:" + (1 - role), "Switch to " + s.roles[1 - role], "outline") +
      btn(
        "preview:" + ((sceneId + 1) % scenes.length),
        "Next conversation " + icon("arrow-right"),
        "bare violet",
      ) +
      "</div></section>";
    if (role === 0) {
      $(".recap").insertAdjacentHTML(
        "afterbegin",
        btn(
          "demo:13",
          icon("volume-2") +
            "<span><small>" +
            s.roles[1] +
            "</small>" +
            esc(s.lines[13]) +
            "</span>",
          "cue closing",
        ),
      );
      clip(s.lines[13], 1, $(".closing"));
    }
    return;
  }
  const hidden = hideLine && !result;
  const cue = current
    ? btn(
        "cue",
        icon("volume-2") +
          "<span><small>" +
          s.roles[1 - role] +
          "</small>" +
          esc(s.lines[current - 1]) +
          "</span>",
        "cue",
      )
    : '<p class="opener">You start the conversation.</p>';
  const beat = s.beats[current],
    at = word().toLowerCase().indexOf(beat.toLowerCase());
  const text =
    esc(word().slice(0, at)) +
    "<strong>" +
    esc(word().slice(at, at + beat.length)) +
    "</strong>" +
    esc(word().slice(at + beat.length));
  const prompt =
    '<div class="target"><div class="prompt sentence">' +
    text +
    '</div><small class="beatCue">Try a little more stress on the underlined part.</small><details class="ipaFold"><summary>Pronunciation</summary><div id="ipa"></div></details></div>';
  main.innerHTML =
    title +
    '<div class="sceneGrid liveScene"><section class="studio card"><div class="line"><strong>' +
    s.roles[role] +
    " · Turn " +
    (turn + 1) +
    " of 7</strong>" +
    btn("preview:" + sceneId, "Switch roles", "bare violet") +
    '</div><progress max="7" value="' +
    (turn + 1) +
    '"></progress>' +
    cue +
    '<div class="sceneActions"><b>Your line</b>' +
    btn("mask", hidden ? "Show line" : "Hide line", "bare violet") +
    '</div><div class="linePrompt" ' +
    (hidden ? "hidden" : "") +
    ">" +
    prompt +
    "</div>" +
    '<div class="playrow">' +
    btn("listen", icon("volume-2") + "Listen", "pill") +
    btn("slow", icon("turtle") + "Slow", "pill") +
    btn("echo", "Echo", "pill") +
    "</div>" +
    '<div id="visual"><canvas aria-label="Audio waveform"></canvas></div><div id="feedback" aria-live="polite"></div><div id="controls" aria-live="polite"></div>' +
    '<div class="foot">' +
    btn("prev", icon("chevron-left") + "Previous", "bare") +
    btn(
      "next",
      (turn === 6 ? "Review role" : "Next turn") + icon("chevron-right"),
      "bare",
    ) +
    "</div></section><aside>" +
    tip +
    '<details class="scriptFold"><summary>Full conversation</summary>' +
    transcript +
    "</details></aside></div>";
  $('[data-action="prev"]').disabled = !turn;
  controls();
  loadPrompt(generation);
  if (result) feedback();
}
async function wholeScene(el) {
  const active = el.classList.contains("playing");
  stop();
  if (active) return;
  const s = scenes[sceneId],
    ticket = replayTicket;
  const pack = await voicePack;
  if (ticket !== replayTicket) return;
  if (!pack) return notice("Reconnect once to load the conversation audio.");
  const [a, b] = s.track;
  const audio = (lessonAudio = new Audio(
    (clipUrls[a] ??= URL.createObjectURL(pack.slice(a, b, "audio/mpeg"))),
  ));
  el.classList.add("playing");
  el.textContent = "Stop conversation";
  const rows = [...document.querySelectorAll(".transcript button")];
  const box = $(".followAlong"),
    slider = box.querySelector("input");
  box.hidden = false;
  slider.max = s.duration;
  slider.oninput = () => {
    if (lessonAudio === audio) audio.currentTime = +slider.value;
  };
  audio.onloadedmetadata = () => {
    if (Number.isFinite(audio.duration)) slider.max = audio.duration;
  };
  audio.onplay = () => {
    if (lessonAudio === audio)
      box.querySelector('[data-action="pauseTalk"]').textContent = "Pause";
  };
  audio.onpause = () => {
    if (lessonAudio === audio)
      box.querySelector('[data-action="pauseTalk"]').textContent = "Resume";
  };
  audio.ontimeupdate = () => {
    if (lessonAudio !== audio) return;
    const i = s.starts.reduce((n, t, k) => (t <= audio.currentTime ? k : n), 0);
    slider.value = audio.currentTime;
    box.querySelector("strong").textContent = s.roles[i % 2];
    box.querySelector("span").textContent = i + 1 + " of 14";
    box.querySelector("p").textContent = s.lines[i];
    box.querySelector('[data-action="backLine"]').disabled = i === 0;
    box.querySelector('[data-action="nextLine"]').disabled = i === 13;
    rows.forEach((row, j) => row.classList.toggle("now", i === j));
  };
  audio.ontimeupdate();
  audio.onended = () => {
    if (audio === lessonAudio) stop();
  };
  try {
    await audio.play();
  } catch {
    if (audio === lessonAudio) {
      stop();
      notice("Tap Play conversation to try again.");
    }
  }
}
function dialogueAction(a, n, el) {
  if (a === "retryVoices") {
    voicePack = fetchVoices();
    el.dataset.action = "whole";
    el.innerHTML = icon("play") + "Play conversation · " + scenes[sceneId].duration + " sec";
    prepareConversation(el);
    return true;
  }
  if (a === "continueScene" && sceneSaved()) {
    const [id, r, k] = prefs.dialoguePos;
    showScene(id, "speak", r, k, true);
    return true;
  }
  if (a === "preview") {
    modal.close();
    showScene(n);
    return true;
  }
  if (a === "daily") {
    const due = reviewPlan();
    if (due.length) start(-1, 0, due);
    return true;
  }
  if (tab !== 4) return false;
  const s = scenes[sceneId];
  if (a === "pauseTalk" && lessonAudio) {
    if (lessonAudio.paused)
      lessonAudio.play().catch(() => notice("Tap Resume again."));
    else lessonAudio.pause();
  } else if ((a === "backLine" || a === "nextLine") && lessonAudio) {
    const i = s.starts.reduce(
      (n, t, k) => (t <= lessonAudio.currentTime ? k : n),
      0,
    );
    const j = Math.max(0, Math.min(13, i + (a === "backLine" ? -1 : 1)));
    lessonAudio.currentTime = s.starts[j] + 0.005;
    lessonAudio.ontimeupdate?.();
  } else if (a === "whole") wholeScene(el);
  else if (a === "allScenes") showScene(0, "library");
  else if (a === "demo") clip(s.lines[n], 1, el);
  else if (a === "cue") clip(s.lines[sceneLine() - 1], 1, el);
  else if (a === "role") {
    hideLine = false;
    showScene(sceneId, "speak", n, 0, true);
  } else if (a === "turn") showScene(sceneId, "speak", role, n, true);
  else if (a === "mask") {
    hideLine = !$(".linePrompt").hidden;
    $(".linePrompt").hidden = hideLine;
    el.textContent = hideLine ? "Show line" : "Hide line";
  } else if (a === "prev" && turn)
    showScene(sceneId, "speak", role, turn - 1, true);
  else if (a === "next") {
    if (turn === 6) {
      save({ dialoguePos: null });
      showScene(sceneId, "summary", role);
    } else showScene(sceneId, "speak", role, turn + 1, true);
  } else return false;
  return true;
}
function lessonPath(l) {
  const choices = [
    ["test:" + l.id, "Listen"],
    ["step:0", "Words"],
    ["step:3", "Phrase"],
    ["step:4", "Sentences"],
  ];
  return (
    '<div class="lessonPath" aria-label="Lesson steps">' +
    choices
      .map(([a, t], i) =>
        btn(
          a,
          "<small>" + pad(i + 1) + "</small>" + t,
          i === (index < 3 ? 1 : index === 3 ? 2 : 3) ? "current" : "",
        ),
      )
      .join("") +
    btn(
      l.id in sceneForSound ? "preview:" + sceneForSound[l.id] : "tab:4",
      "<small>05</small>Talk" + icon("chevron-right"),
      "",
    ) +
    "</div>"
  );
}

// Practice unfamiliar lines first, then recall strong ones at widening intervals.
// Count distinct days so consecutive retries never stand in for delayed recall.
function reviewPlan(now = Date.now()) {
  const grouped = new Map();
  for (const [, time, text, score] of historyRows) {
    if (!grouped.has(text)) grouped.set(text, []);
    grouped.get(text).push([time * 1000, score]);
  }
  const due = [];
  for (const [text, attempts] of grouped) {
    const [last, score] = attempts[0],
      days = new Set();
    for (const [date, value] of attempts) {
      if (value < 85) break;
      days.add(new Date(date).toDateString());
    }
    const wait = [0, 1, 3, 7, 14, 30][Math.min(5, days.size)];
    if (now - last >= wait * 86400000) due.push({ text, score, last });
  }
  return due
    .sort((a, b) => a.score - b.score || a.last - b.last)
    .slice(0, 6)
    .map((a) => a.text);
}
function dailyBlock() {
  const next = reviewPlan();
  if (!next.length) return "";
  return (
    '<div class="daily"><div><h2>Due for review</h2><p>' +
    next.length +
    " " +
    (next.length === 1 ? "line" : "lines") +
    " from your history. Try each one from memory before listening.</p></div>" +
    btn("daily", "Start review " + icon("arrow-right"), "primary") +
    "</div>"
  );
}
