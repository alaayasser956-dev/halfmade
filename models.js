/* Halfmade: the six pieces, as real parts.
   Units are metres. Every flat-pack box size and weight on the site is
   worked out from these parts, so change a part and the shop updates. */
const INK = 0x3a0a1e;
const FINISHES = {
  birch:   { label: 'Bare birch', hex: '#e8cda2', ground: 'pink' },
  tomato:  { label: 'Tomato',     hex: '#ef4a2d', ground: 'sky' },
  sky:     { label: 'Sky',        hex: '#8fc1ea', ground: 'tomato' },
  oxblood: { label: 'Oxblood',    hex: '#5a1029', ground: 'pink' }
};

/* ---- part shorthand ---- */
const box = (w, h, d) => ({ kind: 'box', w, h, d });
const cyl = (rt, rb, h) => ({ kind: 'cyl', rt, rb, h });
const ext = (pts, t, holes) => ({ kind: 'ext', pts, t, holes });
const pad = (w, h, t) => ({ kind: 'pad', w, h, t });
const lean = (a, r0, r1, y0, y1) => {           // a leg splayed outwards
  const top = new THREE.Vector3(Math.cos(a) * r0, y1, Math.sin(a) * r0);
  const bot = new THREE.Vector3(Math.cos(a) * r1, y0, Math.sin(a) * r1);
  return {
    p: top.clone().add(bot).multiplyScalar(.5).toArray(),
    q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize())
  };
};
const arch = (w, h, foot, rise, slot) => {      // a panel with an arched foot
  const s = [[-w / 2, 0], [-w / 2, h]];
  const t = .013;
  if (slot === 'top') s.push([-t, h], [-t, h * .62], [t, h * .62], [t, h]);
  s.push([w / 2, h], [w / 2, 0], [w / 2 - foot, 0]);
  const r = w / 2 - foot, n = 22;
  for (let i = 1; i < n; i++) {
    const a = Math.PI * i / n, x = Math.cos(a) * r, y = Math.sin(a) * rise;
    if (slot === 'bottom' && Math.abs(x) < t * 1.5) { if (i === n / 2) s.push([t, y], [t, h * .62], [-t, h * .62], [-t, y]); }
    else s.push([x, y]);
  }
  s.push([-w / 2 + foot, 0]);
  return s.map(([x, y]) => [x, y - h / 2]);
};
const Q = Math.PI / 2;

