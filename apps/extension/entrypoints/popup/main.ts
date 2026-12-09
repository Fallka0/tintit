import { PRESETS, type Theme } from "@tintit/themes";
import { backdropSliders } from "@/lib/backdrop-ui";
import { activeThemeId, enabled, favoriteThemes, hiddenStats, importedThemes, myNickname, shareUsage, showStats, themeTweaks } from "@/lib/settings";
import { MODULES, PAGE_LABEL } from "@/lib/stats-modules";
import { IS_FIREFOX, sendDailyActive } from "@/lib/usage";

const list = document.querySelector<HTMLUListElement>("#themes")!;
const toggle = document.querySelector<HTMLInputElement>("#enabled")!;
const usage = document.querySelector<HTMLInputElement>("#share-usage")!;
const stats = document.querySelector<HTMLInputElement>("#show-stats")!;
const nick = document.querySelector<HTMLInputElement>("#nickname")!;
const main = document.querySelector<HTMLElement>("main")!;

/** Themes made in the editor; only these can be edited or deleted. */
const isOwn = (t: Theme) => t.id.startsWith("my-");

/** The editor needs room (and a file picker, which closes popups), so it opens in a tab. */
function edit(theme: Theme | null) {
  const url = browser.runtime.getURL(`/editor.html${theme ? `?id=${encodeURIComponent(theme.id)}` : ""}` as "/editor.html");
  void browser.tabs.create({ url }).then(() => window.close());
}

const newButton = document.createElement("button");
newButton.type = "button";
newButton.className = "new";
newButton.textContent = "+ Make your own";
newButton.addEventListener("click", () => edit(null));
main.append(newButton);

async function render() {
  const [isEnabled, activeId, imported, favs] = await Promise.all([
    enabled.getValue(),
    activeThemeId.getValue(),
    importedThemes.getValue(),
    favoriteThemes.getValue(),
  ]);
  toggle.checked = isEnabled;
  usage.checked = await usageOn();
  stats.checked = await showStats.getValue();
  nick.value = await myNickname.getValue();
  await renderModules();
  // Starred first (in the order starred), then the rest as before.
  const all = [...PRESETS, ...imported];
  const starred = favs.map((id) => all.find((t) => t.id === id)).filter((t): t is Theme => Boolean(t));
  const rest = all.filter((t) => !favs.includes(t.id));
  list.replaceChildren(
    ...starred.map((t) => item(t, t.id === activeId, true)),
    ...(starred.length && rest.length ? [divider()] : []),
    ...rest.map((t) => item(t, t.id === activeId, false)),
  );
}

function divider() {
  const li = document.createElement("li");
  li.className = "divider";
  li.setAttribute("role", "presentation");
  return li;
}

function item(theme: Theme, active: boolean, fav: boolean): HTMLLIElement {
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
  const star = document.createElement("button");
  star.type = "button";
  star.className = `star${fav ? " on" : ""}`;
  star.textContent = fav ? "★" : "☆";
  star.setAttribute("aria-pressed", String(fav));
  star.setAttribute("aria-label", `${fav ? "Unstar" : "Star"} ${theme.name}`);
  star.title = fav ? "Remove from favourites" : "Add to favourites";
  star.addEventListener("click", async () => {
    const favs = await favoriteThemes.getValue();
    await favoriteThemes.setValue(fav ? favs.filter((id) => id !== theme.id) : [...favs, theme.id]);
    await render();
  });
  li.append(star, button);
  if (!isOwn(theme) && theme.background) {
    const adjust = document.createElement("button");
    adjust.type = "button";
    adjust.className = "edit";
    adjust.textContent = "Adjust";
    adjust.setAttribute("aria-expanded", "false");
    adjust.setAttribute("aria-label", `Adjust ${theme.name}`);
    adjust.addEventListener("click", () => toggleAdjust(li, adjust, theme));
    li.append(adjust);
  }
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

/** One checkbox per stats module, grouped by page. */
async function renderModules() {
  const hidden = new Set(await hiddenStats.getValue());
  const root = document.querySelector<HTMLElement>("#modules")!;
  root.replaceChildren();
  for (const page of ["match", "profile"] as const) {
    const head = document.createElement("p");
    head.className = "mod-head";
    head.textContent = PAGE_LABEL[page];
    root.append(head);
    for (const m of MODULES.filter((x) => x.page === page)) {
      const label = document.createElement("label");
      label.className = "usage";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = !hidden.has(m.id);
      box.addEventListener("change", async () => {
        const next = new Set(await hiddenStats.getValue());
        if (box.checked) next.delete(m.id);
        else next.add(m.id);
        await hiddenStats.setValue([...next]);
      });
      const text = document.createElement("span");
      text.textContent = m.label;
      label.append(box, text);
      root.append(label);
    }
  }
}

/** Blur and photo visibility for a theme you can't edit; changes apply live. */
async function toggleAdjust(li: HTMLLIElement, button: HTMLButtonElement, theme: Theme) {
  const open = li.querySelector(".adjust");
  if (open) {
    open.remove();
    return void button.setAttribute("aria-expanded", "false");
  }
  button.setAttribute("aria-expanded", "true");
  const tweaks = await themeTweaks.getValue();
  const knobs = backdropSliders(tweaks[theme.id] ?? {}, () => theme.style);
  const save = async () => {
    const all = { ...(await themeTweaks.getValue()) };
    const k = knobs.get();
    if (k.blur === undefined && k.dim === undefined) delete all[theme.id];
    else all[theme.id] = k;
    await themeTweaks.setValue(all);
    if ((await activeThemeId.getValue()) !== theme.id) {
      await activeThemeId.setValue(theme.id);
      for (const b of list.querySelectorAll('[role="radio"]')) b.setAttribute("aria-checked", String(b === li.firstElementChild));
    }
  };
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "reset";
  reset.textContent = "Reset";
  reset.addEventListener("click", () => {
    knobs.reset();
    void save();
  });
  const panel = document.createElement("div");
  panel.className = "adjust";
  panel.append(knobs.el, reset);
  let timer = 0;
  panel.addEventListener("input", () => {
    clearTimeout(timer);
    timer = window.setTimeout(save, 80);
  });
  li.append(panel);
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
void render();
