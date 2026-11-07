"use client";

import { useContext, useEffect, useRef, type ReactNode } from "react";
import type gsap from "gsap";
import { MotionPreference } from "../MotionPreference";
import PhotographyLightbox from "./PhotographyLightbox";
import PhotographyCamera from "./PhotographyCamera";

export default function PhotographyExperience({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const paused = useContext(MotionPreference);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let media: gsap.MatchMedia | undefined;
    const initialize = async () => {
      await document.fonts?.ready;
      if (cancelled) return;
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled || !rootRef.current) return;
      const root = rootRef.current;
      gsap.registerPlugin(ScrollTrigger); media = gsap.matchMedia();
      media.add({ reduced: "(prefers-reduced-motion: reduce)", desktop: "(min-width: 901px) and (hover: hover) and (pointer: fine)" }, context => {
        if (context.conditions!.reduced) return;
        const desktop = context.conditions!.desktop;
        const select = gsap.utils.selector(root);
        // The camera-ready signal starts the typography on the first rendered frame.
        // A bounded fallback also reveals the page when WebGL is unavailable.
        let started = false;
        const begin = () => context.add(() => {
          if (started) return; started = true;
          gsap.from(select(".raki-title-line > span"), { yPercent: 35, rotationX: desktop ? 9 : 0, transformPerspective: 1400, duration: 1.6, stagger: .12, ease: "power3.out", clearProps: "transform" });
          gsap.from(select(".raki-brand-anchor, .raki-hero-note, .raki-hero-bottom .raki-button"), { y: 12, opacity: .65, delay: .15, duration: 1.2, stagger: .1, clearProps: "transform,opacity" });
        });
        root.addEventListener("raki-camera-ready", begin, { once: true });
        const fallback = window.setTimeout(begin, 700);
        if (root.dataset.camera === "ready") begin();
        select(".raki-reveal").forEach((element: HTMLElement) => {
          if (element.getBoundingClientRect().top < window.innerHeight) return;
          gsap.from(element, { y: desktop ? 42 : 16, opacity: .45, duration: .9, ease: "power3.out", clearProps: "opacity,transform", scrollTrigger: { trigger: element, start: "top 95%", once: true } });
        });
        select(".raki-image-reveal").forEach((element: HTMLElement) => {
          gsap.from(element, { clipPath: "inset(8% 0 8% 0)", duration: 1.35, ease: "power3.out", clearProps: "clipPath", scrollTrigger: { trigger: element, start: "top 94%", once: true } });
        });
        if (desktop) {
          select(".raki-depth").forEach((element: HTMLElement) => {
            gsap.fromTo(element, { y: 28 }, { y: -28, ease: "none", scrollTrigger: { trigger: element, start: "top bottom", end: "bottom top", scrub: .8 } });
          });
          select(".raki-collection-visual").forEach((element: HTMLElement) => {
            gsap.from(element, { rotationX: 5, scale: .95, transformPerspective: 1600, ease: "none", scrollTrigger: { trigger: element, start: "top bottom", end: "center center", scrub: .7 } });
          });
        }
        return () => { window.clearTimeout(fallback); root.removeEventListener("raki-camera-ready", begin); };
      }, root);
    };
    void initialize().catch(() => media?.revert());
    return () => { cancelled = true; media?.revert(); };
  }, [paused]);
  return <PhotographyLightbox><div ref={rootRef} className="raki-experience"><PhotographyCamera />{children}</div></PhotographyLightbox>;
}
