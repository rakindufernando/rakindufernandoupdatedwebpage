import type { Feed } from "./phoneFeed";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export type PhoneScene = { setActive: (active: boolean) => void; dispose: () => void };
export type Pose = {
  pitch: number; yaw: number; roll: number; height: number; scale: number;
  highlight: number; keyX: number; keyY: number;
};

// Use one clock and the same angles for the WebGL and CSS 3D renderers.
export function phoneMotion(host: HTMLElement, feed: Feed, draw: (pose: Pose, time: number, delta: number) => void) {
  const motion = { turn: 0, pointerX: 0, pointerY: 0, scroll: 0 };
  const pose: Pose = { pitch: 0, yaw: 0, roll: 0, height: 0, scale: 1, highlight: 0, keyX: -3, keyY: 4 };
  // A longer front view keeps the post readable between the two half turns.
  const rotation = gsap.timeline({ paused: true, repeat: -1 })
    .to(motion, { turn: Math.PI, duration: 3.15, ease: "power2.inOut" }, 4.8)
    .to(motion, { turn: 2 * Math.PI, duration: 3.15, ease: "power2.inOut" }, "+=0.55");
  const scroll = ScrollTrigger.create({
    trigger: host.closest("section"), start: "top top", endTrigger: host, end: "bottom top",
    onUpdate: self => { motion.scroll = self.progress; },
  });
  const pointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    motion.pointerX = 2 * event.clientX / window.innerWidth - 1;
    motion.pointerY = 2 * event.clientY / window.innerHeight - 1;
  };
  const reset = () => { motion.pointerX = motion.pointerY = 0; };

  let running = false, t = 0, rotationTime = 0, previous = 0, nextFrame = 0;
  let x = 0, y = 0, progress = 0;
  const tick = (now: number) => {
    if (now + .001 < nextFrame) return;
    const delta = previous ? Math.min(.1, now - previous) : 1 / 60;
    nextFrame = Math.max(nextFrame + 1 / 60, now + .001);
    previous = now;
    t += delta;
    if (!feed.browsing) rotationTime += delta;
    rotation.totalTime(rotationTime);
    const follow = 1 - Math.exp(-5.2 * delta);
    x += (motion.pointerX - x) * follow;
    y += (motion.pointerY - y) * follow;
    progress += (motion.scroll - progress) * (1 - Math.exp(-9 * delta));
    pose.pitch = -.055 + y * .12 + .023 * Math.sin(t * .9) - progress * .23;
    pose.yaw = motion.turn - .27 + x * .30 + .085 * Math.sin(t * .75) + progress * 1.17;
    pose.roll = -.10 + x * .045 + .025 * Math.cos(t * .88) + progress * .22;
    pose.height = 12 * Math.sin(t * 1.28) - 25 * progress;
    pose.scale = 1 - .15 * progress;
    pose.highlight = .155 * Math.sin(t * .83) + x * .07;
    pose.keyX = -3 + 2.2 * Math.sin(.78 * t);
    pose.keyY = 4 + y;
    feed.advance(delta, pose.yaw);
    draw(pose, t, delta);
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
    pose, setActive,
    dispose() {
      setActive(false);
      rotation.kill();
      scroll.kill();
    },
  };
}

// Browsers without a WebGL context can still composite the handset's faces.
export function createCssPhone(button: HTMLButtonElement, feed: Feed): PhoneScene {
  const body = button.querySelector<HTMLElement>(".phone-still")!;
  const viewport = document.createElement("span");
  viewport.className = "phone-window";
  const track = document.createElement("span");
  viewport.append(track);
  body.querySelector(".phone-display")!.append(viewport);
  const motion = phoneMotion(button, feed, p => {
    const { first, second, offset } = feed.frame;
    if (track.firstChild !== first || track.lastChild !== second) {
      if (first === second) track.replaceChildren(first);
      else track.replaceChildren(first, second);
    }
    track.style.transform = "translateY(" + (-100 * offset) + "%)";
    body.style.transform = `translate(-50%, -50%) perspective(1100px) translateY(${-p.height / 8.78}%) rotateZ(${-p.roll}rad) rotateX(${-p.pitch}rad) rotateY(${p.yaw}rad) scale(${p.scale})`;
    body.style.setProperty("--glint", `${p.highlight * 240}%`);
  });
  body.classList.add("css-phone");
  return {
    setActive: motion.setActive,
    dispose() {
      motion.dispose();
      viewport.remove();
      body.classList.remove("css-phone");
      body.style.removeProperty("transform");
      body.style.removeProperty("--glint");
    },
  };
}
