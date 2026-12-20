"use client";

import Link from "./SiteLink";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Scene from "./Scene";
import Navigation from "./Navigation";
import { MotionPreference } from "./MotionPreference";
import { usePortfolioMotion } from "./usePortfolioMotion";

export default function PortfolioShell({ children, categoryPage = false, personality = "", background = "portfolio" }: { children: ReactNode; categoryPage?: boolean; personality?: string; background?: "portfolio" | "custom" }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  usePortfolioMotion(rootRef, paused);
  useEffect(() => {
    // Streaming and font loading can finish after the browser's first anchor jump.
    let cancelled = false;
    const hash = window.location.hash.slice(1);
    if (!hash || hash.startsWith("project-")) return;
    const restore = () => {
      if (cancelled || window.location.hash.slice(1) !== hash) return;
      document.getElementById(hash)?.scrollIntoView({ behavior: "instant", block: "start" });
    };
    // A delayed font or load event must not pull someone back after they scroll.
    const stopRestoring = () => { cancelled = true; };
    const keyboard = (event: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Tab"].includes(event.key)) stopRestoring();
    };
    window.addEventListener("wheel", stopRestoring, { passive: true });
    window.addEventListener("touchstart", stopRestoring, { passive: true });
    window.addEventListener("pointerdown", stopRestoring, { passive: true });
    window.addEventListener("keydown", keyboard);
    const frame = requestAnimationFrame(restore);
    const timer = window.setTimeout(restore, 150);
    void document.fonts.ready.then(restore);
    window.addEventListener("load", restore, { once: true });
    return () => {
      cancelled = true; cancelAnimationFrame(frame); window.clearTimeout(timer); window.removeEventListener("load", restore);
      window.removeEventListener("wheel", stopRestoring); window.removeEventListener("touchstart", stopRestoring);
      window.removeEventListener("pointerdown", stopRestoring); window.removeEventListener("keydown", keyboard);
    };
  }, []);
  return (
    <div ref={rootRef} data-motion={paused ? "paused" : "enabled"} className={`site-shell ${categoryPage ? "category-page" : ""} ${personality}`}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      {background === "portfolio" && <Scene paused={paused} behindPhone={categoryPage && personality === "editorial"} />}
      <button className="motion-toggle" aria-pressed={paused} onClick={() => setPaused((value) => !value)} aria-label={paused ? "Resume motion" : "Pause motion"}><span aria-hidden="true">{paused ? "▷" : "Ⅱ"}</span> {paused ? "Resume motion" : "Pause motion"}</button>
      <div className="noise" aria-hidden="true" />
      <div className="scroll-progress" aria-hidden="true" />
      <Navigation categoryPage={categoryPage} />
      <main id="main-content" tabIndex={-1}><MotionPreference.Provider value={paused}>{children}</MotionPreference.Provider></main>
      <footer><Link className="brand" href="/#home" aria-label="Rakindu Fernando home"><span>R</span>F</Link><p>DESIGNED AND DEVELOPED BY RAKINDU FERNANDO WITH OPENAI</p><a href={categoryPage ? "#category-top" : "#home"}>Back to top ↑</a></footer>
    </div>
  );
}
