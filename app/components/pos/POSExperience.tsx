"use client";

import { useContext, useEffect, useRef, type ReactNode } from "react";
import type gsap from "gsap";
import { MotionPreference } from "../MotionPreference";
import ScreenGallery from "../case-study/ScreenGallery";
import { screens } from "../../lib/pos-screens.json";

export default function POSExperience({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const paused = useContext(MotionPreference);

  useEffect(() => {
    if (paused) return;
    let cancelled = false;
    let media: gsap.MatchMedia | undefined;
    let refreshFrame = 0;
    const initialize = async () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      await document.fonts?.ready;
      if (cancelled) return;
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled || !rootRef.current) return;
      gsap.registerPlugin(ScrollTrigger);
      const root = rootRef.current;
      media = gsap.matchMedia();
      media.add({ reduced: "(prefers-reduced-motion: reduce)", wide: "(min-width: 1100px) and (min-height: 820px)", fine: "(hover: hover) and (pointer: fine)" }, (context) => {
        const { reduced, wide, fine } = context.conditions!;
        if (reduced) return;
        const cinematic = wide && fine;
        const cleanup: (() => void)[] = [];
        const select = gsap.utils.selector(root);

        gsap.from(select(".pos-hero-title > span"), { y: 28, rotationX: 9, transformPerspective: 1000, duration: 1, stagger: .09, ease: "power3.out", clearProps: "transform" });
        gsap.from(select(".pos-hero-window"), { y: cinematic ? 55 : 18, rotationY: cinematic ? -5 : 0, transformPerspective: 1400, duration: 1.2, ease: "power3.out", clearProps: "transform" });

        select(".pos-reveal, .pos-section-title").forEach((item: HTMLElement) => {
          if (item.getBoundingClientRect().top < window.innerHeight) return;
          gsap.from(item, { y: cinematic ? 34 : 14, opacity: .25, duration: .85, ease: "power3.out", clearProps: "transform,opacity", scrollTrigger: { trigger: item, start: "top 94%", once: true } });
        });
        select(".pos-stagger").forEach((group: HTMLElement) => {
          if (group.getBoundingClientRect().top < window.innerHeight) return;
          gsap.from(Array.from(group.children), { y: cinematic ? 40 : 16, rotationX: cinematic ? 5 : 0, transformPerspective: 1000, opacity: .3, duration: .85, stagger: .075, ease: "power3.out", clearProps: "transform,opacity", scrollTrigger: { trigger: group, start: "top 92%", once: true } });
        });
        select(".pos-mask").forEach((item: HTMLElement) => {
          gsap.from(item, { clipPath: cinematic ? "inset(7% 4% 7% 4% round 22px)" : "inset(2% 0% 2% 0% round 12px)", duration: 1.2, ease: "power3.out", clearProps: "clipPath", scrollTrigger: { trigger: item, start: "top 90%", once: true } });
        });
        select(".pos-architecture-layer").forEach((layer: HTMLElement, index: number) => {
          gsap.from(layer, { x: cinematic ? (index % 2 ? 24 : -24) : 0, y: cinematic ? 20 : 12, opacity: .3, duration: .8, clearProps: "transform,opacity", scrollTrigger: { trigger: layer, start: "top 92%", once: true } });
        });
        gsap.from(select(".pos-architecture-flow"), { scaleY: 0, transformOrigin: "top", ease: "none", scrollTrigger: { trigger: root.querySelector(".pos-architecture"), start: "top 75%", end: "bottom 65%", scrub: .6 } });

        if (cinematic) {
          gsap.to(select(".pos-hero-depth"), { y: 45, ease: "none", scrollTrigger: { trigger: root.querySelector(".pos-hero"), start: "top top", end: "bottom top", scrub: .8 } });
          gsap.to(select(".pos-hero-orbit"), { y: -45, ease: "none", scrollTrigger: { trigger: root.querySelector(".pos-hero"), start: "top top", end: "bottom top", scrub: .9 } });

          const cashier = root.querySelector<HTMLElement>(".pos-cashier-stage");
          const frames = cashier?.querySelectorAll<HTMLElement>(".pos-cashier-stack .pos-screen");
          const selectFrame = cashier?.querySelector<HTMLSelectElement>(".pos-cashier-select");
          if (cashier && frames?.length && selectFrame) {
            cashier.classList.add("pos-cashier-motion");
            // Do not pin if zoom or larger text makes this stage taller than the viewport.
            if (cashier.offsetHeight <= window.innerHeight - 140) {
              gsap.set(frames[1], { autoAlpha: 0 });
              const timeline = gsap.timeline({ scrollTrigger: { trigger: cashier, start: "top 112px", end: "+=1050", pin: true, scrub: .65, anticipatePin: 1,
                onUpdate: (self) => { selectFrame.value = self.progress < .5 ? "0" : "1"; },
              } });
              timeline.to({}, { duration: .35 })
                .to(frames[0], { autoAlpha: 0, scale: .97, y: -20, duration: .65 })
                .fromTo(frames[1], { autoAlpha: 0, y: 35, scale: .96 }, { autoAlpha: 1, y: 0, scale: 1, duration: .65 }, "<")
                .to({}, { duration: .35 });
              const choose = () => {
                const trigger = timeline.scrollTrigger;
                if (trigger) window.scrollTo({ top: Number(selectFrame.value) ? trigger.end : trigger.start, behavior: "instant" });
              };
              selectFrame.addEventListener("change", choose);
              cleanup.push(() => selectFrame.removeEventListener("change", choose));
            } else cashier.classList.remove("pos-cashier-motion");
            cleanup.push(() => cashier.classList.remove("pos-cashier-motion"));
          }

          const stage = root.querySelector<HTMLElement>(".pos-admin-stage");
          const viewport = root.querySelector<HTMLElement>(".pos-admin-viewport");
          const track = root.querySelector<HTMLElement>(".pos-admin-track");
          if (stage && viewport && track) {
            stage.classList.add("pos-horizontal");
            if (stage.offsetHeight <= window.innerHeight - 140) {
              const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
              const timeline = gsap.timeline({ scrollTrigger: { trigger: stage, start: "top 112px", end: () => `+=${Math.max(distance(), 1)}`, pin: true, scrub: .65, anticipatePin: 1, invalidateOnRefresh: true } });
              timeline.to(track, { x: () => -distance(), duration: 1, ease: "none" }, 0)
                .fromTo(stage.querySelector(".pos-track-progress span"), { scaleX: 0 }, { scaleX: 1, duration: 1, ease: "none" }, 0);
              const focus = (event: FocusEvent) => {
                const frame = (event.target as HTMLElement).closest<HTMLElement>(".pos-screen");
                const trigger = timeline.scrollTrigger;
                if (!frame || !trigger || !distance()) return;
                const fraction = Math.min(1, Math.max(0, (frame.offsetLeft - (viewport.clientWidth - frame.offsetWidth) / 2) / distance()));
                window.scrollTo({ top: trigger.start + fraction * (trigger.end - trigger.start), behavior: "instant" });
              };
              track.addEventListener("focusin", focus);
              cleanup.push(() => track.removeEventListener("focusin", focus));
            } else stage.classList.remove("pos-horizontal");
            cleanup.push(() => stage.classList.remove("pos-horizontal"));
          }
        }

        const refresh = () => {
          cancelAnimationFrame(refreshFrame);
          refreshFrame = requestAnimationFrame(() => { if (!cancelled) ScrollTrigger.refresh(); });
        };
        root.addEventListener("toggle", refresh, true);
        cleanup.push(() => root.removeEventListener("toggle", refresh, true));
        refresh();
        return () => { cancelAnimationFrame(refreshFrame); cleanup.forEach((dispose) => dispose()); };
      }, root);
    };
    void initialize().catch(() => {
      media?.revert();
      rootRef.current?.querySelectorAll(".pos-horizontal, .pos-cashier-motion").forEach((element) => element.classList.remove("pos-horizontal", "pos-cashier-motion"));
    });
    return () => { cancelled = true; cancelAnimationFrame(refreshFrame); media?.revert(); };
  }, [paused]);

  return <ScreenGallery name="POS System" screens={screens}><div ref={rootRef} className="pos-case">{children}</div></ScreenGallery>;
}
