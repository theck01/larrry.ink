const COMPLETED_KEY = "jeffrey-completed";
const KEY_NAVIGATION_COOLDOWN_MS = 240;
const PRELOAD_AHEAD_COUNT = 1;

const spreadDimensions = [
  { width: 1656, height: 1200 },
  { width: 1649, height: 1200 },
  { width: 1649, height: 1200 },
  { width: 1650, height: 1200 },
  { width: 1647, height: 1200 },
  { width: 1650, height: 1200 },
  { width: 1649, height: 1200 },
  { width: 1647, height: 1200 },
  { width: 1649, height: 1200 },
  { width: 1649, height: 1200 },
  { width: 1662, height: 1200 },
  { width: 1650, height: 1200 },
  { width: 1649, height: 1200 },
  { width: 1649, height: 1200 },
  { width: 1649, height: 1200 },
  { width: 1649, height: 1200 },
  { width: 1742, height: 1200 },
  { width: 1650, height: 1200 },
  { width: 1650, height: 1200 },
  { width: 1650, height: 1200 },
  { width: 1650, height: 1200 },
  { width: 1786, height: 1200 },
  { width: 1656, height: 1200 }
];

const spreads = spreadDimensions.map(
  (_, index) => `spreads/${String(index).padStart(2, "0")}.webp`,
);

const LAST_SPREAD = spreads.length - 1;
const maxSpreadWidth = Math.max(...spreadDimensions.map((spread) => spread.width));
const maxSpreadHeight = Math.max(...spreadDimensions.map((spread) => spread.height));

const readerEl = document.getElementById("reader");
const bookEl = document.getElementById("book");
const spreadFrameEl = document.getElementById("spread-frame");
const spreadEl = document.getElementById("spread");
const prevEl = document.getElementById("prev");
const nextEl = document.getElementById("next");
const controlsEl = document.getElementById("controls");
const dotsEl = document.getElementById("dots");

const imageCache = new Map();

let renderToken = 0;
let lastKeyboardNavigationAt = Number.NEGATIVE_INFINITY;
let hasCompletedBook = readCompleted();

function readCompleted() {
  try {
    return sessionStorage.getItem(COMPLETED_KEY) === "1";
  } catch {
    return false;
  }
}