const PIECES = [
  {
    id: 'nine', name: 'Nine', min: 9, what: 'Stool', price: 49, finish: 'tomato', band: 'blush', at: [-2.78, .45],
    line: 'Four legs, one seat, no tools at all.', tools: 'None. The legs screw in by hand.',
    steps: [
      { n: 'Seat', say: 'Put the seat down first.', paint: 1, g: cyl(.175, .175, .03), at: [{ p: [0, .435, 0] }] },
      { n: 'Leg', say: 'Screw in the four legs, hand tight.', g: cyl(.017, .012, .43), at: [0, 1, 2, 3].map(i => lean(Math.PI / 4 + i * Q, .105, .172, 0, .425)) },
      { n: 'Cross bar', say: 'Slot the two bars between the legs.', g: box(.285, .02, .02), at: [{ p: [0, .15, 0], r: [0, Math.PI / 4, 0] }, { p: [0, .17, 0], r: [0, -Math.PI / 4, 0] }] }
    ]
  },
  {
    id: 'fourteen', name: 'Fourteen', min: 14, what: 'Side table', price: 79, finish: 'birch', band: 'sky', at: [-2.12, -.1],
    line: 'Two panels that hold each other up.', tools: 'None. It slots and pegs together.',
    steps: [
      { n: 'Arch panel', say: 'Stand the first panel up.', paint: 1, g: ext(arch(.42, .43, .07, .2, 'top'), .024), at: [{ p: [0, .215, 0] }] },
      { n: 'Cross panel', say: 'Slide the second panel down over it.', paint: 1, g: ext(arch(.42, .43, .07, .2, 'bottom'), .024), at: [{ p: [0, .215, 0], r: [0, Q, 0] }] },
      { n: 'Pegs', say: 'Push the four pegs into the top edge.', all: 1, red: 1, g: cyl(.008, .008, .04), at: [[.16, 0], [-.16, 0], [0, .16], [0, -.16]].map(([x, z]) => ({ p: [x, .44, z] })) },
      { n: 'Top', say: 'Drop the top on to the pegs.', g: cyl(.26, .26, .026), at: [{ p: [0, .443, 0] }] }
    ]
  },
  {
    id: 'twentytwo', name: 'Twenty-two', min: 22, what: 'Lounge chair', price: 219, finish: 'birch', band: 'tomato', at: [-1.32, .1],
    line: 'The one you will sit in to admire the others.', tools: 'One hex key, in the box.',
    steps: [
      { n: 'Left side', say: 'Lay out the left side.', paint: 1, g: ext([[-.36, -.29], [-.32, .29], [.33, .24], [.36, -.29], [.28, -.29], [.26, -.16], [-.27, -.16], [-.28, -.29]], .024, [[[-.255, -.08], [-.245, .21], [.255, .172], [.27, -.08]]]), at: [{ p: [-.32, .29, 0], r: [0, -Q, 0] }] },
      { n: 'Rail', say: 'Bolt in the front and back rails.', g: box(.616, .08, .024), at: [{ p: [0, .25, .24] }, { p: [0, .2, -.22] }] },
      { n: 'Right side', say: 'Close it up with the right side.', paint: 1, g: ext([[-.36, -.29], [-.32, .29], [.33, .24], [.36, -.29], [.28, -.29], [.26, -.16], [-.27, -.16], [-.28, -.29]], .024, [[[-.255, -.08], [-.245, .21], [.255, .172], [.27, -.08]]]), at: [{ p: [.32, .29, 0], r: [0, -Q, 0] }] },
      { n: 'Seat board', say: 'Rest the seat board on the rails.', g: box(.61, .02, .54), at: [{ p: [0, .285, .03], r: [-.09, 0, 0] }] },
      { n: 'Back board', say: 'Lean the back board into its groove.', g: box(.61, .6, .02), at: [{ p: [0, .53, -.32], r: [-.3, 0, 0] }] },
      { n: 'Seat cushion', say: 'Now the soft parts.', soft: 1, g: pad(.59, .56, .11), at: [{ p: [0, .35, .06], r: [-Q - .09, 0, 0] }] },
      { n: 'Back cushion', say: 'Last one. Then sit down.', soft: 1, g: pad(.59, .5, .1), at: [{ p: [0, .62, -.27], r: [-.3, 0, 0] }] }
    ]
  },
  {
    id: 'thirty', name: 'Thirty', min: 30, what: 'Desk', price: 249, finish: 'sky', band: 'pink', at: [-.12, -.3],
    line: 'Up before your half-hour meeting ends.', tools: 'One hex key, in the box.',
    steps: [
      { n: 'Leg frame', say: 'Stand the two leg frames up.', paint: 1, g: ext([[-.28, -.355], [-.2, .355], [.2, .355], [.28, -.355], [.215, -.355], [.19, -.14], [-.19, -.14], [-.215, -.355]], .024, [[[-.178, -.07], [-.143, .285], [.143, .285], [.178, -.07]]]), at: [{ p: [-.5, .355, 0], r: [0, Q, 0] }, { p: [.5, .355, 0], r: [0, Q, 0] }] },
      { n: 'Beam', say: 'Join them with the beam.', g: box(.976, .13, .024), at: [{ p: [0, .635, -.13] }] },
      { n: 'Cable shelf', say: 'Hook the cable shelf behind the beam.', g: box(.97, .018, .2), at: [{ p: [0, .56, -.04] }] },
      { n: 'Desktop', say: 'Lower the desktop on to the frames.', g: box(1.24, .025, .6), at: [{ p: [0, .7225, 0] }] },
      { n: 'Riser foot', say: 'Peg the two riser feet into the top.', g: box(.02, .1, .22), at: [{ p: [-.1, .785, -.15] }, { p: [.42, .785, -.15] }] },
      { n: 'Riser', say: 'Cap it with the riser.', paint: 1, g: box(.62, .018, .24), at: [{ p: [.16, .844, -.15] }] }
    ]
  },
  {
    id: 'thirtyeight', name: 'Thirty-eight', min: 38, what: 'Bookcase', price: 289, finish: 'oxblood', band: 'oxblood', at: [1.06, -.62],
    line: 'Five shelves, two backs, one steady wall of books.', tools: 'One hex key, in the box.',
    steps: [
      { n: 'Side', say: 'Lay out the two sides.', g: box(.024, 1.7, .32), at: [{ p: [-.438, .85, 0] }, { p: [.438, .85, 0] }] },
      { n: 'Shelf', say: 'Bolt in the five shelves, bottom first.', g: box(.85, .024, .3), at: [.1, .48, .86, 1.24, 1.62].map(y => ({ p: [0, y, .005] })) },
      { n: 'Back', say: 'Slide in the two backs to square it up.', paint: 1, g: box(.85, .356, .014), at: [{ p: [0, .29, -.14] }, { p: [0, 1.05, -.14] }] },
      { n: 'Divider', say: 'Drop a divider wherever you like.', paint: 1, g: box(.02, .354, .28), at: [{ p: [.14, .67, 0] }, { p: [-.16, 1.43, 0] }] }
    ]
  },
  {
    id: 'fiftyfive', name: 'Fifty-five', min: 55, what: 'Bed', price: 449, finish: 'tomato', band: 'deepsky', at: [2.36, -.25],
    line: 'Built before bedtime, for a 140 by 200 mattress.', tools: 'One hex key, in the box.',
    note: 'Mattress not included.',
    prop: { g: pad(1.38, 1.94, .2), p: [0, .39, .02], r: [-Q, 0, 0] },
    steps: [
      { n: 'Headboard', say: 'Bolt the two headboard halves together.', paint: 1, g: box(.738, .86, .022), at: [{ p: [-.371, .43, -1.0] }, { p: [.371, .43, -1.0] }] },
      { n: 'Side rail', say: 'Run the side rails out from the headboard.', g: box(.02, .19, .985), at: [{ p: [-.712, .215, -.49] }, { p: [.712, .215, -.49] }, { p: [-.712, .215, .497] }, { p: [.712, .215, .497] }] },
      { n: 'Footboard', say: 'Close the frame at the foot.', paint: 1, g: box(1.48, .34, .022), at: [{ p: [0, .17, 1.0] }] },
      { n: 'Centre beam', say: 'Set the centre beam on its legs.', g: box(.03, .24, .98), at: [{ p: [0, .12, -.49] }, { p: [0, .12, .49] }] },
      { n: 'Slats', say: 'Roll the slats out across the frame.', all: 1, g: box(1.396, .012, .085), at: Array.from({ length: 13 }, (_, i) => ({ p: [0, .262, -.9 + i * .15] })) }
    ]
  }
];

