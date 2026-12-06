const WATER_LOW_ML = 0.26; 
const WATER_HIGH_ML = 25;  
const statsContainer = document.getElementById("stats-container");
const emptyMessage = document.getElementById("empty-message");

chrome.storage.local.get({ log: [] }, (result) => {
  const log = result.log;

  let searchedCount = 0;
  for (const entry of log) {
    if (entry.choice === "searched") searchedCount++;
  }

  if (searchedCount === 0) {
    statsContainer.hidden = true;
    emptyMessage.hidden = false;
    return;
  }

  const low = searchedCount * WATER_LOW_ML;
  const high = searchedCount * WATER_HIGH_ML;

  document.getElementById("count-display").textContent = searchedCount;
  document.getElementById("water-display").textContent = `${formatMl(low)} – ${formatMl(high)}`;

  statsContainer.hidden = false;
  emptyMessage.hidden = true;
});

function formatMl(ml) {
  if (ml >= 1000) return `${(ml / 1000).toFixed(1)} L`;
  if (ml < 10) return `${ml.toFixed(1)} ml`;
  return `${Math.round(ml)} ml`;
}