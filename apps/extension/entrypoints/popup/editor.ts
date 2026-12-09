import { BACKGROUNDS, FONTS, contrastChecks, deriveColors, validateTheme, type Theme } from "@tintit/themes";
import { activeThemeId, importedThemes, myNickname } from "@/lib/settings";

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
  const before = { id: await activeThemeId.getValue(), themes: await importedThemes.getValue() };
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
  const photo = select([["", "None"], ...BACKGROUNDS.map((b): [string, string] => [b, title(b)])], start.background ?? "");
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
    background: (photo.value || null) as Theme["background"],
    font: (font.value || null) as Theme["font"],
  });

  let timer = 0;
  const preview = () => {
    const t = draft();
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
    status.textContent =
      res?.status === 201 ? "Submitted. It shows in the gallery once it's reviewed."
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
    field("Font", font),
    field("Corners", radius),
    checks,
    actions,
    share,
    status,
  );
  form.addEventListener("input", preview);
  form.addEventListener("change", preview);
  root.replaceChildren(form);
  preview();
}
