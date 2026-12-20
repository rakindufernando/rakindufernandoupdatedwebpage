import type { Feed } from "./phoneFeed";
import {
  CanvasTexture, EquirectangularReflectionMapping, ShaderMaterial, SRGBColorSpace, Texture,
} from "three";

// A small, local studio panorama. Three prefilters it once for the different
// roughnesses of the titanium, frosted back and polished camera rings.
export function studioMap() {
  const image = document.createElement("canvas");
  image.width = 512;
  image.height = 256;
  const ctx = image.getContext("2d")!;
  const backdrop = ctx.createLinearGradient(0, 0, 0, 256);
  backdrop.addColorStop(0, "#e3f1ff");
  backdrop.addColorStop(.32, "#6a7484");
  backdrop.addColorStop(.52, "#0e1220");
  backdrop.addColorStop(.75, "#394760");
  backdrop.addColorStop(1, "#090c14");
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, 512, 256);
  const softbox = (x: number, y: number, w: number, h: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  };
  softbox(12, 46, 43, 145, "#f3faff");
  softbox(62, 56, 5, 134, "#bbe8ff");
  softbox(100, 80, 24, 154, "#00d8ff");
  softbox(184, 46, 58, 48, "#ffffff");
  softbox(254, 26, 16, 198, "#ccfaff");
  softbox(313, 86, 42, 119, "#ecf0ff");
  softbox(366, 80, 8, 121, "#ffffff");
  softbox(432, 40, 18, 158, "#85a4ff");
  softbox(456, 164, 52, 14, "#9cecff");
  const texture = new CanvasTexture(image);
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function imageMap(element: HTMLImageElement | HTMLCanvasElement) {
  const texture = new Texture(element);
  // The unlit display shader samples and outputs the same sRGB values directly.
  texture.anisotropy = 2;
  texture.needsUpdate = true;
  return texture;
}

// Preserve the navigation bars while the two visible posts slide underneath.
export function displayMaterial(feed: Feed) {
  const ui = imageMap(feed.ui);
  const textures = new Map<HTMLCanvasElement, Texture>();
  const texture = (panel: HTMLCanvasElement) => {
    if (!textures.has(panel)) textures.set(panel, imageMap(panel));
    return textures.get(panel)!;
  };
  const first = { value: texture(feed.frame.first) };
  const second = { value: first.value };
  const offset = { value: 0 };
  const light = { value: 0 };
  const material = new ShaderMaterial({
    uniforms: { ui: { value: ui }, first, second, offset, light },
    toneMapped: false,
    vertexShader: `
      varying vec2 screenUV;
      varying vec3 eye;
      varying vec3 surface;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        eye = -view.xyz;
        surface = normalMatrix * normal;
        screenUV = uv;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      varying vec2 screenUV;
      varying vec3 eye;
      varying vec3 surface;
      uniform sampler2D ui;
      uniform sampler2D first;
      uniform sampler2D second;
      uniform float offset;
      uniform float light;
      void main() {
        float y = (844.0 * (1.0 - screenUV.y) - 112.0) / 632.0;
        float row = y + offset;
        if (y < 0.0 || y >= 1.0) gl_FragColor = texture2D(ui, screenUV, -0.35);
        else if (row < 1.0) gl_FragColor = texture2D(first, vec2(screenUV.x, 1.0-row), -0.35);
        else gl_FragColor = texture2D(second, vec2(screenUV.x, 2.0-row), -0.35);

        vec3 V = normalize(eye);
        vec3 N = normalize(surface);
        vec3 R = reflect(-V, N);
        float grazing = pow(1.0 - clamp(dot(V,N), 0.0, 1.0), 4.0);
        float d = dot(R.xy, vec2(0.86, -0.5)) + light;
        float band = smoothstep(0.43, 0.68, -d) * (1.0 - smoothstep(0.68, 0.71, -d));
        float edge = smoothstep(0.94, 1.0, abs(2.0 * screenUV.x - 1.0));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.78,0.92,1.0),
          0.070 * band + 0.42 * grazing + 0.060 * edge);
      }
    `,
  });
  return {
    material, light,
    update() {
      first.value = texture(feed.frame.first);
      second.value = texture(feed.frame.second);
      offset.value = feed.frame.offset;
    },
    dispose() {
      textures.forEach(map => map.dispose());
      ui.dispose();
    },
  };
}

// The large rear panel is satin glass. Its broad studio reflections only
// need a view vector and a soft light strip, without per-pixel PBR sampling.
export function satinMaterial(light: { value: number }) {
  return new ShaderMaterial({
    uniforms: { light },
    vertexShader: `
      varying vec3 reflection;
      varying float rim;
      void main() {
        vec4 view = modelViewMatrix * vec4(position,1.0);
        vec3 N = normalize(normalMatrix * normal);
        vec3 V = normalize(-view.xyz);
        reflection = reflect(-V,N);
        rim = pow(1.0 - clamp(dot(N,V),0.0,1.0), 3.0);
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      varying vec3 reflection;
      varying float rim;
      uniform float light;
      void main() {
        float strip = dot(reflection.xy, vec2(.52, .86)) + light;
        float sheen = 1.0 - smoothstep(.02, .48, abs(strip + .16));
        vec3 base = mix(vec3(.105,.14,.19), vec3(.29,.355,.44), sheen);
        base += .075 * reflection.y + rim * vec3(.17,.35,.46);
        gl_FragColor = vec4(base, 1.0);
      }
    `,
  });
}

// The apparent depth of each lens shifts with the view angle. All three
// cameras share one material and a single set of aperture and coating details.
export function lensMaterial() {
  return new ShaderMaterial({
    vertexShader: `
      varying vec2 surface;
      varying vec2 shift;
      void main() {
        surface = uv * 2.0 - 1.0;
        vec4 view = modelViewMatrix * vec4(position,1.0);
        shift = reflect(normalize(view.xyz), normalMatrix * normal).xy;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      varying vec2 surface;
      varying vec2 shift;
      void main() {
        vec2 p = surface - shift * .085;
        float r = length(p);
        float rim = smoothstep(.91, .97, length(surface));
        float iris = smoothstep(.30, .43, r) * (1.0 - smoothstep(.46, .63, r));
        vec3 lens = vec3(.027, .032, .054) + rim * vec3(.11,.12,.14);
        lens += iris * vec3(.052,.099,.235) * (1.0 - p.y);
        lens += vec3(.065,.08,.14) * (1.0 - smoothstep(0.0,.036,abs(r-.695)));
        vec2 spot = surface + shift * .32;
        lens += vec3(.57,.72,.87) * (1.0 - smoothstep(0.0,.16,length(spot - vec2(-.24,.27))));
        lens += vec3(.16,.21,.34) * (1.0 - smoothstep(0.0,.23,length(spot + vec2(-.22,.18))));
        lens += vec3(.065,.08,.12) * smoothstep(.0,.7,spot.y-spot.x) * (1.0-rim);
        gl_FragColor = vec4(lens,1.0);
      }
    `,
  });
}
