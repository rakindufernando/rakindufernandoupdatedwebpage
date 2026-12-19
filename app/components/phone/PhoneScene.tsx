import { createRoot, extend, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { DirectionalLight, MathUtils, HemisphereLight } from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { buildHandset } from "./handset";

extend({ DirectionalLight, HemisphereLight });
gsap.registerPlugin(ScrollTrigger);

export type PhoneScene = { setActive: (active: boolean) => void; dispose: () => void };
type Motion = { turn: number; pointerX: number; pointerY: number; scroll: number };

function Phone({ model, motion }: { model: ReturnType<typeof buildHandset>; motion: Motion }) {
  const key = useRef<DirectionalLight>(null);
  const pose = useRef({ x: 0, y: 0, scroll: 0 });

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const p = pose.current;
    p.x = MathUtils.damp(p.x, motion.pointerX, 5.2, delta);
    p.y = MathUtils.damp(p.y, motion.pointerY, 5.2, delta);
    p.scroll = MathUtils.damp(p.scroll, motion.scroll, 9, delta);
    model.group.rotation.set(
      -.055 + p.y * .12 + .023 * Math.sin(t * .9) - p.scroll * .23,
      motion.turn - .27 + p.x * .30 + .085 * Math.sin(t * .75) + p.scroll * 1.17,
      -.10 + p.x * .045 + .025 * Math.cos(t * .88) + p.scroll * .22, "ZXY",
    );
    model.group.position.setY(12 * Math.sin(t * 1.28) - 25 * p.scroll);
    model.group.scale.setScalar(1 - .15 * p.scroll);
    model.setHighlight(.155 * Math.sin(t * .83) + p.x * .07);
    if (key.current) key.current.position.set(-3 + 2.2 * Math.sin(.78 * t), 4 + p.y, 2.4);
  });

  return (
    <>
      <primitive object={model.group} />
      <hemisphereLight args={[0xdcebff, 0x283752, .7]} />
      <directionalLight ref={key} color="#e8f6ff" intensity={2.1} />
      <directionalLight color="#16edff" intensity={3.1} position={[4, 1.2, -2.8]} />
    </>
  );
}

export async function createPhoneScene(
  canvas: HTMLCanvasElement, context: WebGL2RenderingContext,
  artwork: HTMLImageElement, controls: HTMLImageElement, ready: () => void,
): Promise<PhoneScene> {
  const root = createRoot(canvas);
  const size = () => ({ width: canvas.clientWidth, height: canvas.clientHeight, left: 0, top: 0 });
  const maxDpr = () => Math.min(window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches ? 1.5 : 2);
  const model = buildHandset(artwork, controls);
  try {
    await root.configure({
      gl: { context, alpha: true, antialias: false }, flat: true, frameloop: "never",
      size: size(), dpr: maxDpr(), camera: { fov: 24, near: 1000, far: 3600, position: [0, 0, 2380] },
    });
  } catch (error) {
    root.unmount();
    model.dispose();
    throw error;
  }

  const motion: Motion = { turn: 0, pointerX: 0, pointerY: 0, scroll: 0 };
  const store = root.render(<Phone model={model} motion={motion} />);
  // A longer front view keeps the post readable between the two half turns.
  const rotation = gsap.timeline({ paused: true, repeat: -1 })
    .to(motion, { turn: Math.PI, duration: 3.15, ease: "power2.inOut" }, 4.8)
    .to(motion, { turn: 2 * Math.PI, duration: 3.15, ease: "power2.inOut" }, "+=0.55");
  const scroll = ScrollTrigger.create({
    trigger: canvas.closest("section"), start: "top top", endTrigger: canvas, end: "bottom top",
    onUpdate: self => { motion.scroll = self.progress; },
  });
  const pointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    motion.pointerX = 2 * event.clientX / window.innerWidth - 1;
    motion.pointerY = 2 * event.clientY / window.innerHeight - 1;
  };
  const reset = () => { motion.pointerX = motion.pointerY = 0; };
  const resize = new ResizeObserver(() => {
    const next = size();
    if (next.width && next.height) store.getState().setSize(next.width, next.height);
  });
  resize.observe(canvas);

  // Share GSAP's clock with Fiber. Hidden tabs, the gallery and offscreen
  // sections stop the clock without advancing the phone on return.
  let running = false, revealed = false, elapsed = 0, previous = 0, nextFrame = 0;
  let slow = 0, samples = 0;
  const tick = (now: number) => {
    if (now + .001 < nextFrame) return;
    const delta = previous ? now - previous : 1 / 60;
    nextFrame = Math.max(nextFrame + 1 / 60, now + .001);
    previous = now;
    elapsed += Math.min(.1, delta);
    rotation.totalTime(elapsed);
    const state = store.getState();
    state.advance(elapsed, false);
    if (!revealed && state.gl.info.render.calls > 0) { revealed = true; ready(); }
    if (!revealed || state.viewport.dpr <= 1) return;
    if (delta > .022) slow++;
    if (++samples === 60) {
      if (slow > 15) state.setDpr(Math.max(1, state.viewport.dpr - .25));
      samples = slow = 0;
    }
  };
  const setActive = (active: boolean) => {
    if (active === running) return;
    running = active;
    if (active) {
      previous = nextFrame = 0;
      window.addEventListener("pointermove", pointer, { passive: true });
      document.addEventListener("pointerleave", reset);
      gsap.ticker.add(tick);
    } else {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", pointer);
      document.removeEventListener("pointerleave", reset);
      reset();
    }
  };
  return {
    setActive,
    dispose() {
      setActive(false);
      resize.disconnect();
      rotation.kill();
      scroll.kill();
      root.unmount();
      model.dispose();
    },
  };
}
