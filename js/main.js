// Kamera, pemilihan benda, transformasi, interaksi, shading, dan loop animasi.
import * as THREE from 'three';
import { camera, controls, tujuan, initKamera } from './camera.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { scene, daftarBenda, lantai, daunPintu, engselKecil, gambar } from './objects.js?v=6';
import { paskanBingkai } from './textures.js';
import { matahari, envSekarang } from './lighting.js';

const $ = id => document.getElementById(id);
const view = $('view');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
view.prepend(renderer.domElement);

initKamera(renderer, view);

let jump = null;
// ---------- Pemilihan dan transformasi ----------
const select = $('objectSelect');
const isiDaftar = () => {
  while (select.length < daftarBenda.length) select.add(new Option(daftarBenda[select.length].name, select.length));
};
isiDaftar();
addEventListener('bendabaru', isiDaftar);
let selected = daftarBenda[0];
const outline = new THREE.BoxHelper(selected, 0xffee00);
scene.add(outline);

function refresh() {
  select.value = daftarBenda.indexOf(selected);
  outline.setFromObject(selected);
  const p = selected.position, r = selected.rotation, deg = THREE.MathUtils.radToDeg;
  $('readout').textContent =
    `posisi  ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}\n` +
    `rotasi  ${deg(r.x).toFixed(0)}°, ${deg(r.y).toFixed(0)}°, ${deg(r.z).toFixed(0)}°\n` +
    `skala   ${selected.scale.x.toFixed(2)}`;
}
const choose = g => { selected = g; refresh(); };
select.onchange = () => choose(daftarBenda[select.value]);

document.querySelectorAll('[data-move]').forEach(b => b.onclick = () => {
  const [axis, dir] = b.dataset.move.split(',');
  selected.position[axis] += 0.25 * Number(dir);
  refresh();
});
document.querySelectorAll('[data-rotate]').forEach(b => b.onclick = () => {
  const v = b.dataset.rotate;
  selected.rotation[v.slice(-1)] += (v[0] === '-' ? -1 : 1) * Math.PI / 12;
  refresh();
});
document.querySelectorAll('[data-scale]').forEach(b => b.onclick = () => {
  const s = THREE.MathUtils.clamp(selected.scale.x * Number(b.dataset.scale), 0.3, 3);
  selected.scale.setScalar(s);
  refresh();
});

function reset(g) {
  const h = g.userData.home;
  g.position.copy(h.p); g.rotation.copy(h.r); g.scale.copy(h.s);
}
$('resetOne').onclick = () => { jump = null; reset(selected); refresh(); };
$('resetAll').onclick = () => { jump = null; daftarBenda.forEach(reset); refresh(); };

// ---------- Interaksi ----------
let lemariTerbuka = false, kecilTerbuka = false, lantaiAwal = null;
function interact(g) {
  if (g.name === 'Lemari') lemariTerbuka = !lemariTerbuka;
  else if (g.name === 'Meja lampu') kecilTerbuka = !kecilTerbuka;
  else if (!jump) jump = { g, y: g.position.y, start: performance.now() };
}
$('interact').onclick = () => interact(selected);

// Klik/sentuh: pilih, seret di bidang datar, klik 2x untuk interaksi.
const raycaster = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const point = new THREE.Vector3(), offset = new THREE.Vector3();
let drag = null, lastTap = { time: 0, g: null };

function aim(e) {
  const r = renderer.domElement.getBoundingClientRect();
  raycaster.setFromCamera({
    x: ((e.clientX - r.left) / r.width) * 2 - 1,
    y: -((e.clientY - r.top) / r.height) * 2 + 1,
  }, camera);
}

// Didaftarkan pada fase capture supaya OrbitControls bisa dimatikan lebih dulu.
view.addEventListener('pointerdown', e => {
  if (e.target !== renderer.domElement || !e.isPrimary || e.button !== 0) return;
  aim(e);
  const hit = raycaster.intersectObjects(daftarBenda, true)[0];
  if (!hit) { lantaiAwal = [e.clientX, e.clientY]; return; }
  let g = hit.object;
  while (!daftarBenda.includes(g)) g = g.parent;
  controls.enabled = false;
  choose(g);
  // Pandangan mendatar (tampak depan): geser di bidang tegak X-Y, selain itu di lantai X-Z.
  const upright = Math.abs(camera.getWorldDirection(point).y) < 0.25;
  plane.normal.set(0, upright ? 0 : 1, upright ? 1 : 0);
  plane.constant = -(upright ? hit.point.z : hit.point.y);
  offset.copy(g.position).sub(hit.point);
  drag = { g, upright, x: e.clientX, y: e.clientY, moved: false };
}, true);

