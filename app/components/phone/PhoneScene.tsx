import { createRoot, extend, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { DirectionalLight, HemisphereLight } from "three";
import { buildHandset } from "./handset";
import type { Feed } from "./phoneFeed";
import { phoneMotion, type PhoneScene, type Pose } from "./phoneMotion";

extend({ DirectionalLight, HemisphereLight });

function Phone({ model, pose }: { model: ReturnType<typeof buildHandset>; pose: Pose }) {
  const key = useRef<DirectionalLight>(null);
  useFrame(() => {
    model.group.rotation.set(pose.pitch, pose.yaw, pose.roll, "ZXY");
    model.group.position.setY(pose.height);
    model.group.scale.setScalar(pose.scale);
    model.setHighlight(pose.highlight);
    if (key.current) key.current.position.set(pose.keyX, pose.keyY, 2.4);
  });

  return (
    <>
      <primitive object={model.group} />
      <hemisphereLight args={[0xdcebff, 0x283752, .7]} />
      <directionalLight ref={key} color="#e8f6ff" intensity={2.1} />
      <directionalLight color="#16edff" intensity={3.1} position={[4, 1.2, -2.8]} />
    </>
  );
}

export async function createPhoneScene(
  canvas: HTMLCanvasElement, context: WebGL2RenderingContext,
  feed: Feed, ready: () => void,
): Promise<PhoneScene> {
  const root = createRoot(canvas);
  const size = () => ({ width: canvas.clientWidth, height: canvas.clientHeight, left: 0, top: 0 });
  const maxDpr = () => Math.min(window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches ? 1.5 : 2);
  const model = buildHandset(feed);
  try {
    await root.configure({
      gl: { context, alpha: true, antialias: false }, flat: true, frameloop: "never",
      size: size(), dpr: maxDpr(), camera: { fov: 24, near: 1000, far: 3600, position: [0, 0, 2380] },
    });
  } catch (error) {
    root.unmount();
    model.dispose();
    throw error;
  }

  let revealed = false, slow = 0, samples = 0;
  const motion = phoneMotion(canvas, feed, (_, elapsed, delta) => {
    model.updateDisplay();
    const state = store.getState();
    state.advance(elapsed, false);
    if (!revealed && state.gl.info.render.calls > 0) { revealed = true; ready(); }
    if (!revealed || state.viewport.dpr <= 1) return;
    if (delta > .022) slow++;
    if (++samples === 60) {
      if (slow > 15) state.setDpr(Math.max(1, state.viewport.dpr - .25));
      samples = slow = 0;
    }
  });
  const store = root.render(<Phone model={model} pose={motion.pose} />);
  const resize = new ResizeObserver(() => {
    const next = size();
    if (next.width && next.height) store.getState().setSize(next.width, next.height);
  });
  resize.observe(canvas);

  return {
    setActive: motion.setActive,
    dispose() {
      motion.dispose();
      resize.disconnect();
      root.unmount();
      model.dispose();
    },
  };
}
