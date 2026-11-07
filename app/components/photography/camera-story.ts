export type CameraProgress = { hero: number; lens: number; studio: number; exit: number };
export type CameraPose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; scale: number; aperture: number; opacity: number; reveal: number; flash: number; light: number; focus: number };
export const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => { const t = clamp(value); return t * t * t * (t * (t * 6 - 15) + 10); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ramp = (value: number, from: number, to: number) => smooth((value - from) / (to - from));

/** Deterministic optical choreography. No scroll-direction state, accumulated rotation,
 * React updates or independent smoothing. The same scroll position always has the same pose. */
export function sampleCameraStory(progress: CameraProgress, compact: boolean, aspect: number): CameraPose {
  const hero = smooth(progress.hero), lens = clamp(progress.lens);
  const width = 12 * Math.tan(34 * Math.PI / 360) * Math.max(.35, aspect);
  const scale = compact ? Math.min(.52, width * .29) : Math.min(1.15, width * .205);
  const pose: CameraPose = {
    x: mix(compact ? 0 : Math.min(1.35, width * .22), .27 * scale, hero),
    y: mix(compact ? -1.7 : -.7, .04 * scale, hero), z: 0,
    rx: mix(.19, -.045, hero), ry: mix(-.6, .12, hero), rz: mix(-.11, 0, hero),
    scale, aperture: .76, opacity: 1, reveal: 0, flash: 0, light: mix(.6, 1, hero), focus: 0,
  };
  if (lens > 0) {
    const align = ramp(lens, 0, .22);
    pose.x = mix(pose.x, .27 * scale, align); pose.y = mix(pose.y, .04 * scale, align);
    pose.rx *= 1 - align; pose.ry *= 1 - align; pose.rz *= 1 - align;
    // Dolly the physical lens up to 0.3 units from the optical viewpoint.
    // Compute distance from actual model scale so no aspect ratio crosses the near plane.
    pose.z = ramp(lens, .14, .7) * (12 - 2.816 * scale - .32);
    pose.aperture = lens < .58 ? mix(.76, 0, ramp(lens, .28, .56)) : ramp(lens, .58, .87);
    pose.reveal = ramp(lens, .69, .95);
    pose.opacity = 1 - ramp(lens, .8, .97);
    pose.flash = compact ? 0 : Math.max(0, 1 - Math.abs(lens - .815) / .018) * .08;
    pose.light = 1 - ramp(lens, .5, .85) * .65;
    pose.focus = ramp(lens, .1, .6);
  }
  if (progress.studio > 0 && progress.studio < 1 && lens > .97) {
    const t = clamp(progress.studio), visible = ramp(t, 0, .2) * (1 - ramp(t, .72, 1));
    pose.x = compact ? .4 : -2; pose.y = -.4 + t * .9; pose.z = -1.8;
    pose.scale = compact ? .5 : 1.06; pose.rx = -.16 + t * .1; pose.ry = 2.15 + t * .65; pose.rz = -.08;
    pose.opacity = visible * (compact ? .16 : .43); pose.aperture = .8; pose.light = .5;
  }
  if (progress.exit > 0) {
    const t = clamp(progress.exit);
    pose.x = mix(compact ? .6 : 2.5, compact ? 1.2 : 4, smooth(t)); pose.y = -.2 - t; pose.z = -1.5 - smooth(t) * 4;
    pose.rx = -.15; pose.ry = -.45 - t * .55; pose.rz = -.08; pose.scale = compact ? .5 : .95;
    pose.opacity = ramp(t, 0, .14) * (1 - ramp(t, .22, .85)) * .32;
    pose.light = 1 - smooth(t);
  }
  return pose;
}
