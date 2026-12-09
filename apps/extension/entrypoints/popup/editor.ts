import { BACKGROUNDS, FONTS, contrastChecks, deriveColors, validateTheme, type Theme } from "@tintit/themes";
import { activeThemeId, importedThemes, myNickname, themeImages } from "@/lib/settings";
import { IS_FIREFOX } from "@/lib/usage";
import { backdropSliders, shrinkImage } from "./backdrop";

const OWN = "__own";
const UPLOAD = "__upload";

const API = "https://tintit-api.planary.workers.dev";

/** Themes made in this editor; only these can be edited or deleted here. */
export const isOwn = (t: Theme) => t.id.startsWith("my-");

const LABEL: Record<string, string> = {
  "familjen-grotesk": "Familjen Grotesk",
  "jetbrains-mono": "JetBrains Mono",
  "zen-maru-gothic": "Zen Maru Gothic",
};
const title = (s: string) => s[0]!.toUpperCase() + s.slice(1);

function field(label: string, input: HTMLElement) {
  const l = document.createElement("label");
  l.className = "field";
  const s = document.createElement("span");
  s.textContent = label;
  l.append(s, input);
  return l;
}

function select(options: [string, string][], value: string) {
  const el = document.createElement("select");
  for (const [v, text] of options) el.append(new Option(text, v, false, v === value));
  return el;
}

function color(value: string) {
  const el = document.createElement("input");
  el.type = "color";
  el.value = value;
  return el;
}

/**
 * Edits a theme with live preview: every change is saved as the active theme,
 * so an open FACEIT tab updates as you go. Cancel puts things back.
 */
