// (version 4)
// content.js runs inside the ChatGPT / Claude / Gemini page. It catches Enter / Send, checks the prompt, and shows a tip before the message is sent.
// 4 kinds of tips: "duplicate" (asked this already), "trivial" (pointless prompt), "long" (very long prompt), "easy" (quick question, search instead).

const THRESHOLD = 0.6;   // show the "easy" tip if pEasy is above this
const LONG_WORDS = 80;   // prompts with this many words or more get the "long" tip
let clf = null;          // the classifier (set after the model loads)
let bypass = false;      // true = let the next send go through (after "Ask anyway")

// Inspected sites
const SITES = {
  chatgpt: {
    input: 'div[contenteditable="true"][aria-label*="ChatGPT" i], #prompt-textarea',
    send: 'button[data-testid="send-button"], button[aria-label*="Send" i]',
  },
  claude: {
    input: 'div[data-testid="chat-input"], .ProseMirror[contenteditable="true"]',
    send: 'button[aria-label*="Send" i], button[data-testid="send-button"]',
  },
  gemini: {
    input: 'div.ql-editor[contenteditable="true"], div[role="textbox"][contenteditable="true"]',
    send: 'button[aria-label*="Send" i], button.send-button',
  },
};

//Find which site we are on
function detectSite() {
  const h = location.hostname;
  if (h.includes("claude.ai")) return "claude";
  if (h.includes("gemini.google.com")) return "gemini";
  if (h.includes("chatgpt.com") || h.includes("openai.com")) return "chatgpt";
  return null;
}
const SITE_NAME = detectSite();
const SITE = SITES[SITE_NAME];
const AI_NAME = { chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini" }[SITE_NAME] || "AI";

//model loading
(async () => {
  try {
    const load = (f) => fetch(chrome.runtime.getURL(f)).then((r) => r.json());
    const [vec, mdl] = await Promise.all([
      load("vectorizer.json"),
      load("model_coefficients.json"),
    ]);
    clf = createClassifier(vec, mdl);   // comes from classifier.js
    console.log("WaterYouPrompting: model loaded on", SITE_NAME);
  } catch (err) {
    console.warn("WaterYouPrompting: model failed to load", err);   //extension stays quiet
  }
})();

//get the text from the prompt box
const readText = (el) =>
  (el.value !== undefined ? el.value : el.innerText || "").trim();

//find send button
const findSend = () =>
  [...document.querySelectorAll(SITE.send)].find(
    (b) => !b.disabled && b.offsetParent !== null
  );

//save only the user's choice not the prompt text, for privacy reasons.
function log(choice) {
  chrome.storage.local.get({ log: [] }, ({ log: l }) => {
    l.push({ t: Date.now(), site: SITE_NAME, choice });
    chrome.storage.local.set({ log: l });
  });
}

// ---------- Duplicate check ----------
// We keep only the SET OF WORDS of the last prompts, in memory (never saved, gone on refresh).
const recent = [];   // [{ words: Set, t: time }]

// words of the prompt (lowercase, split into tokens)
const wordsOf = (t) =>
  new Set(clf ? clf.normalize(t) : (t.toLowerCase().match(/\b\w\w+\b/g) || []));

function remember(text) {
  recent.push({ words: wordsOf(text), t: Date.now() });
  if (recent.length > 10) recent.shift();
}

//duplicate = at least 80% of the words are the same as an earlier prompt
function isDuplicate(text) {
  const a = wordsOf(text);
  if (a.size === 0) return false;
  return recent.some(({ words: b, t }) => {
    if (Date.now() - t < 500) return false;    // ignore a double-fired event for the same send
    let same = 0;
    for (const w of a) if (b.has(w)) same++;
    const sim = same / (a.size + b.size - same);
    console.log("WaterYouPrompting: duplicate check, similarity =", sim.toFixed(2));   //debug
    return sim >= 0.8;
  });
}

const wordCount = (t) => (t.match(/\S+/g) || []).length;

// ---------- Trivial / pointless prompt ----------
const FILLER = new Set([
  "hi","hii","hiii","hello","hey","heyy","hola","yo","sup","ok","okay","k","test","testing",
  "thanks","thank","you","thx","lol","hmm","hmmm","yes","no","yeah","yep","nope","bye",
  "good","morning","night","evening","please","pls","there","bro","up","what","whats",
]);

// small talk: "how are you", "how r u doing", "what's up"
const SMALL_TALK = [
  /^how (are|r|re|ar) (you|u|ya|yu)( doing| going| today| now| these days| bro| man)*$/,
  /^how (have|hav) (you|u) been$/,
  /^hows? (it going|your day|ur day|life|everything|things|you|u)( going| today)?$/,
  /^how (is|s) (it going|your day|ur day|life|everything)( going| today)?$/,
  /^how do you do$/,
  /^(whats|what s|wats|wassup|wasup|whatsup|sup) ?(up|up with you)?( bro| man)*$/,
  /^(are|r) (you|u) (there|alive|ok|okay|awake|real)$/,
  /^who (are|r) (you|u)$/,
];

function isSmallTalk(text) {
  let t = text.toLowerCase().replace(/['’`]/g, "").replace(/[^a-z]+/g, " ").trim();
  // drop greetings at the start and polite words at the end: "hey bro how are you pls"
  t = t.replace(/^((hi+|hello+|hey+|heyy+|hola|yo|bro)\s+)+/, "");
  t = t.replace(/(\s+(pls|please|claude|chatgpt|gemini|ai|bro))+$/, "");
  return SMALL_TALK.some((re) => re.test(t));
}

const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

// does this word look like random typing? ("shrfsdh", "asdkjh", "hjklm")
function isGibberish(w) {
  if (w.length < 5) return false;
  if (clf && clf.knows(w)) return false;                    // real word the model knows
  if (/ngths?$|rths?$|nths?$/.test(w)) return false;       // strengths, months, fourths
  if (/(.)\1{3,}/.test(w)) return true;                     // "aaaaa", "hahahaaaa"
  const vowels = (w.match(/[aeiouy]/g) || []).length;
  if (vowels === 0) return true;                            // no vowel at all
  if (vowels / w.length < 0.2) return true;                 // almost no vowels
  const runs = w.match(/[^aeiouy]+/g) || [];
  const longest = Math.max(...runs.map((r) => r.length));
  if (longest >= 4) return true;                            // "sdkjh", "shrf"
  // 4 letters in a row from one keyboard row, forwards or backwards: "asdf", "fdsa"
  for (const row of KEYBOARD_ROWS) {
    for (let i = 0; i + 4 <= w.length; i++) {
      const part = w.slice(i, i + 4);
      if (row.includes(part) || row.includes([...part].reverse().join(""))) return true;
    }
  }
  return false;
}

function isTrivial(text) {
  if (wordCount(text) <= 8 && isSmallTalk(text)) return true;   // "how are you", "what's up"
  if (wordCount(text) > 4) return false;                // only short prompts
  const t = text.toLowerCase();
  if (!/\p{L}/u.test(t)) return true;                   // only symbols/numbers: "???", "123"
  const words = t.match(/[a-z]+/g) || [];
  if (words.length === 0) return false;
  if (words.every((w) => FILLER.has(w))) return true;   // "hello", "ok thanks"
  // trivial if every word is filler/gibberish, or at least half the words are gibberish
  const junk = words.filter((w) => FILLER.has(w) || isGibberish(w)).length;
  return junk === words.length || words.filter(isGibberish).length * 2 >= words.length;
}

// ---------- Decide ----------
function block(e) {
  e.preventDefault();              //stop the send
  e.stopImmediatePropagation();    //the site never sees this event
}

function intercept(e, box) {
  if (bypass) return;              //user clicked "Ask anyway"
  const text = readText(box);
  if (!text) return;               //empty box

  // 1. same question again? (checked first)
  if (isDuplicate(text)) { block(e); showTip("duplicate", text); return; }

  // 2. pointless prompt? ("hello", random letters)
  if (isTrivial(text)) { block(e); showTip("trivial", text); return; }

  // 3. very long prompt?
  if (wordCount(text) >= LONG_WORDS) { block(e); showTip("long", text); return; }

  // 4. easy question? (needs the model)
  if (clf) {
    const { pEasy } = clf.predict(text);
    console.log("pEasy =", pEasy.toFixed(2), "|", text);   //debug
    if (pEasy >= THRESHOLD) { block(e); showTip("easy", text); return; }
  }

  remember(text);                  //let it send, and remember it for the duplicate check
}

// ---------- Droplet mood ----------
// share = how many of the choices were "searched instead" (vs "asked AI anyway").
// More searching = fuller, happier droplet. More AI = emptier, sadder droplet.
function getMood(cb) {
  chrome.storage.local.get({ log: [] }, ({ log: l }) => {
    const searched = l.filter((e) => e.choice === "searched").length;
    const continued = l.filter((e) => e.choice === "continued").length;
    const used = searched + continued;
    const share = used ? searched / used : 0.5;      // no history yet = neutral
    const mood = share >= 0.5 ? "happy" : share >= 0.25 ? "okay" : "sad";
    cb({ mood, level: 0.25 + 0.65 * share });       // water level inside the drop (0 to 1)
  });
}

// little water drop with a face (fixed markup only, no user text goes in here)
let dropCount = 0;
function dropSVG(mood, level) {
  const id = "wyp-fill-" + dropCount++;              // each drop needs its own gradient id
  const cut = (1 - level).toFixed(2);
  const faces = {
    happy: `<path d="M38 94 Q50 108 62 94" fill="none" stroke="#1b3a6b" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="30" cy="90" r="5" fill="#ffffff" opacity="0.45"/><circle cx="70" cy="90" r="5" fill="#ffffff" opacity="0.45"/>`,
    okay:  `<path d="M40 99 L60 99" fill="none" stroke="#1b3a6b" stroke-width="3.5" stroke-linecap="round"/>`,
    sad:   `<path d="M38 103 Q50 90 62 103" fill="none" stroke="#1b3a6b" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M68 84 q5 8 0 11 q-5 -3 0 -11 z" fill="#dcefff"/>`,
  };
  return `
  <svg class="wyp-drop" viewBox="0 0 100 126" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="${cut}" stop-color="#ffffff" stop-opacity="0.85"/><stop offset="${cut}" stop-color="#4f86c6"/>
    </linearGradient></defs>
    <path d="M50 4 C50 4 10 50 10 80 a40 40 0 0 0 80 0 C90 50 50 4 50 4 Z" fill="url(#${id})" stroke="#1b3a6b" stroke-width="3"/>
    <circle cx="38" cy="80" r="4" fill="#1b3a6b"/><circle cx="62" cy="80" r="4" fill="#1b3a6b"/>
    ${faces[mood]}
  </svg>`;
}

// ---------- The tips ----------
const TIPS = {
  easy: {
    title: "This looks easy to search!",
    text: "A quick search may answer this faster than AI.",
    buttons: ["search", "continue"],
  },
  duplicate: {
    title: "Looks like a duplicate!",
    text: "You just asked this. Skip the repeat or tweak it slightly before sending.",
    buttons: ["tweak", "continue"],
  },
  trivial: {
    title: "Maybe skip this prompt?",
    text: "This doesn't look like it needs AI. It's not worth the water!",
    buttons: ["skip", "continue"],
  },
  long: {
    title: "Take a beat before asking AI...",
    text: "Try to refine the question or outline your steps. Then send if you still need help.",
    buttons: ["dismiss", "continue"],
  },
};

function showTip(kind, text) {
  document.getElementById("wyp-tip")?.remove();   // remove old popup
  const tip = TIPS[kind];
  remember(text);   // every prompt that gets a tip is remembered, so asking it again = duplicate

  getMood(({ mood, level }) => {
    document.getElementById("wyp-tip")?.remove();
    const box = document.createElement("div");
    box.id = "wyp-tip";
    box.innerHTML = `
      <button class="wyp-close" aria-label="Close">×</button>
      <div class="wyp-head">
        ${dropSVG(mood, level)}
        <div class="wyp-body"><h3></h3><p></p></div>
      </div>
      <div class="wyp-buttons"></div>`;
    box.querySelector("h3").textContent = tip.title;
    box.querySelector("p").textContent = tip.text;
    document.body.appendChild(box);

    // what each button does
    const actions = {
      // open the prompt as a Dogpile search
      search: ["Check on Dogpile", "light", () => {
        log("searched");
        remember(text);                // asking the same thing again = duplicate
        window.open("https://www.dogpile.com/serp?q=" + encodeURIComponent(text), "_blank");
        box.remove();
      }],
      // close the tip, the user will edit the prompt
      dismiss: ["I'll try myself", "light", () => { log("dismissed"); remember(text); box.remove(); }],
      // duplicate: close the tip so the user can edit the prompt
      tweak: ["I'll tweak it", "light", () => { log("dismissed"); box.remove(); }],
      // close the tip for a pointless prompt
      skip: ["Skip it", "light", () => { log("dismissed"); remember(text); box.remove(); }],
      // send the message anyway (button says ChatGPT / Claude / Gemini depending on the site)
      continue: ["Search " + AI_NAME + " anyway", "main", () => {
        log("continued");
        remember(text);
        box.remove();
        bypass = true;                 // don't stop the next send
        const btn = findSend();
        if (btn) {
          btn.click();
          setTimeout(() => (bypass = false), 500);
        } else {
          // no send button found: user can press Enter again within 5 seconds
          console.warn("WaterYouPrompting: send button not found, press Enter again");
          setTimeout(() => (bypass = false), 5000);
        }
      }],
    };

    for (const name of tip.buttons) {
      const [label, style, run] = actions[name];
      const b = document.createElement("button");
      b.className = "wyp-btn wyp-" + style;
      b.textContent = label;
      b.onclick = run;
      box.querySelector(".wyp-buttons").appendChild(b);
    }

    // X button = close without doing anything
    box.querySelector(".wyp-close").onclick = () => { log("dismissed"); remember(text); box.remove(); };
  });
}

// Listen for Enter key or Send button click
if (SITE) {
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;   // Shift+Enter = new line
    const box = e.target.closest?.(SITE.input);
    if (box) intercept(e, box);
  }, true);

  document.addEventListener("click", (e) => {
    if (!e.target.closest?.(SITE.send)) return;
    const box = document.querySelector(SITE.input);
    if (box) intercept(e, box);
  }, true);
}