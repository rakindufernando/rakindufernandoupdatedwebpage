/* eslint-disable @next/next/no-img-element -- Preserve the original design screenshots. */
"use client";

import { useState } from "react";
import { screens } from "../../lib/techtrend-screens.json";

export default function FigmaPreview({ embedUrl }: { embedUrl: string }) {
  const [interactive, setInteractive] = useState(false);
  return <div className="tt-figma-frame tt-media-reveal">
    <div className="tt-embed-bar"><span>TechTrend / Figma</span><span>{interactive ? "Interactive preview" : "Original design preview"}</span></div>
    <div className="tt-figma-controls">
      <p>Browse the original screens here or load the interactive Figma file.</p>
      <button type="button" className="button tt-outline-button" aria-expanded={interactive} aria-controls="tt-figma-interactive" onClick={() => setInteractive(value => !value)}>{interactive ? "Close interactive preview" : "Load interactive Figma preview"}</button>
    </div>
    <div className="tt-figma-screens" aria-label="Original TechTrend design preview">
      {[screens[10], screens[25], screens[18]].map(screen => <a key={screen.id} href={screen.src} data-screen-open={screen.id} target="_blank" rel="noopener noreferrer" aria-label={`Inspect TechTrend ${screen.label} screen`}><img src={screen.src} width={screen.width} height={screen.height} alt={`TechTrend ${screen.label} original interface`} loading="lazy" decoding="async" /><span>{screen.label}</span></a>)}
    </div>
    <div id="tt-figma-interactive" hidden={!interactive}>{interactive && <><p className="tt-figma-help">If Figma cannot load, use the original screens above or open the file in a new tab.</p><iframe src={embedUrl} title="TechTrend interactive Figma design and prototype" loading="lazy" allowFullScreen /></>}</div>
  </div>;
}
