// Ruangan dan semua benda 3D.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = id => document.getElementById(id);
export const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe3ff);

// ---------- fungsi bantu ----------
const mat = warna => new THREE.MeshStandardMaterial({ color:warna, roughness:0.7, envMapIntensity:0.35 });
function bentuk(induk, geo, warna, x, y, z) {
  const m = new THREE.Mesh(geo, mat(warna));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  induk.add(m);
  return m;
}
const kotak = (g, w, h, d, c, x, y, z) => bentuk(g, new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d, 0.2)*0.3), c, x, y, z);
const tabung = (g, a, b, h, c, x, y, z) => bentuk(g, new THREE.CylinderGeometry(a,b,h,24), c, x, y, z);
const bola = (g, r, c, x, y, z) => bentuk(g, new THREE.SphereGeometry(r,16,16), c, x, y, z);

const daftarBenda = [];
function benda(nama, x, y, z) {
  const g = new THREE.Group();
  g.name = nama;
  g.position.set(x, y, z);
  scene.add(g);
  g.userData.home = { p: g.position.clone(), r: g.rotation.clone(), s: g.scale.clone() };
  daftarBenda.push(g);
  dispatchEvent(new Event('bendabaru'));
  return g;
}

// ---------- lantai dan 3 dinding ----------
function dinding(w, h, d, c, x, y, z) { // balok bertepi rata
  return bentuk(scene, new THREE.BoxGeometry(w, h, d), c, x, y, z);
}
dinding(8.6, 4, 0.2, 0xe8e2d0, 0, 2, -5.1);     // belakang
dinding(0.2, 4, 9.3, 0xe8e2d0, -5.1, 2, 0.35);  // kiri
dinding(0.2, 4, 9.3, 0xe8e2d0, 5.1, 2, 0.35);   // kanan
tabung(scene, 0.1, 0.1, 4, 0xe8e2d0, -5.1, 2, 5);    // ujung depan membulat
tabung(scene, 0.1, 0.1, 4, 0xe8e2d0, 5.1, 2, 5);

// ---------- sudut tembok melengkung ----------
const R = 0.7; // makin besar, makin melengkung
function sudut(x, z, mulai, awalAtas) {
  for (const [r, sisi] of [[R, THREE.BackSide], [R + 0.2, THREE.FrontSide]]) {
    const geo = new THREE.CylinderGeometry(r, r, 4, 32, 1, true, mulai, Math.PI/2);
    const m = bentuk(scene, geo, 0xe8e2d0, x, 2, z);
    m.material.side = sisi;
    m.castShadow = false;
  }
  // penutup bagian atas lengkungan
  const atas = new THREE.RingGeometry(R, R + 0.2, 32, 1, awalAtas, Math.PI/2);
  bentuk(scene, atas, 0xe8e2d0, x, 4, z).rotation.x = -Math.PI/2;
}
sudut(-5 + R, -5 + R, Math.PI, Math.PI/2); // kiri belakang
sudut( 5 - R, -5 + R, Math.PI/2, 0);       // kanan belakang

// ---------- lantai melengkung (mengikuti tembok) ----------
const L = R + 0.2, c = 5 - R; // sama dengan lengkungan luar tembok
const alas = new THREE.Shape();
alas.moveTo(-5.1, -5.1);
alas.absarc( 5.1, -5, 0.1, -Math.PI/2, 0);
alas.absarc( c, c, L, 0, Math.PI/2);
alas.absarc(-c, c, L, Math.PI/2, Math.PI);
alas.absarc(-5.1, -5, 0.1, Math.PI, Math.PI*1.5);
const lantai = bentuk(scene,
  new THREE.ExtrudeGeometry(alas, { depth:0.2, bevelEnabled:false, curveSegments:32 }),
  0xb08968, 0, -0.2, 0);
lantai.rotation.x = -Math.PI/2;

// ---------- pintu (tembok kanan) ----------
const pintu = benda('Pintu', 5.1, 0, 2);
kotak(pintu, 0.26, 3.1, 1.7, 0x5c3a1e, 0, 1.55, 0);
kotak(pintu, 0.3, 2.95, 1.5, 0xa47148, 0, 1.48, 0);
bola(pintu, 0.08, 0xffd700, -0.2, 1.45, -0.55);
bola(pintu, 0.08, 0xffd700, 0.2, 1.45, -0.55);

