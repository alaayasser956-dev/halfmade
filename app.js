{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 820px)'), hovers = matchMedia('(hover: hover)');
const money = n => n ? '$' + n.toLocaleString('en-US') : 'Free';
const byId = id => PIECES.find(p => p.id === id);
const wide = min => Math.round(50 + (min - 9) / 46 * 100);   // 9 minutes = narrowest name, 55 = widest
const setName = w => `font-variation-settings:'wdth' ${w};font-weight:${w < 80 ? 760 : 900};letter-spacing:${w < 80 ? .012 : -.03}em`;
const mins = m => m === 1 ? '1 minute' : m + ' minutes';
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: the bag lasts for this visit */ } }
};

/* ================= one renderer, many canvases ================= */
let gl = null;
try {
  gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.setScissorTest(true); gl.setClearColor(0, 0);
} catch { document.body.classList.add('no3d'); }
makeMaterials();
let GW = 0, GH = 0;
function paintTo(canvas, scene, camera, w, h) {
  if (!gl) return;
  if (w > GW || h > GH) { GW = Math.max(GW, w); GH = Math.max(GH, h); gl.setSize(GW, GH, false); }
  gl.setViewport(0, 0, w, h); gl.setScissor(0, 0, w, h); gl.clear(); gl.render(scene, camera);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const c = canvas.getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(gl.domElement, 0, GH - h, w, h, 0, 0, w, h);
}
function newScene(spread = 4) {
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xffffff, 0xf3b6bf, 2.1));
  const sun = new THREE.DirectionalLight(0xfff3e4, 2.6); sun.position.set(-3.2, 6, 4.6); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(phone.matches ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -spread, right: spread, top: spread, bottom: -spread, near: .5, far: 18 }); s.add(sun);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: INK, opacity: .24 }));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl); s.userData.floor = fl; return s;
}
class Stage {
  constructor(id, spread) {
    this.c = $(id); this.scene = newScene(spread); this.cam = new THREE.PerspectiveCamera(22, 1, .1, 60);
    this.on = false; this.dirty = true; this.yaw = .5; this.pitch = .28; this.look = new THREE.Vector3(0, .4, 0); this.fit = [1, 1];
    new IntersectionObserver(e => { this.on = e[0].isIntersecting; this.dirty = true; }).observe(this.c);
    new ResizeObserver(() => { this.dirty = true; }).observe(this.c); Stage.all.push(this);
  }
  place() {
    const w = this.c.clientWidth, h = this.c.clientHeight, a = w / h, f = Math.tan(this.cam.fov * Math.PI / 360);
    this.dist = Math.max(this.fit[0] / (2 * f * a), this.fit[1] / (2 * f));
    const cp = Math.cos(this.pitch);
    this.cam.aspect = a; this.cam.position.set(this.look.x + Math.sin(this.yaw) * cp * this.dist, this.look.y + Math.sin(this.pitch) * this.dist, this.look.z + Math.cos(this.yaw) * cp * this.dist);
    this.cam.lookAt(this.look); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
  }
  draw() {
    const w = this.c.clientWidth, h = this.c.clientHeight; if (!w || !h) return;
    this.place(); const d = Math.min(devicePixelRatio || 1, w * h > 1.4e6 ? 1.5 : 2);
    paintTo(this.c, this.scene, this.cam, Math.round(w * d), Math.round(h * d)); if (this.after) this.after(w, h);
  }
  screen(v) { const p = v.clone().project(this.cam); return [(p.x + 1) / 2 * this.c.clientWidth, (1 - p.y) / 2 * this.c.clientHeight]; }
  ray(e) {
    const r = this.c.getBoundingClientRect(), k = new THREE.Raycaster();
    k.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.cam); return k;
  }
}
Stage.all = [];
/* every stage has step(dt) returning true while it still moves */
let last = 0;
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
  for (const s of Stage.all) if (s.on) { const moving = s.step ? s.step(dt) : false; if (moving || s.dirty) { s.dirty = false; s.draw(); } }
  requestAnimationFrame(frame);
}
const chase = (a, b, rate, dt) => { const n = a + (b - a) * (1 - Math.exp(-rate * dt)); return Math.abs(b - n) < .0005 * Math.max(1, Math.abs(b)) ? b : n; };

