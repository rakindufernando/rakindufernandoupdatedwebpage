/* eslint-disable @next/next/no-img-element -- WebGL and the static screen share the original image elements. */
"use client";

import { useContext, useEffect, useEffectEvent, useRef, useSyncExternalStore } from "react";
import type { Project } from "../../lib/portfolio";
import { MotionPreference } from "../MotionPreference";
import type { Feed } from "./phoneFeed";
import type { PhoneScene } from "./phoneMotion";

const reduced = "(prefers-reduced-motion: reduce)";
function watchMotion(change: () => void) {
  const query = window.matchMedia(reduced);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

export default function FeaturedPhone({ project, projects, onOpen }: { project: Project; projects: Project[]; onOpen: (project: Project) => void }) {
  const host = useRef<HTMLButtonElement>(null);
  const selected = useRef(project);
  const poster = useRef<HTMLImageElement>(null);
  const screen = useRef<HTMLImageElement>(null);
  const paused = useContext(MotionPreference);
  const reduceMotion = useSyncExternalStore(watchMotion, () => window.matchMedia(reduced).matches, () => true);
  // Back navigation can rehydrate the same projects as new objects. The
  // running feed should only restart for a different cover or motion setting.
  const getCollection = useEffectEvent(() => ({ cover: project, collection: projects }));
  const coverPath = project.images[0];

  useEffect(() => {
    const button = host.current, artwork = poster.current, controls = screen.current;
    if (!button || !artwork || !controls || paused || reduceMotion) return;
    const { cover, collection } = getCollection();

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    let feed: Feed | undefined;
    const select = (item: Project) => {
      selected.current = item;
      button.setAttribute("aria-label", "Open featured poster, " + item.title);
    };
    let scene: PhoneScene | undefined;
    let visible = false, started = false, cancelled = false, fallback = false;

    const stop = () => {
      button.removeAttribute("data-rendered");
      scene?.dispose();
      scene = undefined;
      canvas.remove();
    };
    const active = () => visible && !document.hidden && !document.body.classList.contains("modal-open");
    const startFallback = () => {
      if (cancelled || fallback || !feed) return;
      fallback = true;
      stop();
      void import("./phoneMotion").then(({ createCssPhone }) => {
        if (cancelled || !feed) return;
        scene = createCssPhone(button, feed);
        scene.setActive(active());
      }).catch(stop);
    };
    const start = async () => {
      started = true;
      const [{ createFeed }] = await Promise.all([import("./phoneFeed"), artwork.decode(), controls.decode()]);
      if (cancelled) return;
      feed = createFeed(button, cover, collection, artwork, controls, select);
      const context = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" });
      if (!context) return startFallback();
      const { createPhoneScene } = await import("./PhoneScene");
      if (cancelled || fallback) return;
      button.append(canvas);
      const model = await createPhoneScene(canvas, context, feed, () => {
        if (!cancelled && !fallback) button.dataset.rendered = "true";
      });
      if (cancelled || fallback) return model.dispose();
      scene = model;
      scene.setActive(active());
    };
    const sync = () => {
      if (cancelled) return;
      if (!started && active()) void start().catch(startFallback);
      else scene?.setActive(active());
    };
    const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    const modal = new MutationObserver(sync);
    view.observe(button);
    modal.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", sync);
    canvas.addEventListener("webglcontextlost", startFallback, { once: true });
    return () => {
      cancelled = true;
      view.disconnect();
      modal.disconnect();
      document.removeEventListener("visibilitychange", sync);
      canvas.removeEventListener("webglcontextlost", startFallback);
      stop();
      feed?.dispose();
      select(cover);
    };
  }, [paused, reduceMotion, coverPath]);

  return (
    <button ref={host} type="button" className="featured-phone" aria-haspopup="dialog"
      aria-label={`Open featured poster, ${project.title}`} aria-keyshortcuts="ArrowUp ArrowDown" onClick={() => onOpen(selected.current)}>
      <span className="phone-touch" aria-hidden="true" />
      <span className="phone-still">
        <span className="phone-sides" aria-hidden="true" />
        <span className="phone-ends" aria-hidden="true" />
        <span className="phone-display">
          <img ref={poster} src={coverPath} alt={project.title} decoding="async" fetchPriority="high" />
          <img ref={screen} src="/media/graphic-design/social-screen.svg" alt="" decoding="async" />
        </span>
      </span>
    </button>
  );
}
