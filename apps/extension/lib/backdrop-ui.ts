import { backdropDefaults, BLUR_MAX, DIM_MAX, type ThemeStyle } from "@tintit/themes";

export interface Knobs {
  blur?: number;
  dim?: number;
}

function slider(label: string, min: number, max: number, unit: string) {
  const wrap = document.createElement("label");
  wrap.className = "field slider";
  const head = document.createElement("span");
  const name = document.createElement("span");
  name.textContent = label;
  const value = document.createElement("output");
  head.append(name, value);
  const input = document.createElement("input");
  Object.assign(input, { type: "range", min: String(min), max: String(max), step: "1" });
  const show = () => (value.textContent = `${input.value}${unit}`);
  input.addEventListener("input", show);
  wrap.append(head, input);
  return { wrap, input, show };
}

/**
 * Blur and photo-visibility sliders. Until one is moved it follows the style's
 * default; `get()` returns only the knobs the user actually set.
 */
export function backdropSliders(start: Knobs, style: () => ThemeStyle) {
  const blur = slider("Blur", 0, BLUR_MAX, "px");
  // Shown as how much of the photo you see; stored as how much colour covers it.
  const seen = slider("Photo visibility", 100 - DIM_MAX, 100, "%");
  const set: Knobs = { ...start };
  const sync = () => {
    const d = backdropDefaults(style());
    blur.input.value = String(set.blur ?? d.blur);
    seen.input.value = String(100 - (set.dim ?? d.dim));
    blur.show();
    seen.show();
  };
  blur.input.addEventListener("input", () => (set.blur = Number(blur.input.value)));
  seen.input.addEventListener("input", () => (set.dim = 100 - Number(seen.input.value)));
  sync();
  const box = document.createElement("div");
  box.className = "knobs";
  box.append(blur.wrap, seen.wrap);
  return {
    el: box,
    get: (): Knobs => ({ ...set }),
    reset: () => {
      delete set.blur;
      delete set.dim;
      sync();
    },
    /** Call after the style changes, so untouched sliders show the new default. */
    sync,
  };
}

/** Reads an image file and shrinks it to at most 1920×1200 WebP, as a data URL. */
export async function shrinkImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("That isn't an image.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1920 / bitmap.width, 1200 / bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const q of [0.82, 0.7, 0.55]) {
    const url = canvas.toDataURL("image/webp", q);
    // Kept in extension storage (10 MB in all), so stay well below that.
    if (url.length < 900_000) return url;
  }
  throw new Error("Image is too detailed, try a smaller one.");
}
