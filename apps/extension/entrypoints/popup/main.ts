import { PRESETS, type Theme } from "@tintit/themes";
import { activeThemeId, enabled, importedThemes, myNickname, shareUsage, showStats } from "@/lib/settings";
import { isOwn, openEditor } from "./editor";
import { IS_FIREFOX, sendDailyActive } from "@/lib/usage";

const list = document.querySelector<HTMLUListElement>("#themes")!;
const toggle = document.querySelector<HTMLInputElement>("#enabled")!;
const usage = document.querySelector<HTMLInputElement>("#share-usage")!;
const stats = document.querySelector<HTMLInputElement>("#show-stats")!;
const nick = document.querySelector<HTMLInputElement>("#nickname")!;
const main = document.querySelector<HTMLElement>("main")!;

function edit(theme: Theme | null) {
  void openEditor(main, theme, () => {
    main.replaceChildren(list, newButton);
    void render();
  });
}

const newButton = document.createElement("button");
newButton.type = "button";
newButton.className = "new";
newButton.textContent = "+ Make your own";
newButton.addEventListener("click", () => edit(null));
main.append(newButton);

async function render() {
  const [isEnabled, activeId, imported] = await Promise.all([
    enabled.getValue(),
    activeThemeId.getValue(),
    importedThemes.getValue(),
  ]);
  toggle.checked = isEnabled;
  usage.checked = await usageOn();
  stats.checked = await showStats.getValue();
  nick.value = await myNickname.getValue();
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
  if (isOwn(theme)) {
    const pen = document.createElement("button");
    pen.type = "button";
    pen.className = "edit";
    pen.textContent = "Edit";
    pen.setAttribute("aria-label", `Edit ${theme.name}`);
    pen.addEventListener("click", () => edit(theme));
    li.append(pen);
  }
  return li;
}

toggle.addEventListener("change", () => enabled.setValue(toggle.checked));
stats.addEventListener("change", () => showStats.setValue(stats.checked));
nick.addEventListener("change", () => myNickname.setValue(nick.value.trim()));

/** Firefox keeps the consent itself; elsewhere it's the stored switch. */
async function usageOn(): Promise<boolean> {
  if (!(await shareUsage.getValue())) return false;
  if (!IS_FIREFOX) return true;
  return browser.permissions.contains({ data_collection: ["technicalAndInteraction"] } as never).catch(() => false);
}

usage.addEventListener("change", async () => {
  if (usage.checked && IS_FIREFOX) {
    // Must run straight from the click: Firefox asks the user here.
    const ok = await browser.permissions.request({ data_collection: ["technicalAndInteraction"] } as never).catch(() => false);
    if (!ok) return void (usage.checked = false);
  }
  await shareUsage.setValue(usage.checked);
  if (usage.checked) void sendDailyActive();
});
render();