/* ================= still pictures, rendered from the same models ================= */
const shotScene = newScene(2), shotCam = new THREE.PerspectiveCamera(20, 1, .1, 60), shotC = document.createElement('canvas');
function shoot(obj, size, centre, { w = 760, h = 520, yaw = .6, pitch = .3, shadow = true, pad = 1.16 } = {}) {
  shotScene.add(obj); shotScene.userData.floor.visible = shadow;
  const f = Math.tan(shotCam.fov * Math.PI / 360), a = w / h;
  const sw = Math.abs(Math.cos(yaw)) * size.x + Math.abs(Math.sin(yaw)) * size.z, sd = Math.abs(Math.sin(yaw)) * size.x + Math.abs(Math.cos(yaw)) * size.z;
  const sh = size.y * Math.cos(pitch) + sd * Math.sin(pitch), d = Math.max(sw / a, sh) * pad / (2 * f) + sd / 2, cp = Math.cos(pitch);
  centre = centre.clone(); if (shadow) { centre.x += size.y * .2 * Math.cos(yaw); centre.z -= size.y * .2 * Math.sin(yaw); }
  shotCam.aspect = a; shotCam.position.set(centre.x + Math.sin(yaw) * cp * d, centre.y + Math.sin(pitch) * d, centre.z + Math.cos(yaw) * cp * d); shotCam.lookAt(centre); shotCam.updateProjectionMatrix();
  paintTo(shotC, shotScene, shotCam, w, h); shotScene.remove(obj); return shotC.toDataURL('image/webp', .9);
}
const shots = {};
function madeShot(id, finish) {
  const k = id + finish; if (shots[k]) return shots[k];
  const p = new Piece(byId(id)); p.paint(finish); p.progress(1); return shots[k] = shoot(p.group, p.size, p.centre);
}
function flatShot(id) {
  const p = new Piece(byId(id)); p.progress(0); const s = new THREE.Vector3(...p.pile.size);
  return shoot(p.group, s, new THREE.Vector3(0, s.y / 2, 0), { yaw: .5, pitch: .55, pad: 1.25 });
}
function partShot(part) {
  const m = new THREE.Mesh(part.B.geo, part.mats); m.castShadow = true; m.quaternion.copy(part.B.lay);
  const s = new THREE.Vector3(...part.size); m.position.y = s.y / 2;
  return shoot(m, s, new THREE.Vector3(0, s.y / 2, 0), { w: 260, h: 180, yaw: .7, pitch: .7, pad: 1.15, shadow: false });
}

/* ================= 1. the shop floor ================= */
const floor = new Stage('floor', 4.2), pieces = PIECES.map(d => { const p = new Piece(d); p.group.position.set(d.at[0], 0, d.at[1]); floor.scene.add(p.group); return p; });
const slider = $('minutes'), START = 60; let goal = calm.matches ? START : 0, now = goal, auto = !calm.matches, focusX = 0, hold = .7;
floor.yaw = .1; floor.pitch = .17;
$('tags').innerHTML = PIECES.map(p => `<button data-id="${p.id}"><b>${p.name}</b><span></span></button>`).join('');
$('notches').innerHTML = PIECES.map(p => `<button data-min="${p.min}" style="left:${p.min / 60 * 100}%" aria-label="Go to ${p.min} minutes, ${p.what.toLowerCase()} finished">${p.min}</button>`).join('');
const tags = [...$('tags').children];
floor.step = dt => {
  if (auto) { if ((hold -= dt) < 0) { goal = Math.min(START, goal + dt * 7.5); if (goal >= START) auto = false; } }
  const slim = floor.c.clientWidth < 820, before = now; now = chase(now, goal, auto ? 14 : 9, dt);
  const near = PIECES.reduce((a, b) => Math.abs(b.min - now) < Math.abs(a.min - now) ? b : a), fx = slim ? near.at[0] : 0, was = focusX;
  focusX = floor.first ? chase(focusX, fx, 4, dt) : fx; floor.first = 1; floor.slim = slim; floor.near = near;
  if (before === now && was === focusX && !floor.dirty) return auto;
  pieces.forEach(p => p.progress(clamp(now / p.def.min))); return true;
};
floor.after = w => {
  const n = Math.round(now), next = PIECES.find(p => p.min >= now) || PIECES[5], prev = [...PIECES].reverse().find(p => p.min < now);
  $('wall').textContent = n; const lo = prev ? prev.min : 0, k = clamp((now - lo) / Math.max(1, next.min - lo));
  $('wall').style.fontVariationSettings = `"wdth" ${(62 + 76 * (now >= next.min ? 1 : k)).toFixed(0)}`;
  if (document.activeElement !== slider || auto) slider.value = Math.round(goal);
  slider.style.setProperty('--fill', (now / 60 * 100).toFixed(1) + '%'); $('minout').textContent = mins(n);
  slider.setAttribute('aria-valuetext', `${mins(n)}. Finished: ${PIECES.filter(p => p.min <= n).map(p => p.name).join(', ') || 'nothing yet'}`);
  pieces.forEach((p, i) => {
    const d = p.def, t = tags[i], show = !floor.slim || d === floor.near, up = now >= d.min - .01; t.hidden = !show; if (!show) return;
    const [x, y] = floor.screen(new THREE.Vector3(d.at[0], p.size.y + .1, d.at[1]));
    t.classList.toggle('up', up); t.lastChild.textContent = up ? `${d.what}, ${money(d.price)}` : `${Math.ceil(d.min - now)} min to go`;
    t.style.transform = `translate(${clamp(x, 60, w - 60).toFixed(1)}px, ${(floor.slim ? Math.max(y, floor.top + 52) : y).toFixed(1)}px) translate(-50%, -100%)`;
  });
};
const CHAIR_X = byId('twentytwo').at[0], DESK_X = byId('thirty').at[0]; // once the bookcase is in view, a short phone steps back so nothing tall runs into the words
{ const place = floor.place; floor.place = function () { // desktop shows the whole room, a phone follows the piece being finished
  const w = this.c.clientWidth, h = this.c.clientHeight, slim = w < 820, top = slim ? $('floor').parentNode.querySelector('.intro').getBoundingClientRect().bottom - this.c.getBoundingClientRect().top : 0,
    tallRoom = Math.max(2.35, 1.95 * w / Math.max(120, .74 * h - top)), W = slim ? 2.35 + (tallRoom - 2.35) * ease(clamp((focusX - CHAIR_X) / (DESK_X - CHAIR_X))) : 7.15; floor.top = top; this.fit = [W, .1];
  const tall = W * h / w; this.look.set(slim ? focusX : .06, tall * (slim ? .24 : .225), 0); place.call(this); }; }
