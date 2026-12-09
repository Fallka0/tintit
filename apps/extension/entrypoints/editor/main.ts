import {
  backdropDefaults, BACKGROUNDS, contrastChecks, deriveColors, FONT_FAMILY, FONTS, STYLES, validateTheme,
  type Theme,
} from "@tintit/themes";
import { backdropSliders, shrinkImage } from "@/lib/backdrop-ui";
import { activeThemeId, importedThemes, myNickname, themeImages } from "@/lib/settings";

const API = "https://tintit-api.planary.workers.dev";
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const title = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const FONT_LABEL: Record<string, string> = {
  "": "FACEIT's own", "familjen-grotesk": "Grotesk", "jetbrains-mono": "Mono", "zen-maru-gothic": "Rounded",
};
const STYLE_LABEL: Record<string, string> = { flat: "Solid", glass: "Glass", gradient: "Glow" };

/** The photo choice: a bundled one, the user's own image, or none. */
type Photo = { kind: "none" } | { kind: "bundled"; id: (typeof BACKGROUNDS)[number] } | { kind: "own" };

async function main() {
  const params = new URLSearchParams(location.search);
  const before = {
    id: await activeThemeId.getValue(),
    themes: await importedThemes.getValue(),
    images: await themeImages.getValue(),
  };
  const existing = before.themes.find((t) => t.id === params.get("id") && t.id.startsWith("my-")) ?? null;
  const start: Theme = existing ?? {
    schema: 1,
    id: `my-${crypto.randomUUID().slice(0, 8)}`,
    name: "My theme",
    author: (await myNickname.getValue()) || "anonymous",
    colors: deriveColors({ bg: "#14171d", accent: "#3d7be0", text: "#eef1f6" }),
    radius: 8,
    font: null,
    style: "glass",
    background: "midnight",
  };

  let image: string | null = before.images[start.id] ?? null;
  let photo: Photo = image ? { kind: "own" } : start.background ? { kind: "bundled", id: start.background } : { kind: "none" };
  let style = start.style;
  let font = start.font ?? "";

  const name = $<HTMLInputElement>("name");
  const bg = $<HTMLInputElement>("bg");
  const accent = $<HTMLInputElement>("accent");
  const text = $<HTMLInputElement>("text");
  const radius = $<HTMLInputElement>("radius");
  name.value = start.name;
  bg.value = start.colors.bg;
  accent.value = start.colors.accent;
  text.value = start.colors.text;
  radius.value = String(start.radius);
  $("delete").hidden = !existing;

  const knobs = backdropSliders(
    { ...(start.blur != null ? { blur: start.blur } : {}), ...(start.dim != null ? { dim: start.dim } : {}) },
    () => style,
  );
  $("knobs").append(knobs.el);

  /* ---------- segmented choices ---------- */
  function seg(rootId: string, options: [string, string][], get: () => string, set: (v: string) => void, fontPreview = false) {
    const root = $(rootId);
    root.setAttribute("role", "radiogroup");
    const draw = () =>
      root.replaceChildren(
        ...options.map(([v, label]) => {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = label;
          b.setAttribute("role", "radio");
          b.setAttribute("aria-checked", String(get() === v));
          if (fontPreview && v) b.style.fontFamily = `"${FONT_FAMILY[v as keyof typeof FONT_FAMILY]}"`;
          b.addEventListener("click", () => {
            set(v);
            draw();
            update();
          });
          return b;
        }),
      );
    draw();
  }
  seg("style", STYLES.map((s) => [s, STYLE_LABEL[s]!]), () => style, (v) => {
    style = v as Theme["style"];
  });
  seg("font", ["", ...FONTS].map((f) => [f, FONT_LABEL[f] ?? f]), () => font, (v) => (font = v), true);

  /* ---------- photo tiles ---------- */
  const photos = $("photos");
  function drawTiles() {
    const tile = (label: string, checked: boolean, onPick: () => void, img?: string) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tile";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(checked));
      b.setAttribute("aria-label", label);
      b.title = label;
      if (img) b.style.backgroundImage = `url("${img}")`;
      else b.textContent = label;
      b.addEventListener("click", () => {
        onPick();
        drawTiles();
        update();
      });
      return b;
    };
    photos.replaceChildren(
      tile("None", photo.kind === "none", () => (photo = { kind: "none" })),
      ...BACKGROUNDS.map((id) =>
        tile(title(id), photo.kind === "bundled" && photo.id === id, () => (photo = { kind: "bundled", id }), `/bg/${id}.webp`),
      ),
      ...(image ? [tile("Your image", photo.kind === "own", () => (photo = { kind: "own" }), image)] : []),
    );
    const drop = $("drop");
    drop.classList.toggle("has-image", Boolean(image));
    if (image) $<HTMLImageElement>("own-thumb").src = image;
  }

  /* ---------- own image ---------- */
  const file = $<HTMLInputElement>("file");
  const imageStatus = $("image-status");
  async function useFile(f: File | undefined) {
    if (!f) return;
    imageStatus.textContent = "Loading image…";
    try {
      image = await shrinkImage(f);
      photo = { kind: "own" };
      imageStatus.textContent = "";
      drawTiles();
      update();
    } catch (e) {
      imageStatus.textContent = e instanceof Error ? e.message : "Couldn't read that image.";
    }
  }
  file.addEventListener("change", () => {
    void useFile(file.files?.[0]);
    file.value = "";
  });
  const drop = $("drop");
  drop.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("#remove-image")) return;
    if (e.target !== file) file.click();
  });
  drop.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      file.click();
    }
  });
  drop.addEventListener("dragover", (e) => {
    e.preventDefault();
    drop.classList.add("over");
  });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    drop.classList.remove("over");
    void useFile(e.dataTransfer?.files[0]);
  });
  $("remove-image").addEventListener("click", () => {
    image = null;
    if (photo.kind === "own") photo = { kind: "none" };
    drawTiles();
    update();
  });

  /* ---------- draft, preview, live apply ---------- */
  const draft = (): Theme => ({
    ...start,
    name: name.value.trim() || "My theme",
    colors: deriveColors({ bg: bg.value, accent: accent.value, text: text.value }),
    radius: Number(radius.value),
    style,
    font: (font || null) as Theme["font"],
    background: photo.kind === "bundled" ? photo.id : null,
    blur: undefined,
    dim: undefined,
    ...knobs.get(),
  });

  const pv = $("preview");
  const pvBg = $("pv-bg");
  const checks = $("checks");
  let timer = 0;
  function update() {
    const t = draft();
    const c = t.colors;
    for (const [k, v] of Object.entries(c)) pv.style.setProperty(`--${k}`, v);
    pv.style.setProperty("--radius", `${t.radius}px`);
    pv.style.fontFamily = t.font ? `"${FONT_FAMILY[t.font]}", system-ui` : "";
    const src = photo.kind === "own" ? image : photo.kind === "bundled" ? `/bg/${photo.id}.webp` : null;
    const d = backdropDefaults(t.style);
    const dim = t.dim ?? d.dim;
    const blur = t.blur ?? d.blur;
    pvBg.style.background = src
      ? `linear-gradient(color-mix(in srgb, ${c.bg} ${dim}%, transparent), color-mix(in srgb, ${c.bg} ${dim}%, transparent)), url("${src}") center / cover`
      : t.style === "gradient" ? `radial-gradient(90% 60% at 50% -10%, color-mix(in srgb, ${c.accent} 38%, transparent), transparent 70%), ${c.bg}` : c.bg;
    pvBg.style.filter = src && blur ? `blur(${blur * 0.6}px)` : "none";
    pv.dataset.style = src || t.style === "gradient" ? t.style : "flat";
    knobs.el.hidden = !src;
    knobs.sync();
    $("radius-out").textContent = `${radius.value}px`;

    checks.replaceChildren(
      ...contrastChecks(c).map((x) => {
        const li = document.createElement("li");
        li.className = x.ok ? "ok" : "bad";
        li.textContent = `${x.ok ? "✓" : "✕"} ${x.label}`;
        li.title = `${x.ratio.toFixed(1)}:1, needs ${x.need}:1`;
        return li;
      }),
    );

    clearTimeout(timer);
    timer = window.setTimeout(() => void apply(t), 150);
  }

  async function apply(t: Theme) {
    const themes = (await importedThemes.getValue()).filter((x) => x.id !== t.id);
    await importedThemes.setValue([...themes, t]);
    const images = { ...(await themeImages.getValue()) };
    if (image && photo.kind === "own") images[t.id] = image;
    else delete images[t.id];
    try {
      await themeImages.setValue(images);
    } catch {
      imageStatus.textContent = "Not enough space for that image. Try a smaller one.";
    }
    await activeThemeId.setValue(t.id);
  }

  /* ---------- actions ---------- */
  const status = $("status");
  const closeTab = async () => {
    const tab = await browser.tabs.getCurrent();
    if (tab?.id) await browser.tabs.remove(tab.id);
    else window.close();
  };
  $("save").addEventListener("click", async () => {
    clearTimeout(timer);
    await apply(draft());
    status.textContent = "Saved. It's in the popup's theme list.";
  });
  $("cancel").addEventListener("click", async () => {
    clearTimeout(timer);
    await importedThemes.setValue(before.themes);
    await themeImages.setValue(before.images);
    await activeThemeId.setValue(before.id);
    await closeTab();
  });
  $("delete").addEventListener("click", async () => {
    clearTimeout(timer);
    await importedThemes.setValue(before.themes.filter((x) => x.id !== start.id));
    const { [start.id]: _gone, ...rest } = before.images;
    await themeImages.setValue(rest);
    if (before.id === start.id) await activeThemeId.setValue("midnight");
    await closeTab();
  });
  $("share").addEventListener("click", async () => {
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
    const note = photo.kind === "own" ? " Your own image isn't sent; others see it without a photo." : "";
    status.textContent =
      res?.status === 201 ? `Submitted. It shows in the gallery once it's reviewed.${note}`
      : res?.status === 409 ? "Already submitted."
      : res?.status === 429 ? "Too many tries, wait a minute."
      : "Couldn't send it. Try again later.";
  });

  $("form").addEventListener("input", update);
  drawTiles();
  update();
}

void main();
