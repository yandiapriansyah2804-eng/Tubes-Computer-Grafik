// Kamera, proyeksi, dan OrbitControls.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = id => document.getElementById(id);
const perspective = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
const orthographic = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
export let camera = perspective;
export let controls;
export const tujuan = new THREE.Vector3(); // sisa perpindahan kamera
let renderer, view;

function setView(name) {
  tujuan.set(0, 0, 0);
  const aspect = view.clientWidth / view.clientHeight;
  const tan = Math.tan(THREE.MathUtils.degToRad(perspective.fov / 2));
  // jarak agar lebar (12) dan tinggi ruangan muat di layar
  const fit = height => Math.max(5.6 / (tan * aspect), height / tan);
  const target = new THREE.Vector3(0, 1.5, 0);
  let position;
  if (name === 'front') position = new THREE.Vector3(0, 2.5, fit(2.8) + 5);
  else if (name === 'top') {
    target.set(0, 0, 0);
    position = new THREE.Vector3(0, fit(5.6) + 4, 0.001);
  } else position = new THREE.Vector3(7, 5.5, 11).normalize().multiplyScalar(fit(4) + 6).add(target);

  camera.position.copy(position);
  camera.zoom = 1;
  controls.target.copy(target);
  resize();
  controls.update();
}

function resize() {
  const w = view.clientWidth, h = view.clientHeight;
  renderer.setSize(w, h);
  perspective.aspect = w / h;
  // tinggi volume ortografik disamakan dengan bidang pandang perspektif di titik target
  const half = camera.position.distanceTo(controls.target) *
    Math.tan(THREE.MathUtils.degToRad(perspective.fov / 2));
  Object.assign(orthographic, { left: -half * w / h, right: half * w / h, top: half, bottom: -half });
  perspective.updateProjectionMatrix();
  orthographic.updateProjectionMatrix();
}

export function initKamera(r, v) {
  renderer = r;
  view = v;
  controls = new OrbitControls(camera, renderer.domElement);
  $('viewFront').onclick = () => setView('front');
  $('viewTop').onclick = () => setView('top');
  $('viewFree').onclick = () => setView('free');
  $('projection').onclick = () => {
    const next = camera === perspective ? orthographic : perspective;
    next.position.copy(camera.position);
    next.quaternion.copy(camera.quaternion);
    camera = controls.object = next;
    $('projection').textContent = 'Proyeksi: ' + (camera === perspective ? 'Perspektif' : 'Ortografik');
    resize(); // sudut pandang tetap
    controls.update();
  };
  addEventListener('resize', resize);
  setView('free');
}