// ---------- jendela (tembok kiri) ----------
const jendela = benda('Jendela', -5.1, 2.3, 2);
kotak(jendela, 0.26, 1.8, 2.2, 0xffffff, 0, 0, 0);     // bingkai
kotak(jendela, 0.28, 1.6, 2, 0x8ecae6, 0, 0, 0);       // kaca
kotak(jendela, 0.3, 1.6, 0.08, 0xffffff, 0, 0, 0);     // palang tegak
kotak(jendela, 0.3, 0.08, 2, 0xffffff, 0, 0, 0);       // palang datar

// ---------- kasur (model Dantone Home Dewsbury) ----------
const kasur = benda('Kasur', -3.3, 0, -2.6);
new GLTFLoader().load('assets/kasur.glb', hasil => {
  const model = hasil.scene;
  model.scale.setScalar(4.5 / 25.83);   // panjang kasur 4.5
  model.rotation.y = -Math.PI / 2;      // kepala kasur ke tembok belakang
  const tengah = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
  model.position.set(-tengah.x, 0, -tengah.z);
  const kain = [];
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (['st_textile', 'st_blue', 'fabric'].includes(o.material.name)) kain.push(o.material);
  });
  $('wSprei').oninput = e => kain.forEach(m => m.color.set(e.target.value));
  kasur.add(model);
  kain.forEach(m => m.color.set(0x4a90e2));
  kasur.add(model);
});



// ---------- set meja kerja (model 3D: Desk by dook) ----------
new GLTFLoader().load('assets/meja.glb', hasil => {
  const set = hasil.scene;
  const s = 1.575 / 0.92;          // tinggi meja asli 0.92
  set.scale.setScalar(s);
  set.rotation.y = Math.PI / 2;    // sisi kursi menghadap ke depan
  set.position.set(2 - s * 0.42, 0, -4.2 - s * 0.355);
  set.updateMatrixWorld(true);

  // tiap bagian dijadikan benda sendiri agar bisa digeser, diputar, diskala
  const nama = ['Kursi', 'Meja', 'Lampu belajar', 'Monitor', 'Keyboard', 'Mousepad',
                'Mouse', 'Aksesoris', 'Telepon', 'Tas laptop', 'Hiasan', 'CPU'];
  [...set.getObjectByName('RootNode').children].forEach((bagian, i) => {
    bagian.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    const batas = new THREE.Box3().setFromObject(bagian);
    const tengah = batas.getCenter(new THREE.Vector3());
    benda(nama[i] || bagian.name, tengah.x, batas.min.y, tengah.z).attach(bagian);
  });

  // PS3 ditempatkan di atas permukaan meja PC.
  const ps3 = benda('PS3', 3.05, 1.56, -3.95);
  ps3.rotation.y = Math.PI / 2;
  kotak(ps3, 0.82, 0.18, 0.48, 0x171717, 0, 0.09, 0);
  kotak(ps3, 0.58, 0.012, 0.485, 0xa9a9a9, -0.02, 0.184, 0);
  kotak(ps3, 0.32, 0.018, 0.02, 0x050505, 0.08, 0.193, -0.245);
  kotak(ps3, 0.07, 0.025, 0.02, 0x39a0e8, -0.33, 0.194, -0.245);
});

// ---------- lemari ----------
const lemari = benda('Lemari', 4.3, 0, -0.5);
kotak(lemari, 0.08, 3, 2, 0x6b4630, 0.56, 1.5, 0);              // belakang
for (const z of [-0.96, 0.96]) kotak(lemari, 1.2, 3, 0.08, 0x7f5539, 0, 1.5, z);
for (const y of [0.05, 1, 2, 2.96]) kotak(lemari, 1.15, 0.08, 1.9, 0x7f5539, 0, y, 0); // rak
const daunPintu = [-1, 1].map(sisi => {
  const engsel = new THREE.Group();
  engsel.position.set(-0.64, 1.5, sisi);
  lemari.add(engsel);
  kotak(engsel, 0.08, 2.96, 0.98, 0x9c6b45, 0, 0, -sisi * 0.5);
  bola(engsel, 0.07, 0xffd700, -0.09, 0, -sisi * 0.85);
  return { engsel, sudutBuka: sisi * 1.9 };
});

// ---------- pernak-pernik ----------
const buku = benda('Tumpukan buku', 0.85, 1.575, -3.75);
[0xd62828, 0x1d3557, 0xf4a261].forEach((c, i) =>
  kotak(buku, 0.65 - i*0.07, 0.11, 0.45, c, 0, 0.06 + i*0.11, 0));

const karpet = benda('Karpet', 0.3, 0, 0.8);
tabung(karpet, 1.7, 1.7, 0.04, 0x000000, 0, 0.02, 0);

