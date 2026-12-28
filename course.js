const ipa = Object.fromEntries(
  "AA ɑ|AE æ|AH ʌ|AO ɔ|AW aʊ|AY aɪ|B b|CH tʃ|D d|DH ð|EH ɛ|ER ɝ|EY eɪ|F f|G ɡ|HH h|IH ɪ|IY i|J dʒ|JH dʒ|K k|L l|M m|N n|NG ŋ|OW oʊ|OY ɔɪ|P p|R ɹ|S s|SH ʃ|T t|TH θ|UH ʊ|UW u|V v|W w|Y j|Z z|ZH ʒ"
    .split("|")
    .map((s) => s.split(" ")),
);
const sound = (s) =>
  s === "AH0" ? "ə" : s === "ER0" ? "ɚ" : ipa[s.replace(/[012]/g, "")] || s;
const course =
  `R|The American R|Right|Rain|Carry|Red roses|Turn right here.|The train arrives early.
L|Clear and dark L|Light|Late|Call|Blue light|Please call later.|I left my glasses at school.
TH|Soft TH|Think|Thin|Both|Three things|Thanks for the help.|We walked north on Thursday.
DH|Voiced TH|They|Those|Mother|Over there|Are these yours?|They live together near the lake.
V|V and W|Very|Vest|Wave|Very well|We leave at five.|Victor waved from the van.
W|Rounded W|West|Wine|Away|Warm water|Wait one week.|We went for a walk.
S|Steady S|Sip|See|Bus|Six seats|Save me a seat.|The sun sets at six.
Z|Voiced Z|Zip|Zoo|Rose|Busy days|Close your eyes.|Zoe has a dozen roses.
SH|The SH sound|Ship|Shop|Wash|Fresh sheets|Show me the shelf.|She put the shoes in a box.
CH|CH and J|Cheap|Cheese|Beach|Choose lunch|Check the price.|Which chair did you choose?
JH|Soft G and J|Jeep|Job|Page|Orange juice|Join us in June.|Jane enjoyed the long journey.
NG|Final NG|Sing|Long|Young|Strong wings|Bring that ring.|We went swimming this morning.
IH|Short I|Sit|Ship|Fill|Big city|This fits me.|The kids live near the river.
IY|Long E|Seat|Sheep|Feel|Green tea|Please meet me.|We need three more seats.
AE|Open A|Back|Bad|Man|Black bag|Pack your bags.|The cat sat on my lap.
EH|Short E|Bed|Men|Send|Fresh bread|Let me check.|Ben left ten minutes ago.
AH|Stressed UH|Cup|Luck|Bus|Much better|Come with us.|My brother loves the summer.
AA|Open AH|Hot|Lock|Stop|Coffee shop|Stop at the top.|Tom got a job in Boston.
UH|Short OO|Book|Full|Look|Good cook|Look at this book.|Could you put it on the shelf?
UW|Long OO|Food|Pool|Blue|New shoes|See you soon.|We moved in June.
ER|R-colored vowels|Bird|Word|First|Early work|Turn here first.|Her birthday is on Thursday.
EY|Moving A|Day|Wait|Same|Late train|Save the date.|They came home late today.
AY|Moving I|Time|Fine|Sky|High five|Try it again.|I like riding my bike.
OW|Moving O|Home|Road|Go|Slow down|Open the door.|We drove home alone.
AW|The OW in now|Now|Town|House|Round trip|How about now?|Our house is near downtown.
OY|The OY sound|Boy|Voice|Choice|Good point|Join the call.|I enjoy the sound of your voice.
P|A puff of air|Pay|Park|Keep|Paper plane|Pick a place.|Please pass the pepper.
B|Voiced B|Bay|Big|Cab|Blue bird|Bring a bag.|Bob bought a new bike.
F|Light F|Fan|Fine|Leaf|Fast food|Find your phone.|Four friends met for coffee.
K|Clean K|Key|Cold|Back|Cool air|Take a break.|Can you call me back?
G|Hard G|Go|Game|Bag|Good game|Give it a go.|We got a gift from Greg.
T|Clear T|Tea|Time|Seat|Take two|Tell me more.|Take the train to town.
D|Voiced D|Day|Door|Need|Deep down|Do you drive?|Dad is ready to go.
M|Lip resonance|Me|Moon|Home|My mom|Make some room.|Meet me on Monday morning.
N|Tongue-tip N|No|Night|Sun|Nine notes|Now I know.|Nina needs a new pen.
HH|Breathy H|Hat|Help|Home|Hot hands|How are you?|He has a house on the hill.
Y|The Y glide|Yes|Young|Year|Your yard|See you soon.|You look younger every year.
AO|Rounded AW|Saw|Law|Talk|Long walk|Call me later.|We saw a small dog.
ZH|The middle of measure|Vision|Measure|Usual|A pleasure|Make a decision.|We usually watch television.`
    .split("\n")
    .map((line) => {
      let [id, title, ...items] = line.split("|");
      return { id, title, items };
    });
