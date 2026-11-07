/* eslint-disable @next/next/no-img-element -- Render original photographs without cropping or recompression. */
"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import type gsap from "gsap";
import { collections, filterPhotos, photoDate, photos, publicationDate } from "../../lib/photography";
import { MotionPreference } from "../MotionPreference";

export default function PhotographyGallery() {
  const [query, setQuery] = useState("");
  const [collection, setCollection] = useState("all");
  const paused = useContext(MotionPreference);
  const archiveRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const visible = useMemo(() => filterPhotos(photos, query, collection), [query, collection]);
  const filtered = query !== "" || collection !== "all";
  const reset = () => { setQuery(""); setCollection("all"); searchRef.current?.focus({ preventScroll: true }); };

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let media: gsap.MatchMedia | undefined;
    const initialize = async () => {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled || !archiveRef.current) return;
      gsap.registerPlugin(ScrollTrigger);
      media = gsap.matchMedia();
      media.add({ reduced: "(prefers-reduced-motion: reduce)", desktop: "(min-width: 1024px) and (hover: hover) and (pointer: fine)" }, context => {
        if (context.conditions!.reduced) return;
        const desktop = context.conditions!.desktop;
        const cards = Array.from(archiveRef.current!.querySelectorAll<HTMLElement>(".raki-photo"));
        const listeners: (() => void)[] = [];
        // The figure enters in perspective. The image resolves its mask independently.
        cards.forEach((card, index) => {
          const link = card.querySelector<HTMLElement>(".raki-photo-link");
          const image = card.querySelector("img");
          gsap.from(card, { y: desktop ? 48 : 14, rotationX: desktop ? 5 : 0, rotationY: desktop ? (index % 2 ? -2 : 2) : 0, transformPerspective: 1600, duration: 1.15, ease: "power3.out", clearProps: "transform", scrollTrigger: { trigger: card, start: "top 96%", once: true } });
          if (image) gsap.from(image, { clipPath: "inset(0 0 12% 0)", duration: 1.35, ease: "power3.out", clearProps: "clipPath", scrollTrigger: { trigger: card, start: "top 94%", once: true } });
          if (desktop && link) {
            let rect: DOMRect | undefined, frame = 0, x = 0, y = 0;
            const enter = () => { rect = link.getBoundingClientRect(); };
            const move = (event: PointerEvent) => {
              if (event.pointerType === "touch" || !rect) return;
              x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
              y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
              if (!frame) frame = requestAnimationFrame(() => { frame = 0; link.style.setProperty("--photo-rx", `${-y * 2}deg`); link.style.setProperty("--photo-ry", `${x * 2.5}deg`); });
            };
            const leave = () => { cancelAnimationFrame(frame); frame = 0; rect = undefined; link.style.removeProperty("--photo-rx"); link.style.removeProperty("--photo-ry"); };
            link.addEventListener("pointerenter", enter); link.addEventListener("pointermove", move, { passive: true }); link.addEventListener("pointerleave", leave);
            listeners.push(() => { leave(); link.removeEventListener("pointerenter", enter); link.removeEventListener("pointermove", move); link.removeEventListener("pointerleave", leave); });
          }
        });
        // Filtering changes the background timeline's end point.
        ScrollTrigger.refresh();
        return () => listeners.forEach(remove => remove());
      }, archiveRef.current);
    };
    void initialize().catch(() => media?.revert());
    return () => { cancelled = true; media?.revert(); };
  }, [visible, paused]);

  return <section ref={archiveRef} id="photographs" className="raki-section raki-archive" aria-labelledby="raki-archive-title">
    <header className="raki-section-head raki-reveal"><p className="raki-kicker">01 / The photographic archive</p><div><h2 id="raki-archive-title">The stories<br /><em>we keep.</em></h2><p>An archive of people, places and moments. Explore every original photograph, or follow a story to its complete album.</p></div></header>
    <div className="raki-filter-tabs" role="group" aria-label="Filter photography collections"><button type="button" aria-pressed={collection === "all"} onClick={() => setCollection("all")}>All stories <sup>{photos.length}</sup></button>{collections.map(item => <button key={item.id} type="button" aria-pressed={collection === item.id} onClick={() => setCollection(item.id)}>{item.name} <sup>{photos.filter(photo => photo.collection === item.id).length}</sup></button>)}</div>
    <div className="raki-gallery-tools">
      <label className="raki-search"><span className="sr-only">Search photographs by name, collection, place or date</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input ref={searchRef} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search names, collections, dates…" aria-controls="raki-photo-results" /></label>
      <label className="raki-select">Collection <select value={collection} onChange={event => setCollection(event.target.value)} aria-controls="raki-photo-results"><option value="all">All photographs</option>{collections.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <button className="raki-reset" type="button" onClick={reset} disabled={!filtered}>Reset<span aria-hidden="true"> ↺</span></button>
    </div>
    <div className="raki-results-meta"><p role="status" aria-live="polite" aria-atomic="true">{String(visible.length).padStart(2, "0")} <span>of {photos.length} stories{filtered ? " found" : ""}</span></p><span>Newest to oldest · Facebook publication · UTC <span aria-hidden="true">↓</span></span></div>
    <div id="raki-photo-results">
      {visible.length ? <div className="raki-masonry" data-order="newest-first">{visible.map((photo, index) => <figure className="raki-photo" id={photo.id} key={photo.id} data-date={publicationDate(photo) ?? undefined} data-orientation={photo.height > photo.width ? "portrait" : "landscape"}><div className="raki-photo-index" aria-hidden="true"><span>{String(index + 1).padStart(2, "0")}</span><i /><span>{collections.find(item => item.id === photo.collection)?.name}</span></div>
        <a className="raki-photo-link" href={photo.src} data-photo-open={photo.id} target="_blank" rel="noopener noreferrer" aria-label={`Open photograph ${photo.title}`}><img src={photo.src} alt={photo.title} width={photo.width} height={photo.height} loading="lazy" decoding="async" /><span className="raki-photo-open" aria-hidden="true"><span>Open photograph</span><b>↗</b></span></a>
        <figcaption><div><span>{publicationDate(photo) ? <time dateTime={publicationDate(photo)!} title="Facebook publication date (UTC)">{photoDate(photo)}</time> : <span>Publication date unverified</span>} / {collections.find(item => item.id === photo.collection)?.name}</span><h3>{photo.caption}</h3></div><a className="raki-album-link" href={photo.albumUrl} target="_blank" rel="noopener noreferrer" aria-label={`View the full album for ${photo.title} on Facebook`}>View album ↗<span className="sr-only"> in a new tab</span></a></figcaption>
      </figure>)}</div> : <div className="raki-empty"><h3>No photographs match that search.</h3><p>Try a name, place, year or another collection.</p><button type="button" onClick={reset}>Show all photographs</button></div>}
    </div>
  </section>;
}
