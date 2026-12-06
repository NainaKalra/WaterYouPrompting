const WATER_LOW_ML = 0.26;
const WATER_HIGH_ML = 25;
const statsContainer = document.getElementById("stats-container");
const emptyMessage = document.getElementById("empty-message");

chrome.storage.local.get({ log: [] }, (result) => {
  const log = result.log;

  // redirects = searched instead, allowed = asked the AI anyway, total = every tip answered
  let redirects = 0;
  let allowed = 0;
  for (const entry of log) {
    if (entry.choice === "searched") redirects++;
    else if (entry.choice === "continued") allowed++;
  }
  const total = redirects + allowed;

  // same rule as the tip popup: more searching = happier, fuller droplet
  const used = redirects + allowed;
  const share = used ? redirects / used : 0.5;
  const mood = share >= 0.5 ? "happy" : share >= 0.25 ? "okay" : "sad";
  const level = 0.25 + 0.65 * share;

  if (redirects === 0) {
    // nothing saved yet: show the empty state with a sad-ish droplet
    document.getElementById("drop-slot-empty").innerHTML = dropSVG(allowed > 0 ? "sad" : "okay", allowed > 0 ? 0.25 : 0.5);
    statsContainer.hidden = true;
    emptyMessage.hidden = false;
    return;
  }

  document.getElementById("drop-slot").innerHTML = dropSVG(mood, level);
  document.getElementById("water-display").textContent =
    `${formatMl(redirects * WATER_LOW_ML)} – ${formatMl(redirects * WATER_HIGH_ML)}`;

  document.getElementById("redirect-count").textContent = redirects;
  document.getElementById("allowed-count").textContent = allowed;
  document.getElementById("total-count").textContent = total;

  const status = document.getElementById("status-label");
  if (share >= 0.5)       { status.textContent = "Low AI usage!";    status.className = "status good"; }
  else if (share >= 0.25) { status.textContent = "Medium AI usage";  status.className = "status mid"; }
  else                    { status.textContent = "High AI usage!";   status.className = "status bad"; }

  // marker slides toward red as the share of "asked AI anyway" grows
  const aiShare = 1 - share;
  document.getElementById("meter-marker").style.left = `${8 + aiShare * 84}%`;

  statsContainer.hidden = false;
  emptyMessage.hidden = true;
});

function formatMl(ml) {
  if (ml >= 1000) return `${(ml / 1000).toFixed(1)} L`;
  if (ml < 10) return `${ml.toFixed(1)} ml`;
  return `${Math.round(ml)} ml`;
}

// little water drop with a face
function dropSVG(mood, level) {
  const cut = (1 - level).toFixed(2);
  const faces = {
    happy: `<path d="M38 94 Q50 108 62 94" fill="none" stroke="#1b3a6b" stroke-width="3.5" stroke-linecap="round"/>
            <circle cx="30" cy="90" r="5" fill="#ffffff" opacity="0.45"/><circle cx="70" cy="90" r="5" fill="#ffffff" opacity="0.45"/>`,
    okay:  `<path d="M40 99 L60 99" fill="none" stroke="#1b3a6b" stroke-width="3.5" stroke-linecap="round"/>`,
    sad:   `<path d="M38 103 Q50 90 62 103" fill="none" stroke="#1b3a6b" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M68 84 q5 8 0 11 q-5 -3 0 -11 z" fill="#dcefff"/>`,
  };
  return `
  <svg viewBox="0 0 100 126" aria-hidden="true">
    <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="${cut}" stop-color="#ffffff" stop-opacity="0.85"/><stop offset="${cut}" stop-color="#4f86c6"/>
    </linearGradient></defs>
    <path d="M50 4 C50 4 10 50 10 80 a40 40 0 0 0 80 0 C90 50 50 4 50 4 Z" fill="url(#fill)" stroke="#1b3a6b" stroke-width="3"/>
    <circle cx="38" cy="80" r="4" fill="#1b3a6b"/><circle cx="62" cy="80" r="4" fill="#1b3a6b"/>
    ${faces[mood]}
  </svg>`;
}