// ---------- gitar ----------
const gitar = benda('Gitar', -1.75, 0, -2.6);
gitar.rotation.y = -Math.PI / 8;

const badanBawah = bola(gitar, 0.48, 0xb5651d, 0, 0.48, 0);
badanBawah.scale.set(0.88, 1.05, 0.18);
const badanAtas = bola(gitar, 0.34, 0xc97933, 0, 1.05, 0);
badanAtas.scale.set(0.82, 1.05, 0.18);
kotak(gitar, 0.32, 0.58, 0.08, 0xb5651d, 0, 0.76, 0);

const lubang = tabung(gitar, 0.11, 0.11, 0.012, 0x22150a, 0, 0.78, 0.085);
lubang.rotation.x = Math.PI / 2;
tabung(gitar, 0.09, 0.09, 1.25, 0x8b4a1f, 0, 1.62, 0);
kotak(gitar, 0.12, 0.48, 0.08, 0x5a3218, 0, 2.42, 0);
kotak(gitar, 0.16, 0.09, 0.09, 0x333333, 0, 2.69, 0);
for (let i = -2; i <= 2; i++) {
  kotak(gitar, 0.008, 1.05, 0.012, 0xe4d7a5, i * 0.018, 1.62, 0.092);
}

const tanaman = benda('Tanaman', 4.2, 0, 3.5);
tabung(tanaman, 0.45, 0.3, 0.7, 0xbc6c25, 0, 0.35, 0);
bola(tanaman, 0.6, 0x40916c, 0, 1.2, 0);
bola(tanaman, 0.4, 0x52b788, 0.15, 1.75, 0);

const jam = benda('Jam dinding', 2, 3.1, -4.92);
new GLTFLoader().load('assets/jam.glb', hasil => { // model: mastertux-clock
  const model = hasil.scene;

  // poros di tengah jam agar jarum berputar pada pusatnya
  const poros = nama => {
    const p = new THREE.Group();
    model.add(p);
    p.attach(model.getObjectByName(nama));
    return p;
  };
  const menit = poros('Zeiger_01');
  const jamPendek = poros('Zeiger_02');

  model.scale.setScalar(0.45); // diameter sekitar 0.9
  jam.add(model);

  setInterval(() => {
    const t = new Date();
    menit.rotation.z = -t.getMinutes() / 60 * Math.PI * 2;
    // jarum pendek pada model aslinya sudah miring 30 derajat
    jamPendek.rotation.z = -(t.getHours() % 12 + t.getMinutes() / 60) / 12 * Math.PI * 2 - Math.PI / 6;
  }, 500);
});


// ---------- meja lampu (samping kasur) ----------
const mejaLampu = benda('Meja lampu', -1.2, 0, -4.5);
kotak(mejaLampu, 0.8, 0.8, 0.06, 0x6b4630, 0, 0.4, -0.37);       // belakang
for (const x of [-0.37, 0.37]) kotak(mejaLampu, 0.06, 0.8, 0.8, 0x8b5a2b, x, 0.4, 0);
for (const y of [0.04, 0.4, 0.77]) kotak(mejaLampu, 0.74, 0.06, 0.74, 0x8b5a2b, 0, y, 0);
const engselKecil = new THREE.Group();
engselKecil.position.set(-0.4, 0.4, 0.42);
mejaLampu.add(engselKecil);
kotak(engselKecil, 0.78, 0.76, 0.05, 0xa47148, 0.4, 0, 0);
bola(engselKecil, 0.045, 0xffd700, 0.68, 0, 0.05);
tabung(mejaLampu, 0.18, 0.2, 0.06, 0x333333, 0, 0.83, 0);
tabung(mejaLampu, 0.03, 0.03, 0.4, 0x333333, 0, 1.05, 0);
const kapMeja = tabung(mejaLampu, 0.18, 0.32, 0.32, 0xfff1c1, 0, 1.35, 0);
kapMeja.castShadow = false;
const cahayaMeja = new THREE.PointLight(0xffc46b, 1, 8);
cahayaMeja.position.y = 1.3;
mejaLampu.add(cahayaMeja);



// ---------- foto anggota (tekstur) ----------
const foto = benda('Foto kelompok', -0.5, 2.8, -4.95);
kotak(foto, 2.2, 1.6, 0.08, 0x3d2817, 0, 0, 0);
const gambar = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.4), mat(0x999999));
gambar.position.z = 0.05;
foto.add(gambar);
export { daftarBenda, lantai, daunPintu, engselKecil, cahayaMeja, kapMeja, gambar };