/* ---- materials: birch ply with a real striped edge ---- */
const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
};
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const M = {};
function makeMaterials() {
  const grain = canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = '#ecd3aa'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 210; i++) {
      const y = rnd() * h, a = 2 + rnd() * 7, f = 1 + Math.floor(rnd() * 2), ph = rnd() * 6;
      x.strokeStyle = `rgba(${150 + rnd() * 40},${95 + rnd() * 30},45,${.05 + rnd() * .13})`; x.lineWidth = .6 + rnd() * 2;
      x.beginPath(); for (let u = 0; u <= w; u += 16) x.lineTo(u, y + Math.sin(u / w * Math.PI * 2 * f + ph) * a); x.stroke();
    }
  });
  const ply = canvasTex(64, 128, (x, w, h) => {
    const n = 7; for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#a97845' : '#efd9b3'; x.fillRect(0, i * h / n, w, h / n + 1); }
  });
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .72, metalness: 0 }, o));
  M.birch = std({ map: grain }); M.ply = std({ map: ply });
  M.pegs = std({ color: FINISHES.tomato.hex, roughness: .5 });
  for (const k of ['tomato', 'sky', 'oxblood']) M[k] = std({ color: FINISHES[k].hex, roughness: .58 });
  M.softRed = std({ color: '#7a1834', roughness: 1 }); M.softPale = std({ color: '#fbe9ea', roughness: 1 });
  M.ghost = new THREE.MeshBasicMaterial({ color: 0x1f6fc4, transparent: true, opacity: .46, depthWrite: false });
  M.card = std({ color: '#c99d6c', roughness: .95 });
  M.lit = std({ color: '#1f6fc4', roughness: .5 });
}

