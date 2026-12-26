// Cahaya: ambient, matahari/bulan, lampu meja, mode siang/malam.
import * as THREE from 'three';
import { scene, cahayaMeja, kapMeja } from './objects.js';

const $ = id => document.getElementById(id);
const PRESET = {
  day:   { sky: 0xbfe3ff, ambient: 0.8,  env: 0.35, sunColor: '#fff4e0', sun: 1.5, lampColor: '#ffc46b', lamp: 1, glow: 0x000000 },
  night: { sky: 0x0b1026, ambient: 0.25, env: 0.08, sunColor: '#6f86c9', sun: 0.2, lampColor: '#ffb04d', lamp: 6, glow: 0xffc46b },
};
const ambient = new THREE.AmbientLight(0xffffff, 0.8);
export const matahari = new THREE.DirectionalLight(0xffffff, 1.5);
matahari.position.set(4, 10, 6);
matahari.castShadow = true;
matahari.shadow.mapSize.set(2048, 2048);
matahari.shadow.bias = -0.0005;
matahari.shadow.normalBias = 0.02;
Object.assign(matahari.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
scene.add(ambient, matahari);

let malam = false;
export const envSekarang = () => (malam ? PRESET.night : PRESET.day).env;

function update() {
  matahari.intensity = +$('sunIntensity').value;
  matahari.color.set($('sunColor').value);
  cahayaMeja.intensity = +$('lampIntensity').value;
  cahayaMeja.color.set($('lampColor').value);
}
function terapkan() {
  const p = malam ? PRESET.night : PRESET.day;
  scene.background.set(p.sky);
  ambient.intensity = p.ambient;
  $('sunIntensity').value = p.sun;
  $('sunColor').value = p.sunColor;
  $('lampIntensity').value = p.lamp;
  $('lampColor').value = p.lampColor;
  (kapMeja.userData.std || kapMeja.material).emissive.set(p.glow);
  $('dayNight').textContent = malam ? 'Mode Siang' : 'Mode Malam';
  update();
}
['sunIntensity', 'sunColor', 'lampIntensity', 'lampColor'].forEach(id => $(id).addEventListener('input', update));
$('dayNight').addEventListener('click', () => { malam = !malam; terapkan(); });
terapkan();
