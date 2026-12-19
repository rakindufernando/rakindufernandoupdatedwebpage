import {
  BufferGeometry, CircleGeometry, Float32BufferAttribute, Group, Material, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Shape, ShapeGeometry, TorusGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { displayMaterial, lensMaterial, satinMaterial, studioMap } from "./phoneMaterials";

function rounded(width: number, height: number, radius: number) {
  const shape = new Shape();
  const x = width / 2 - radius, y = height / 2 - radius;
  const quarter = Math.PI / 2;
  shape.absarc(x, y, radius, 0, quarter, false);
  shape.absarc(-x, y, radius, quarter, 2 * quarter, false);
  shape.absarc(-x, -y, radius, 2 * quarter, 3 * quarter, false);
  shape.absarc(x, -y, radius, 3 * quarter, 4 * quarter, false);
  shape.closePath();
  return shape;
}

// A shared, indexed perimeter gives smooth highlights even on a thin rail.
// Omit the large interior faces hidden by the screen and rear glass.
function slab(w: number, h: number, d: number, r: number, bevel: number, caps: "both" | "front" | "back" | "none" = "both") {
  const positions: number[] = [], normals: number[] = [], indices: number[] = [];
  const segments = r > 30 ? 10 : 4;
  const ring = 4 * (segments + 1);
  const profile = [-Math.PI / 2, -Math.PI / 4, 0, 0, Math.PI / 4, Math.PI / 2];
  for (const [row, angle] of profile.entries()) {
    const radius = r - bevel * (1 - Math.cos(angle));
    const z = (row < 3 ? -1 : 1) * (d / 2 - bevel) + bevel * Math.sin(angle);
    for (let corner = 0; corner < 4; corner++) {
      const cx = (corner === 1 || corner === 2 ? -1 : 1) * (w / 2 - r);
      const cy = (corner < 2 ? 1 : -1) * (h / 2 - r);
      for (let i = 0; i <= segments; i++) {
        const a = (corner + i / segments) * Math.PI / 2;
        const x = Math.cos(a), y = Math.sin(a);
        positions.push(cx + x * radius, cy + y * radius, z);
        normals.push(x * Math.cos(angle), y * Math.cos(angle), Math.sin(angle));
      }
    }
  }
  const top = ring * (profile.length - 1);
  for (let i = 0; i < top; i++) {
    const j = (i + 1) % ring ? i + 1 : i + 1 - ring;
    indices.push(i, j, i + ring, j, j + ring, i + ring);
  }
  for (let i = 1; i < ring - 1; i++) {
    if (caps === "both" || caps === "front") indices.push(top, top + i, top + i + 1);
    if (caps === "both" || caps === "back") indices.push(0, i + 1, i);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

function rearInlay() {
  const body = new Shape();
  body.moveTo(0, 27);
  body.bezierCurveTo(-27, 40, -43, 18, -37, -6);
  body.bezierCurveTo(-34, -24, -21, -43, -11, -40);
  body.bezierCurveTo(3, -35, 4, -36, 15, -40);
  body.bezierCurveTo(24, -43, 34, -29, 39, -16);
  body.bezierCurveTo(22, -10, 20, 12, 35, 19);
  body.bezierCurveTo(22, 39, 6, 27, 0, 27);
  const leaf = new Shape();
  leaf.moveTo(-1, 31);
  leaf.bezierCurveTo(-1, 43, 10, 53, 21, 54);
  leaf.bezierCurveTo(22, 42, 11, 30, -1, 31);
  return new ShapeGeometry([body, leaf]).rotateY(Math.PI);
}

// Model units match the screen artwork's viewBox. Positive Z faces the viewer.
export function buildHandset(artwork: HTMLImageElement, controls: HTMLImageElement) {
  const group = new Group();
  const environment = studioMap();
  const screen = displayMaterial(artwork, controls);
  const finish = (color: number, metalness: number, roughness: number) =>
    new MeshStandardMaterial({ color, metalness, roughness, envMap: environment, envMapIntensity: 1.45 });
  const titanium = finish(0xb0b8c3, .94, .24);
  const polished = finish(0xd4d9e3, .98, .12);
  const graphite = finish(0x445369, .55, .44);
  const onyx = finish(0x11141c, .64, .2);
  const lens = lensMaterial();
  const black = new MeshBasicMaterial({ color: 0x030408 });
  const flash = finish(0xffe6c1, .06, .3);
  flash.emissive.setHex(0x998471);
  const batches = new Map<Material, BufferGeometry[]>();
  function add(material: Material, geometry: BufferGeometry, x = 0, y = 0, z = 0) {
    if (!batches.has(material)) batches.set(material, []);
    if (material !== screen.material && material !== lens) geometry.deleteAttribute("uv");
    batches.get(material)!.push(geometry.translate(x, y, z));
  }

  add(titanium, slab(424, 878, 46, 70, 5, "none"));
  add(polished, slab(419, 873, 4, 68, 1.7, "none"), 0, 0, 21.8);
  add(black, slab(416, 870, 4, 66, 1.7, "front"), 0, 0, 23.5);
  add(onyx, slab(76, 3, 1, 1.4, .4), 0, 428, 25.6);

  const glass = new ShapeGeometry(rounded(390, 844, 54), 10);
  const { position, uv } = glass.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / 390 + .5, position.getY(i) / 844 + .5);
  }
  add(screen.material, glass, 0, 0, 26);

  // Milled side keys, antenna breaks, bottom USB port and speaker perforations.
  for (const [side, y, height] of [[-1, 245, 41], [-1, 148, 71], [-1, 56, 71], [1, 106, 108]]) {
    add(onyx, slab(22, height + 4, 3, 10, 1).rotateY(Math.PI / 2), side * 212, y);
    add(polished, slab(18, height, 6, 8.8, 2).rotateY(Math.PI / 2), side * 214, y);
  }
  for (const side of [-1, 1]) {
    for (const y of [-322, 322]) add(graphite, slab(40, 7, 1, 2, .4).rotateY(Math.PI / 2), side * 212, y);
    for (let k = 0; k < 6; k++) add(black, new CircleGeometry(4.3, 10).rotateX(Math.PI / 2), side * (66 + 13 * k), -439.5);
  }
  add(black, slab(60, 17, 2, 8, .8).rotateX(Math.PI / 2), 0, -439);

  // Frosted glass back, raised camera island and separate optical elements.
  add(satinMaterial(screen.light), slab(416, 870, 5, 66, 2, "back"), 0, 0, -22.5);
  add(onyx, rearInlay(), 0, 0, -25.5);
  add(graphite, slab(232, 237, 18, 56, 7, "back"), 75, 295, -32);
  const disc = (material: Material, x: number, y: number, z: number, r: number) =>
    add(material, new CircleGeometry(r, 40).rotateY(Math.PI), x, y, z);
  for (const [x, y] of [[132, 352], [132, 238], [32, 295]]) {
    add(titanium, slab(105, 105, 15, 52.5, 3, "none"), x, y, -47);
    add(polished, new TorusGeometry(49, 2.5, 8, 48), x, y, -54);
    disc(lens, x, y, -55, 47);
  }
  disc(onyx, 31, 378, -42, 22);
  disc(flash, 31, 378, -43, 18);
  disc(black, 31, 211, -42, 23);
  disc(onyx, 31, 211, -43, 12);
  disc(black, -7, 233, -42, 5);

  // Batch fixed parts by finish instead of issuing a draw call per lens or key.
  for (const [material, parts] of batches) {
    const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts);
    if (parts.length > 1) parts.forEach(part => part.dispose());
    const mesh = new Mesh(geometry, material);
    // Let the display and bezel fill the depth buffer before shading the metal behind them.
    if (material === screen.material) mesh.renderOrder = -2;
    else if (material === black || material === lens) mesh.renderOrder = -1;
    group.add(mesh);
  }
  batches.clear();
  return {
    group,
    setHighlight(value: number) { screen.light.value = value; },
    dispose() {
      group.children.forEach(child => {
        if (child instanceof Mesh) { child.geometry.dispose(); child.material.dispose(); }
      });
      environment.dispose();
      screen.poster.dispose();
      screen.ui.dispose();
    },
  };
}