/* ---- geometry, with ply edges mapped across the thickness ---- */
const roundRect = (w, h, r) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
};
const geoCache = new Map();
function buildGeo(g) {
  if (geoCache.has(g)) return geoCache.get(g);
  let geo, vol, D;
  if (g.kind === 'box') { geo = new THREE.BoxGeometry(g.w, g.h, g.d); vol = g.w * g.h * g.d; }
  if (g.kind === 'cyl') { geo = new THREE.CylinderGeometry(g.rt, g.rb, g.h, g.rt > .1 ? 64 : 20); vol = Math.PI * ((g.rt + g.rb) / 2) ** 2 * g.h; }
  if (g.kind === 'ext') {
    const V = a => a.map(([x, y]) => new THREE.Vector2(x, y)), s = new THREE.Shape(V(g.pts));
    vol = Math.abs(THREE.ShapeUtils.area(V(g.pts))) * g.t;
    for (const h of g.holes || []) { s.holes.push(new THREE.Path(V(h))); vol -= Math.abs(THREE.ShapeUtils.area(V(h))) * g.t; }
    geo = new THREE.ExtrudeGeometry(s, { depth: g.t, bevelEnabled: false }); geo.translate(0, 0, -g.t / 2);
  }
  if (g.kind === 'pad') {
    const b = Math.min(.045, g.t * .42);
    geo = new THREE.ExtrudeGeometry(roundRect(g.w - 2 * b, g.h - 2 * b, .05), { depth: g.t - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 7, curveSegments: 8 });
    geo.translate(0, 0, -g.t / 2 + b); vol = g.w * g.h * g.t;
  }
  geo.computeBoundingBox(); D = geo.boundingBox.getSize(new THREE.Vector3()).toArray();
  const ax = [0, 1, 2].sort((a, b) => D[a] - D[b]), thin = ax[0], mid = ax[1], long = ax[2];
  const slab = D[thin] < .03 && D[mid] > .07 && g.kind !== 'pad';
  const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, src = geo.index ? geo.index.array : null;
  const face = [], edge = [], count = src ? src.length : P.count, at = (A, i, k) => A.array[i * 3 + k];
  for (let i = 0; i < P.count; i++) {
    const flat = Math.abs(at(N, i, thin)) > .7;
    if (flat || !slab) U.setXY(i, at(P, i, long) * .8 + .5, (at(P, i, mid) + at(P, i, thin) * .7) * 1.6 + .5);
    else U.setXY(i, 0, at(P, i, thin) / D[thin] + .5);
  }
  for (let i = 0; i < count; i += 3) {
    const t = src ? [src[i], src[i + 1], src[i + 2]] : [i, i + 1, i + 2];
    (slab && Math.abs(at(N, t[0], thin)) < .7 ? edge : face).push(...t);
  }
  geo.setIndex(face.concat(edge)); geo.clearGroups(); geo.addGroup(0, face.length, 0); geo.addGroup(face.length, edge.length, 1);
  // the turn that lays this part flat: longest side along x, thinnest side up
  const img = []; img[long] = new THREE.Vector3(1, 0, 0); img[thin] = new THREE.Vector3(0, 1, 0); img[mid] = new THREE.Vector3(0, 0, 1);
  const m = new THREE.Matrix4().makeBasis(...img); if (m.determinant() < 0) { img[mid].negate(); m.makeBasis(...img); }
  const out = { geo, vol, size: [D[long], D[thin], D[mid]], lay: new THREE.Quaternion().setFromRotationMatrix(m) };
  geoCache.set(g, out); return out;
}

/* ---- packing: lays slabs side by side in layers. Used for parts in a box and for boxes in a car ---- */
function pack(items, width) {                    // items: {size:[long, thick, wide]}
  const W = width || Math.max(...items.map(i => i.size[2])), g = .003;
  const order = items.map((it, i) => ({ it, i })).sort((a, b) => b.it.size[2] - a.it.size[2] || b.it.size[0] - a.it.size[0]);
  const pos = []; let y = 0, z = 0, h = 0, row = [], L = 0, usedW = 0;
  const close = () => { for (const r of row) r.p[2] -= (z - g) / 2; usedW = Math.max(usedW, z - g); y += h + g; z = 0; h = 0; row = []; };
  for (const { it, i } of order) {
    const [l, t, w] = it.size; if (row.length && z + w > W + 1e-6) close();
    const p = [0, y + t / 2, z + w / 2]; row.push({ p }); pos[i] = p; z += w + g; h = Math.max(h, t); L = Math.max(L, l);
  }
  close(); return { pos, size: [L, y - g, usedW] };
}