const tips = Object.fromEntries(
  `R|Draw your tongue back slightly. Lift the sides toward your upper molars.|Keep the tip off the roof of your mouth and round your lips a little.
L|Touch the ridge behind your upper teeth with the tip of your tongue.|Let air flow around both sides. At the end of a word, raise the back too.
TH|Rest the tongue tip just between your teeth.|Blow gently through the gap. Keep your throat quiet.
DH|Touch your top teeth lightly with your tongue tip.|Add a gentle buzz in your throat as air passes through.
V|Rest your upper teeth on your lower lip.|Keep the air moving and feel your lip vibrate.
W|Round both lips into a small circle. Raise the back of your tongue.|Glide into the vowel without touching your teeth to your lip.
S|Aim your tongue just behind the upper teeth.|Keep your lips relaxed and send a thin stream of air forward.
Z|Use the narrow groove for S.|Keep the hiss steady and add vibration in your throat.
SH|Move your tongue a little farther back than for S.|Round your lips and let the air flow like a quiet shushing sound.
CH|Seal the ridge behind your teeth with your tongue.|Release straight into a short SH sound, in one motion.
JH|Start with a light seal behind your upper teeth.|Release into a buzzing sound with slightly rounded lips.
NG|Lift the back of your tongue to the soft palate.|Let air escape through your nose. End “sing” without a separate G.
IH|Keep the front of your tongue high but relaxed.|Open your jaw slightly more than for the vowel in “seat.”
IY|Lift the front of your tongue high and spread your lips gently.|Keep the vowel clear as you glide slightly upward.
AE|Drop your jaw and keep your tongue low and forward.|Spread your lips slightly. Start with “bed” and open wider.
EH|Keep the tongue forward, halfway up in your mouth.|Relax your lips. Open a little more than for “sit.”
AH|Relax your lips and let your tongue rest near the center.|Give the vowel a clear beat in “cup.” In weak syllables, shorten it to a schwa.
AA|Open your jaw and keep your tongue low and slightly back.|Keep your lips loose as in a relaxed sigh.
UH|Raise the back of your tongue loosely.|Round your lips a little and keep the vowel compact.
UW|Lift your tongue high with space for air above it.|Bring your lips together into a small rounded opening.
ER|Raise the tongue edges toward your upper back teeth.|Hold the R shape through the vowel without adding a separate “uh.”
EY|Begin with a mid-height front vowel.|Glide upward toward the vowel in “sit” without breaking the sound.
AY|Start with an open jaw and a low tongue.|Lift the front of your tongue as you close your jaw smoothly.
OW|Start with your tongue mid-high and slightly back.|Round your lips more as you glide toward “oo.”
AW|Start low with your mouth open.|Bring your lips forward into a rounded finish in one beat.
OY|Start with a rounded vowel like the one in “law.”|Unround your lips as the tongue moves up and forward.
P|Press your lips together briefly.|Release a small puff of air at the start of “pay.”
B|Close both lips lightly.|Release smoothly into your voice with little air.
F|Rest your top teeth on the inside edge of your bottom lip.|Blow a steady stream without buzzing.
K|Touch the back of your tongue to the soft palate.|Release the seal with a short puff as in “key.”
G|Make a seal at the back of your mouth with your tongue.|Release with little air and start your voice promptly.
T|Place your tongue tip on the ridge behind your teeth.|Release a short puff in “tea.” A final T can stay closed.
D|Touch the ridge behind your top teeth.|Release gently into your voice without a big puff.
M|Bring both lips together without pressing hard.|Hum through your nose and feel your lips buzz.
N|Set your tongue tip against the ridge behind your upper teeth.|Keep the seal and hum through your nose.
HH|Shape your mouth for the vowel that follows.|Breathe out gently before your voice starts.
Y|Lift the middle of your tongue close to the hard palate.|Glide quickly into the next vowel without a separate beat.
AO|Lower the back of your tongue and round your lips gently.|Hold a steady vowel. Many Americans use the same vowel as in “hot.”
ZH|Make the rounded lip shape for SH.|Add a low buzz and hold it through the middle of “vision.”`
    .split("\n")
    .map((line) => {
      let [k, ...a] = line.split("|");
      return [k, a];
    }),
);

