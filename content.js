// content.js runs inside the ChatGPT / Claude / Gemini page. It catches Enter / Send, checks the prompt, and shows a tip before the message is sent.
// 3 kinds of tips: "duplicate" (asked this already), "long" (very long prompt), "easy" (quick question, search instead).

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

const wordsOf = (t) => new Set(t.toLowerCase().match(/\b\w\w+\b/g) || []);

function remember(text) {
  recent.push({ words: wordsOf(text), t: Date.now() });
  if (recent.length > 10) recent.shift();
}

//duplicate = at least 80% of the words are the same as an earlier prompt
function isDuplicate(text) {
  const a = wordsOf(text);
  if (a.size === 0) return false;
  return recent.some(({ words: b, t }) => {
    if (Date.now() - t < 1500) return false;   // ignore the prompt we just let through
    let same = 0;
    for (const w of a) if (b.has(w)) same++;
    return same / (a.size + b.size - same) >= 0.8;
  });
}

const wordCount = (t) => (t.match(/\S+/g) || []).length;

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

  // 2. very long prompt?
  if (wordCount(text) >= LONG_WORDS) { block(e); showTip("long", text); return; }

  // 3. easy question? (needs the model)
  if (clf) {
    const { pEasy } = clf.predict(text);
    console.log("pEasy =", pEasy.toFixed(2), "|", text);   //debug
    if (pEasy >= THRESHOLD) { block(e); showTip("easy", text); return; }
  }

  remember(text);                  //let it send, and remember it for the duplicate check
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
    buttons: ["continue"],
  },
  long: {
    title: "Take a beat before asking AI...",
    text: "Try to refine the question or outline your steps. Then send if you still need help.",
    buttons: ["dismiss", "continue"],
  },
};

// little water drop with a worried face (fixed text only, no user text goes in here)
const MASCOT = `
  <svg class="wyp-drop" viewBox="0 0 100 126" aria-hidden="true">
    <defs><linearGradient id="wyp-fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.45" stop-color="#ffffff"/><stop offset="0.45" stop-color="#19a7ce"/>
    </linearGradient></defs>
    <path d="M50 4 C50 4 10 50 10 80 a40 40 0 0 0 80 0 C90 50 50 4 50 4 Z" fill="url(#wyp-fill)" stroke="#0b3c5d" stroke-width="3"/>
    <circle cx="38" cy="80" r="4" fill="#0b3c5d"/><circle cx="62" cy="80" r="4" fill="#0b3c5d"/>
    <path d="M38 100 Q50 90 62 100" fill="none" stroke="#0b3c5d" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;

function showTip(kind, text) {
  document.getElementById("wyp-tip")?.remove();   // remove old popup
  const tip = TIPS[kind];

  const box = document.createElement("div");
  box.id = "wyp-tip";
  box.innerHTML = `${MASCOT}
    <div class="wyp-body">
      <button class="wyp-close" aria-label="Close">×</button>
      <h3></h3><p></p>
      <div class="wyp-buttons"></div>
    </div>`;
  box.querySelector("h3").textContent = tip.title;
  box.querySelector("p").textContent = tip.text;
  document.body.appendChild(box);

  // what each button does
  const actions = {
    // open the prompt as a Dogpile search
    search: ["Check on Dogpile", "light", () => {
      log("searched");
      window.open("https://www.dogpile.com/serp?q=" + encodeURIComponent(text), "_blank");
      box.remove();
    }],
    // close the tip, the user will edit the prompt
    dismiss: ["I'll try myself", "light", () => { log("dismissed"); box.remove(); }],
    // send the message anyway
    continue: ["Ask " + AI_NAME + " anyway", "main", () => {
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
  box.querySelector(".wyp-close").onclick = () => { log("dismissed"); box.remove(); };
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