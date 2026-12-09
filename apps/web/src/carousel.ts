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
  image: string;
}

interface Options {
  onActive?: (theme: Theme) => void;
}

/**
 * Curved card strip: the camera sits inside a ring and every card is a slice
 * of an open cylinder, so cards bend and grow toward the edges of the screen.
 */
export function mountCarousel(host: HTMLElement, slides: Slide[], opts: Options = {}): boolean {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.prepend(renderer.domElement);
  host.classList.add("is-3d");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    const img = new Image();
    img.decoding = "async";
    img.src = slide.image;
    img.onload = async () => {
      await document.fonts.load('600 52px "Familjen Grotesk"').catch(() => undefined);
      const tex = drawCard(img, slide.theme, CARD_W, CARD_H);
      meshes.forEach((m, i) => {
        if (slides[i % slides.length] !== slide) return;
        const mat = m.material as MeshBasicMaterial;
        mat.map = tex;
        mat.needsUpdate = true;
        mat.opacity = 0.001; // fades in below
      });
    };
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
          if (!reduceMotion && idleFrames > 240) {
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
  return true;
}

function drawCard(img: HTMLImageElement, theme: Theme, W: number, H: number): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  g.beginPath();
  g.roundRect(0, 0, W, H, 36);
  g.clip();

  // cover-fit the photo
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const iw = img.naturalWidth * s;
  const ih = img.naturalHeight * s;
  g.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);

  // foot: fade to the theme background, then name + swatches
  const foot = g.createLinearGradient(0, H * 0.62, 0, H);
  foot.addColorStop(0, "rgba(0,0,0,0)");
  foot.addColorStop(1, theme.colors.bg);
  g.fillStyle = foot;
  g.fillRect(0, H * 0.62, W, H * 0.38);

  g.fillStyle = theme.colors.text;
  g.font = '600 52px "Familjen Grotesk", sans-serif';
  g.fillText(theme.name, 40, H - 74);

  (["bg", "surface", "accent", "text", "win", "loss"] as const).forEach((k, n) => {
    g.beginPath();
    g.arc(52 + n * 34, H - 40, 12, 0, Math.PI * 2);
    g.fillStyle = theme.colors[k];
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = "rgba(255,255,255,0.25)";
    g.stroke();
  });

  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = RepeatWrapping;
  tex.repeat.x = -1; // seen from inside the cylinder
  return tex;
}