function storeCompleted() {
  try {
    sessionStorage.setItem(COMPLETED_KEY, hasCompletedBook ? "1" : "0");
  } catch {
    // Ignore storage failures. Navigation should still work.
  }
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function getSpreadIndex() {
  const match = location.hash.match(/(?:^#?|&)spread=(\d+)/);
  const parsed = match ? Number(match[1]) : 0;
  return clamp(Number.isFinite(parsed) ? parsed : 0, 0, LAST_SPREAD);
}

function writeSpreadIndex(index) {
  const next = clamp(index, 0, LAST_SPREAD);
  const nextHash = `#spread=${next}`;

  if (location.hash === nextHash) {
    render();
    return;
  }

  history.replaceState(null, "", nextHash);
  render();
}

function setSpreadIndex(index) {
  const current = getSpreadIndex();

  if (index > LAST_SPREAD) {
    hasCompletedBook = true;
    storeCompleted();
    writeSpreadIndex(0);
    return;
  }

  if (index < 0) {
    if (hasCompletedBook && current === 0) {
      writeSpreadIndex(LAST_SPREAD);
    }
    return;
  }

  writeSpreadIndex(index);
}

function canPrev(index) {
  return index > 0 || hasCompletedBook;
}

function loadSpread(index) {
  if (index < 0 || index > LAST_SPREAD) return null;

  if (imageCache.has(index)) {
    return imageCache.get(index);
  }

  const img = new Image();
  img.decoding = "async";
  img.src = spreads[index];

  const entry = {
    img,
    loaded: false,
    promise: img.decode()
      .catch(() => {})
      .then(() => {
        entry.loaded = true;
      }),
  };

  imageCache.set(index, entry);
  return entry;
}

function preloadAhead(index) {
  for (let offset = 1; offset <= PRELOAD_AHEAD_COUNT; offset += 1) {
    loadSpread(index + offset);
  }
}

function renderDots(index) {
  dotsEl.textContent = "";

  for (let i = 0; i < spreads.length; i += 1) {
    const dot = document.createElement("span");
    dot.className = "dot";

    if (i < index) {
      dot.classList.add("read");
    }

    if (i === index) {
      dot.classList.add("current");
    }

    dot.addEventListener("pointerup", (event) => {
      if (event.pointerType !== "mouse") return;
      event.preventDefault();
      event.stopPropagation();
      setSpreadIndex(i);
    });

    dotsEl.appendChild(dot);
  }
}

function renderControls(index) {
  prevEl.classList.toggle("is-hidden", !canPrev(index));
  nextEl.classList.remove("is-hidden");
  renderDots(index);
}

function updateFrameSize() {
  const readerStyle = window.getComputedStyle(readerEl);
  const bookStyle = window.getComputedStyle(bookEl);
  const paddingX =
    parseFloat(readerStyle.paddingLeft) +
    parseFloat(readerStyle.paddingRight);
  const paddingY =
    parseFloat(readerStyle.paddingTop) +
    parseFloat(readerStyle.paddingBottom);
  const gap = parseFloat(bookStyle.rowGap) || 0;
  const controlsHeight = controlsEl.getBoundingClientRect().height;

  const availableWidth = Math.max(1, window.innerWidth - paddingX);
  const availableHeight = Math.max(1, window.innerHeight - paddingY - gap - controlsHeight);
  const scale = Math.max(
    0.001,
    Math.min(availableWidth / maxSpreadWidth, availableHeight / maxSpreadHeight),
  );
  const dimensions = spreadDimensions[getSpreadIndex()] || spreadDimensions[0];
  const spreadWidth = dimensions.width * scale;
  const spreadHeight = dimensions.height * scale;

  bookEl.style.width = `${availableWidth}px`;
  spreadFrameEl.style.height = `${maxSpreadHeight * scale}px`;
  spreadFrameEl.style.setProperty("--spread-width", `${spreadWidth}px`);
  spreadFrameEl.style.setProperty("--cover-page-width", `${spreadWidth / 2}px`);
  spreadFrameEl.style.setProperty("--cover-page-height", `${spreadHeight}px`);
  spreadFrameEl.classList.toggle("cover-front", getSpreadIndex() === 0);
  spreadFrameEl.classList.toggle("cover-back", getSpreadIndex() === LAST_SPREAD);
  spreadEl.style.width = `${spreadWidth}px`;
  spreadEl.style.height = `${spreadHeight}px`;
}

async function render() {
  const token = ++renderToken;
  const index = getSpreadIndex();
  const entry = loadSpread(index);

  renderControls(index);
  updateFrameSize();

  if (!entry) return;

  if (!entry.loaded) {
    spreadEl.classList.add("loading");
    await entry.promise;
  }

  if (token !== renderToken) return;

  updateFrameSize();
  spreadEl.src = entry.img.src;
  spreadEl.classList.remove("loading");
  preloadAhead(index);
}

function nextSpread() {
  setSpreadIndex(getSpreadIndex() + 1);
}

function prevSpread() {
  setSpreadIndex(getSpreadIndex() - 1);
}

function navigateFromKeyboard(navigate) {
  const now = performance.now();

  if (now - lastKeyboardNavigationAt < KEY_NAVIGATION_COOLDOWN_MS) {
    return;
  }

  lastKeyboardNavigationAt = now;
  navigate();
}

window.addEventListener("hashchange", render);
window.addEventListener("resize", updateFrameSize);

window.addEventListener("load", () => {
  if (!location.hash) {
    history.replaceState(null, "", "#spread=0");
  }

  render();
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  switch (key) {
    case "arrowright":
    case "pagedown":
    case " ":
    case "enter":
    case "d":
    case "l":
      event.preventDefault();
      navigateFromKeyboard(nextSpread);
      break;

    case "arrowleft":
    case "pageup":
    case "a":
    case "h":
      event.preventDefault();
      navigateFromKeyboard(prevSpread);
      break;

    case "home":
      event.preventDefault();
      setSpreadIndex(0);
      break;

    case "end":
      event.preventDefault();
      setSpreadIndex(LAST_SPREAD);
      break;
  }
});

prevEl.addEventListener("click", prevSpread);
nextEl.addEventListener("click", nextSpread);

window.addEventListener("click", (event) => {
  if (event.target.closest("#controls")) return;

  if (event.clientX < window.innerWidth / 2) {
    prevSpread();
    return;
  }

  nextSpread();
});
