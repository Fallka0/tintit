import { PRESETS, type Theme } from "@tintit/themes";
import { mountCarousel, type Slide } from "./carousel";

/** What each theme's photo shows; shown under the carousel. */
const SUBJECT: Record<string, string> = {
  midnight: "rain on a neon street",
  arctic: "an iceberg at noon",
  ember: "dunes before sunset",
  forest: "fog in the pines",
  mono: "concrete, nothing else",
  sakura: "cherry blossom season",
  dusk: "the last violet light",
  lagoon: "a turquoise bay",
};

const ORDER = ["midnight", "arctic", "ember", "forest", "sakura", "mono", "dusk", "lagoon"];
const themes = ORDER.map((id) => PRESETS.find((p) => p.id === id)).filter(
  (t): t is Theme => t !== undefined,
);

const slides: Slide[] = themes.map((t) => ({ theme: t, image: `/img/themes/${t.id}.webp` }));

const name = document.querySelector<HTMLElement>("[data-theme-name]");
const subject = document.querySelector<HTMLElement>("[data-theme-subject]");
const swatches = document.querySelector<HTMLElement>("[data-theme-swatches]");
const stage = document.querySelector<HTMLElement>("[data-carousel]");

function show(theme: Theme) {
  if (name) name.textContent = theme.name;
  if (subject) subject.textContent = SUBJECT[theme.id] ?? "";
  if (swatches) {
    swatches.replaceChildren(
      ...(["bg", "surface", "accent", "text", "win", "loss"] as const).map((k) => {
        const i = document.createElement("i");
        i.style.background = theme.colors[k];
        i.title = k;
        return i;
      }),
    );
  }
  document.documentElement.style.setProperty("--active-accent", theme.colors.accent);
}

if (stage) {
  const ok = mountCarousel(stage, slides, { onActive: show });
  if (!ok) stage.classList.add("is-static"); // No WebGL: the static strip in the markup stays.
}
show(themes[0]!);