const setGoal = v => { auto = false; goal = +v; };
slider.addEventListener('input', () => setGoal(slider.value));
slider.addEventListener('pointerdown', () => { auto = false; });
$('notches').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { setGoal(b.dataset.min); slider.value = b.dataset.min; } });
$('tags').addEventListener('click', e => { const b = e.target.closest('button'); if (b) location.hash = 'build-' + b.dataset.id; });
const pieceAt = e => { const h = floor.ray(e).intersectObjects(pieces.map(p => p.group), true)[0]; if (!h) return null; return pieces.find(p => { let o = h.object; while (o) { if (o === p.group) return true; o = o.parent; } }); };
floor.c.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') floor.c.style.cursor = pieceAt(e) ? 'pointer' : ''; });
floor.c.addEventListener('click', e => { const p = pieceAt(e); if (p) location.hash = 'build-' + p.def.id; });

/* ================= 2. the range ================= */
$('bands').innerHTML = PIECES.map(p => `<a class="band ${p.band}" href="#build-${p.id}"><div><span class="bname" style="${setName(wide(p.min))}">${p.name}</span><span class="bmeta"><b>${p.what}, ${money(p.price)}</b><span>${p.line}</span><u>Build it</u></span></div><div class="pic"><img class="made" alt="${p.what} in ${FINISHES[p.finish].label.toLowerCase()}, built"><img class="flat" alt=""></div></a>`).join('');
function fillBands() { // one picture per tick so the page stays quick
  const jobs = PIECES.flatMap((p, i) => [() => { $('bands').children[i].querySelector('.made').src = madeShot(p.id, p.finish); }, ...(hovers.matches ? [() => { $('bands').children[i].querySelector('.flat').src = flatShot(p.id); }] : [])]);
  const go = () => { const j = jobs.shift(); if (j) { j(); setTimeout(go, 30); } }; if (gl) go();
}

