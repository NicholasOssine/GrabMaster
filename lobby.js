const DEFAULTS = {
  enabled: false,
  timeControls: [],
  gameType: "any",
  minRating: 1400,
  maxRating: 1800,
  acceptUnrated: false,
};

let settings = { ...DEFAULTS };

chrome.storage.sync.get(DEFAULTS, (storedSettings) => {
  settings = storedSettings;
  check();
});

chrome.storage.onChanged.addListener((storageChanges) => {
  for (const changedKey of Object.keys(storageChanges)) {
    settings[changedKey] = storageChanges[changedKey].newValue;
  }
  check();
});

function parseTimeControl(cardElement) {
  const timeText = cardElement
    .querySelector('[data-component="TimeControlTime"]')
    .textContent.trim();

  if (/^\d+\+\d+$/.test(timeText)) return timeText;

  const minutesMatch = timeText.match(/^(\d+)min$/);
  if (minutesMatch !== null) return `${minutesMatch[1]}+0`;

  const hoursMatch = timeText.match(/^(\d+)hours?$/);
  if (hoursMatch !== null) return `${Number(hoursMatch[1]) * 60}+0`;

  const compoundMatch = timeText.match(/^(\d+)h(\d+)min$/);
  if (compoundMatch !== null)
    return `${Number(compoundMatch[1]) * 60 + Number(compoundMatch[2])}+0`;

  const dailyMatch = timeText.match(/^(\d+)days?$/);
  if (dailyMatch !== null) return `${dailyMatch[1]}d`;
}

function readChallenges() {
  const challenges = [];
  for (const cardElement of document.querySelectorAll(
    '[data-component="OpponentCard"]',
  )) {
    const ratingElement = cardElement.querySelector(
      '[class*="OpponentCardRatingNumber"]',
    );
    const ratingText = ratingElement.textContent.trim();
    const rating = ratingText === "New" ? null : Number(ratingText);
    challenges.push({
      rating: rating,
      timeControl: parseTimeControl(cardElement),
      fideRated: cardElement.querySelector('[data-type="IconFide"]') !== null,
      element: cardElement,
    });
  }
  return challenges;
}

function matchesSettings(challenge, userSettings) {
  if (!userSettings.timeControls.includes(challenge.timeControl)) return false;
  if (userSettings.gameType === "rated" && !challenge.fideRated) return false;
  if (userSettings.gameType === "casual" && challenge.fideRated) return false;
  if (challenge.rating === null) return userSettings.acceptUnrated;
  if (challenge.rating < userSettings.minRating) return false;
  if (challenge.rating > userSettings.maxRating) return false;
  return true;
}

let acceptedAt = 0;

function tryAccept(challenges) {
  for (const challenge of challenges) {
    if (matchesSettings(challenge, settings)) {
      challenge.element.click();
      acceptedAt = Date.now();
      return;
    }
  }
}

function check() {
  if (!settings.enabled) return;

  if (location.pathname !== "/lobby") {
    if (acceptedAt !== 0) {
      chrome.storage.sync.set({ enabled: false });
      acceptedAt = 0;
    }
    return;
  }

  if (Date.now() - acceptedAt < 2000) return;

  tryAccept(readChallenges());
}

new MutationObserver(check).observe(document.body, {
  childList: true,
  subtree: true,
});
