/* eslint-disable @next/next/no-img-element -- Preserve the complete original photography files. */
"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { photoDate, publicationDate, photos, type Photo } from "../../lib/photography";

export function PhotoViewer({ photo, active, select, close, sequence = photos }: { photo: Photo; active: number; select: (index: number) => void; close: () => void; sequence?: readonly Photo[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [zoom, setZoom] = useState(false);
  const position = sequence.findIndex(item => item.id === photos[active].id);
  const step = (direction: number) => {
    setZoom(false);
    const next = sequence[(position + direction + sequence.length) % sequence.length];
    select(photos.findIndex(item => item.id === next.id));
  };
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    document.body.classList.add("modal-open");
    return () => { dialog.close(); document.body.classList.remove("modal-open"); if (opener?.isConnected) opener.focus({ preventScroll: true }); };
  }, []);
  return <dialog className="raki-lightbox" ref={dialogRef} aria-labelledby="raki-viewer-title"
    onCancel={event => { event.preventDefault(); close(); }}
    onKeyDown={event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); step(event.key === "ArrowRight" ? 1 : -1); }
    }}>
    <header className="raki-viewer-header"><span>Raki Studios <span className="raki-viewer-slash">/</span> Photography</span><button type="button" autoFocus onClick={close} aria-label="Close photograph">Close <span aria-hidden="true">×</span></button></header>
    <div className={`raki-viewer-stage ${zoom ? "is-zoomed" : ""}`}
      onTouchStart={event => { touch.current = !zoom && event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; }}
      onTouchCancel={() => { touch.current = null; }}
      onTouchEnd={event => {
        if (touch.current && event.changedTouches.length === 1) {
          const dx = event.changedTouches[0].clientX - touch.current.x, dy = event.changedTouches[0].clientY - touch.current.y;
          if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
        }
        touch.current = null;
      }}>
      <img key={photo.id} src={photo.src} width={photo.width} height={photo.height} alt={photo.title} decoding="async" />
    </div>
    <div className="raki-viewer-bottom"><div className="raki-viewer-caption"><p aria-live="polite" aria-atomic="true">{String(position + 1).padStart(2, "0")} / {sequence.length} <span><time dateTime={publicationDate(photo) ?? undefined}>{photoDate(photo)}</time></span></p><h2 id="raki-viewer-title">{photo.caption}</h2></div><nav className="raki-viewer-controls" aria-label="Photograph navigation"><button type="button" onClick={() => step(-1)} aria-label="Previous photograph">Previous</button><button type="button" onClick={() => step(1)} aria-label="Next photograph">Next</button><button type="button" onClick={() => setZoom(value => !value)} aria-pressed={zoom}>{zoom ? "Fit photograph" : "Zoom photograph"}</button><a href={photo.albumUrl} target="_blank" rel="noopener noreferrer">View full album<span className="sr-only"> on Facebook in a new tab</span></a><a href={photo.src} target="_blank" rel="noopener noreferrer">Open original<span className="sr-only"> in a new tab</span></a></nav></div>
  </dialog>;
}

export default function PhotographyLightbox({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<number | null>(null);
  const [sequence, setSequence] = useState<readonly Photo[]>(photos);
  useEffect(() => {
    const sync = () => {
      const index = photos.findIndex(photo => `#${photo.id}` === window.location.hash);
      const ids: unknown = window.history.state?.rakiPhotoIds;
      const matches = Array.isArray(ids) ? photos.filter(photo => ids.includes(photo.id)) : photos;
      setSequence(index >= 0 && matches.some(photo => photo.id === photos[index].id) ? matches : photos);
      setActive(index < 0 ? null : index);
    };
    sync(); window.addEventListener("hashchange", sync); window.addEventListener("popstate", sync);
    return () => { window.removeEventListener("hashchange", sync); window.removeEventListener("popstate", sync); };
  }, []);
  const open = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>("a[data-photo-open]");
    if (!anchor) return;
    const index = photos.findIndex(photo => photo.id === anchor.dataset.photoOpen);
    if (index < 0) return;
    event.preventDefault(); anchor.focus({ preventScroll: true });
    // Search-result navigation follows exactly the visible newest-first photos.
    const grid = anchor.closest(".raki-masonry");
    const ids = grid ? Array.from(grid.querySelectorAll<HTMLAnchorElement>("a[data-photo-open]"), item => item.dataset.photoOpen) : photos.map(photo => photo.id);
    const visible = photos.filter(photo => ids.includes(photo.id));
    setSequence(visible);
    window.history.pushState({ ...window.history.state, rakiLightbox: true, rakiPhotoIds: visible.map(photo => photo.id) }, "", `#${photos[index].id}`);
    setActive(index);
  };
  const select = (index: number) => { window.history.replaceState(window.history.state, "", `#${photos[index].id}`); setActive(index); };
  const close = () => {
    if (window.history.state?.rakiLightbox) window.history.back();
    else { window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search); setActive(null); }
  };
  return <div onClick={open}>{children}{active !== null && <PhotoViewer photo={photos[active]} active={active} sequence={sequence} select={select} close={close} />}</div>;
}