/* ================= 3. spare parts ================= */
const spare = new Stage('spare', 2.4); let sp = null, picked = null, spK = 0;
spare.yaw = .62; spare.pitch = .3; spare.scene.userData.floor.visible = false;
$('sparepick').innerHTML = PIECES.map(p => `<button data-id="${p.id}">${p.name}</button>`).join('');
function showSpare(id) {
  if (sp) spare.scene.remove(sp.group); sp = new Piece(byId(id)); spare.scene.add(sp.group); spK = calm.matches ? .85 : 0; choosePart(null);
  spare.look.copy(sp.centre); spare.fit = [Math.hypot(sp.size.x, sp.size.z) * 1.7, (sp.size.y + sp.size.z * .35) * 1.95];
  for (const b of $('sparepick').children) b.setAttribute('aria-pressed', b.dataset.id === id);
  $('partlist').innerHTML = sp.def.steps.map((s, i) => `<li><button data-s="${i}" aria-pressed="false">${s.n}${s.at.length > 1 ? ' ×' + s.at.length : ''}</button></li>`).join(''); sp.explode(spK); spare.dirty = true;
}
function choosePart(i) {
  picked = i; for (const p of sp.parts) p.mesh.material = p.step === i ? [M.lit, M.lit] : p.mats;
  const s = sp.def.steps[i]; $('partadd').disabled = !s; $('partname').textContent = s ? `${s.n} for ${sp.def.name}` : 'Pick a part';
  if (s) { const B = buildGeo(s.g), d = B.size.map(v => Math.max(.5, Math.round(v * 1000) / 10)); $('partinfo').textContent = `${d[0]} × ${d[2]} × ${d[1]} cm. Free for as long as you own it.`; } else $('partinfo').textContent = 'Tap the drawing or use the list.';
  for (const b of $('partlist').querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.s === i); spare.dirty = true;
}
spare.step = dt => { const a = spK; spK = chase(spK, .85, 3.2, dt); if (a !== spK) { sp.explode(spK); return true; } return false; };
$('sparepick').addEventListener('click', e => { if (e.target.dataset.id) showSpare(e.target.dataset.id); });
$('partlist').addEventListener('click', e => { if (e.target.dataset.s) choosePart(+e.target.dataset.s); });
const partAt = e => { const h = spare.ray(e).intersectObjects(sp.parts.map(p => p.mesh))[0]; return h ? h.object.userData.part : null; };
spare.c.addEventListener('click', e => { const p = partAt(e); if (p) choosePart(p.step); });
$('partadd').addEventListener('click', () => { addLine({ part: picked, id: sp.def.id, finish: sp.def.finish }); $('partinfo').textContent = 'It is in your bag.'; });

/* ================= 4. moving: the build, backwards ================= */
const bed = new Stage('bed', 2.6), bp = new Piece(byId('fiftyfive')); bp.paint('sky'); bed.scene.add(bp.group); let undoGoal = 0, undoNow = 0;
let carton = cartonMesh(boxOf(bp).size, 'Fifty-five'); bed.scene.add(carton); bed.yaw = .72; bed.pitch = .32;
bed.look.set(0, .3, 0); bed.fit = [3.3, 2.15];
const setBed = () => { bp.progress(1 - clamp(undoNow / .86)); const k = ease(clamp((undoNow - .86) / .14)); carton.visible = k > 0; carton.scale.set(1, Math.max(.01, k), 1); };
setBed(); bed.step = dt => { const a = undoNow; undoNow = chase(undoNow, undoGoal, 9, dt); if (a === undoNow) return false; setBed(); return true; };
$('unbuild').style.setProperty('--fill', '0%');
document.fonts.load('900 100px Anybody', 'Fifty').then(() => { // reprint the cardboard once the lettering has arrived
  bed.scene.remove(carton); carton = cartonMesh(boxOf(bp).size, 'Fifty-five'); bed.scene.add(carton); setBed(); bed.dirty = true;
  for (const k in cartons) delete cartons[k]; if (!$('bag').hidden) drawBag();
}).catch(() => {});
$('unbuild').addEventListener('input', e => {
  undoGoal = e.target.value / 100; e.target.style.setProperty('--fill', e.target.value + '%'); const b = boxOf(bp);
  $('bedsay').textContent = undoGoal >= 1 ? `One box, ${b.cm.join(' × ')} cm. See you at the new place.` : 'Everything we make comes apart the way it went together, and fits the box it came in.';
});

/* cardboard, printed with the name of what is inside */
function cartonMesh(size, name) {
  const [l, t, w] = size, print = (a, b, big) => canvasTex(1024, Math.max(32, Math.round(1024 * b / a)), (x, W, H) => {
    x.fillStyle = '#cba070'; x.fillRect(0, 0, W, H); x.fillStyle = '#3a0a1e'; x.textBaseline = 'middle';
    let px = Math.min(H * (big ? .5 : .66), 400); x.font = `900 ${px}px Anybody, "Arial Black", sans-serif`; const m = x.measureText(name).width; if (m > W * .84) px *= W * .84 / m;
    x.font = `900 ${px}px Anybody, "Arial Black", sans-serif`; x.fillText(name, W * .07, H * .53); if (big) { x.fillStyle = '#f2543a'; x.fillRect(W * .93, 0, W * .03, H); }
  });
  const side = new THREE.MeshStandardMaterial({ map: print(l, t), roughness: .95 }), top = new THREE.MeshStandardMaterial({ map: print(l, w, 1), roughness: .95 });
  const g = new THREE.BoxGeometry(l, t, w); g.translate(0, t / 2, 0); const m = new THREE.Mesh(g, [M.card, M.card, top, M.card, side, side]); m.castShadow = m.receiveShadow = true; return m;
}

