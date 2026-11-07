"use client";

import { useContext, useEffect, useRef } from "react";
import { MotionPreference } from "../MotionPreference";

export default function PhotographyCamera() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paused = useContext(MotionPreference);
  useEffect(() => {
    const canvas = canvasRef.current;
    const root = canvas?.closest<HTMLElement>(".raki-experience");
    if (!canvas || !root || paused) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compact = window.matchMedia("(max-width: 900px), (pointer: coarse)");
    let generation = 0, disposed = false, cleanup: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      generation++; cleanup?.(); cleanup = undefined; clearTimeout(timer);
      if (reduced.matches || disposed) return;
      const current = generation;
      timer = setTimeout(() => {
        if (disposed || generation !== current || reduced.matches) return;
        try {
          const context = canvas.getContext("webgl2", { alpha: true, antialias: !compact.matches, powerPreference: compact.matches ? "low-power" : "default" });
          if (!context) { root.dataset.cameraError = "WebGL2 unavailable"; return; }
        } catch {
          root.dataset.cameraError = "WebGL2 unavailable";
          return;
        }
        void import("./camera-runtime").then(({ mountCameraScene }) => {
        if (disposed || generation !== current || reduced.matches) return;
        cleanup = mountCameraScene(root, canvas, compact.matches);
      }).catch((error) => {
        if (disposed || generation !== current) return;
        cleanup?.(); delete root.dataset.camera; root.dataset.cameraError = error instanceof Error ? error.message : "Camera import failed";
      }); }, 120);
    };
    reduced.addEventListener("change", update); compact.addEventListener("change", update);
    canvas.addEventListener("webglcontextrestored", update); update();
    return () => { disposed = true; generation++; clearTimeout(timer); cleanup?.(); reduced.removeEventListener("change", update); compact.removeEventListener("change", update); canvas.removeEventListener("webglcontextrestored", update); };
  }, [paused]);
  return <div className="raki-camera-stage" aria-hidden="true"><canvas className="raki-camera-canvas" ref={canvasRef} /><div className="raki-camera-vignette" /></div>;
}
