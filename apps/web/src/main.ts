import { PRESETS, type Theme } from "@tintit/themes";
import { mountCarousel, type Slide } from "./carousel";

const ORDER = ["midnight", "arctic", "neon", "ember", "forest", "sakura", "paper", "mono", "dusk", "lagoon", "contrast"];
const themes = ORDER.map((id) => PRESETS.find((p) => p.id === id)).filter(
  (t): t is Theme => t !== undefined,
);
const slides: Slide[] = themes.map((t) => ({ theme: t, image: t.background ? `/img/themes/${t.background}.webp` : null }));

/**
 * Anonymous counts: a visit, a download click, a "Use theme" click. No cookie,
 * no id, nothing stored in the browser; each only adds 1 to a daily total.
 */
function count(event: "site_view" | "download" | "try", extra: Record<string, string> = {}) {
  const body = JSON.stringify({ event, ...extra });
  navigator.sendBeacon?.("https://tintit-api.planary.workers.dev/v1/ping", new Blob([body], { type: "text/plain" }));
}

const CHROME_ZIP = "https://github.com/Fallka0/tintit/releases/latest/download/tintit-chrome.zip";

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);
const nameEl = $("[data-theme-name]");
const primary = $<HTMLAnchorElement>("[data-primary]");
const secondary = $<HTMLAnchorElement>("[data-secondary]");
const status = $("[data-status]");
const root = document.documentElement;

let current = themes[0]!;

/** The page wears the active theme. */
function paint(theme: Theme) {
  const c = theme.colors;
  const vars: Record<string, string> = {
    "--bg": c.bg,
    "--panel": c.surface,
    "--line": c.border,
    "--text": c.text,
    "--muted": c.textMuted,
    "--accent": c.accent,
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", c.bg);
}

// The extension marks the page when installed (see apps/extension/entrypoints/site.content.ts).
const installed = () => root.dataset.tintitInstalled !== undefined;
const activeInExtension = () => root.dataset.tintitTheme ?? "";

function renderActions() {
  if (!nameEl || !primary || !secondary || !status) return;
  nameEl.textContent = current.name;

  if (!installed()) {
    primary.textContent = "Download for Chrome";
    primary.href = CHROME_ZIP;
    secondary.hidden = false;
    status.textContent = "";
    return;
  }

  secondary.hidden = true;
  if (activeInExtension() === current.id) {
    primary.textContent = `${current.name} is on`;
    primary.href = "https://www.faceit.com/";
    primary.target = "_blank";
    status.textContent = "Open FACEIT to see it.";
  } else {
    primary.textContent = `Use ${current.name}`;
    primary.href = "#";
    primary.removeAttribute("target");
    status.textContent = "";
  }
}

primary?.addEventListener("click", (e) => {
  carousel?.stopAutoplay();
  if (!installed()) return count("download", { browser: "chrome" });
  if (activeInExtension() === current.id) return;
  e.preventDefault();
  count("try", { theme: current.id });
  window.postMessage({ type: "tintit:set-theme", id: current.id }, location.origin);
});

window.addEventListener("message", (e) => {
  if (e.source === window && e.data?.type === "tintit:state") renderActions();
});

function show(theme: Theme) {
  current = theme;
  paint(theme);
  renderActions();
}

const stage = $("[data-carousel]");
const carousel = stage ? mountCarousel(stage, slides, { onActive: show }) : null;
if (stage && !carousel) stage.classList.add("is-static");
// Never change the theme under someone who is about to click.
$(".pick")?.addEventListener("pointerenter", () => carousel?.stopAutoplay());
primary?.addEventListener("focus", () => carousel?.stopAutoplay());
show(current);
count("site_view");