/* ================= 5. build it yourself ================= */
const bench = new Stage('stage', 2.4); bench.pitch = .3; let B = null;
{ const place = bench.place; bench.place = function () { // a phone draws the piece smaller and lower, clear of the hint and the buttons
  const slim = phone.matches, w = this.c.clientWidth, h = this.c.clientHeight, fit = this.fit;
  if (slim) { this.fit = [fit[0], fit[1] * 1.35]; this.cam.setViewOffset(w, h, 0, h < 460 ? -26 : -50, w, h); } else this.cam.clearViewOffset();
  place.call(this); this.fit = fit; }; }
function openBuild(id) {
  if (B) { bench.scene.remove(B.piece.group); if (B.ghost) B.piece.group.remove(B.ghost); }
  const def = byId(id), piece = new Piece(def), queue = piece.parts.slice(); bench.scene.add(piece.group);
  B = { def, piece, units: [], done: 0, lift: -Math.min(...piece.parts.filter(p => p.step === 0).map(p => p.low)), spin: 0, flying: [], held: null, thumbs: {} };
  for (const s of def.steps) { const ps = queue.filter(p => p.s === s); if (s.all) B.units.push(ps); else ps.forEach(p => B.units.push([p])); }
  piece.parts.forEach(p => { p.mesh.visible = false; }); if (piece.prop) piece.prop.visible = false;
  piece.group.position.y = B.lift; bench.look.set(0, piece.size.y * .36, 0); bench.yaw = .55; bench.pitch = .3; const span = Math.hypot(piece.size.x, piece.size.z); bench.fit = [span * 1.5, Math.max(piece.size.y * 2.3, span * 1.85)];
  $('b-name').textContent = def.name; $('b-line').textContent = def.line; const bx = boxOf(piece), cm = v => Math.round(v * 100);
  $('b-facts').innerHTML = [['Size', `${cm(piece.size.x)} wide, ${cm(piece.size.z)} deep, ${cm(piece.size.y)} high, in cm`], ['Box', `${bx.cm.join(' × ')} cm, ${bx.kg} kg${bx.kg > 25 ? ', two to lift' : ''}`], ['Tools', def.tools], ['Parts', `${piece.parts.length} pieces`], ...(def.note ? [['Note', def.note]] : [])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  $('b-paints').innerHTML = Object.entries(FINISHES).map(([k, f]) => `<button data-f="${k}" style="--swatch:${f.hex}" aria-label="${f.label}"></button>`).join('');
  $('b-added').textContent = ''; $('b-add').textContent = `Add to bag, ${money(def.price)}`; setFinish(def.finish); refresh();
}
function setFinish(f) {
  B.finish = f; B.piece.paint(f); B.thumbs = {}; $('b-finish').textContent = FINISHES[f].label; for (const b of $('b-paints').children) b.setAttribute('aria-pressed', b.dataset.f === f);
  document.body.style.backgroundColor = `var(--color-${FINISHES[f].ground})`; tray(); bench.dirty = true;
}
function tray() {
  const left = new Map(); B.units.slice(B.done).forEach(u => left.set(u[0].step, (left.get(u[0].step) || 0) + u.length));
  $('tray').innerHTML = [...left].map(([s, n], i) => { const p = B.piece.parts.find(q => q.step === s); const img = gl ? (B.thumbs[s] = B.thumbs[s] || partShot(p)) : ''; return `<button data-s="${s}" class="${i ? '' : 'now'}"><img src="${img}" alt=""><span>${p.s.n}${n > 1 ? ' ×' + n : ''}</span></button>`; }).join('');
}
function refresh(msg) {
  const u = B.units[B.done], p = B.piece, all = B.units.length, end = !u; tray();
  if (B.ghost) p.group.remove(B.ghost); B.ghost = null;
  if (u) { B.ghost = new THREE.Group(); u.forEach(q => { const m = new THREE.Mesh(q.B.geo, M.ghost); m.position.copy(q.p); m.quaternion.copy(q.q); B.ghost.add(m); }); p.group.add(B.ghost); }
  if (p.prop) p.prop.visible = end;
  const m = Math.round(B.done / all * B.def.min), k = B.done / all; $('b-prog').value = k * 100;
  $('b-time').textContent = end ? `Built. At home that is ${mins(B.def.min)}.` : B.done ? `Minute ${m} of ${B.def.min}` : `${mins(B.def.min)} at home, about ${all} drags here`;
  let w = Math.round(50 + 80 * k); const el = $('b-name'); // the name fills out as the piece does, up to the width of its column
  do { el.style.cssText = setName(w); w -= 4; } while (w > 46 && el.scrollWidth > el.clientWidth);
  $('hint').textContent = msg || (end ? 'Built. Now you know how.' : (B.done ? '' : 'Drag the part up, or tap it. ') + u[0].s.say);
  $('undo').disabled = !B.done; $('finish').disabled = end; bench.dirty = true;
}
function land(from) { // send the current part from where it is to where it belongs
  const u = B.units[B.done]; if (!u) return; const c = new THREE.Vector3().copy(bench.cam.position).sub(bench.look).normalize();
  u.forEach((q, i) => {
    q.mesh.visible = true; const p0 = from ? q.mesh.position.clone() : q.p.clone().addScaledVector(c, .5).add(new THREE.Vector3(0, q.p.y > .1 ? .35 : .15, 0)), q0 = from ? q.mesh.quaternion.clone() : q.fq.clone();
    if (calm.matches) { q.mesh.position.copy(q.p); q.mesh.quaternion.copy(q.q); } else { q.mesh.position.copy(p0); B.flying.push({ q, p0, q0, t: -i * .04, d: from ? .16 : .42 }); }
  });
  B.done++; if (B.done === B.units.length) B.spin = calm.matches ? 0 : 1; refresh();
}
bench.step = dt => {
  if (!B) return false; let mv = false;
  B.flying = B.flying.filter(f => { f.t += dt / f.d; const k = 1 - (1 - clamp(f.t)) ** 3; f.q.mesh.position.lerpVectors(f.p0, f.q.p, k); f.q.mesh.quaternion.slerpQuaternions(f.q0, f.q.q, k); mv = true; return f.t < 1; });
  const placed = B.piece.parts.filter((p, i) => B.units.slice(0, B.done).some(u => u.includes(p))), low = placed.length ? Math.min(...placed.map(p => p.low)) : 0;
  const first = Math.min(...B.units[0].map(p => p.low)), aim = !B.done ? -first : B.done < B.units.length ? -low : 0, l = B.lift; B.lift = chase(B.lift, aim, 7, dt); if (l !== B.lift) { B.piece.group.position.y = B.lift; mv = true; }
  if (B.spin) { B.spin = Math.max(0, B.spin - dt / 2.2); bench.yaw += dt * 2.6 * Math.sin(B.spin * Math.PI); mv = true; }
  return mv;
};
function undoOne() {
  if (!B.done) return; B.done--; B.spin = 0; const u = B.units[B.done]; B.flying = B.flying.filter(f => !u.includes(f.q)); u.forEach(q => { q.mesh.visible = false; }); refresh();
}
let runner = 0;
function finishAll() { clearInterval(runner); if (calm.matches) { while (B.done < B.units.length) land(); return; } land(); const mine = B; runner = setInterval(() => { if (B !== mine || $('build').hidden || B.done >= B.units.length) clearInterval(runner); else land(); }, 330); }

/* picking a part up from the tray */
let drag = null, eatClick = false;
$('tray').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); eatClick = false; if (!b || !b.classList.contains('now') || e.button) return;
  drag = { b, x: e.clientX, y: e.clientY, live: false, id: e.pointerId };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.live) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return; drag.live = true; drag.b.style.opacity = .35; B.units[B.done].forEach(q => { q.mesh.visible = true; }); }
  e.preventDefault(); const u = B.units[B.done], mid = u.reduce((a, q) => a.add(q.p), new THREE.Vector3()).divideScalar(u.length); mid.y += B.lift;
  const n = bench.cam.getWorldDirection(new THREE.Vector3()), hit = bench.ray(e).ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, mid), new THREE.Vector3()); if (!hit) return;
  const r = bench.c.getBoundingClientRect(), s = bench.screen(mid), d = Math.hypot(e.clientX - r.left - s[0], e.clientY - r.top - s[1]), k = clamp(1 - (d - 60) / 260); drag.near = d < 74;
  u.forEach(q => { q.mesh.position.copy(hit).sub(mid).add(q.p); q.mesh.quaternion.slerpQuaternions(q.fq, q.q, k); }); bench.dirty = true;
  if (drag.near) { drag = null; eatClick = true; setTimeout(() => { eatClick = false; }, 400); land(true); }
}, { passive: false });
const drop = e => {
  if (!drag || (e && e.pointerId !== drag.id)) return; if (drag.live) { eatClick = true; setTimeout(() => { eatClick = false; }, 50); B.units[B.done].forEach(q => { q.mesh.visible = false; }); refresh('Nearly. Drop it on the blue outline.'); } drag = null;
};
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
$('tray').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || eatClick) return; const key = e.detail === 0;
  if (b.classList.contains('now')) { land(); if (key) ($('tray').querySelector('.now') || $('b-add')).focus(); } else $('hint').textContent = `Not yet. The ${B.units[B.done][0].s.n.toLowerCase()} goes on first.`;
});
let orbit = null;
bench.c.addEventListener('pointerdown', e => { orbit = [e.clientX, e.clientY]; bench.c.setPointerCapture(e.pointerId); B.spin = 0; });
bench.c.addEventListener('pointermove', e => { if (!orbit) return; bench.yaw -= (e.clientX - orbit[0]) * .008; if (e.pointerType !== 'touch') bench.pitch = clamp(bench.pitch + (e.clientY - orbit[1]) * .005, .03, 1.2); orbit = [e.clientX, e.clientY]; bench.dirty = true; });
for (const n of ['pointerup', 'pointercancel']) bench.c.addEventListener(n, () => { orbit = null; });
$('undo').addEventListener('click', () => { clearInterval(runner); undoOne(); }); $('finish').addEventListener('click', finishAll);
$('b-paints').addEventListener('click', e => { if (e.target.dataset.f) setFinish(e.target.dataset.f); });
$('b-add').addEventListener('click', () => { addLine({ id: B.def.id, finish: B.finish }); $('b-added').innerHTML = `${B.def.name} is in your bag. <a href="#bag">See if it fits your car</a>`; });

