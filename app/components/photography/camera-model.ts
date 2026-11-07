import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/** Original, unbranded camera geometry. No downloaded model or third-party artwork. */
export function createStudioCamera(compact = false) {
  const root = new THREE.Group();
  root.name = "Raki original studio camera";
  const segments = compact ? 48 : 80;
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const track = <T extends THREE.Material>(material: T): T => { materials.add(material); return material; };
  const material = (color: string, roughness: number, metalness: number) => track(new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  const alloy = material("#18191b", .34, .82);
  const black = material("#0b0c0d", .32, .72);
  const satin = material("#323236", .34, .75);
  const silver = material("#85878c", .22, 1);
  const red = material("#a30d18", .27, .7);
  const ink = material("#030405", .8, .1);
  // Deterministic micro-grain gives the grip a physical rubber texture.
  const size = 128, pixels = new Uint8Array(size * size * 4);
  let seed = 3741;
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = 65 + (seed % 160); pixels[i + 3] = 255;
  }
  const grain = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(5, 5); grain.needsUpdate = true;
  textures.add(grain);
  const rubber = track(new THREE.MeshStandardMaterial({ color: "#18191b", roughness: .84, metalness: .03, bumpMap: grain, bumpScale: .018 }));
  const glass = track(new THREE.MeshPhysicalMaterial({
    color: "#b9a6a5", metalness: 0, roughness: .035, clearcoat: 1, clearcoatRoughness: .04,
    transmission: compact ? 0 : .92, thickness: .14, ior: 1.52, envMapIntensity: 1.25,
    transparent: compact, opacity: compact ? .28 : 1,
    attenuationColor: new THREE.Color("#4d292c"), attenuationDistance: 3,
  }));
  const rearGlass = track(new THREE.MeshPhysicalMaterial({ color: "#11141a", metalness: .4, roughness: .12, clearcoat: 1 }));
  const mesh = (geometry: THREE.BufferGeometry, surface: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = root) => {
    geometries.add(geometry);
    const object = new THREE.Mesh(geometry, surface); object.position.set(x, y, z); parent.add(object); return object;
  };
  const box = (w: number, h: number, d: number, radius: number, surface: THREE.Material, x: number, y: number, z: number, parent = root) => mesh(new RoundedBoxGeometry(w, h, d, compact ? 2 : 3, radius), surface, x, y, z, parent);
  const cylinder = (r1: number, r2: number, length: number, surface: THREE.Material, z: number, open = false, parent: THREE.Object3D = root) => {
    const object = mesh(new THREE.CylinderGeometry(r1, r2, length, segments, 1, open), surface, 0, 0, z, parent);
    object.rotation.x = Math.PI / 2; return object;
  };
  const ring = (inner: number, outer: number, z: number, surface: THREE.Material, parent: THREE.Object3D) => mesh(new THREE.RingGeometry(inner, outer, segments), surface, 0, 0, z, parent);
  const torus = (radius: number, tube: number, z: number, surface: THREE.Material, parent: THREE.Object3D) => mesh(new THREE.TorusGeometry(radius, tube, compact ? 6 : 8, segments), surface, 0, 0, z, parent);

  const outline = new THREE.Shape();
  outline.moveTo(-1.88, -.96); outline.lineTo(1.7, -.96); outline.quadraticCurveTo(1.95, -.92, 1.95, -.66);
  outline.lineTo(1.95, .57); outline.quadraticCurveTo(1.92, .84, 1.55, .86);
  outline.lineTo(.62, .88); outline.lineTo(.37, 1.22); outline.lineTo(-.35, 1.22); outline.lineTo(-.62, .88);
  outline.lineTo(-1.77, .81); outline.quadraticCurveTo(-1.98, .75, -1.98, .5); outline.lineTo(-1.98, -.73); outline.quadraticCurveTo(-1.98, -.94, -1.88, -.96);
  const shell = mesh(new THREE.ExtrudeGeometry(outline, { depth: .86, bevelEnabled: true, bevelSegments: compact ? 2 : 4, steps: 1, bevelSize: .09, bevelThickness: .08, curveSegments: 6 }), alloy, 0, 0, -.43);
  shell.name = "Beveled magnesium body";
  box(1.03, 2.03, 1.4, .27, rubber, 1.5, -.04, .22).name = "Sculpted textured hand grip";
  box(.27, 1.41, .24, .1, rubber, -1.69, -.14, .5);
  box(1.16, 1.45, .12, .1, rubber, -.98, -.16, .49).name = "Textured magnesium front panel";
  box(.36, .62, .12, .06, rubber, .79, -.49, .51);
  box(.82, .08, 1.05, .03, satin, 1.48, .82, .18).name = "Grip shoulder seam";
  box(.32, 1.05, .055, .04, rubber, -1.99, -.12, -.1).rotation.y = Math.PI / 2;
  for (const y of [-.43, -.02, .35]) box(.022, .14, .32, .008, ink, -2.023, y, -.1);
  box(3.55, .14, .78, .06, black, -.04, -.94, .02);
  box(.89, .52, .74, .15, black, -.02, 1.03, -.13);
  box(.63, .3, .13, .08, rubber, -.02, .99, -.61);
  box(.37, .17, .03, .03, rearGlass, -.02, .99, -.7);
  box(.54, .06, .42, .025, silver, -.02, 1.33, -.07);
  box(.36, .065, .33, .01, black, -.02, 1.37, -.07);
  for (const x of [-.22, .18]) box(.035, .035, .46, .008, silver, x, 1.37, -.07);

  const dialGeometry = new THREE.CylinderGeometry(.29, .29, .13, compact ? 24 : 48);
  mesh(dialGeometry, black, -1.25, .94, -.01).name = "Exposure dial";
  mesh(new THREE.CylinderGeometry(.19, .23, .08, 32), silver, 1.53, 1.04, .52);
  mesh(new THREE.CylinderGeometry(.145, .145, .055, 32), black, 1.53, 1.1, .52);
  mesh(new THREE.CylinderGeometry(.2, .2, .14, 32), black, 1.31, .99, -.25);
  for (let i = 0; i < 20; i++) {
    const angle = i * Math.PI / 10;
    const tick = box(.016, .011, i % 5 === 0 ? .075 : .04, .004, i === 0 ? red : silver, -1.25 + Math.sin(angle) * .225, 1.014, -.01 + Math.cos(angle) * .225);
    tick.rotation.y = angle;
  }
  // Small physical details remain visible when the body turns away from the lens.
  for (const x of [-2.02, 2.02]) {
    const lug = mesh(new THREE.TorusGeometry(.105, .032, 6, 16), silver, x, .6, .05);
    lug.rotation.y = Math.PI / 2;
  }
  const screwGeo = new THREE.CylinderGeometry(.043, .043, .018, 12);
  for (const [x, y] of [[-1.78, -.77], [-1.79, .62], [1.81, -.76], [.8, .65]]) {
    const screw = mesh(screwGeo, silver, x, y, .55); screw.rotation.x = Math.PI / 2;
    box(.047, .009, .005, .002, ink, x, y, .562);
  }
  box(2.52, 1.55, .12, .08, black, -.43, -.17, -.58);
  box(2.28, 1.3, .016, .035, rearGlass, -.43, -.17, -.651);
  const rearWheel = mesh(new THREE.CylinderGeometry(.25, .25, .08, 32), rubber, 1.21, -.35, -.58); rearWheel.rotation.x = Math.PI / 2;
  const rearCenter = mesh(new THREE.CylinderGeometry(.1, .1, .09, 24), black, 1.21, -.35, -.59); rearCenter.rotation.x = Math.PI / 2;
  for (const y of [.57, .25, -.78]) box(.24, .1, .08, .04, satin, 1.18, y, -.58);
  box(.12, .18, .09, .04, black, .99, .5, .55);
  mesh(new THREE.SphereGeometry(.028, 10, 6), track(new THREE.MeshStandardMaterial({ color: "#d91020", emissive: "#8c0510", emissiveIntensity: .6 })), .83, .48, .56);

  const lens = new THREE.Group(); lens.name = "Multi-element lens assembly"; lens.position.set(-.27, -.04, .47); root.add(lens);
  cylinder(.89, .89, .11, silver, .03, true, lens); ring(.7, .9, .09, black, lens);
  cylinder(.86, .9, .34, black, .23, true, lens);
  cylinder(.96, .86, .24, alloy, .52, true, lens);
  cylinder(.96, .96, .62, rubber, .94, true, lens);
  cylinder(.94, .96, .36, black, 1.43, true, lens);
  cylinder(.98, .94, .18, alloy, 1.69, true, lens);
  cylinder(1, 1, .39, rubber, 1.95, true, lens);
  cylinder(1.025, 1, .2, black, 2.23, true, lens);
  torus(.972, .018, 1.61, red, lens);
  for (const z of [.42, .62, 1.25, 1.59, 1.78, 2.14, 2.32]) torus(z > 1.7 ? 1.006 : .965, .009, z, satin, lens);

  // Each rubber ring uses one instanced draw call instead of dozens of meshes.
  for (const [radius, z, length] of [[.967, .94, .58], [1.007, 1.96, .31]]) {
    const ribGeo = new THREE.BoxGeometry(.022, .018, length); geometries.add(ribGeo);
    const count = compact ? 48 : 96;
    const ribs = new THREE.InstancedMesh(ribGeo, rubber, count); ribs.name = "Instanced focus-ring knurling";
    const transform = new THREE.Object3D();
    for (let i = 0; i < count; i++) { const a = i / count * Math.PI * 2; transform.position.set(Math.cos(a) * radius, Math.sin(a) * radius, z); transform.rotation.z = a - Math.PI / 2; transform.updateMatrix(); ribs.setMatrixAt(i, transform.matrix); }
    lens.add(ribs);
  }
  for (let i = 0; i < 11; i++) {
    const a = (i - 5) * .085;
    const mark = mesh(new THREE.BoxGeometry(.016, i % 2 ? .045 : .075, .009), silver, Math.sin(a) * .953, Math.cos(a) * .953, 1.43, lens);
    mark.rotation.z = -a;
  }
  // Fine witness marks and a restrained etched front-ring label.
  // Canvas is used only for small original lettering, never for any studio logo.
  const label = (text: string, w: number, h: number, parent: THREE.Object3D, x: number, y: number, z: number, rotation = 0) => {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 96;
    const context = canvas.getContext("2d"); if (!context) return;
    context.fillStyle = "#b8b5ae"; context.font = "500 36px monospace"; context.textAlign = "center"; context.textBaseline = "middle";
    context.fillText(text, 256, 48);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; textures.add(texture);
    const surface = track(new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:.85}));
    const marking = mesh(new THREE.PlaneGeometry(w,h),surface,x,y,z,parent); marking.rotation.z=rotation;
  };
  label("STUDIO OPTICS", .87, .16, lens, 0, .905, 2.353);
  label("ASPHERICAL", .7, .13, lens, 0, -.91, 2.353, Math.PI);
  label("M  A  S  P", .65, .14, root, -1.15, .63, .542);
  label("AF / MF", .4, .09, root, -1.45, .36, .566);
  const witnessGeometry = new THREE.BoxGeometry(.012, 1, .006); geometries.add(witnessGeometry);
  const witnessMarks = new THREE.InstancedMesh(witnessGeometry, silver, 48);
  witnessMarks.name = "Instanced optical witness marks";
  const witnessTransform = new THREE.Object3D();
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2;
    witnessTransform.position.set(Math.sin(a) * .915, Math.cos(a) * .915, 2.35);
    witnessTransform.rotation.z = -a; witnessTransform.scale.y = i % 4 === 0 ? .045 : .02;
    witnessTransform.updateMatrix(); witnessMarks.setMatrixAt(i, witnessTransform.matrix);
  }
  lens.add(witnessMarks);
  // Side switch plate and ridged physical switches.
  const switches = new THREE.Group(); switches.position.set(-.93, .04, .7); switches.rotation.y = -Math.PI / 2; lens.add(switches);
  box(.28, .43, .05, .03, black, 0, 0, 0, switches);
  for (const y of [-.12, .12]) box(.13, .06, .045, .02, satin, .02, y, .04, switches);

  ring(.8, 1.025, 2.335, black, lens); torus(1.015, .015, 2.348, silver, lens);
  cylinder(.8, .67, .39, black, 2.13, true, lens);
  for (const [r, z] of [[.79, 2.28], [.75, 2.18], [.7, 2.05], [.65, 1.88]]) torus(r, .012, z, satin, lens);
  mesh(new THREE.CircleGeometry(.66, segments), ink, 0, 0, 1.68, lens);

  const bladeSurface = track(new THREE.MeshStandardMaterial({ color: "#45464a", roughness: .32, metalness: .9, side: THREE.DoubleSide }));
  const blade = new THREE.Shape();
  blade.moveTo(.14, .17); blade.quadraticCurveTo(-.28, .23, -.86, .015); blade.quadraticCurveTo(-.79, -.27, -.49, -.43); blade.lineTo(-.03, -.48); blade.quadraticCurveTo(.2, -.34, .14, .17);
  const bladeGeometry = new THREE.ShapeGeometry(blade, compact ? 8 : 14);
  const leaves: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    const pivot = new THREE.Group(); pivot.position.set(Math.cos(a) * .75, Math.sin(a) * .75, 2.02 + i * .0015); pivot.rotation.z = a;
    mesh(bladeGeometry, bladeSurface, 0, 0, 0, pivot); lens.add(pivot); leaves.push(pivot);
  }
  const frontGlass = mesh(new THREE.SphereGeometry(.8, segments, compact ? 12 : 24, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 0, 2.25, lens);
  frontGlass.geometry.rotateX(Math.PI / 2); frontGlass.scale.z = .12; frontGlass.name = "Coated convex optical glass";
  torus(.795, .009, 2.265, red, lens);
  // Layered internal optics create genuine depth as the lens fills the viewport.
  const innerGlass = track(new THREE.MeshPhysicalMaterial({color:"#593d3d",roughness:.08,metalness:.35,clearcoat:1,transparent:true,opacity:.16,depthWrite:false}));
  const opticalElement = mesh(new THREE.CircleGeometry(.59,segments),innerGlass,0,0,1.8,lens);
  opticalElement.name = "Recessed optical element";
  let disposed = false;
  const setAperture = (open: number) => { const value = THREE.MathUtils.clamp(open, 0, 1); leaves.forEach((leaf, i) => { leaf.rotation.z = i / 9 * Math.PI * 2 + value * 1.04; }); };
  setAperture(.72);
  return { root, lens, leaves, glass, setAperture, setFocus(value: number) { opticalElement.position.z = 1.8 + THREE.MathUtils.clamp(value, 0, 1) * .08; }, dispose() {
    if (disposed) return; disposed = true;
    root.traverse(object => { if (object instanceof THREE.InstancedMesh) object.dispose(); });
    geometries.forEach(item => item.dispose()); materials.forEach(item => item.dispose()); textures.forEach(item => item.dispose());
    root.clear();
  } };
}
