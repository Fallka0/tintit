import {
  CanvasTexture,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
  BackSide,
} from "three";
import type { Theme } from "@tintit/themes";

export interface Slide {
  theme: Theme;
  image: string | null;
}

interface Options {
  onActive?: (theme: Theme) => void;
}

/**
 * Curved card strip: the camera sits inside a ring and every card is a slice
 * of an open cylinder, so cards bend and grow toward the edges of the screen.
 */
export interface Carousel {
  /** Stops the idle drift for good (call once the visitor is about to act). */
  stopAutoplay(): void;
}

export function mountCarousel(host: HTMLElement, slides: Slide[], opts: Options = {}): Carousel | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.prepend(renderer.domElement);
  host.classList.add("is-3d");

  let autoplay = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Geometry
  const R = 10;
  const COPIES = 3; // the slides repeat around the ring
  const N = slides.length * COPIES;
  const SLOT = (Math.PI * 2) / N;
  const ARC = SLOT * 0.86;
  const CARD_W = 600;
  const CARD_H = 840;
  const HEIGHT = (ARC * R * CARD_H) / CARD_W;
  const FILL = 0.56; // share of the strip's height the centre card takes

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  const ring = new Group();
  scene.add(ring);

  const meshes: Mesh[] = [];
  for (let i = 0; i < N; i++) {
    const slide = slides[i % slides.length]!;
    const geo = new CylinderGeometry(R, R, HEIGHT, 40, 1, true, -ARC / 2, ARC);
    const mat = new MeshBasicMaterial({ side: BackSide, transparent: true, opacity: 0 });
    const mesh = new Mesh(geo, mat);
    mesh.rotation.y = Math.PI - i * SLOT; // index grows to the right
    mesh.userData.index = i;
    ring.add(mesh);
    meshes.push(mesh);
  }

  // Card faces: photo, rounded corners, a soft foot with the theme's swatches.
  slides.forEach((slide) => {
    const paint = async (img: HTMLImageElement | null) => {
      await Promise.all([
        document.fonts.load('600 46px "Familjen Grotesk"'),
        document.fonts.load('700 15px "Atkinson Hyperlegible Next"'),
      ]).catch(() => undefined);
      const tex = drawCard(img, slide.theme, CARD_W, CARD_H);
      meshes.forEach((m, i) => {
        if (slides[i % slides.length] !== slide) return;
        const mat = m.material as MeshBasicMaterial;
        mat.map = tex;
        mat.needsUpdate = true;
        mat.opacity = 0.001; // fades in below
      });
    };
    if (!slide.image) return void paint(null);
    const img = new Image();
    img.decoding = "async";
    img.src = slide.image;
    img.onload = () => paint(img);
  });

  // Size: keep the centre card at FILL of the strip height on any aspect ratio.
  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = (2 * Math.atan(HEIGHT / (2 * R * FILL)) * 180) / Math.PI;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  // Motion: drag with inertia, settle on the nearest card, slow drift when idle.
  let rot = 0;
  let vel = 0;
  let dragging = false;
  let moved = 0;
  let lastX = 0;
  let idleFrames = 0;
  let target: number | null = null;
  const el = renderer.domElement;

  el.addEventListener("pointerdown", (e) => {
    autoplay = false;
    dragging = true;
    moved = 0;
    lastX = e.clientX;
    vel = 0;
    target = null;
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    moved += Math.abs(dx);
    vel = -dx * (0.9 / host.clientWidth);
    rot += vel;
    idleFrames = 0;
  });
  el.addEventListener("pointerup", (e) => {
    dragging = false;
    if (moved < 6) clickAt(e); // a tap, not a drag
  });

  const ray = new Raycaster();
  const ndc = new Vector2();
  function clickAt(e: PointerEvent) {
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(meshes)[0];
    if (!hit) return;
    const i = hit.object.userData.index as number;
    // nearest equivalent rotation for card i
    const k = Math.round((rot - i * SLOT) / (Math.PI * 2));
    target = i * SLOT + k * Math.PI * 2;
    idleFrames = 0;
  }

  host.tabIndex = 0;
  host.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    autoplay = false;
    const step = e.key === "ArrowRight" ? 1 : -1;
    target = (Math.round(rot / SLOT) + step) * SLOT;
    idleFrames = 0;
  });

  let active = -1;
  let visible = true;
  new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting)).observe(host);

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;

    if (!dragging) {
      if (target !== null) {
        rot += (target - rot) * 0.09;
        if (Math.abs(target - rot) < 0.0005) target = null;
      } else {
        rot += vel;
        vel *= 0.93;
        if (Math.abs(vel) < 0.0006) {
          const snap = Math.round(rot / SLOT) * SLOT;
          rot += (snap - rot) * 0.08;
          idleFrames++;
          if (autoplay && idleFrames > 240) {
            target = snap + SLOT;
            idleFrames = 0;
          }
        }
      }
    }
    ring.rotation.y = rot;

    for (const m of meshes) {
      const mat = m.material as MeshBasicMaterial;
      if (mat.map && mat.opacity < 1) mat.opacity = Math.min(1, mat.opacity + 0.04);
    }

    const i = (((Math.round(rot / SLOT) % N) + N) % N) % slides.length;
    if (i !== active) {
      active = i;
      opts.onActive?.(slides[i]!.theme);
    }
    renderer.render(scene, camera);
  }
  frame();
  return { stopAutoplay: () => (autoplay = false) };
}