/* ================= 6. the bag, and whether it fits ================= */
const RIDES = {
  hand: { label: 'By hand', max: [1.2, .3, .6], kg: 15 },
  hatch: { label: 'Small hatchback', max: [1.35, .75, 1.0] },
  estate: { label: 'Estate car', max: [1.8, .8, 1.05] },
  van: { label: 'Van', max: [2.4, 1.3, 1.25] }
};
let bag = store.get('halfmade-bag', []).filter(l => l && byId(l.id) && FINISHES[l.finish] && l.n > 0), ride = 'hatch';
const same = (a, b) => a.id === b.id && a.finish === b.finish && (a.part ?? -1) === (b.part ?? -1);
function saveBag() { store.set('halfmade-bag', bag); $('bagcount').textContent = bag.reduce((s, l) => s + l.n, 0); }
function addLine(l) { const f = bag.find(x => same(x, l)); if (f) f.n++; else bag.push({ ...l, n: 1 }); saveBag(); }
const boot = new Stage('boot', 2.6), hold3 = new THREE.Group(); boot.scene.add(hold3); boot.yaw = .62; boot.pitch = .36;
const cartons = {}, specs = {}; const spec = id => specs[id] = specs[id] || boxOf(new Piece(byId(id)));
$('rides').innerHTML = Object.entries(RIDES).map(([k, r]) => `<button data-r="${k}">${r.label}</button>`).join('');
function drawBag() {
  const boxes = bag.flatMap(l => l.part == null ? Array(l.n).fill(l.id) : []), R = RIDES[ride]; hold3.clear();
  for (const b of $('rides').children) b.setAttribute('aria-pressed', b.dataset.r === ride);
  const [L, H, W] = R.max, kg = boxes.reduce((s, id) => s + spec(id).kg, 0), pk = boxes.length ? pack(boxes.map(id => ({ size: spec(id).size })), Math.max(W, ...boxes.map(id => spec(id).size[2]))) : null;
  if (pk) boxes.forEach((id, i) => { const m = (cartons[id] = cartons[id] || cartonMesh(spec(id).size, byId(id).name)).clone(); const p = pk.pos[i]; m.position.set(p[0], p[1] - spec(id).size[1] / 2, p[2]); hold3.add(m); });
  const line = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L, H, W)), new THREE.LineBasicMaterial({ color: INK })); line.position.y = H / 2; if (ride !== 'hand') hold3.add(line);
  const lift = ride === 'hand' ? 0 : .34;
  if (lift) { // a load bed on four wheels
    const deck = new THREE.Mesh(new THREE.BoxGeometry(L + .16, .1, W + .16), M.tomato); deck.position.y = -.052; hold3.add(deck);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .13, 32), M.oxblood); w.rotation.x = Math.PI / 2; w.position.set(x * L * .33, -.15, z * (W / 2 + .1)); hold3.add(w); }
    hold3.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  }
  hold3.position.y = lift; const S = [Math.max(L, pk ? pk.size[0] : 0), Math.max(H, pk ? pk.size[1] : 0), Math.max(W, pk ? pk.size[2] : 0)];
  boot.look.set(0, lift + S[1] * .3, 0); boot.fit = [(S[0] + S[2]) * 1.12, (S[1] + S[0] * .75) * 1.5]; boot.dirty = true;
  const over = pk ? [pk.size[0] - L, pk.size[1] - H, pk.size[2] - W] : [], k = over.indexOf(Math.max(...over)), cm = v => Math.ceil(v * 100), n = boxes.length, it = n === 1 ? 'One box' : n + ' boxes', into = { hatch: 'a small hatchback with the seats down', estate: 'an estate car with the seats down', van: 'a van' }[ride];
  const why = k === 0 ? `The longest box is ${cm(over[0])} cm too long` : k === 1 ? `The stack is ${cm(over[1])} cm too high` : `The widest box is ${cm(over[2])} cm too wide`;
  let say, title = 'Will it fit?';
  if (!bag.length) { title = 'Your bag is flat'; say = 'Nothing in it yet. Build something on screen first.'; }
  else if (!n) say = 'Only spare parts, so the post will do.';
  else if (ride === 'hand') { const ok = n <= 2 && kg <= R.kg && over.every(v => v <= 0); title = ok ? 'Yes, by hand' : 'Not by hand'; say = ok ? `${it}, ${kg} kg. Take the bus.` : kg > R.kg ? `${it} at ${kg} kg is too much to carry far.` : n > 2 ? `${n} boxes is one trip too many.` : `${why} to carry comfortably.`; }
  else { const ok = over.every(v => v <= 0); title = ok ? 'Yes, it fits' : 'Not in this one'; say = ok ? `${it}, ${kg} kg, into ${into}.` : `${why} for ${into}.`; }
  $('g-title').textContent = title; $('g-fit').textContent = say;
  $('g-lines').innerHTML = bag.map((l, i) => { const d = byId(l.id), s = l.part != null ? d.steps[l.part] : null; return `<li><img src="${gl ? madeShot(l.id, l.finish) : ''}" alt=""><div><b>${s ? s.n + ' for ' + d.name : d.name}</b><small>${s ? 'Spare part' : d.what + ', ' + FINISHES[l.finish].label.toLowerCase()}</small><small>${s ? 'Free' : money(d.price)}</small></div><div class="qty"><button data-i="${i}" data-d="-1" aria-label="One less">−</button><output>${l.n}</output><button data-i="${i}" data-d="1" aria-label="One more">+</button></div></li>`; }).join('');
  const full = bag.filter(l => l.part == null), time = full.reduce((s, l) => s + byId(l.id).min * l.n, 0), total = full.reduce((s, l) => s + byId(l.id).price * l.n, 0), hrs = Math.floor(time / 60), rest = time % 60;
  $('g-sum').innerHTML = bag.length ? `<div><span>Time to build it all</span><b>${[hrs ? hrs + (hrs > 1 ? ' hours' : ' hour') : '', rest || !hrs ? rest + ' min' : ''].filter(Boolean).join(' ')}</b></div><div class="tot"><span>Total</span><span>$${total.toLocaleString('en-US')}</span></div><button class="btn wide" id="pay">Check out</button><p id="payinfo" role="status"></p>` : '<a class="btn wide" href="#build-nine">Build Nine on screen</a>';
}
$('rides').addEventListener('click', e => { if (e.target.dataset.r) { ride = e.target.dataset.r; drawBag(); } });
$('g-lines').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const l = bag[+b.dataset.i]; l.n += +b.dataset.d; if (l.n < 1) bag.splice(+b.dataset.i, 1); saveBag(); drawBag(); });
$('g-sum').addEventListener('click', e => { if (e.target.id === 'pay') $('payinfo').textContent = 'Checkout is not connected in this prototype. Nothing was ordered.'; });