/* ---- a piece you can build, flatten, explode and paint ---- */
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
class Piece {
  constructor(def) {
    this.def = def; this.group = new THREE.Group(); this.parts = [];
    def.steps.forEach((s, si) => s.at.forEach((a, ai) => {
      const B = buildGeo(s.g), mesh = new THREE.Mesh(B.geo); mesh.castShadow = mesh.receiveShadow = true;
      const q = a.q || new THREE.Quaternion().setFromEuler(new THREE.Euler(...(a.r || [0, 0, 0])));
      const part = { step: si, s, ai, mesh, p: new THREE.Vector3(...a.p), q, B, size: B.size };
      mesh.userData.part = part; this.group.add(mesh); this.parts.push(part);
    }));
    const pk = pack(this.parts); this.pile = pk;
    this.parts.forEach((p, i) => { p.fp = new THREE.Vector3(...pk.pos[i]); p.fq = p.B.lay; });
    const bb = new THREE.Box3(), v = new THREE.Vector3();
    for (const p of this.parts) { // bounds of the finished piece, and each part's lowest point
      p.low = Infinity; const A = p.B.geo.attributes.position;
      for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyQuaternion(p.q).add(p.p); bb.expandByPoint(v); p.low = Math.min(p.low, v.y); }
    }
    this.bounds = bb; this.size = bb.getSize(new THREE.Vector3()); this.centre = bb.getCenter(new THREE.Vector3());
    // on the shop floor things rise from the ground up
    this.rise = this.parts.slice().sort((a, b) => (a.s.soft ? 9 : 0) - (b.s.soft ? 9 : 0) || (a.s.red ? .4 : a.low + a.p.y * .3) - (b.s.red ? .4 : b.low + b.p.y * .3));
    if (def.prop) {
      this.prop = new THREE.Mesh(buildGeo(def.prop.g).geo, [M.softPale, M.softPale]); this.prop.castShadow = this.prop.receiveShadow = true;
      this.prop.position.set(...def.prop.p); this.prop.rotation.set(...def.prop.r); this.group.add(this.prop); this.prop.visible = false;
    }
    this.paint(def.finish);
  }
  paint(f) {
    this.finish = f;
    for (const p of this.parts) {
      const face = p.s.red ? M.pegs : p.s.soft ? (f === 'oxblood' || f === 'tomato' ? M.softPale : M.softRed) : p.s.paint ? M[f] : M.birch;
      p.mats = [face, p.s.soft || p.s.red ? face : M.ply]; p.mesh.material = p.mats;
    }
  }
  progress(t) {
    const n = this.rise.length, span = Math.min(1, 2.6 / n), gap = n > 1 ? (1 - span) / (n - 1) : 0;
    this.rise.forEach((p, i) => {
      const k = ease(clamp((t - i * gap) / span));
      p.mesh.position.lerpVectors(p.fp, p.p, k); p.mesh.position.y += Math.sin(k * Math.PI) * (.16 + this.size.y * .16);
      p.mesh.quaternion.slerpQuaternions(p.fq, p.q, k); p.mesh.visible = true;
    });
    if (this.prop) { this.prop.visible = t >= 1; }
  }
  explode(k) {
    for (const p of this.parts) {
      const d = p.p.clone().sub(this.centre); d.x *= 1.05; d.z *= 1.15; d.y *= 1.05;
      p.mesh.position.copy(p.p).addScaledVector(d, k); p.mesh.quaternion.copy(p.q); p.mesh.visible = true;
    }
    if (this.prop) this.prop.visible = false;
  }
}
/* box size in cm and weight in kg, from the parts */
function boxOf(piece) {
  const [l, t, w] = piece.pile.size, kg = piece.parts.reduce((s, p) => s + p.B.vol * (p.s.soft ? 45 : 560), 0);
  return { size: [l + .04, t + .03, w + .04], cm: [l + .04, w + .04, t + .03].map(v => Math.ceil(v * 100)), kg: Math.max(1, Math.round((kg + .8) * 2) / 2) };
}
