/* eslint-disable @next/next/no-img-element -- Preserve the original POS screenshots. */
import type { CaseScreen } from "../case-study/ScreenGallery";

export default function ScreenFigure({ screen, className = "" }: { screen: CaseScreen; className?: string }) {
  return <figure className={`pos-screen ${className}`} id={screen.id} data-case-screen={screen.id}>
    <a className="pos-screen-frame" href={screen.src} data-case-open={screen.id} target="_blank" rel="noopener noreferrer" aria-label={`Open POS System ${screen.label} screenshot at full size`} data-tilt>
      <img src={screen.src} alt={`POS System ${screen.label}, original desktop application screenshot`} width={screen.width} height={screen.height} loading="lazy" decoding="async" />
    </a>
    <figcaption><span className="pos-screen-number">{screen.id.slice(-2)}</span><h3>{screen.label}</h3><a href={screen.src} data-case-open={screen.id} target="_blank" rel="noopener noreferrer" aria-label={`Inspect ${screen.label} screenshot`}>Inspect screen <span aria-hidden="true">+</span></a></figcaption>
  </figure>;
}
