const language = document.documentElement.lang;
const message = (ru, en) => language === "en" ? en : ru;

// Keep old shared links working, including their section and other query parameters.
const url = new URL(location.href);
const requested = url.searchParams.get("lang");
if ((requested === "en" || requested === "ru") && requested !== language) {
  url.pathname = requested === "en" ? "/en.html" : "/";
  url.searchParams.delete("lang");
  location.replace(url);
}

const languages = document.querySelectorAll(".languages a");
function updateLanguages() {
  for (const link of languages) link.setAttribute("href", link.pathname + location.hash);
}
if (location.hash) updateLanguages();
window.addEventListener("hashchange", updateLanguages);

function metric(element, event) {
  const product = element.closest("[data-product]").dataset.product;
  document.dispatchEvent(new CustomEvent("jimmy:metric", { detail: { event, product } }));
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-event]");
  if (link) metric(link, link.dataset.event);
});

if (navigator.clipboard?.writeText) {
  const copy = document.getElementById("copy");
  const feedback = document.getElementById("copy-status");
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    feedback.textContent = "";
    try {
      await navigator.clipboard.writeText(document.getElementById("command").textContent);
      feedback.textContent = message("Команда скопирована.", "Command copied.");
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;
      feedback.textContent = message(
        "Не удалось скопировать. Выделите команду и скопируйте её вручную.",
        "Copy failed. Select the command and copy it manually."
      );
    }
  });
}

// The static report stays in place until the visitor explicitly asks for motion.
const frame = document.getElementById("nav-frame");
const reportAlt = frame.alt;
const play = document.getElementById("play");
const statusLine = document.getElementById("replay-status");
let playing = false;

function showReplay(active) {
  playing = active;
  play.firstElementChild.hidden = active;
  play.lastElementChild.hidden = !active;
  frame.alt = active ? message(
    "Запись событий OMP: grep, чтение prices.ts, повтор того же запроса grep.",
    "OMP events in Russian: grep, read prices.ts, then repeat the same grep query."
  ) : reportAlt;
  statusLine.textContent = active ? message("Загрузка записи…", "Loading replay…") : "";
  frame.src = document.getElementById(active ? "recording" : "report").href;
}

play.addEventListener("click", () => {
  showReplay(!playing);
  if (playing) metric(play, "demo_start");
});
frame.addEventListener("load", () => {
  if (playing) statusLine.textContent = "";
});
frame.addEventListener("error", () => {
  if (playing) {
    showReplay(false);
    statusLine.textContent = message("Не удалось загрузить запись GIF.", "Could not load the GIF replay.");
  } else {
    statusLine.textContent = message("Не удалось загрузить отчёт PNG.", "Could not load the PNG report.");
  }
});
play.hidden = false;
