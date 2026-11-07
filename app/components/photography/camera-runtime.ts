import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createStudioCamera } from "./camera-model";
import { sampleCameraStory, type CameraProgress } from "./camera-story";

/** Loaded only after hydration, outside React's render loop. */
export function mountCameraScene(root: HTMLElement, canvas: HTMLCanvasElement, compact: boolean) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: !compact, powerPreference: compact ? "low-power" : "default" });
  if (!context) { root.dataset.cameraError = "WebGL2 unavailable"; return () => {}; }
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: !compact });
  // Keep this reusable canvas's context valid across Pause/Resume and breakpoint changes.
  // Geometry, textures, programs and renderer allocations are still disposed explicitly.
  const emergency: (() => void)[] = [() => renderer.dispose()];
  let finish: (() => void) | undefined;
  try {
  const model = createStudioCamera(compact);
  emergency.push(() => model.dispose());
  const scene = new THREE.Scene();
  const view = new THREE.PerspectiveCamera(34, 1, .06, 80); view.position.z = 12;
  renderer.setClearColor(0x050505, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1 : 1.5));
  scene.add(model.root);

  // Original studio reflection rig, with no bloom passes or external HDR downloads.
  const studio = new THREE.Scene(); studio.background = new THREE.Color("#060606");
  const studioGeometry = new THREE.BoxGeometry(1, 1, 1);
  const studioMaterials: THREE.MeshBasicMaterial[] = [];
  emergency.push(() => { studioGeometry.dispose(); studioMaterials.forEach(item => item.dispose()); });
  const card = (color: string, intensity: number, position: number[], scale: number[]) => {
    const surface = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) }); studioMaterials.push(surface);
    const panel = new THREE.Mesh(studioGeometry, surface); panel.position.set(position[0], position[1], position[2]); panel.scale.set(scale[0], scale[1], scale[2]); studio.add(panel);
  };
  card("#ffffff", 4, [-3, 5, 4], [2, .12, 7]);
  card("#fff2eb", 2, [4, 1, 5], [.1, 5, 2]);
  card("#d91020", 6, [4, 2, -3], [1, 7, .15]);
  card("#e1e0dc", 1.4, [-5, -.5, -1], [.1, 5, 4]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  emergency.push(() => pmrem.dispose());
  const environment = pmrem.fromScene(studio, .04, .1, 30, { size: compact ? 128 : 256 });
  emergency.push(() => environment.dispose());
  scene.environment = environment.texture;
  pmrem.dispose(); studioGeometry.dispose(); studioMaterials.forEach(item => item.dispose()); studio.clear();
  const key = new THREE.DirectionalLight("#fff4ed", 3.3); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new THREE.PointLight("#d91020", 70, 18, 2); rim.position.set(4, 2, -.5); scene.add(rim);
  const fill = new THREE.DirectionalLight("#fffafa", .65); fill.position.set(-4, -.5, 3); scene.add(fill);

  const progress: CameraProgress = { hero: 0, lens: 0, studio: 0, exit: 0 };
  const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 };
  const frame = root.querySelector<HTMLElement>(".raki-camera-stage")!;
  const reveal = root.querySelector<HTMLElement>(".raki-lens-photograph");
  const lensCopy = root.querySelector<HTMLElement>(".raki-lens-copy");
  const flash = root.querySelector<HTMLElement>(".raki-shutter-exposure");
  const slot = root.querySelector<HTMLElement>(".raki-camera-slot");
  let slotCenter = 0;
  let lastWidth = 0, lastHeight = 0;
  let alive = true, request = 0, previous = 0, ready = false, resizing = 0;
  let entered = 0;
  const blocked = () => document.hidden || document.body.classList.contains("modal-open");
  const wake = () => { if (alive && !request && !blocked()) request = requestAnimationFrame(render); };
  const render = (time: number) => {
    request = 0;
    if (!alive || blocked()) return;
    const delta = Math.min((time - previous) / 1000 || .016, .06);
    if (compact && ready && time - previous < 1000 / 30 - 1) { wake(); return; }
    previous = time;
    if (!entered) entered = time;
    const pose = sampleCameraStory(progress, compact, view.aspect);
    if (compact && progress.lens === 0 && slot) {
      const halfHeight = 12 * Math.tan(34 * Math.PI / 360);
      const flowY = (1 - (slotCenter - window.scrollY) / window.innerHeight * 2) * halfHeight;
      pose.y = flowY * (1 - progress.hero) + .04 * pose.scale * progress.hero;
    }
    const damping = 1 - Math.exp(-delta * 4);
    eased.x += (pointer.x - eased.x) * damping; eased.y += (pointer.y - eased.y) * damping;
    const heroMotion = Math.max(0, 1 - progress.hero * 2) * (compact ? .25 : 1);
    const entrance = 1 - Math.pow(1 - Math.min(1, (time - entered) / 1800), 3);
    model.root.position.set(pose.x, pose.y + Math.sin(time * .00042) * .025 * heroMotion, pose.z - (1 - entrance) * heroMotion);
    model.root.rotation.set(pose.rx + eased.y * .055 * heroMotion, pose.ry + (Math.sin(time * .00025) * .045 + eased.x * .1 + (1 - entrance) * .35) * heroMotion, pose.rz);
    model.root.scale.setScalar(pose.scale); model.setAperture(pose.aperture); model.setFocus(pose.focus);
    rim.intensity = 45 + pose.light * 45;
    fill.intensity = .45 + pose.light * .3;
    root.style.setProperty("--optical-progress", String(progress.lens));
    frame.style.opacity = String(pose.opacity * entrance);
    if (reveal) {
      reveal.style.clipPath = `circle(${pose.reveal * 78}% at 50% 50%)`;
      reveal.inert = pose.reveal < .05;
    }
    if (lensCopy) {
      lensCopy.style.opacity = String(1 - Math.min(progress.lens / .3, 1));
      // Once faded, the title and skip link must not cover the photograph or receive focus.
      lensCopy.style.visibility = progress.lens >= .3 ? "hidden" : "visible";
    }
    if (flash) flash.style.opacity = String(pose.flash);
    if (pose.opacity > .001 || !ready) {
      try { renderer.render(scene, view); } catch { cleanup(); return; }
    }
    if (!ready) { ready = true; delete root.dataset.cameraError; root.dataset.camera = "ready"; root.dispatchEvent(new Event("raki-camera-ready")); }
    if (pose.opacity > .001) wake();
  };
  const resize = () => {
    const width = window.innerWidth, height = window.innerHeight;
    if (slot) { const rect = slot.getBoundingClientRect(); slotCenter = rect.top + window.scrollY + rect.height / 2; }
    if (width !== lastWidth || height !== lastHeight) {
      renderer.setSize(width, height, false); view.aspect = width / Math.max(1, height); view.updateProjectionMatrix();
      lastWidth = width; lastHeight = height;
    }
    wake();
  };
  const move = (event: PointerEvent) => {
    if (compact || progress.hero >= .5 || event.pointerType === "touch") return;
    pointer.x = event.clientX / window.innerWidth - .5; pointer.y = event.clientY / window.innerHeight - .5; wake();
  };
  const leave = () => { pointer.x = pointer.y = 0; wake(); };
  const visibility = () => { if (blocked()) { cancelAnimationFrame(request); request = 0; } else { previous = performance.now(); wake(); } };
  const lost = (event: Event) => { event.preventDefault(); cleanup(); };
  gsap.registerPlugin(ScrollTrigger);
  const animations = gsap.context(() => {
    const sequence: [keyof CameraProgress, string, string, string][] = [
      ["hero", ".raki-hero", "top top", "bottom top"],
      ["lens", ".raki-lens-story", "top top", "bottom bottom"],
      ["studio", "#about-raki", "top bottom", "bottom top"],
      ["exit", "#raki-contact", "top bottom", "center center"],
    ];
    for (const [property, selector, start, end] of sequence) {
      const trigger = root.querySelector(selector);
      if (!trigger) continue;
      gsap.to(progress, { [property]: 1, duration: 1, ease: "none", onUpdate: wake,
        scrollTrigger: { trigger, start, end, scrub: compact ? .28 : .55, invalidateOnRefresh: true, onRefresh: wake } });
    }
  }, root);
  emergency.push(() => animations.revert());
  const modalObserver = new MutationObserver(visibility); modalObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  emergency.push(() => modalObserver.disconnect());
  const sizeObserver = new ResizeObserver(() => {
    cancelAnimationFrame(resizing); resizing = requestAnimationFrame(() => { resizing = 0; if (alive) { resize(); ScrollTrigger.refresh(); } });
  }); sizeObserver.observe(root);
  emergency.push(() => sizeObserver.disconnect());
  window.addEventListener("resize", resize, { passive: true });
  root.addEventListener("pointermove", move, { passive: true }); root.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", visibility); canvas.addEventListener("webglcontextlost", lost);
  function cleanup() {
    if (!alive) return; alive = false;
    cancelAnimationFrame(request); cancelAnimationFrame(resizing); animations.revert(); sizeObserver.disconnect(); modalObserver.disconnect();
    window.removeEventListener("resize", resize); root.removeEventListener("pointermove", move); root.removeEventListener("pointerleave", leave);
    document.removeEventListener("visibilitychange", visibility); canvas.removeEventListener("webglcontextlost", lost);
    model.dispose(); environment.dispose(); scene.clear(); renderer.dispose();
    if (reveal) reveal.inert = false;
    delete root.dataset.camera; root.style.removeProperty("--optical-progress"); frame.style.removeProperty("opacity"); reveal?.style.removeProperty("clip-path"); lensCopy?.style.removeProperty("opacity"); lensCopy?.style.removeProperty("visibility"); flash?.style.removeProperty("opacity");
  }
  finish = cleanup;
  resize(); wake();
  return cleanup;
  } catch (error) {
    root.dataset.cameraError = error instanceof Error ? error.message : "Camera initialization failed";
    if (finish) finish(); else emergency.reverse().forEach(dispose => dispose());
    delete root.dataset.camera;
    return () => {};
  }
}
