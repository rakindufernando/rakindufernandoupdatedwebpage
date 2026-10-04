/* eslint-disable @next/next/no-img-element -- View original screenshots without transformations. */
"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

export type CaseScreen = { id: string; label: string; src: string; width: number; height: number };

function Viewer({ name, screens, active, select, close }: { name: string; screens: CaseScreen[]; active: number; select: (index: number) => void; close: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const screen = screens[active];
  const step = (direction: number) => select((active + direction + screens.length) % screens.length);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    document.body.classList.add("modal-open");
    return () => {
      dialog.close();
      document.body.classList.remove("modal-open");
      opener?.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={dialogRef} className="case-viewer" aria-labelledby="case-viewer-title"
    onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}
    onKeyDown={(event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); step(event.key === "ArrowRight" ? 1 : -1); }
    }}>
    <div className="case-viewer-panel">
      <header><div><p>{name} / Original screenshot</p><h2 id="case-viewer-title">{screen.label}</h2></div><button type="button" autoFocus onClick={close} aria-label="Close screenshot viewer">Close ×</button></header>
      <div className="case-viewer-image"
        onTouchCancel={() => { swipe.current = null; }}
        onTouchStart={(event) => { swipe.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; }}
        onTouchEnd={(event) => {
          if (swipe.current && event.changedTouches.length === 1) {
            const dx = event.changedTouches[0].clientX - swipe.current.x;
            const dy = event.changedTouches[0].clientY - swipe.current.y;
            if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
          }
          swipe.current = null;
        }}>
        <img src={screen.src} alt={`${name} ${screen.label}, complete original screenshot`} width={screen.width} height={screen.height} decoding="async" />
      </div>
      <nav className="case-viewer-controls" aria-label="Screenshot navigation"><button type="button" onClick={() => step(-1)}>Previous</button><span aria-live="polite" aria-atomic="true">{active + 1} / {screens.length}</span><button type="button" onClick={() => step(1)}>Next</button><a href={screen.src} target="_blank" rel="noopener noreferrer">Open original<span className="sr-only"> in a new tab</span></a></nav>
    </div>
  </dialog>;
}

/** A progressively enhanced gallery. Image links work before JavaScript loads. */
export default function ScreenGallery({ name, screens, children }: { name: string; screens: CaseScreen[]; children: ReactNode }) {
  const [selected, setSelected] = useState<number | null>(null);
  useEffect(() => {
    const sync = () => {
      const index = screens.findIndex((screen) => `#${screen.id}` === window.location.hash);
      setSelected(index < 0 ? null : index);
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => { window.removeEventListener("popstate", sync); window.removeEventListener("hashchange", sync); };
  }, [screens]);

  const open = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>("a[data-case-open]");
    if (!link) return;
    const index = screens.findIndex((screen) => screen.id === link.dataset.caseOpen);
    if (index < 0) return;
    event.preventDefault();
    link.focus({ preventScroll: true });
    window.history.pushState({ ...window.history.state, caseStudyGallery: name }, "", `#${screens[index].id}`);
    setSelected(index);
  };
  const select = (index: number) => {
    window.history.replaceState(window.history.state, "", `#${screens[index].id}`);
    setSelected(index);
  };
  const close = () => {
    if (window.history.state?.caseStudyGallery === name) window.history.back();
    else {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      setSelected(null);
    }
  };
  return <div className="case-gallery" onClick={open}>{children}{selected !== null && <Viewer name={name} screens={screens} active={selected} select={select} close={close} />}</div>;
}
