const VALID_TIME_CONTROLS = {
  Bullet: ["1+0", "1+1", "1+2", "2+0", "2+1"],
  Blitz: ["3+0", "3+1", "3+2", "3+3", "5+0", "5+3", "10+0"],
  Rapid: ["10+10", "15+0", "15+10", "25+0", "25+10", "45+0", "45+10"],
  Classic: ["60+0", "90+0", "120+0"],
  Daily: ["1d", "3d", "7d"],
};

const DEFAULTS = {
  enabled: false,
  timeControls: [...VALID_TIME_CONTROLS.Blitz],
  gameType: "any",
  minRating: 1400,
  maxRating: 1800,
  acceptUnrated: false,
};

let enabled = false;

function fill(savedSettings) {
  document.getElementById("minRating").value = savedSettings.minRating;
  document.getElementById("maxRating").value = savedSettings.maxRating;
  document.getElementById("acceptUnrated").checked =
    savedSettings.acceptUnrated;

  for (const checkbox of document.querySelectorAll("#timeControls input"))
    checkbox.checked = savedSettings.timeControls.includes(checkbox.value);

  for (const radioButton of document.querySelectorAll('input[name="gameType"]'))
    radioButton.checked = radioButton.value === savedSettings.gameType;

  showCounts();
}

function showCounts() {
  for (const group of document.querySelectorAll("#timeControls details")) {
    const checked = group.querySelectorAll("input:checked").length;
    const total = group.querySelectorAll("input").length;
    const count = group.querySelector(".count");

    if (checked === 0) count.textContent = "";
    else if (checked === total) count.textContent = "all";
    else count.textContent = `${checked} of ${total}`;

    group.querySelector("summary").className = checked === 0 ? "" : "active";
  }
}

let lobbyMissing = false;
function checkLobbyTab() {
  chrome.tabs.query({ url: "https://worldchess.com/lobby*" }, (tabs) => {
    lobbyMissing = tabs.length === 0;
    showValidity();
  });
}

function showValidity() {
  const noTimeControl =
    document.querySelectorAll("#timeControls input:checked").length === 0;
  const invertedRating =
    Number(document.getElementById("minRating").value) >
    Number(document.getElementById("maxRating").value);
  const warning = document.getElementById("warning");

  document.getElementById("go").disabled =
    (noTimeControl || invertedRating) && !enabled;
  warning.className = "warning";

  if (noTimeControl) warning.textContent = "Select at least one time control";
  else if (invertedRating) warning.textContent = "Min rating is above max";
  else if (lobbyMissing) {
    warning.textContent = "Open the World Chess lobby in a tab";
    warning.className = "warning hint";
  } else warning.textContent = "";
}

function showState() {
  document.getElementById("state").textContent = enabled ? "On" : "Off";
  document.getElementById("state").className = enabled ? "state on" : "state";
  document.getElementById("go").textContent = enabled
    ? "Stop"
    : "Start accepting";
  document.getElementById("go").className = enabled ? "stop" : "";
  showValidity();
}

function onButton() {
  if (enabled) {
    chrome.storage.sync.set({ enabled: false });
    enabled = false;
    showState();
    return;
  }

  const timeControls = [];
  for (const checkbox of document.querySelectorAll("#timeControls input")) {
    if (checkbox.checked) timeControls.push(checkbox.value);
  }

  let gameType = "any";
  for (const radioButton of document.querySelectorAll(
    'input[name="gameType"]',
  )) {
    if (radioButton.checked) gameType = radioButton.value;
  }

  chrome.storage.sync.set({
    enabled: true,
    timeControls: timeControls,
    gameType: gameType,
    minRating: Number(document.getElementById("minRating").value),
    maxRating: Number(document.getElementById("maxRating").value),
    acceptUnrated: document.getElementById("acceptUnrated").checked,
  });

  enabled = true;
  showState();
}

chrome.storage.sync.get(DEFAULTS, (savedSettings) => {
  fill(savedSettings);
  enabled = savedSettings.enabled;
  showState();
});

document.getElementById("go").addEventListener("click", onButton);

for (const checkbox of document.querySelectorAll("#timeControls input"))
  checkbox.addEventListener("change", () => {
    showValidity();
    showCounts();
  });

for (const input of document.querySelectorAll('input[type="number"]'))
  input.addEventListener("input", showValidity);

checkLobbyTab();