/* ================= views ================= */
const bar = document.querySelector('.top'), stick = () => bar.classList.toggle('stuck', scrollY > 12);
addEventListener('scroll', stick, { passive: true }); stick();
let shown = 'home';
function route(first) {
  const h = location.hash.slice(1), b = h.startsWith('build-') && byId(h.slice(6)), view = b ? 'build' : h === 'bag' ? 'bag' : 'home', changed = view !== shown || b; shown = view;
  document.body.dataset.view = view;
  for (const v of ['home', 'build', 'bag']) $(v).hidden = v !== view; document.body.style.backgroundColor = '';
  if (b) openBuild(b.id); if (view === 'bag') { document.body.style.backgroundColor = 'var(--color-sky)'; drawBag(); }
  document.title = b ? `Build ${b.name}, Halfmade` : view === 'bag' ? 'Your bag, Halfmade' : 'Halfmade furniture store';
  if (view !== 'home') { scrollTo({ top: 0, behavior: 'instant' }); if (first !== true) $(view === 'build' ? 'b-name' : 'g-title').focus({ preventScroll: true }); }
  else if (changed) { const t = $(h); if (t && h !== 'home') t.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' }); }
}
addEventListener('hashchange', route);
saveBag(); showSpare('twentytwo'); route(true); requestAnimationFrame(frame); setTimeout(fillBands, 300);
if (!gl) $('hint').textContent = 'This browser cannot show 3D, so the build bench is off. You can still shop below.';
window.__hm = { Stage, floor, bench, get B() { return B; }, land };
}