addEventListener('pointermove', e => {
  if (!drag || !e.isPrimary) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
  drag.moved = true;
  aim(e);
  if (!raycaster.ray.intersectPlane(plane, point)) return;
  const p = drag.g.position;
  p.x = THREE.MathUtils.clamp(point.x + offset.x, -4.8, 4.8);
  if (drag.upright) p.y = THREE.MathUtils.clamp(point.y + offset.y, 0, 5);
  else p.z = THREE.MathUtils.clamp(point.z + offset.z, -4.9, 5);
  refresh();
});

function release() {
  if (drag && !drag.moved) {
    const now = performance.now();
    if (lastTap.g === drag.g && now - lastTap.time < 350) { interact(drag.g); lastTap.time = 0; }
    else lastTap = { time: now, g: drag.g };
  }
  drag = null;
  controls.enabled = true;
}
addEventListener('pointerup', release);
addEventListener('pointercancel', release);

// Klik lantai untuk berpindah
addEventListener('pointerup', e => {
  if (!lantaiAwal) return;
  const geser = Math.hypot(e.clientX - lantaiAwal[0], e.clientY - lantaiAwal[1]);
  lantaiAwal = null;
  if (geser > 5) return;
  aim(e);
  const titik = raycaster.intersectObject(lantai)[0]?.point;
  if (titik) tujuan.set(titik.x - controls.target.x, 0, titik.z - controls.target.z);
});

// ---------- Shading dan warna ----------
const varian = new Map();
function applyShading() {
  const mode = $('shading').value;
  scene.traverse(m => {
    if (!m.isMesh) return;
    const std = m.userData.std ||= m.material;
    std.envMapIntensity = envSekarang();
    if (!varian.has(std)) varian.set(std, {});
    const v = varian.get(std);
    if (!v[mode]) {
      const p = { map: std.map, side: std.side, transparent: std.transparent, opacity: std.opacity };
      v[mode] = mode === 'asli' ? std : mode === 'gouraud' ? new THREE.MeshLambertMaterial(p)
        : new THREE.MeshPhongMaterial({ ...p, flatShading: mode === 'flat' });
    }
    const x = v[mode];
    x.color.copy(std.color); x.emissive.copy(std.emissive);
    x.map = std.map; x.wireframe = $('wireframe').checked; x.needsUpdate = true;
    m.material = x;
  });
}
const dinding = [];
scene.traverse(m => { if (m.isMesh && m.material.color.getHex() === 0xe8e2d0) dinding.push(m); });
const bahan = m => m.userData.std || m.material;
$('wDinding').oninput = e => dinding.forEach(m => bahan(m).color.set(e.target.value));
$('wLantai').oninput = e => bahan(lantai).color.set(e.target.value);
$('panel').addEventListener('input', applyShading);
$('shading').onchange = $('wireframe').onchange = applyShading;
$('dayNight').addEventListener('click', applyShading);
THREE.DefaultLoadingManager.onLoad = applyShading;
$('shadows').onchange = e => { matahari.castShadow = e.target.checked; };
$('photo').onchange = e => {
  const file = e.target.files[0];
  if (!file) return;
  new THREE.TextureLoader().load(URL.createObjectURL(file), t => {
    t.colorSpace = THREE.SRGBColorSpace;
    bahan(gambar).map = t;
    bahan(gambar).color.set(0xffffff);
    paskanBingkai(t);
    applyShading();
  });
};

// ---------- Loop animasi ----------
renderer.setAnimationLoop(() => {
  const langkah = tujuan.clone().multiplyScalar(0.08);
  camera.position.add(langkah);
  controls.target.add(langkah);
  tujuan.sub(langkah);
  for (const d of daunPintu)
    d.engsel.rotation.y += ((lemariTerbuka ? d.sudutBuka : 0) - d.engsel.rotation.y) * 0.1;
  engselKecil.rotation.y += ((kecilTerbuka ? -1.9 : 0) - engselKecil.rotation.y) * 0.1;
  if (jump) {
    const k = (performance.now() - jump.start) / 500;
    jump.g.position.y = jump.y + (k < 1 ? Math.sin(k * Math.PI) * 0.4 : 0);
    if (k >= 1) jump = null;
    refresh();
  }
  controls.update();
  renderer.render(scene, camera);
});

refresh();
