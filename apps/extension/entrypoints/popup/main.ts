import { PRESETS, type Theme } from "@tintit/themes";
import { activeThemeId, enabled, importedThemes } from "@/lib/settings";

const list = document.querySelector<HTMLUListElement>("#themes")!;
const toggle = document.querySelector<HTMLInputElement>("#enabled")!;

async function render() {
  const [isEnabled, activeId, imported] = await Promise.all([
    enabled.getValue(),
    activeThemeId.getValue(),
    importedThemes.getValue(),
  ]);
  toggle.checked = isEnabled;
  list.replaceChildren(...[...PRESETS, ...imported].map((t) => item(t, t.id === activeId)));
}

function item(theme: Theme, active: boolean): HTMLLIElement {
  const li = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("role", "radio");
  button.setAttribute("aria-checked", String(active));

  const swatch = document.createElement("span");
  swatch.className = "swatch";
  for (const token of ["bg", "surface", "accent", "text"] as const) {
    const dot = document.createElement("span");
    dot.style.background = theme.colors[token];
    swatch.append(dot);
  }

  const name = document.createElement("span");
  name.textContent = theme.name;

  button.append(swatch, name);
  button.addEventListener("click", () => activeThemeId.setValue(theme.id).then(render));
  li.append(button);
  return li;
}

toggle.addEventListener("change", () => enabled.setValue(toggle.checked));
render();
