// Texture + environment loading
import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
const L = new THREE.TextureLoader(), base = {}, inst = {}; let pending = 0; export const stats = { total: 0, done: 0, onTick: null };
export function tex(name, rx = 1, ry = 1, srgb = false) {
  const k = [name, rx, ry, srgb].join(); if (inst[k]) return inst[k];
  if (!base[name]) { stats.total++; const t = base[name] = L.load(`tex/${name}.webp`, () => { stats.done++; (stats.loaded ||= new Set()).add(name); (t.userData.clones || []).forEach((c) => { c.needsUpdate = true; }); stats.onTick?.(); }, undefined, () => { stats.done++; console.warn('missing texture', name); }); t.userData.clones = []; }
  const t = base[name].clone(); t.userData = {}; base[name].userData.clones.push(t); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (stats.loaded?.has(name)) t.needsUpdate = true; else t.version = 0; return (inst[k] = t);
}
export const settled = () => new Promise((r) => { const f = () => stats.done >= stats.total ? r() : setTimeout(f, 40); f(); });
export const flat = (c, r = 0.6, m = 0, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...(e || {}) });
export async function env(pm, name, sat = 0.75) {
  const s = (await import(`../data/env_${name}.js`)).default, b = atob(s.slice(s.indexOf(',') + 1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  const d = new EXRLoader().parse(u.buffer), H = THREE.DataUtils, half = d.type === THREE.HalfFloatType, g = (i) => half ? H.fromHalfFloat(d.data[i]) : d.data[i], st = (i, v) => { d.data[i] = half ? H.toHalfFloat(Math.min(v, 6e4)) : v; }; const cn = d.data.length / d.width / d.height;
  for (let i = 0; i < d.data.length; i += cn) { const r = g(i), q = g(i + 1), b2 = g(i + 2), l = r * 0.3 + q * 0.59 + b2 * 0.11; st(i, l + (r - l) * sat); st(i + 1, l + (q - l) * sat); st(i + 2, l + (b2 - l) * sat); }
  const t = new THREE.DataTexture(d.data, d.width, d.height, d.format, d.type); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = false; t.needsUpdate = true;
  const r = pm.fromEquirectangular(t).texture; t.dispose(); return r;
}
