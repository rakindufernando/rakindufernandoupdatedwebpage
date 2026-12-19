/* eslint-disable @next/next/no-img-element -- WebGL and the static screen share the original image elements. */
"use client";

import { useContext, useEffect, useRef, useSyncExternalStore } from "react";
import type { Project } from "../../lib/portfolio";
import { MotionPreference } from "../MotionPreference";
import type { PhoneScene } from "./PhoneScene";

const reduced = "(prefers-reduced-motion: reduce)";
function watchMotion(change: () => void) {
  const query = window.matchMedia(reduced);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

export default function FeaturedPhone({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const host = useRef<HTMLButtonElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const screen = useRef<HTMLImageElement>(null);
  const paused = useContext(MotionPreference);
  const reduceMotion = useSyncExternalStore(watchMotion, () => window.matchMedia(reduced).matches, () => true);

  useEffect(() => {
    const button = host.current, artwork = poster.current, controls = screen.current;
    if (!button || !artwork || !controls || paused || reduceMotion) return;

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    let scene: PhoneScene | undefined;
    let visible = false, started = false, cancelled = false;

    const stop = () => {
      if (cancelled) return;
      cancelled = true;
      button.removeAttribute("data-rendered");
      scene?.dispose();
      canvas.remove();
    };
    const active = () => visible && !document.hidden && !document.body.classList.contains("modal-open");
    const start = async () => {
      started = true;
      const context = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" });
      if (!context) return;
      const [{ createPhoneScene }] = await Promise.all([import("./PhoneScene"), artwork.decode(), controls.decode()]);
      if (cancelled) return;
      button.append(canvas);
      const model = await createPhoneScene(canvas, context, artwork, controls, () => {
        if (!cancelled) button.dataset.rendered = "true";
      });
      if (cancelled) return model.dispose();
      scene = model;
      scene.setActive(active());
    };
    const sync = () => {
      if (cancelled) return;
      if (!started && active()) void start().catch(stop);
      else scene?.setActive(active());
    };
    const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    const modal = new MutationObserver(sync);
    view.observe(button);
    modal.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", sync);
    canvas.addEventListener("webglcontextlost", stop, { once: true });
    return () => {
      view.disconnect();
      modal.disconnect();
      document.removeEventListener("visibilitychange", sync);
      canvas.removeEventListener("webglcontextlost", stop);
      stop();
    };
  }, [paused, reduceMotion, project]);

  return (
    <button ref={host} type="button" className="featured-phone" aria-haspopup="dialog"
      aria-label={`Open featured poster, ${project.title}`} onClick={onOpen}>
      <span className="phone-still">
        <span className="phone-display">
          <img ref={poster} src={project.images[0]} alt={project.title} decoding="async" fetchPriority="high" />
          <img ref={screen} src="/media/graphic-design/social-screen.svg" alt="" decoding="async" />
        </span>
      </span>
    </button>
  );
}