export async function openEditor(root: HTMLElement, existing: Theme | null, done: () => void) {
  const before = {
    id: await activeThemeId.getValue(),
    themes: await importedThemes.getValue(),
    images: await themeImages.getValue(),
  };
  const start: Theme = existing ?? {
    schema: 1,
    id: `my-${crypto.randomUUID().slice(0, 8)}`,
    name: "My theme",
    author: (await myNickname.getValue()) || "anonymous",
    colors: deriveColors({ bg: "#14171d", accent: "#3d7be0", text: "#eef1f6" }),
    radius: 8,
    font: null,
    style: "flat",
    background: null,
  };

  const name = document.createElement("input");
  name.value = start.name;
  name.maxLength = 40;
  const bg = color(start.colors.bg);
  const accent = color(start.colors.accent);
  const text = color(start.colors.text);
  const style = select([["flat", "Flat"], ["glass", "Glass"], ["gradient", "Gradient"]], start.style);
  let image: string | null = before.images[start.id] ?? null;
  const photo = select(
    [["", "None"], ...BACKGROUNDS.map((b): [string, string] => [b, title(b)]), [UPLOAD, "Upload image…"]],
    start.background ?? "",
  );
  const ownOption = new Option("Your image", OWN);
  const showOwn = () => {
    if (!ownOption.isConnected) photo.add(ownOption, photo.options.length - 1);
    photo.value = OWN;
  };
  if (image) showOwn();
  let lastPhoto = photo.value;
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "image/*";
  file.hidden = true;
  const knobs = backdropSliders({ ...(start.blur != null ? { blur: start.blur } : {}), ...(start.dim != null ? { dim: start.dim } : {}) }, () => style.value as Theme["style"]);
  const font = select([["", "FACEIT's own"], ...FONTS.map((f): [string, string] => [f, LABEL[f] ?? f])], start.font ?? "");
  const radius = document.createElement("input");
  Object.assign(radius, { type: "range", min: "0", max: "16", value: String(start.radius) });

  const checks = document.createElement("ul");
  checks.className = "checks";
  const status = document.createElement("p");
  status.className = "status";

  const draft = (): Theme => ({
    ...start,
    name: name.value.trim() || "My theme",
    colors: deriveColors({ bg: bg.value, accent: accent.value, text: text.value }),
    radius: Number(radius.value),
    style: style.value as Theme["style"],
    background: (photo.value && photo.value !== OWN && photo.value !== UPLOAD ? photo.value : null) as Theme["background"],
    ...knobs.get(),
    font: (font.value || null) as Theme["font"],
  });

  let timer = 0;
  const preview = () => {
    const t = draft();
    knobs.el.hidden = !photo.value;
    knobs.sync();
    checks.replaceChildren(
      ...contrastChecks(t.colors).map((c) => {
        const li = document.createElement("li");
        li.className = c.ok ? "ok" : "bad";
        li.textContent = `${c.ok ? "✓" : "✕"} ${c.label} ${c.ratio.toFixed(1)}:1`;
        li.title = `Needs ${c.need}:1`;
        return li;
      }),
    );
    clearTimeout(timer);
    timer = window.setTimeout(async () => {
      const themes = (await importedThemes.getValue()).filter((x) => x.id !== t.id);
      await importedThemes.setValue([...themes, t]);
      const images = { ...(await themeImages.getValue()) };
      if (image && photo.value === OWN) images[t.id] = image;
      else delete images[t.id];
      await themeImages.setValue(images).catch(() => void (status.textContent = "Not enough space for that image."));
      await activeThemeId.setValue(t.id);
    }, 120);
  };

  const button = (label: string, cls: string, onClick: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = label;
    b.addEventListener("click", onClick);
    return b;
  };

  const save = button("Save", "primary", () => {
    preview();
    done();
  });
  const cancel = button("Cancel", "", async () => {
    clearTimeout(timer);
    await importedThemes.setValue(before.themes);
    await themeImages.setValue(before.images);
    await activeThemeId.setValue(before.id);
    done();
  });
  const share = button("Submit to gallery", "", async () => {
    const t = draft();
    const result = validateTheme({ ...t, author: (await myNickname.getValue()) || "anonymous" });
    if (!result.ok) return void (status.textContent = result.errors.join(", "));
    if (!contrastChecks(t.colors).every((c) => c.ok)) return void (status.textContent = "Fix the readability checks first.");
    status.textContent = "Sending…";
    const res = await fetch(`${API}/v1/themes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(result.theme),
    }).catch(() => null);
    const note = photo.value === OWN ? " Your image stays on your computer; others get no photo." : "";
    status.textContent =
      res?.status === 201 ? `Submitted. It shows in the gallery once it's reviewed.${note}`
      : res?.status === 409 ? "Already submitted."
      : res?.status === 429 ? "Too many tries, wait a minute."
      : "Couldn't send it. Try again later.";
  });
  const actions = document.createElement("div");
  actions.className = "actions";
  actions.append(save, cancel);
  if (existing) {
    actions.append(
      button("Delete", "danger", async () => {
        clearTimeout(timer);
        await importedThemes.setValue(before.themes.filter((x) => x.id !== existing.id));
        const { [existing.id]: _gone, ...rest } = before.images;
        await themeImages.setValue(rest);
        if ((await activeThemeId.getValue()) === existing.id || before.id === existing.id) await activeThemeId.setValue("midnight");
        done();
      }),
    );
  }

  const colors = document.createElement("div");
  colors.className = "colors";
  colors.append(field("Background", bg), field("Accent", accent), field("Text", text));

  const form = document.createElement("div");
  form.className = "editor";
  form.append(
    field("Name", name),
    colors,
    field("Style", style),
    field("Photo", photo),
    file,
    knobs.el,
    field("Font", font),
    field("Corners", radius),
    checks,
    actions,
    share,
    status,
  );
  photo.addEventListener("change", () => {
    if (photo.value !== UPLOAD) return void (lastPhoto = photo.value);
    photo.value = lastPhoto;
    // Firefox closes the popup when a file picker opens: continue in a tab.
    if (IS_FIREFOX && !location.search.includes("tab")) {
      void browser.tabs.create({ url: browser.runtime.getURL(`/popup.html?tab&edit=${start.id}&upload` as "/popup.html") });
      return;
    }
    file.click();
  });
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    file.value = "";
    if (!f) return;
    status.textContent = "Loading image…";
    try {
      image = await shrinkImage(f);
      showOwn();
      lastPhoto = OWN;
      status.textContent = "";
      preview();
    } catch (e) {
      status.textContent = e instanceof Error ? e.message : "Couldn't read that image.";
    }
  });
  form.addEventListener("input", preview);
  form.addEventListener("change", preview);
  root.replaceChildren(form);
  preview();
  // Opened in a tab to pick a file (Firefox): a picker needs a click, so show the button.
  if (location.search.includes("upload")) {
    file.hidden = false;
    status.textContent = "Choose your image above.";
  }
}