function drawCard(img: HTMLImageElement | null, theme: Theme, W: number, H: number): CanvasTexture {
  const c = theme.colors;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fillStyle = fill;
    g.fill();
  };

  g.beginPath();
  g.roundRect(0, 0, W, H, 36);
  g.clip();

  // Photo as a quiet backdrop, washed into the theme background.
  // Themes without one get their own colours, lit from the top by the accent.
  if (img) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const iw = img.naturalWidth * s;
    const ih = img.naturalHeight * s;
    g.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
  } else {
    g.fillStyle = c.bg;
    g.fillRect(0, 0, W, H);
    const glow = g.createRadialGradient(W / 2, -H * 0.1, 0, W / 2, -H * 0.1, H * 0.8);
    glow.addColorStop(0, hexA(c.accent, 0.9));
    glow.addColorStop(1, hexA(c.accent, 0));
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);
  }
  const wash = g.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, hexA(c.bg, 0.45));
  wash.addColorStop(0.35, hexA(c.bg, 0.78));
  wash.addColorStop(1, hexA(c.bg, 0.92));
  g.fillStyle = wash;
  g.fillRect(0, 0, W, H);

  g.fillStyle = c.text;
  g.font = '600 46px "Familjen Grotesk", sans-serif';
  g.fillText(theme.name, 36, 78);

  // A small FACEIT-style profile page in the theme's colours.
  const X = 28, Y = 112, PW = W - 56, PH = H - Y - 28;
  g.save();
  g.beginPath();
  g.roundRect(X, Y, PW, PH, 16);
  g.clip();
  g.fillStyle = c.bg;
  g.fillRect(X, Y, PW, PH);

  // top bar
  g.fillStyle = hexA("#000000", 0.28);
  g.fillRect(X, Y, PW, 46);
  box(X + 18, Y + 18, 58, 10, 3, c.text);
  [0, 1, 2].forEach((i) => box(X + 104 + i * 52, Y + 19, 38, 8, 3, c.textMuted));
  box(X + PW - 96, Y + 11, 80, 24, 6, c.accent);

  // left column: avatar card
  const LX = X + 16, LY = Y + 62, LW = 150;
  box(LX, LY, LW, 210, 10, c.surface);
  g.beginPath();
  g.arc(LX + LW / 2, LY + 62, 38, 0, Math.PI * 2);
  g.fillStyle = c.surfaceRaised;
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = c.accent;
  g.stroke();
  box(LX + 30, LY + 118, 90, 11, 3, c.text);
  box(LX + 40, LY + 138, 70, 8, 3, c.textMuted);
  box(LX + 16, LY + 166, LW - 32, 26, 6, c.surfaceRaised);
  box(LX, LY + 222, LW, 140, 10, c.surface);
  [0, 1, 2, 3].forEach((i) => box(LX + 16, LY + 244 + i * 28, 60 + ((i * 23) % 50), 8, 3, c.textMuted));

  // main column: tabs, stats, match history
  const MX = LX + LW + 14, MW = X + PW - 16 - MX;
  ["Overview", "Matches", "Stats"].forEach((t, i) => {
    g.fillStyle = i === 0 ? c.text : c.textMuted;
    g.font = '700 15px "Atkinson Hyperlegible Next", sans-serif';
    g.fillText(t, MX + i * 86, LY + 14);
  });
  g.fillStyle = c.accent;
  g.fillRect(MX, LY + 24, 70, 3);
  g.fillStyle = c.border;
  g.fillRect(MX, LY + 27, MW, 1);

  box(MX, LY + 40, MW, 78, 10, c.surface);
  [["58%", "Win rate"], ["1.14", "K/D"], ["83.2", "ADR"]].forEach(([v, l], i) => {
    const x = MX + 16 + i * (MW / 3);
    g.fillStyle = c.text;
    g.font = '700 24px "Atkinson Hyperlegible Next", sans-serif';
    g.fillText(v!, x, LY + 78);
    g.fillStyle = c.textMuted;
    g.font = '400 13px "Atkinson Hyperlegible Next", sans-serif';
    g.fillText(l!, x, LY + 100);
  });

  const rows: [boolean, string, string, string][] = [
    [true, "13 : 9", "Mirage", "+24"], [false, "10 : 13", "Ancient", "-19"],
    [true, "13 : 4", "Nuke", "+22"], [true, "16 : 14", "Inferno", "+21"],
    [false, "7 : 13", "Dust 2", "-23"], [true, "13 : 11", "Anubis", "+20"],
    [true, "13 : 6", "Train", "+25"], [false, "11 : 13", "Vertigo", "-18"],
  ];
  rows.forEach(([win, score, map, elo], i) => {
    const y = LY + 132 + i * 56;
    box(MX, y, MW, 48, 6, c.surface);
    g.fillStyle = win ? c.win : c.loss;
    g.fillRect(MX, y, 4, 48);
    g.font = '700 15px "Atkinson Hyperlegible Next", sans-serif';
    g.fillText(win ? "W" : "L", MX + 16, y + 30);
    g.fillStyle = c.text;
    g.fillText(score, MX + 44, y + 30);
    g.fillStyle = c.textMuted;
    g.font = '400 14px "Atkinson Hyperlegible Next", sans-serif';
    g.fillText(map, MX + 118, y + 30);
    g.fillStyle = win ? c.win : c.loss;
    g.font = '700 14px "Atkinson Hyperlegible Next", sans-serif';
    g.fillText(elo, MX + MW - 44, y + 30);
  });
  g.restore();
  g.lineWidth = 2;
  g.strokeStyle = hexA(c.text, 0.12);
  g.beginPath();
  g.roundRect(X, Y, PW, PH, 16);
  g.stroke();

  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = RepeatWrapping;
  tex.repeat.x = -1; // seen from inside the cylinder
  return tex;
}

function hexA(hex: string, a: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
