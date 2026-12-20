import type { Project } from "../../lib/portfolio";

const selection = [
  { id: "project-29", title: "All Saints’ Day", detail: "SJCUM Media" },
  { id: "project-34", title: "Uyana Champions Trophy 2026", detail: "SJCUM Media • 2nd runners-up" },
  { id: "project-19", title: "Raki Studios", detail: "Logo design" },
  { id: "project-32", title: "May Feast of Our Lady", detail: "St. Joseph’s Church, Uyana" },
];

// Only the strip between the Facebook header and the bottom tabs moves.
// Prepare it once per design. The first poster maps pixel for pixel into it.
function post(image: HTMLImageElement, ui: HTMLCanvasElement, caption?: typeof selection[number]) {
  const panel = document.createElement("canvas");
  panel.width = caption ? 780 : image.naturalWidth;
  const scale = panel.width / 390;
  panel.height = Math.round(632 * scale);
  const g = panel.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(ui, 0, 336, 1170, 1896, 0, 0, panel.width, panel.height);
  const w = Math.min(panel.width, Math.round(487.5 * scale * image.naturalWidth / image.naturalHeight));
  const h = Math.round(w * image.naturalHeight / image.naturalWidth);
  const top = Math.round(578 * scale) - h;
  if (caption) {
    g.save();
    g.scale(scale, scale);
    g.fillStyle = "#17191d";
    g.fillRect(0, 0, 266, 65);
    g.fillRect(0, 65, 390, top / scale - 65);
    g.fillStyle = "#00f0ff";
    g.beginPath(); g.arc(35, 35, 21, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#061016";
    g.font = "bold 17px Arial"; g.fillText("RF", 24, 41);
    g.fillStyle = "#fafbff"; g.font = "bold 18px Arial"; g.fillText("Rakindu Fernando", 67, 32);
    g.fillStyle = "#b5bcc8"; g.font = "13px Arial"; g.fillText("Graphic Design ·", 67, 51);
    g.drawImage(ui, 468, 451, 43, 43, 172, 39, 14, 14);
    g.fillStyle = "#f4f5f8";
    if (top / scale > 146) {
      g.font = "bold 20px Arial"; g.fillText(caption.title, 15, 98);
      g.font = "16px Arial"; g.fillText(caption.detail, 15, 126);
      g.fillStyle = "#72b6ff"; g.fillText("#SJCUMMedia   #PosterDesign", 15, 157);
    } else {
      g.font = "16px Arial"; g.fillText(caption.title + "  ·  " + caption.detail, 15, 78, 360);
    }
    g.restore();
  }
  g.drawImage(image, Math.round((panel.width - w) / 2), top, w, h);
  return panel;
}

export function createFeed(
  host: HTMLButtonElement, project: Project, projects: Project[], artwork: HTMLImageElement,
  controls: HTMLImageElement, select: (p: Project) => void,
) {
  const ui = document.createElement("canvas");
  ui.width = controls.naturalWidth;
  ui.height = controls.naturalHeight;
  ui.getContext("2d")!.drawImage(controls, 0, 0, ui.width, ui.height);
  const pages = [{ project, panel: post(artwork, ui) }];
  let cancelled = false;
  // The initial view never waits for another poster to load.
  async function loadPosts() {
    for (const item of selection) {
      const entry = projects.find(p => p.id === item.id);
      if (cancelled || !entry) continue;
      const image = new Image();
      image.fetchPriority = "low";
      image.src = entry.images[0];
      try {
        await image.decode();
        if (!cancelled) pages.push({ project: entry, panel: post(image, ui, item) });
      } catch { /* Skip an unavailable design without interrupting the feed. */ }
    }
  }
  void loadPosts();

  let index = 0, target = 0, direction = 1, elapsed = 0, duration = 1;
  let hold = 2.6, manual = 0, selected = 0, facing = true;
  const frame = { first: pages[0].panel, second: pages[0].panel, offset: 0 };
  function move(step: number, automatic = false) {
    if (!facing || pages.length < 2 || target !== index) return false;
    const next = index + step;
    if (!automatic && (next < 0 || next >= pages.length)) return false;
    target = next % pages.length;
    direction = step;
    elapsed = 0;
    duration = automatic ? 1.05 : .55;
    if (!automatic) manual = 4;
    return true;
  }

  function advance(delta: number, yaw: number) {
    facing = Math.cos(yaw) > .78;
    manual = Math.max(0, manual - delta);
    if (index === target && facing && !manual) {
      hold -= delta;
      if (hold <= 0) move(1, true);
    }
    if (index === target) {
      frame.first = frame.second = pages[index].panel;
      frame.offset = 0;
      return;
    }
    elapsed += delta;
    const t = Math.min(1, elapsed / duration);
    const progress = t * t * (3 - 2 * t);
    frame.first = pages[direction > 0 ? index : target].panel;
    frame.second = pages[direction > 0 ? target : index].panel;
    frame.offset = direction > 0 ? progress : 1 - progress;
    if (t >= .5 && selected !== target) {
      selected = target;
      select(pages[selected].project);
    }
    if (t === 1) { index = target; hold = 2.65; }
  }
  const touchArea = host.querySelector<HTMLElement>(".phone-touch")!;
  let originY = 0, swiped = false;
  const down = (event: PointerEvent) => {
    originY = event.clientY;
    swiped = false;
    touchArea.setPointerCapture(event.pointerId);
  };
  const up = (event: PointerEvent) => {
    const distance = originY - event.clientY;
    swiped = Math.abs(distance) > 22;
    if (swiped) move(Math.sign(distance));
  };
  const click = (event: MouseEvent) => {
    if (swiped && event.detail) { event.preventDefault(); event.stopPropagation(); }
    swiped = false;
  };
  const wheel = (event: WheelEvent) => {
    if (event.ctrlKey || !event.deltaY || !facing) return;
    if (move(Math.sign(event.deltaY)) || (manual && index !== target)) event.preventDefault();
  };
  const key = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (move(event.key === "ArrowDown" ? 1 : -1)) event.preventDefault();
    }
  };
  host.classList.add("has-feed");
  touchArea.addEventListener("pointerdown", down);
  touchArea.addEventListener("pointerup", up);
  touchArea.addEventListener("click", click);
  touchArea.addEventListener("wheel", wheel, { passive: false });
  host.addEventListener("keydown", key);
  return {
    ui, frame, advance, get browsing() { return manual > 0; },
    dispose() {
      cancelled = true;
      host.classList.remove("has-feed");
      touchArea.removeEventListener("pointerdown", down);
      touchArea.removeEventListener("pointerup", up);
      touchArea.removeEventListener("click", click);
      touchArea.removeEventListener("wheel", wheel);
      host.removeEventListener("keydown", key);
    },
  };
}

export type Feed = ReturnType<typeof createFeed>;