const pairs = {
  R: [
    "Right",
    "Light",
    "Listen to the first sound. For right, pull your tongue back slightly. For light, touch the ridge behind your teeth.",
  ],
  L: [
    "Light",
    "Right",
    "In light, the tip of your tongue touches the ridge behind your teeth. Feel it lift away as you start the vowel.",
  ],
  TH: [
    "Thin",
    "Tin",
    "For thin, let air flow past your tongue between your teeth. In tin, the air stops before it bursts out.",
  ],
  DH: [
    "Then",
    "Den",
    "Touch your throat. Keep the buzz going as air slips past your tongue in then. Den starts with a quick stop.",
  ],
  V: [
    "Vest",
    "West",
    "Touch your upper teeth to your lower lip for vest. Feel that buzz. For west, round your lips instead.",
  ],
  W: [
    "West",
    "Vest",
    "Round your lips before you start west. Let them open into the vowel. Keep your teeth away from your lip.",
  ],
  S: [
    "Sip",
    "Zip",
    "Start sip with a quiet hiss. Touch your throat. You should feel the buzz start on the vowel.",
  ],
  Z: [
    "Zip",
    "Sip",
    "Start zip with a buzz. Keep your tongue in the same place as you switch from sip to zip.",
  ],
  SH: [
    "Ship",
    "Sip",
    "For ship, draw your tongue a little farther back and round your lips. Listen for a softer hiss.",
  ],
  CH: [
    "Cheap",
    "Jeep",
    "Start cheap with a quick stop. Let the air out in a short hiss. Save the buzz for the vowel.",
  ],
  JH: [
    "Jeep",
    "Cheap",
    "Start jeep with a quick stop and a buzzing release. Keep it together as one sound.",
  ],
  NG: [
    "Sing",
    "Sin",
    "At the end of sing, lift the back of your tongue. Keep the tip down and let the sound flow through your nose.",
  ],
  IH: [
    "Sit",
    "Seat",
    "In sit, relax your tongue and lower it slightly. Listen for the change in vowel quality, even at the same speed.",
  ],
  IY: [
    "Seat",
    "Sit",
    "For seat, bring the front of your tongue higher. Keep it close to the roof of your mouth without touching.",
  ],
  AE: [
    "Bad",
    "Bed",
    "Start with bed. Now lower your jaw and keep your tongue forward. Listen to the more open vowel in bad.",
  ],
  EH: [
    "Bed",
    "Bad",
    "For bed, close your jaw a little more than for bad. Keep the vowel in the front of your mouth.",
  ],
  AH: [
    "Cup",
    "Cap",
    "In cup, let your tongue settle in the middle of your mouth. Keep your lips relaxed.",
  ],
  AA: [
    "Lock",
    "Luck",
    "Open your jaw for lock and move your tongue slightly back. Listen for a more open sound than in luck.",
  ],
  UH: [
    "Full",
    "Fool",
    "For full, relax your lips and lower your tongue a little. Listen for the difference before the final sound.",
  ],
  UW: [
    "Fool",
    "Full",
    "For fool, lift your tongue and round your lips a little more. Keep the vowel smooth as you move into the final sound.",
  ],
  ER: [
    "Bird",
    "Bed",
    "In bird, lift the sides of your tongue toward your back teeth. Hold that shape through the vowel.",
  ],
  EY: [
    "Late",
    "Let",
    "In late, glide from an open vowel toward a higher one. Keep the whole word on one beat.",
  ],
  AY: [
    "Time",
    "Tame",
    "Start time with your jaw open. Lift the front of your tongue as you close your jaw in one smooth movement.",
  ],
  OW: [
    "Coat",
    "Caught",
    "In coat, listen for a moving vowel. Let your lips get rounder as the sound ends.",
  ],
  AW: [
    "Loud",
    "Load",
    "Start loud with an open mouth and finish with rounded lips. Make the change on one beat.",
  ],
  OY: [
    "Boy",
    "Buy",
    "Start boy with rounded lips. Let them spread as your tongue moves forward.",
  ],
  P: [
    "Pay",
    "Bay",
    "Hold your hand in front of your lips. Feel the little puff of air at the start of pay.",
  ],
  B: [
    "Bay",
    "Pay",
    "Close both lips before you say bay. Start the vowel right away, with very little air escaping first.",
  ],
  F: [
    "Fan",
    "Van",
    "Rest your top teeth on your lower lip. For fan, blow air without a buzz in your throat.",
  ],
  K: [
    "Coat",
    "Goat",
    "Lift the back of your tongue and release a small puff of air. Listen to the start of coat.",
  ],
  G: [
    "Goat",
    "Coat",
    "Use the back of your tongue to start goat. Release into the vowel with less air than in coat.",
  ],
  T: [
    "Tea",
    "Dee",
    "Touch the ridge behind your upper teeth. Release a little puff of air at the start of tea.",
  ],
  D: [
    "Day",
    "They",
    "Start day with a complete stop behind your upper teeth. In they, the air keeps moving.",
  ],
  M: [
    "Me",
    "Knee",
    "Start with a hum and both lips together. Keep the hum going until you open your lips for me.",
  ],
  N: [
    "Knee",
    "Me",
    "For knee, keep your lips apart. Touch the tip of your tongue to the ridge behind your teeth and hum.",
  ],
  HH: [
    "Hat",
    "At",
    "In hat, let a little breath out before the vowel. Shape your mouth for the vowel before you start.",
  ],
  Y: [
    "Yes",
    "Guess",
    "Start yes with the middle of your tongue high. Glide into the vowel without blocking the air.",
  ],
  AO: [
    "Saw",
    "So",
    "Keep the vowel steady in saw. Listen for the glide in so. The exact vowel in saw varies across American accents.",
  ],
  ZH: [
    "Vision",
    "Mission",
    "Focus on the middle sound. In vision, feel your throat buzz. In mission, the same gentle hiss has no buzz.",
  ],
};
let chosenVoice = localStorage.cadenceVoice === "m" ? "m" : "f",
  quizTarget,
  lessonAudio,
  clipUrls = {};
let voicesReady = false;
function fetchVoices() {
  return fetch("./voices.bin")
  .then((r) => {
    if (!r.ok) throw Error();
    return r.blob();
  })
  .then((pack) => {
    voicesReady = true;
    return pack;
  })
  .catch(() => null);
}
let voicePack = fetchVoices();
function prepareConversation(button) {
  if (voicesReady) return;
  const label = button.innerHTML;
  button.disabled = true;
  button.textContent = "Loading conversation audio…";
  voicePack.then((pack) => {
    if (!button.isConnected) return;
    button.disabled = false;
    button.innerHTML = pack ? label : "Retry audio download";
    if (!pack) button.dataset.action = "retryVoices";
    icons();
  });
}
let echoTimer;
async function clip(text, rate, button, echo = false) {
  const was = button.classList.contains("playing");
  stop();
  if (was) return;
  button.classList.add("playing");
  const offsets = bank[text][chosenVoice] || bank[text].f;
  const pack = await voicePack;
  if (!button.classList.contains("playing")) return;
  if (!pack) {
    button.classList.remove("playing");
    notice("Reconnect and reopen Cadence to download the lesson voices.");
    return;
  }
  const [start, end] = offsets;
  const src = (clipUrls[start] ??= URL.createObjectURL(
    pack.slice(start, end, "audio/mpeg"),
  ));
  const audio = (lessonAudio = new Audio(src));
  audio.preservesPitch = true;
  audio.playbackRate = rate;
  audio.onended = () => {
    if (!echo) {
      button.classList.remove("playing");
      return;
    }
    button.textContent = "Your turn…";
    echoTimer = setTimeout(
      () => {
        if (lessonAudio !== audio) return;
        button.textContent = "Listen again";
        audio.onended = () => {
          button.classList.remove("playing");
          button.textContent = "Echo";
        };
        audio.currentTime = 0;
        audio.play().catch(() => stop());
      },
      Math.max(1700, audio.duration * 1200),
    );
  };
  try {
    await audio.play();
  } catch {
    if (audio === lessonAudio) {
      button.classList.remove("playing");
      notice("Tap again to play the example.");
    }
  }
}
function teacher(k) {
  const [a, b, c] = pairs[k];
  return `<div class="coachTitle">${icon("headphones")}Hear the difference <b>/${sound(k)}/</b></div>
 <div class="contrast">${[a, b].map((t, i) => btn("example:" + k + ":" + i, icon("volume-2") + t, "pill")).join("")}</div>
 <div class="explain">${esc(c)}</div>
 <div class="coachActions">${btn("example:" + k + ":2", icon("play") + "Hear tip", "bare violet")}${btn("test:" + k, "Test your ear", "outline")}</div>
 <details class="shape"><summary>How to shape /${sound(k)}/</summary>${["R", "ER"].includes(k) ? diagram(k) : ""}${tips[k].map((s, i) => '<div class="tip"><b>' + (i + 1) + "</b>" + s + "</div>").join("")}</details>`;
}
function listenCheck(k) {
  const [a, b] = pairs[k];
  quizTarget = Math.random() < 0.5 ? 0 : 1;
  popup(
    "<h2>Which word did you hear?</h2><p>Listen once, then choose the word. Replay it if you need to.</p>" +
      btn(
        "example:" + k + ":" + quizTarget,
        icon("volume-2") + "Replay",
        "pill",
      ) +
      '<div class="contrast">' +
      [a, b].map((w, i) => btn("guess:" + k + ":" + i, w, "outline")).join("") +
      '</div><p id="quizResult" aria-live="polite"></p><div id="quizNext"></div>',
  );
  modal.querySelector('[data-action^="example:"]').click();
}
function modelRow() {
  if (scenes.some((s) => s.lines.includes(word()))) return '<small class="voiceLabel">Conversation voice</small>';
  if (!Object.hasOwn(bank, word()))
    return '<small class="voiceLabel">Device voice · Custom prompt</small>';
  return (
    '<div class="voices" aria-label="American AI voice" role="group"><small>US voice</small>' +
    ["f", "m"]
      .map((v, i) =>
        btn(
          "voice:" + v,
          i ? "Michael" : "Heart",
          v === chosenVoice ? "picked" : "",
        ),
      )
      .join("") +
    "</div>"
  );
}
function lessonAction(a, b, c, el) {
  if (a === "echo") {
    clip(word(), 1, el, true);
    return true;
  }
  if (a === "voice") {
    chosenVoice = b;
    localStorage.cadenceVoice = b;
    document.querySelectorAll(".voices button").forEach((x) => {
      x.classList.toggle("picked", x === el);
      x.setAttribute("aria-pressed", String(x === el));
    });
    stop();
    clip(word(), 1, $('[data-action="listen"]'));
    return true;
  }
  if (a === "example") {
    clip(pairs[b][Number(c)], 1, el);
    return true;
  }
  if (a === "test") {
    listenCheck(b);
    return true;
  }
  if (a === "guess") {
    const ok = Number(c) === quizTarget;
    modal.querySelectorAll('[data-action^="guess"]').forEach((x, i) => {
      x.disabled = true;
      x.classList.add(i === quizTarget ? "good" : "dim");
    });
    $("#quizResult").textContent =
      (ok ? "Correct. " : "You heard “" + pairs[b][quizTarget] + ".” ") +
      pairs[b][2];
    $("#quizNext").innerHTML =
      btn("test:" + b, "Another round", "outline") +
      btn("close", "Back to practice", "primary");
    return true;
  }
  return false;
}

