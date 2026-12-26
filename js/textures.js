// Tekstur foto anggota kelompok dan lantai kayu.
import * as THREE from 'three';
import { gambar, lantai } from './objects.js';

// samakan ukuran bingkai dengan perbandingan lebar:tinggi foto
export function paskanBingkai(t) {
  const rasio = t.image.width / t.image.height;
  let lebar = 1.4 * rasio, tinggi = 1.4;
  if (lebar > 2.6) { lebar = 2.6; tinggi = lebar / rasio; } // foto sangat lebar
  gambar.scale.set(lebar / 2, tinggi / 1.4, 1);             // ukuran asli 2 x 1.4
  const kayuBingkai = gambar.parent.children[0];            // ukuran asli 2.2 x 1.6
  kayuBingkai.scale.set((lebar + 0.2) / 2.2, (tinggi + 0.2) / 1.6, 1);
}

new THREE.TextureLoader().load('assets/foto-kelompok.jpg', t => {
  t.colorSpace = THREE.SRGBColorSpace;
  gambar.material.map = t;
  gambar.material.color.set(0xffffff);
  gambar.material.needsUpdate = true;
  paskanBingkai(t);
});

const kayu = new THREE.TextureLoader().load('assets/lantai-kayu.jpg');
kayu.wrapS = kayu.wrapT = THREE.RepeatWrapping;
kayu.repeat.set(0.25, 0.25);
kayu.colorSpace = THREE.SRGBColorSpace;
lantai.material.map = kayu;
lantai.material.color.set(0xffffff);
lantai.material.roughness = 0.45;