const bank = {
  Right: { f: [0, 15164], m: [15164, 29848] },
  Rain: { f: [29848, 45252], m: [45252, 60896] },
  Carry: { f: [60896, 76780], m: [76780, 91704] },
  "Red roses": { f: [91704, 111188], m: [111188, 131872] },
  "Turn right here.": { f: [131872, 149916], m: [149916, 170360] },
  "The train arrives early.": { f: [170360, 191284], m: [191284, 216528] },
  Light: { f: [216528, 231692], m: [231692, 246136] },
  Late: { f: [246136, 261300], m: [261300, 275744] },
  Call: { f: [275744, 290908], m: [290908, 305352] },
  "Blue light": { f: [305352, 322436], m: [322436, 340000] },
  "Please call later.": { f: [340000, 359964], m: [359964, 382088] },
  "I left my glasses at school.": { f: [382088, 405412], m: [405412, 434016] },
  Think: { f: [434016, 448460], m: [448460, 463144] },
  Thin: { f: [463144, 478548], m: [478548, 493712] },
  Both: { f: [493712, 508396], m: [508396, 522840] },
  "Three things": { f: [522840, 540164], m: [540164, 559408] },
  "Thanks for the help.": { f: [559408, 577212], m: [577212, 597656] },
  "We walked north on Thursday.": { f: [597656, 620740], m: [620740, 647424] },
  They: { f: [647424, 655148], m: [655148, 663352] },
  Those: { f: [663352, 678756], m: [678756, 694160] },
  Mother: { f: [694160, 709324], m: [709324, 724728] },
  "Over there": { f: [724728, 741812], m: [741812, 759616] },
  "Are these yours?": { f: [759616, 778860], m: [778860, 800504] },
  "They live together near the lake.": {
    f: [800504, 823348],
    m: [823348, 851232],
  },
  Very: { f: [851232, 866876], m: [866876, 882520] },
  Vest: { f: [882520, 897924], m: [897924, 913328] },
  Wave: { f: [913328, 929212], m: [929212, 944856] },
  "Very well": { f: [944856, 961940], m: [961940, 979984] },
  "We leave at five.": { f: [979984, 998508], m: [998508, 1018952] },
  "Victor waved from the van.": {
    f: [1018952, 1042516],
    m: [1042516, 1069440],
  },
  West: { f: [1069440, 1084844], m: [1084844, 1100008] },
  Wine: { f: [1100008, 1114932], m: [1114932, 1130336] },
  Away: { f: [1130336, 1146700], m: [1146700, 1163064] },
  "Warm water": { f: [1163064, 1180868], m: [1180868, 1200592] },
  "Wait one week.": { f: [1200592, 1219356], m: [1219356, 1239560] },
  "We went for a walk.": { f: [1239560, 1257124], m: [1257124, 1277328] },
  Sip: { f: [1277328, 1291772], m: [1291772, 1305736] },
  See: { f: [1305736, 1320420], m: [1320420, 1334144] },
  Bus: { f: [1334144, 1349548], m: [1349548, 1364472] },
  "Six seats": { f: [1364472, 1382036], m: [1382036, 1400320] },
  "Save me a seat.": { f: [1400320, 1417884], m: [1417884, 1437608] },
  "The sun sets at six.": { f: [1437608, 1457092], m: [1457092, 1480176] },
  Zip: { f: [1480176, 1494860], m: [1494860, 1509064] },
  Zoo: { f: [1509064, 1523508], m: [1523508, 1537232] },
  Rose: { f: [1537232, 1553596], m: [1553596, 1569960] },
  "Busy days": { f: [1569960, 1588244], m: [1588244, 1608208] },
  "Close your eyes.": { f: [1608208, 1626732], m: [1626732, 1647656] },
  "Zoe has a dozen roses.": { f: [1647656, 1671700], m: [1671700, 1698864] },
  Ship: { f: [1698864, 1714028], m: [1714028, 1728232] },
  Shop: { f: [1728232, 1743396], m: [1743396, 1757840] },
  Wash: { f: [1757840, 1773724], m: [1773724, 1788888] },
  "Fresh sheets": { f: [1788888, 1806692], m: [1806692, 1825456] },
  "Show me the shelf.": { f: [1825456, 1843500], m: [1843500, 1864184] },
  "She put the shoes in a box.": {
    f: [1864184, 1885828],
    m: [1885828, 1910352],
  },
  Cheap: { f: [1910352, 1925516], m: [1925516, 1940440] },
  Cheese: { f: [1940440, 1956804], m: [1956804, 1972928] },
  Beach: { f: [1972928, 1988812], m: [1988812, 2003496] },
  "Choose lunch": { f: [2003496, 2020820], m: [2020820, 2040064] },
  "Check the price.": { f: [2040064, 2058348], m: [2058348, 2078552] },
  "Which chair did you choose?": {
    f: [2078552, 2098756],
    m: [2098756, 2123040],
  },
  Jeep: { f: [2123040, 2137724], m: [2137724, 2151208] },
  Job: { f: [2151208, 2166372], m: [2166372, 2180816] },
  Page: { f: [2180816, 2196700], m: [2196700, 2211384] },
  "Orange juice": { f: [2211384, 2230628], m: [2230628, 2250592] },
  "Join us in June.": { f: [2250592, 2269356], m: [2269356, 2290520] },
  "Jane enjoyed the long journey.": {
    f: [2290520, 2314804],
    m: [2314804, 2342928],
  },
  Sing: { f: [2342928, 2358332], m: [2358332, 2373256] },
  Long: { f: [2373256, 2388900], m: [2388900, 2404544] },
  Young: { f: [2404544, 2419948], m: [2419948, 2435112] },
  "Strong wings": { f: [2435112, 2453876], m: [2453876, 2474080] },
  "Bring that ring.": { f: [2474080, 2492124], m: [2492124, 2512088] },
  "We went swimming this morning.": {
    f: [2512088, 2533972],
    m: [2533972, 2560176],
  },
  Sit: { f: [2560176, 2575100], m: [2575100, 2589064] },
  Fill: { f: [2589064, 2604468], m: [2604468, 2619392] },
  "Big city": { f: [2619392, 2636716], m: [2636716, 2654760] },
  "This fits me.": { f: [2654760, 2672564], m: [2672564, 2692048] },
  "The kids live near the river.": {
    f: [2692048, 2714652],
    m: [2714652, 2742296],
  },
  Seat: { f: [2742296, 2757220], m: [2757220, 2771424] },
  Sheep: { f: [2771424, 2786348], m: [2786348, 2801032] },
  Feel: { f: [2801032, 2816676], m: [2816676, 2832080] },
  "Green tea": { f: [2832080, 2849884], m: [2849884, 2868168] },
  "Please meet me.": { f: [2868168, 2886452], m: [2886452, 2907136] },
  "We need three more seats.": { f: [2907136, 2928300], m: [2928300, 2952104] },
  Back: { f: [2952104, 2966788], m: [2966788, 2980752] },
  Bad: { f: [2980752, 2995676], m: [2995676, 3010600] },
  Man: { f: [3010600, 3026244], m: [3026244, 3041888] },
  "Black bag": { f: [3041888, 3059692], m: [3059692, 3077976] },
  "Pack your bags.": { f: [3077976, 3096020], m: [3096020, 3116224] },
  "The cat sat on my lap.": { f: [3116224, 3136668], m: [3136668, 3159752] },
  Bed: { f: [3159752, 3174916], m: [3174916, 3189840] },
  Men: { f: [3189840, 3205004], m: [3205004, 3220168] },
  Send: { f: [3220168, 3236052], m: [3236052, 3251696] },
  "Fresh bread": { f: [3251696, 3269500], m: [3269500, 3288744] },
  "Let me check.": { f: [3288744, 3306308], m: [3306308, 3324832] },
  "Ben left ten minutes ago.": { f: [3324832, 3347196], m: [3347196, 3372920] },
  Cup: { f: [3372920, 3387604], m: [3387604, 3401088] },
  Luck: { f: [3401088, 3415772], m: [3415772, 3430216] },
  "Much better": { f: [3430216, 3448740], m: [3448740, 3468224] },
  "Come with us.": { f: [3468224, 3485068], m: [3485068, 3503592] },
  "My brother loves the summer.": {
    f: [3503592, 3526196],
    m: [3526196, 3553360],
  },
  Hot: { f: [3553360, 3567804], m: [3567804, 3581768] },
  Lock: { f: [3581768, 3596932], m: [3596932, 3612096] },
  Stop: { f: [3612096, 3627260], m: [3627260, 3641704] },
  "Coffee shop": { f: [3641704, 3659748], m: [3659748, 3678512] },
  "Stop at the top.": { f: [3678512, 3696076], m: [3696076, 3715320] },
  "Tom got a job in Boston.": { f: [3715320, 3738164], m: [3738164, 3765328] },
  Book: { f: [3765328, 3779772], m: [3779772, 3793736] },
  Full: { f: [3793736, 3809140], m: [3809140, 3823824] },
  Look: { f: [3823824, 3838508], m: [3838508, 3852712] },
  "Good cook": { f: [3852712, 3869556], m: [3869556, 3886640] },
  "Look at this book.": { f: [3886640, 3903964], m: [3903964, 3923928] },
  "Could you put it on the shelf?": {
    f: [3923928, 3944612],
    m: [3944612, 3968176],
  },
  Food: { f: [3968176, 3983580], m: [3983580, 3999224] },
  Pool: { f: [3999224, 4015348], m: [4015348, 4030512] },
  Blue: { f: [4030512, 4046156], m: [4046156, 4061320] },
  "New shoes": { f: [4061320, 4079604], m: [4079604, 4099088] },
  "See you soon.": { f: [4099088, 4117132], m: [4117132, 4136616] },
  "We moved in June.": { f: [4136616, 4156340], m: [4156340, 4178944] },
  Bird: { f: [4178944, 4194588], m: [4194588, 4210952] },
  Word: { f: [4210952, 4226356], m: [4226356, 4242720] },
  First: { f: [4242720, 4258364], m: [4258364, 4273768] },
  "Early work": { f: [4273768, 4291332], m: [4291332, 4310576] },
  "Turn here first.": { f: [4310576, 4330060], m: [4330060, 4350984] },
  "Her birthday is on Thursday.": {
    f: [4350984, 4375028],
    m: [4375028, 4403632],
  },
  Day: { f: [4403632, 4418316], m: [4418316, 4432520] },
  Wait: { f: [4432520, 4447444], m: [4447444, 4462128] },
  Same: { f: [4462128, 4477532], m: [4477532, 4493176] },
  "Late train": { f: [4493176, 4510500], m: [4510500, 4529984] },
  "Save the date.": { f: [4529984, 4548268], m: [4548268, 4568232] },
  "They came home late today.": {
    f: [4568232, 4589876],
    m: [4589876, 4615360],
  },
  Time: { f: [4615360, 4631004], m: [4631004, 4646168] },
  Fine: { f: [4646168, 4662052], m: [4662052, 4677936] },
  Sky: { f: [4677936, 4693820], m: [4693820, 4708984] },
  "High five": { f: [4708984, 4726308], m: [4726308, 4745072] },
  "Try it again.": { f: [4745072, 4762396], m: [4762396, 4782120] },
  "I like riding my bike.": { f: [4782120, 4803044], m: [4803044, 4826848] },
  Home: { f: [4826848, 4842012], m: [4842012, 4857176] },
  Road: { f: [4857176, 4873060], m: [4873060, 4888704] },
  Go: { f: [4888704, 4903628], m: [4903628, 4918312] },
  "Slow down": { f: [4918312, 4935876], m: [4935876, 4954640] },
  "Open the door.": { f: [4954640, 4972924], m: [4972924, 4993608] },
  "We drove home alone.": { f: [4993608, 5013572], m: [5013572, 5036896] },
  Now: { f: [5036896, 5051820], m: [5051820, 5066264] },
  Town: { f: [5066264, 5081908], m: [5081908, 5097072] },
  House: { f: [5097072, 5112476], m: [5112476, 5127400] },
  "Round trip": { f: [5127400, 5144484], m: [5144484, 5163008] },
  "How about now?": { f: [5163008, 5180812], m: [5180812, 5200536] },
  "Our house is near downtown.": {
    f: [5200536, 5224340],
    m: [5224340, 5251504],
  },
  Boy: { f: [5251504, 5266668], m: [5266668, 5281112] },
  Voice: { f: [5281112, 5296996], m: [5296996, 5312640] },
  Choice: { f: [5312640, 5328524], m: [5328524, 5343928] },
  "Good point": { f: [5343928, 5361492], m: [5361492, 5379536] },
  "Join the call.": { f: [5379536, 5396620], m: [5396620, 5416344] },
  "I enjoy the sound of your voice.": {
    f: [5416344, 5440868],
    m: [5440868, 5469952],
  },
  Pay: { f: [5469952, 5485116], m: [5485116, 5499560] },
  Park: { f: [5499560, 5514724], m: [5514724, 5528928] },
  Keep: { f: [5528928, 5543612], m: [5543612, 5557576] },
  "Paper plane": { f: [5557576, 5576100], m: [5576100, 5596064] },
  "Pick a place.": { f: [5596064, 5614348], m: [5614348, 5633592] },
  "Please pass the pepper.": { f: [5633592, 5653316], m: [5653316, 5676160] },
  Bay: { f: [5676160, 5691324], m: [5691324, 5705768] },
  Big: { f: [5705768, 5720932], m: [5720932, 5736096] },
  Cab: { f: [5736096, 5751260], m: [5751260, 5766664] },
  "Blue bird": { f: [5766664, 5783748], m: [5783748, 5802992] },
  "Bring a bag.": { f: [5802992, 5820556], m: [5820556, 5839800] },
  "Bob bought a new bike.": { f: [5839800, 5859284], m: [5859284, 5881408] },
  Fan: { f: [5881408, 5897052], m: [5897052, 5912456] },
  Leaf: { f: [5912456, 5927860], m: [5927860, 5943024] },
  "Fast food": { f: [5943024, 5961548], m: [5961548, 5981272] },
  "Find your phone.": { f: [5981272, 6000036], m: [6000036, 6020480] },
  "Four friends met for coffee.": {
    f: [6020480, 6043324],
    m: [6043324, 6070968],
  },
  Key: { f: [6070968, 6085412], m: [6085412, 6099136] },
  Cold: { f: [6099136, 6114780], m: [6114780, 6130424] },
  "Cool air": { f: [6130424, 6147268], m: [6147268, 6165072] },
  "Take a break.": { f: [6165072, 6182396], m: [6182396, 6200920] },
  "Can you call me back?": { f: [6200920, 6219204], m: [6219204, 6240128] },
  Game: { f: [6240128, 6256012], m: [6256012, 6271896] },
  Bag: { f: [6271896, 6287060], m: [6287060, 6302224] },
  "Good game": { f: [6302224, 6319308], m: [6319308, 6337592] },
  "Give it a go.": { f: [6337592, 6354196], m: [6354196, 6372000] },
  "We got a gift from Greg.": { f: [6372000, 6392444], m: [6392444, 6416488] },
  Tea: { f: [6416488, 6431892], m: [6431892, 6446096] },
  "Take two": { f: [6446096, 6463180], m: [6463180, 6480504] },
  "Tell me more.": { f: [6480504, 6497108], m: [6497108, 6514912] },
  "Take the train to town.": { f: [6514912, 6535116], m: [6535116, 6558200] },
  Door: { f: [6558200, 6572884], m: [6572884, 6588048] },
  Need: { f: [6588048, 6603212], m: [6603212, 6618376] },
  "Deep down": { f: [6618376, 6635700], m: [6635700, 6654224] },
  "Do you drive?": { f: [6654224, 6672028], m: [6672028, 6691992] },
  "Dad is ready to go.": { f: [6691992, 6711956], m: [6711956, 6735520] },
  Me: { f: [6735520, 6750204], m: [6750204, 6764648] },
  Moon: { f: [6764648, 6780292], m: [6780292, 6795696] },
  "My mom": { f: [6795696, 6812300], m: [6812300, 6830104] },
  "Make some room.": { f: [6830104, 6848628], m: [6848628, 6869072] },
  "Meet me on Monday morning.": {
    f: [6869072, 6891916],
    m: [6891916, 6920040],
  },
  No: { f: [6920040, 6934964], m: [6934964, 6949408] },
  Night: { f: [6949408, 6964572], m: [6964572, 6979016] },
  Sun: { f: [6979016, 6994180], m: [6994180, 7009104] },
  "Nine notes": { f: [7009104, 7027388], m: [7027388, 7046152] },
  "Now I know.": { f: [7046152, 7063716], m: [7063716, 7082960] },
  "Nina needs a new pen.": { f: [7082960, 7103404], m: [7103404, 7127688] },
  Hat: { f: [7127688, 7142132], m: [7142132, 7156096] },
  Help: { f: [7156096, 7170780], m: [7170780, 7184984] },
  "Hot hands": { f: [7184984, 7202548], m: [7202548, 7221312] },
  "How are you?": { f: [7221312, 7238156], m: [7238156, 7256200] },
  "He has a house on the hill.": {
    f: [7256200, 7277124],
    m: [7277124, 7302608],
  },
  Yes: { f: [7302608, 7318492], m: [7318492, 7333896] },
  Year: { f: [7333896, 7349060], m: [7349060, 7364224] },
  "Your yard": { f: [7364224, 7381068], m: [7381068, 7399112] },
  "You look younger every year.": {
    f: [7399112, 7421956],
    m: [7421956, 7447920],
  },
  Saw: { f: [7447920, 7462604], m: [7462604, 7476808] },
  Law: { f: [7476808, 7491732], m: [7491732, 7506176] },
  Talk: { f: [7506176, 7520860], m: [7520860, 7534344] },
  "Long walk": { f: [7534344, 7551668], m: [7551668, 7569472] },
  "Call me later.": { f: [7569472, 7587516], m: [7587516, 7607240] },
  "We saw a small dog.": { f: [7607240, 7627204], m: [7627204, 7651008] },
  Vision: { f: [7651008, 7667132], m: [7667132, 7683496] },
  Measure: { f: [7683496, 7699620], m: [7699620, 7716464] },
  Usual: { f: [7716464, 7732828], m: [7732828, 7749912] },
  "A pleasure": { f: [7749912, 7766276], m: [7766276, 7784080] },
  "Make a decision.": { f: [7784080, 7803804], m: [7803804, 7825448] },
  "We usually watch television.": {
    f: [7825448, 7849012],
    m: [7849012, 7877136],
  },
  "Red light": { f: [7877136, 7894700], m: [7894700, 7912504] },
  "Think about this.": { f: [7912504, 7931028], m: [7931028, 7951472] },
  "We have five minutes.": { f: [7951472, 7971196], m: [7971196, 7993800] },
  "Please sit in this seat.": { f: [7993800, 8012324], m: [8012324, 8034448] },
  "She chose a small bag.": { f: [8034448, 8055132], m: [8055132, 8079416] },
  "The boy drove home early.": { f: [8079416, 8101300], m: [8101300, 8126544] },
  "My new book is on the desk.": {
    f: [8126544, 8147948],
    m: [8147948, 8173432],
  },
  "I enjoy singing with friends.": {
    f: [8173432, 8196756],
    m: [8196756, 8224880],
  },
  Tomorrow: { f: [8224880, 8241244], m: [8241244, 8258088] },
  Banana: { f: [8258088, 8274212], m: [8274212, 8291536] },
  Computer: { f: [8291536, 8308620], m: [8308620, 8326904] },
  Important: { f: [8326904, 8344468], m: [8344468, 8362992] },
  Information: { f: [8362992, 8381516], m: [8381516, 8401720] },
  "We leave tomorrow.": { f: [8401720, 8421204], m: [8421204, 8442848] },
  "Are you ready?": { f: [8442848, 8460892], m: [8460892, 8480616] },
  "I need a little more time.": {
    f: [8480616, 8502260],
    m: [8502260, 8526784],
  },
  "Can you call me in the morning?": {
    f: [8526784, 8548188],
    m: [8548188, 8573432],
  },
  Tin: { f: [8573432, 8588596], m: [8588596, 8603040] },
  Then: { f: [8603040, 8617724], m: [8617724, 8632888] },
  Den: { f: [8632888, 8648292], m: [8648292, 8663216] },
  Wary: { f: [8663216, 8679100], m: [8679100, 8694744] },
  Chip: { f: [8694744, 8709428], m: [8709428, 8723632] },
  Fool: { f: [8723632, 8739516], m: [8739516, 8755160] },
  Cap: { f: [8755160, 8769844], m: [8769844, 8783568] },
  Van: { f: [8783568, 8798972], m: [8798972, 8814136] },
  Coat: { f: [8814136, 8829300], m: [8829300, 8843024] },
  Goat: { f: [8843024, 8858428], m: [8858428, 8872872] },
  Sin: { f: [8872872, 8888276], m: [8888276, 8902960] },
  Bet: { f: [8902960, 8917404], m: [8917404, 8931368] },
  Bit: { f: [8931368, 8945812], m: [8945812, 8959296] },
  Rice: { f: [8959296, 8975180], m: [8975180, 8990344] },
  Rise: { f: [8990344, 9006708], m: [9006708, 9022832] },
  "Listen to the first sound. For right, pull your tongue back slightly. For light, touch the ridge behind your teeth.":
    { f: [9022832, 9092476] },
  "In light, the tip of your tongue touches the ridge behind your teeth. Feel it lift away as you start the vowel.":
    { f: [9092476, 9162600] },
  "For thin, let air flow past your tongue between your teeth. In tin, the air stops before it bursts out.":
    { f: [9162600, 9229364] },
  "Touch your throat. Keep the buzz going as air slips past your tongue in then. Den starts with a quick stop.":
    { f: [9229364, 9295168] },
  "Touch your upper teeth to your lower lip for vest. Feel that buzz. For west, round your lips instead.":
    { f: [9295168, 9361212] },
  "Round your lips before you start west. Let them open into the vowel. Keep your teeth away from your lip.":
    { f: [9361212, 9424856] },
  "Start sip with a quiet hiss. Touch your throat. You should feel the buzz start on the vowel.":
    { f: [9424856, 9482500] },
  "Start zip with a buzz. Keep your tongue in the same place as you switch from sip to zip.":
    { f: [9482500, 9535344] },
  "For ship, draw your tongue a little farther back and round your lips. Listen for a softer hiss.":
    { f: [9535344, 9592748] },
  "Start cheap with a quick stop. Let the air out in a short hiss. Save the buzz for the vowel.":
    { f: [9592748, 9650152] },
  "Start jeep with a quick stop and a buzzing release. Keep it together as one sound.":
    { f: [9650152, 9702756] },
  "At the end of sing, lift the back of your tongue. Keep the tip down and let the sound flow through your nose.":
    { f: [9702756, 9768560] },
  "In sit, relax your tongue and lower it slightly. Listen for the change in vowel quality, even at the same speed.":
    { f: [9768560, 9844444] },
  "For seat, bring the front of your tongue higher. Keep it close to the roof of your mouth without touching.":
    { f: [9844444, 9903768] },
  "Start with bed. Now lower your jaw and keep your tongue forward. Listen to the more open vowel in bad.":
    { f: [9903768, 9969332] },
  "For bed, close your jaw a little more than for bad. Keep the vowel in the front of your mouth.":
    { f: [9969332, 10024576] },
  "In cup, let your tongue settle in the middle of your mouth. Keep your lips relaxed.":
    { f: [10024576, 10073100] },
  "Open your jaw for lock and move your tongue slightly back. Listen for a more open sound than in luck.":
    { f: [10073100, 10136984] },
  "For full, relax your lips and lower your tongue a little. Listen for the difference before the final sound.":
    { f: [10136984, 10201108] },
  "For fool, lift your tongue and round your lips a little more. Keep the vowel smooth as you move into the final sound.":
    { f: [10201108, 10274352] },
  "In bird, lift the sides of your tongue toward your back teeth. Hold that shape through the vowel.":
    { f: [10274352, 10330556] },
  Let: { f: [10330556, 10345000], m: [10345000, 10359204] },
  "In late, glide from an open vowel toward a higher one. Keep the whole word on one beat.":
    { f: [10359204, 10416368] },
  Tame: { f: [10416368, 10432012], m: [10432012, 10447176] },
  "Start time with your jaw open. Lift the front of your tongue as you close your jaw in one smooth movement.":
    { f: [10447176, 10513220] },
  Caught: { f: [10513220, 10528144], m: [10528144, 10541868] },
  "In coat, listen for a moving vowel. Let your lips get rounder as the sound ends.":
    { f: [10541868, 10596152] },
  Loud: { f: [10596152, 10612036], m: [10612036, 10627680] },
  Load: { f: [10627680, 10643564], m: [10643564, 10658968] },
  "Start loud with an open mouth and finish with rounded lips. Make the change on one beat.":
    { f: [10658968, 10717572] },
  Buy: { f: [10717572, 10732736], m: [10732736, 10747180] },
  "Start boy with rounded lips. Let them spread as your tongue moves forward.":
    { f: [10747180, 10796424] },
  "Hold your hand in front of your lips. Feel the little puff of air at the start of pay.":
    { f: [10796424, 10849268] },
  "Close both lips before you say bay. Start the vowel right away, with very little air escaping first.":
    { f: [10849268, 10915792] },
  "Rest your top teeth on your lower lip. For fan, blow air without a buzz in your throat.":
    { f: [10915792, 10972236] },
  "Lift the back of your tongue and release a small puff of air. Listen to the start of coat.":
    { f: [10972236, 11027480] },
  "Use the back of your tongue to start goat. Release into the vowel with less air than in coat.":
    { f: [11027480, 11084644] },
  Dee: { f: [11084644, 11099088], m: [11099088, 11113292] },
  "Touch the ridge behind your upper teeth. Release a little puff of air at the start of tea.":
    { f: [11113292, 11170936] },
  "Start day with a complete stop behind your upper teeth. In they, the air keeps moving.":
    { f: [11170936, 11229060] },
  Knee: { f: [11229060, 11243984], m: [11243984, 11258188] },
  "Start with a hum and both lips together. Keep the hum going until you open your lips for me.":
    { f: [11258188, 11317032] },
  "For knee, keep your lips apart. Touch the tip of your tongue to the ridge behind your teeth and hum.":
    { f: [11317032, 11376356] },
  At: { f: [11376356, 11390320], m: [11390320, 11403804] },
  "In hat, let a little breath out before the vowel. Shape your mouth for the vowel before you start.":
    { f: [11403804, 11461208] },
  Guess: { f: [11461208, 11476852], m: [11476852, 11492256] },
  "Start yes with the middle of your tongue high. Glide into the vowel without blocking the air.":
    { f: [11492256, 11548220] },
  So: { f: [11548220, 11563144], m: [11563144, 11577348] },
  "Keep the vowel steady in saw. Listen for the glide in so. The exact vowel in saw varies across American accents.":
    { f: [11577348, 11658032] },
  Mission: { f: [11658032, 11674396], m: [11674396, 11690760] },
  "Focus on the middle sound. In vision, feel your throat buzz. In mission, the same gentle hiss has no buzz.":
    { f: [11690760, 11764964] },
};
