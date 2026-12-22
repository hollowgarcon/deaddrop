/* Character models: Microsoft Rocketbox Avatar Library
MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
// Characters: one shared 54-bone skeleton, posed in world space from joint targets (IK) or from a ragdoll.
import * as THREE from 'three';
import { tex, flat } from './assets.js';
import { gun2 } from './wear.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
export const DATA = {};
const geoCache = {};
const b64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
export async function loadPeople(ids, tick) {
  await Promise.all(ids.map(async (id) => { if (DATA[id]) return tick?.(); DATA[id] = (await import(`../data/${id}.js`)).default; tick?.(); }));
}
function geometry(id) {
  if (geoCache[id]) return geoCache[id];
  const D = DATA[id], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b64(D.pos)), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b64(D.nor)), 4, true));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b64(D.uv)), 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b64(D.si)), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b64(D.sw)), 4, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(b64(D.idx)), 1));
  D.groups.forEach((q) => g.addGroup(...q));
  return (geoCache[id] = g);
}
// ---------- skeleton constants (identical for every model) ----------
let B, N, I = {}, OFF, bindF = {}, FING;
function initSkeleton(D) {
  if (B) return;
  B = D.bind.map((b) => V(...b)); D.bones.forEach((n, i) => (I[n] = i)); N = B.length;
  OFF = (a, b) => B[I[b]].clone().sub(B[I[a]]);
  const elbowHint = (s) => { const u = OFF(s + '_UpperArm', s + '_Forearm').normalize(), f = OFF(s + '_Forearm', s + '_Hand').normalize(); return f.addScaledVector(u, -f.dot(u)).normalize().negate(); };
  for (const s of ['L', 'R']) {
    const eh = elbowHint(s), hd = OFF(s + '_Hand', s + '_Finger2').normalize(), th = V(0, 0, 1);
    bindF[s] = {
      up: basisInv(OFF(s + '_UpperArm', s + '_Forearm'), eh), fo: basisInv(OFF(s + '_Forearm', s + '_Hand'), eh), ha: basisInv(hd, th),
      th: basisInv(OFF(s + '_Thigh', s + '_Calf'), V(0, 0, 1)), ca: basisInv(OFF(s + '_Calf', s + '_Foot'), V(0, 0, 1)), ft: basisInv(V(0, 0, 1), V(0, 1, 0)),
      lu: OFF(s + '_UpperArm', s + '_Forearm').length(), lf: OFF(s + '_Forearm', s + '_Hand').length(), lt: OFF(s + '_Thigh', s + '_Calf').length(), lc: OFF(s + '_Calf', s + '_Foot').length(),
    };
    const palm = V().crossVectors(th, hd).normalize(); if (s === 'L') palm.negate();
    bindF[s].axis = V().crossVectors(hd, palm).normalize();
  }
  FING = {};
  for (const s of ['L', 'R']) for (const grip of ['open', 'fist']) {
    const list = [];
    for (let f = 0; f < 5; f++) {
      const c = grip === 'fist' ? (f === 0 ? [0.35, 0.5, 0.5] : [1.15, 1.35, 0.9]) : [0.12, 0.2, 0.15];
      let q = Q(), p = null, prev = s + '_Hand', pos = V();
      ['', '1', '2'].forEach((j, k) => {
        const n = `${s}_Finger${f}${j}`; pos = pos.clone().add(OFF(prev, n).applyQuaternion(q));
        q = q.clone().multiply(Q().setFromAxisAngle(bindF[s].axis, c[k]));
        list.push([I[n], pos.clone(), q.clone()]); prev = n;
      });
    }
    FING[s + grip] = list;
  }
}
const _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V();
function basis(d, hint, out = Q()) { // x axis = d, y = hint orthogonalised
  _x.copy(d).normalize(); _y.copy(hint).addScaledVector(_x, -hint.dot(_x));
  if (_y.lengthSq() < 1e-6) { _y.set(0, 1, 0).addScaledVector(_x, -_x.y); if (_y.lengthSq() < 1e-6) _y.set(0, 0, 1).addScaledVector(_x, -_x.z); }
  _y.normalize(); _z.crossVectors(_x, _y); return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
const basisInv = (d, h) => basis(d, h).invert();
export function ik(a, target, l1, l2, pole, outMid, outEnd) {
  const d = _d.subVectors(target, a); let L = d.length(); const mx = (l1 + l2) * 0.998; d.divideScalar(L || 1); L = Math.min(Math.max(L, Math.abs(l1 - l2) + 0.02), mx);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  _p.copy(pole).addScaledVector(d, -pole.dot(d)); if (_p.lengthSq() < 1e-6) _p.set(d.y, -d.x, 0.1); _p.normalize();
  outEnd.copy(a).addScaledVector(d, L); outMid.copy(a).addScaledVector(d, x).addScaledVector(_p, h);
}
const _d = V(), _p = V(), _t = V(), _h = V(), ONE = V(1, 1, 1), _s = V();

// ---------- materials ----------
const fog = `float hsh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}`;
export function skinMaterial(id, part, o = {}) {
  const im = o.env || null;
  const m = new THREE.MeshStandardMaterial({ roughness: part === 'head' ? 0.58 : 0.8, metalness: 0, envMap: im, envMapIntensity: o.envI ?? 0.5 });
  if (o.stone) {
    m.map = tex('stone_c', 2.2, 2.2, true); m.normalMap = tex(`${id}_${part}_n`, 1, 1); m.normalScale.set(1.6, 1.6);
    m.emissiveMap = tex('glyph_e', 1.6, 1.6); m.emissive = new THREE.Color(o.glow ?? 0x35c8ff); m.emissiveIntensity = 0.0; m.roughness = 0.92; m.color.set(o.tint ?? 0xffffff);
  } else {
    m.map = tex(`${id}_${part}_c${o.suffix && part !== 'opacity' ? '' : ''}`, 1, 1, true);
    if (part !== 'opacity') m.normalMap = tex(`${id}_${part}_n`, 1, 1);
    if (part === 'opacity') { m.alphaTest = 0.35; m.side = THREE.DoubleSide; m.roughness = 0.7; }
  }
  m.userData.u = { uTint: { value: new THREE.Color(o.tint ?? 0xffffff) }, uAmt: { value: o.stone || part === 'head' && !o.tintHead ? 0 : (o.amt ?? 0) }, uFlash: { value: 0 }, uHitA: { value: 0 }, uFlat: { value: o.flat ?? 0 }, uTear: { value: 0 }, uHead: { value: part === 'head' ? 1 : part === 'opacity' ? 2 : 0 }, uNoise: { value: tex('noise', 1, 1) }, uRim: { value: new THREE.Color(o.rim ?? 0) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uTint,uRim;uniform float uHead,uHitA,uAmt,uFlash,uTear,uFlat;uniform sampler2D uNoise;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
      lum=mix(lum,.36,uFlat);diffuseColor.rgb=mix(diffuseColor.rgb,uTint*(lum*1.6+.05),uAmt);
      #ifdef USE_MAP
      if(uHead>.5&&uHead<1.5&&uTear>0.){ // skin gets soot, sweat and one cut, never holes
        vec2 q=vec2(vMapUv.x,1.-vMapUv.y)*1024.;float sm=texture2D(uNoise,vMapUv*1.35+.2).r*.6+texture2D(uNoise,vMapUv*3.1).g*.4;float low=smoothstep(300.,470.,q.y),side=smoothstep(40.,190.,abs(q.x-512.));
        float d=smoothstep(.30,1.0,sm+.16*side+.14*low)*uTear;diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.43,.38),d*.8);
        vec2 a=vec2(566.,338.),b=vec2(602.,322.),e=b-a;float h=clamp(dot(q-a,e)/dot(e,e),0.,1.);float cw=2.1*sin(h*3.14)+.3;float cu=smoothstep(cw+1.6,cw,length(q-a-e*h));float dr=smoothstep(2.2,.8,abs(q.x-574.-sin(q.y*.13)*1.6))*smoothstep(334.,340.,q.y)*smoothstep(382.,360.,q.y);
        float on=smoothstep(.25,.45,uTear);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.015,.012),max(cu,dr*.75)*on);}
      if(uHead<.5&&uTear>0.){vec3 nn=texture2D(uNoise,vMapUv*5.).rgb;float dirt=smoothstep(1.-uTear*.55,1.05,nn.r*.7+nn.g*.45);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.10,.075),dirt*.65);
        float th=.93-uTear*.2;float e=nn.r*.75+nn.b*.25;float rip=smoothstep(th,th+.015,e);float edge=smoothstep(th-.05,th,e)-rip;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.25,.235),rip*.8);diffuseColor.rgb*=1.-edge*.7;}
      #endif`)
      .replace('#include <opaque_fragment>', `float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);outgoingLight+=uRim*fr;outgoingLight+=vec3(1.1,.5,.25)*uFlash*(.22+fr*1.6);outgoingLight=mix(outgoingLight,vec3(2.6,.62,.10),uHitA);\n#include <opaque_fragment>`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=1.-uHitA;');
  };
  m.customProgramCacheKey = () => 'person';
  return m;
}
// ---------- rig ----------
export class Rig {
  constructor(scene, id, o = {}) {
    const D = DATA[id]; initSkeleton(D); this.id = id; this.scale = o.scale ?? 1; this.scene = scene;
    this.mats = D.mats.map((p) => skinMaterial(id, p, o));
    this.mesh = new THREE.SkinnedMesh(geometry(id), this.mats); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.bones = B.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
    const inv = B.map((b) => new THREE.Matrix4().makeTranslation(-b.x, -b.y, -b.z));
    this.mesh.bindMode = THREE.DetachedBindMode; this.mesh.bind(new THREE.Skeleton(this.bones, inv), new THREE.Matrix4());
    this.p = B.map((b) => b.clone()); this.q = B.map(() => Q()); this.att = []; this.gripL = 'fist'; this.gripR = 'fist';
    this.root = new THREE.Group(); this.root.add(this.mesh); scene.add(this.root);
    // joint targets, world space
    this.J = { pel: V(), pelQ: Q(), chQ: Q(), hdQ: Q(), haL: V(), haR: V(), haLd: V(0, 0, 1), haLt: V(0, 1, 0), haRd: V(0, 0, 1), haRt: V(0, 1, 0), poL: V(1, -1, -0.4), poR: V(-1, -1, -0.4), ftL: V(), ftR: V(), knL: V(0, 0, 1), knR: V(0, 0, 1), toL: V(0, 0, 1), toR: V(0, 0, 1), upL: V(0, 1, 0), upR: V(0, 1, 0) };
    this.elL = V(); this.elR = V(); this.kL = V(); this.kR = V(); this.wrL = V(); this.wrR = V(); this.anL = V(); this.anR = V();
  }
  // an expression, sculpted into the mesh: shut = eyes, grim = brow and mouth, open = breath
  face(shut, grim, open = 0) {
    const g = this.mesh.geometry, P = g.attributes.position, F = this.fx0 ||= (() => { const a = P.array.slice(), uv = g.attributes.uv.array, L = []; for (let i = 0; i < P.count; i++) { const y = a[i * 3 + 1], z = a[i * 3 + 2], u = uv[i * 2] * 1024, v = (1 - uv[i * 2 + 1]) * 1024; if (y > 1.555 && y < 1.74 && z > 0.05) L.push([i, u < 360 && v > 855 && v < 1024 && u > 195 ? 1 : u < 210 && v > 600 ? 2 : 0]); } return { a, L }; })(); const k = shut + '|' + grim + '|' + open; if (this.fk === k) return; this.fk = k;
    const G = (x, s) => Math.exp(-x * x / (s * s)), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    for (const [i, kind] of F.L) { let x = F.a[i * 3], y = F.a[i * 3 + 1], z = F.a[i * 3 + 2]; const ax = Math.abs(x), sx = Math.sign(x), y0 = y; if (kind !== 1) { const ex = G(ax - 0.034, 0.0165);
        if (kind === 0) { const lid = ex * ss(1.6858, 1.6905, y0) * (1 - ss(1.6935, 1.703, y0)), low = ex * (1 - ss(1.6800, 1.6852, y0)) * ss(1.670, 1.678, y0); y -= lid * (0.0026 * grim + 0.0072 * shut); z += lid * 0.0012 * shut; y += low * (0.0013 * grim + 0.0010 * shut); y -= G(ax - 0.013, 0.013) * G(y0 - 1.7025, 0.0085) * 0.0046 * grim; x -= sx * G(ax - 0.012, 0.010) * G(y0 - 1.702, 0.009) * 0.0014 * grim; z += G(ax - 0.013, 0.012) * G(y0 - 1.7, 0.006) * 0.0013 * grim; y -= G(ax - 0.028, 0.009) * G(y0 - 1.610, 0.007) * 0.0026 * grim; y += G(ax, 0.02) * G(y0 - 1.602, 0.007) * 0.0011 * grim; }
        const jaw = (1 - ss(1.6085, 1.6125, y0)) * ss(0.055, 0.09, z); y -= jaw * 0.0085 * open; z -= jaw * 0.002 * open; } P.array[i * 3] = x; P.array[i * 3 + 1] = y; P.array[i * 3 + 2] = z; } P.needsUpdate = true;
  }
  attach(bone, obj, off = V(), rot = null) { obj.traverse((c) => { if (c.isMesh) c.castShadow = true; }); obj.matrixAutoUpdate = false; this.root.add(obj); const m = new THREE.Matrix4().compose(off, rot || Q(), ONE); this.att.push([I[bone], obj, m]); return obj; }
  setLayer(l) { this.root.traverse((c) => c.layers.enable(l)); }
  shoulder(s, out) { const c = I[s + '_UpperArm']; return out.copy(this.p[c]); }
  _set(i, p, q) { this.p[i].copy(p); this.q[i].copy(q); }
  _child(par, i, q) { this.p[i].copy(B[i]).sub(B[par]).multiplyScalar(this.scale).applyQuaternion(this.q[par]).add(this.p[par]); if (q) this.q[i].copy(q); }
  torso() {
    const J = this.J, P = this.p, q = this.q;
    this._set(I.Pelvis, J.pel, J.pelQ);
    this._child(I.Pelvis, I.Spine, _q1.copy(J.pelQ).slerp(J.chQ, 0.3)); this._child(I.Spine, I.Spine1, _q1.copy(J.pelQ).slerp(J.chQ, 0.7)); this._child(I.Spine1, I.Spine2, J.chQ);
    this._child(I.Spine2, I.Neck, _q1.copy(J.chQ).slerp(J.hdQ, 0.4)); this._child(I.Neck, I.Head, J.hdQ);
    for (const s of ['L', 'R']) { P[I[s + '_Clavicle']].copy(B[I[s + '_Clavicle']]).sub(B[I.Spine2]).multiplyScalar(this.scale).applyQuaternion(J.chQ).add(P[I.Spine2]); q[I[s + '_Clavicle']].copy(J.chQ); this._child(I[s + '_Clavicle'], I[s + '_UpperArm']); P[I[s + '_Thigh']].copy(B[I[s + '_Thigh']]).sub(B[I.Pelvis]).multiplyScalar(this.scale).applyQuaternion(J.pelQ).add(P[I.Pelvis]); }
  }
  solve() { // pose from J targets
    this.torso(); const J = this.J, P = this.p, k = this.scale;
    for (const s of ['L', 'R']) {
      const f = bindF[s], el = this['el' + s], wr = this['wr' + s], kn = this['k' + s], an = this['an' + s];
      ik(P[I[s + '_UpperArm']], J['ha' + s], f.lu * k, f.lf * k, J['po' + s], el, wr);
      ik(P[I[s + '_Thigh']], J['ft' + s], f.lt * k, f.lc * k, J['kn' + s], kn, an);
      this.limb(s, el, wr, kn, an, J['ha' + s + 'd'], J['ha' + s + 't'], J['to' + s], J['up' + s], J['po' + s], J['kn' + s]);
    }
    this.commit();
  }
  limb(s, el, wr, kn, an, hd, ht, toe, up, pole, kpole) {
    const P = this.p, q = this.q, f = bindF[s], ua = I[s + '_UpperArm'], fa = I[s + '_Forearm'], ha = I[s + '_Hand'], th = I[s + '_Thigh'], ca = I[s + '_Calf'], ft = I[s + '_Foot'];
    _h.copy(el).addScaledVector(P[ua], -0.5).addScaledVector(wr, -0.5).addScaledVector(pole, 0.02);
    basis(_t.subVectors(el, P[ua]), _h, q[ua]).multiply(f.up); P[fa].copy(el);
    basis(_t.subVectors(wr, el), _h, q[fa]).multiply(f.fo); P[ha].copy(wr);
    basis(hd, ht, q[ha]).multiply(f.ha);
    _h.copy(kn).addScaledVector(P[th], -0.5).addScaledVector(an, -0.5).addScaledVector(kpole, 0.02);
    basis(_t.subVectors(kn, P[th]), _h, q[th]).multiply(f.th); P[ca].copy(kn);
    basis(_t.subVectors(an, kn), _h, q[ca]).multiply(f.ca); P[ft].copy(an);
    basis(toe, up, q[ft]).multiply(f.ft); this._child(ft, I[s + '_Toe0'], q[ft]);
  }
  commit() {
    const k = this.scale;
    for (const s of ['L', 'R']) { const h = I[s + '_Hand']; for (const [i, p, q] of FING[s + this['grip' + s]]) { this.p[i].copy(p).multiplyScalar(k).applyQuaternion(this.q[h]).add(this.p[h]); this.q[i].multiplyQuaternions(this.q[h], q); } }
    _s.setScalar(k);
    for (let i = 0; i < N; i++) this.bones[i].matrixWorld.compose(this.p[i], this.q[i], _s);
    for (const [i, o, m] of this.att) { o.matrix.multiplyMatrices(this.bones[i].matrixWorld, m); o.matrixWorldNeedsUpdate = true; }
  }
  pos(n) { return this.p[I[n]]; }
  quat(n) { return this.q[I[n]]; }
  flash(v) { const h = v > 0.42 ? 1 : 0; for (const m of this.mats) { m.userData.u.uFlash.value = v; m.userData.u.uHitA.value = h; } }
  tear(v) { for (const m of this.mats) m.userData.u.uTear.value = v; }
  glow(v) { for (const m of this.mats) m.emissiveIntensity = v; }
  dispose() { this.scene.remove(this.root); this.mats.forEach((m) => m.dispose()); this.mesh.skeleton.dispose(); this.dead = true; }
}
const _q1 = Q();
export const quat = (yaw = 0, pitch = 0, roll = 0) => Q().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));

// ---------- verlet ragdoll ----------
const RN = ['hL', 'hR', 'sL', 'sR', 'nk', 'hd', 'eL', 'eR', 'wL', 'wR', 'kL', 'kR', 'aL', 'aR'];
const LINKS = [['hL', 'hR'], ['sL', 'sR'], ['hL', 'sL'], ['hR', 'sR'], ['hL', 'sR'], ['hR', 'sL'], ['nk', 'sL'], ['nk', 'sR'], ['nk', 'hL'], ['nk', 'hR'], ['nk', 'hd'], ['hd', 'sL'], ['hd', 'sR'], ['sL', 'eL'], ['eL', 'wL'], ['sR', 'eR'], ['eR', 'wR'], ['hL', 'kL'], ['kL', 'aL'], ['hR', 'kR'], ['kR', 'aR']];
export class Ragdoll {
  constructor(rig, vel, spin = 0) {
    this.rig = rig; const g = { hL: 'L_Thigh', hR: 'R_Thigh', sL: 'L_UpperArm', sR: 'R_UpperArm', nk: 'Neck', hd: 'Head', eL: 'L_Forearm', eR: 'R_Forearm', wL: 'L_Hand', wR: 'R_Hand', kL: 'L_Calf', kR: 'R_Calf', aL: 'L_Foot', aR: 'R_Foot' };
    this.n = {}; this.age = 0; this.rest = 0;
    for (const k of RN) { const p = rig.pos(g[k]).clone(); if (k === 'hd') p.addScaledVector(V(0, 0.1 * rig.scale, 0).applyQuaternion(rig.quat('Head')), 1); const v = vel.clone().multiplyScalar(k[0] === 's' || k === 'nk' || k === 'hd' ? 1.25 : k[0] === 'a' || k[0] === 'k' ? 0.55 : 1); v.x += (Math.random() - 0.5) * 0.9; this.n[k] = { p, o: p.clone().addScaledVector(v, -1 / 60) }; }
    this.L = LINKS.map(([a, b]) => [this.n[a], this.n[b], this.n[a].p.distanceTo(this.n[b].p)]); this.pelOff = rig.pos('Pelvis').distanceTo(_t.copy(this.n.hL.p).add(this.n.hR.p).multiplyScalar(0.5));
  }
  push(at, dir, f) { for (const k of RN) { const n = this.n[k], d = n.p.distanceTo(at); if (d < 0.9) n.o.addScaledVector(dir, -f * (1 - d / 0.9) / 60); } this.rest = 0; }
  step(dt, collide) {
    this.age += dt; if (this.rest > 0.7) return; const s = Math.min(2, Math.max(1, Math.round(dt * 60))), g = 11 * (1 / 60) ** 2 * (this.gd ?? 1); let mv = 0;
    for (let i = 0; i < s; i++) {
      for (const k of RN) { const n = this.n[k]; _t.copy(n.p); const vx = (n.p.x - n.o.x) * 0.992, vy = (n.p.y - n.o.y) * 0.995, vz = (n.p.z - n.o.z) * 0.992; mv = Math.max(mv, vx * vx + vy * vy + vz * vz); n.p.x += vx; n.p.y += vy - g; n.p.z += vz; n.o.copy(_t); }
      for (let it = 0; it < 7; it++) {
        for (const [a, b, l] of this.L) { _t.subVectors(b.p, a.p); const d = _t.length() || 1e-3; _t.multiplyScalar((d - l) / d * 0.5); a.p.add(_t); b.p.sub(_t); }
        // knees and elbows keep a minimum opening
        for (const [a, b, m] of [['hL', 'aL', 0.42], ['hR', 'aR', 0.42], ['sL', 'wL', 0.26], ['sR', 'wR', 0.26], ['hd', 'hL', 0.5], ['hd', 'hR', 0.5]]) { const A = this.n[a], C = this.n[b], mm = m * this.rig.scale; _t.subVectors(C.p, A.p); const d = _t.length() || 1e-3; if (d < mm) { _t.multiplyScalar((d - mm) / d * 0.5); A.p.add(_t); C.p.sub(_t); } }
        for (const k of RN) collide(this.n[k], k === 'hd' ? 0.12 : 0.085);
      }
    }
    this.rest = mv < 2.5e-5 ? this.rest + dt : 0; this.apply();
  }
  apply() {
    const n = this.n, r = this.rig, J = r.J, mid = _a.copy(n.hL.p).add(n.hR.p).multiplyScalar(0.5);
    const fr = (l, rr, up, out) => { _x.subVectors(l, rr).normalize(); _y.copy(up).addScaledVector(_x, -up.dot(_x)).normalize(); _z.crossVectors(_x, _y); return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };
    fr(n.hL.p, n.hR.p, _b.subVectors(n.nk.p, mid), J.pelQ); fr(n.sL.p, n.sR.p, _b, J.chQ); fr(n.sL.p, n.sR.p, _b.subVectors(n.hd.p, n.nk.p), J.hdQ); J.pel.copy(mid);
    r.torso();
    const down = _c.set(0, -1, 0).applyQuaternion(J.pelQ), fwd = V(0, 0, 1).applyQuaternion(J.pelQ);
    for (const s of ['L', 'R']) { const hd = V().subVectors(n['w' + s].p, n['e' + s].p).normalize(); r['wr' + s].copy(n['w' + s].p); r['el' + s].copy(n['e' + s].p); r['k' + s].copy(n['k' + s].p); r['an' + s].copy(n['a' + s].p); const shin = V().subVectors(n['a' + s].p, n['k' + s].p).normalize(), toe = fwd.clone().addScaledVector(shin, 0.5 - fwd.dot(shin)).normalize(); r.limb(s, r['el' + s], r['wr' + s], r['k' + s], r['an' + s], hd, fwd, toe, shin.negate(), J['po' + s], fwd); }
    r.gripL = r.gripR = 'open'; r.commit();
  }
}
const _a = V(), _b = V(), _c = V();

// ---------- hats, armour ----------
const std = (c, r = 0.7, m = 0, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide, envMapIntensity: 0.6, ...(e || {}) });
const lathe = (pts, mat, seg = 28, a = Math.PI * 2, s = 0) => new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg, s, a), mat);
const add = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
export function fedora(col = 0x191512, band = 0x5a1018) {
  const g = new THREE.Group(), m = std(col, 0.92); add(g, lathe([[0, 0.115], [0.05, 0.118], [0.082, 0.10], [0.098, 0.02], [0.102, 0], [0.13, -0.008], [0.165, -0.002], [0.178, 0.012]], m), 0, 0, 0).scale.set(0.98, 1, 1.18); add(g, lathe([[0.1035, 0], [0.1015, 0.03]], std(band, 0.6))).scale.set(0.98, 1, 1.18); return g;
}
export function steelHelmet(col = 0x3a3f2a) {
  const g = new THREE.Group(), m = std(col, 0.62, 0.35); add(g, lathe([[0, 0.135], [0.05, 0.128], [0.092, 0.095], [0.115, 0.045], [0.122, 0], [0.128, -0.025], [0.147, -0.04]], m)).scale.set(0.95, 1.02, 1.14);
  const s = std(0x4a3a24, 0.9); add(g, new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.006, 6, 30, Math.PI), s), 0, -0.03, 0.02, 0, 0, Math.PI).scale.set(0.85, 1.25, 1); return g;
}
export function lamellar(c1, c2, gold = 0xb98a3c) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = c1; x.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 8; r++) { const y = r * 16; const g = x.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, c1); g.addColorStop(0.75, c2); g.addColorStop(0.8, '#050404'); g.addColorStop(1, '#050404'); x.fillStyle = g; x.fillRect(0, y, 128, 16); for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(i * 8, y, 1.5, 16); x.fillStyle = '#c9a45a'; x.fillRect(i * 8 + 3, y + 5, 2.5, 4); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export function samuraiArmour(rig, o) {
  const T = lamellar(o.c1, o.c2), M = (rx, ry) => { const t = T.clone(); t.repeat.set(rx, ry); return std(0xffffff, 0.42, 0.25, { map: t }); }, iron = std(o.iron ?? 0x15151a, 0.35, 0.75), gold = std(0xd2a045, 0.28, 0.95), cord = std(o.cord ?? 0x9b1c1c, 0.8);
  const k = new THREE.Group(); // helmet
  add(k, lathe([[0, 0.155], [0.045, 0.148], [0.09, 0.115], [0.118, 0.055], [0.124, 0]], iron, 32)).scale.set(0.96, 1, 1.14);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = add(k, new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.0022, 4, 10, Math.PI / 2), iron), 0, 0.02, 0, 0, a, 0); r.scale.set(0.96, 1.04, 1); }
  for (let j = 0; j < 4; j++) add(k, lathe([[0.125 + j * 0.018, -j * 0.028], [0.15 + j * 0.018, -0.034 - j * 0.028]], M(8, 0.25), 26, Math.PI * 1.35, Math.PI * 0.325 + Math.PI), 0, 0.0, -0.005).rotation.y = Math.PI;
  add(k, lathe([[0.122, 0.012], [0.165, -0.012]], iron, 20, Math.PI * 0.6, -Math.PI * 0.3), 0, 0.01, 0.02);
  const cr = new THREE.Shape(); cr.moveTo(0, 0); cr.quadraticCurveTo(0.09, 0.03, 0.13, 0.2); cr.quadraticCurveTo(0.06, 0.09, 0, 0.06); cr.quadraticCurveTo(-0.06, 0.09, -0.13, 0.2); cr.quadraticCurveTo(-0.09, 0.03, 0, 0);
  add(k, new THREE.Mesh(new THREE.ExtrudeGeometry(cr, { depth: 0.006, bevelEnabled: false }), gold), 0, 0.045, 0.15).scale.setScalar(o.boss ? 1.45 : 0.9);
  rig.attach('Head', k, V(0, 0.135, 0.028));
  const f = new THREE.Group(), mk = std(o.mask ?? 0x3a0d0a, 0.35, 0.4); // face guard
  add(f, new THREE.Mesh(new THREE.SphereGeometry(0.093, 20, 14, Math.PI * 0.12, Math.PI * 0.76, Math.PI * 0.47, Math.PI * 0.34), mk), 0, 0.075, 0.035).scale.set(0.86, 1.22, 1.08); add(f, box(0.06, 0.01, 0.012, std(0xd8cfb8, 0.5)), 0, 0.028, 0.132);
  rig.attach('Head', f);
  const d = new THREE.Group(); // cuirass
  add(d, lathe([[0.185, -0.30], [0.17, -0.2], [0.185, -0.08], [0.195, 0.03], [0.16, 0.1]], M(6, 2.2), 30)).scale.set(1.1, 1, 0.98); add(d, lathe([[0.19, -0.3], [0.196, -0.27]], gold, 30)).scale.set(1.1, 1, 1); rig.attach("Spine2", d, V(0, 0.02, 0.012));
  const sk = new THREE.Group(); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.22, p = new THREE.Group(); add(p, box(0.15, 0.25, 0.012, M(1, 1)), 0, -0.13, 0, -0.18); p.position.set(Math.sin(a) * 0.185, 0.02, Math.cos(a) * 0.15); p.rotation.y = a; sk.add(p); } rig.attach('Pelvis', sk, V(0, 0.02, 0));
  for (const s of ['L', 'R']) { const q = s === 'L' ? 1 : -1, sd = new THREE.Group(); add(sd, box(0.012, 0.27, 0.23, M(1.2, 1)), 0.085 * q, -0.10, 0, 0, 0, 0.32 * q); add(sd, box(0.02, 0.02, 0.235, gold), 0.042 * q, 0.03, 0, 0, 0, 0.32 * q); rig.attach(s + '_UpperArm', sd); const kt = add(new THREE.Group(), new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.19, 12, 1, true), M(1, 1))).parent; kt.children[0].quaternion.setFromUnitVectors(V(0, -1, 0), OFF(s + '_Forearm', s + '_Hand').normalize()); kt.children[0].position.copy(OFF(s + '_Forearm', s + '_Hand').multiplyScalar(0.5)); rig.attach(s + '_Forearm', kt); const sn = add(new THREE.Group(), new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.3, 12, 1, true), iron), 0, -0.2, 0).parent; rig.attach(s + '_Calf', sn); }
  if (o.boss) { const c = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.0, 6, 8), std(0x5a0c10, 0.9)); const P = c.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, -Math.cos(P.getX(i) * 9) * 0.03 - (0.5 - P.getY(i)) * 0.13); c.geometry.computeVertexNormals(); const g = new THREE.Group(); add(g, c, 0, -0.42, -0.16); rig.attach('Spine2', g, V(0, 0.12, 0)); }
}
export function guardianRegalia(rig, glow, big) {
  const st = new THREE.MeshStandardMaterial({ map: tex('stone_c', 1, 1, true), normalMap: tex('stone_n', 1, 1), roughness: 0.92, color: 0xd8c9b0 }), gl = new THREE.MeshBasicMaterial({ color: glow }), au = std(0xa5793a, 0.38, 0.9); rig.glowMat = gl;
  const h = new THREE.Group(); add(h, lathe([[0.115, -0.02], [0.13, 0.05], [0.12, 0.11], [0.05, 0.19], [0, 0.2]], st, 9)).scale.set(0.95, 1, 1.15); add(h, lathe([[0.128, 0.0], [0.137, 0.035]], au, 24)).scale.set(0.95, 1, 1.15);
  for (const q of [1, -1]) { const c = new THREE.CatmullRomCurve3([V(0.1 * q, 0.05, 0), V(0.23 * q, 0.1, -0.02), V(0.3 * q, 0.24, 0), V(0.24 * q, 0.38, 0.03)]); const t = new THREE.TubeGeometry(c, 14, 0.028, 7); const P = t.attributes.position; for (let i = 0; i < P.count; i++) { const u = Math.floor(i / 8) / 14, ce = c.getPointAt(Math.min(1, u)); P.setXYZ(i, ce.x + (P.getX(i) - ce.x) * (1 - u * 0.85), ce.y + (P.getY(i) - ce.y) * (1 - u * 0.85), ce.z + (P.getZ(i) - ce.z) * (1 - u * 0.85)); } add(h, new THREE.Mesh(t, st)); add(h, new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), gl), 0.031 * q, -0.038, 0.098); }
  add(h, new THREE.Mesh(new THREE.OctahedronGeometry(0.026), gl), 0, 0.06, 0.15); rig.attach('Head', h, V(0, 0.145, 0.015));
  const c = new THREE.Group(); add(c, lathe([[0.1, 0.13], [0.2, 0.06], [0.235, -0.02]], au, 22)).scale.set(1, 1, 0.8); add(c, new THREE.Mesh(new THREE.IcosahedronGeometry(big ? 0.075 : 0.045, 1), gl), 0, -0.06, 0.15); rig.attach('Spine2', c, V(0, 0.06, 0.01)); rig.core = c.children[1];
  for (const s of ['L', 'R']) { const q = s === 'L' ? 1 : -1, g = new THREE.Group(); add(g, box(0.17, 0.09, 0.21, st), 0.02 * q, 0.055, 0, 0, 0, -0.3 * q); add(g, box(0.05, 0.13, 0.05, st), 0.07 * q, 0.13, 0, 0, 0, -0.35 * q); if (big) { rig['orb' + s] = add(g, new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 1), gl.clone()), 0.03 * q, 0.14, 0.08); } rig.attach(s + '_UpperArm', g); const w = add(new THREE.Group(), new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.12, 10, 1, true), au)).parent; w.children[0].quaternion.setFromUnitVectors(V(0, -1, 0), OFF(s + '_Forearm', s + '_Hand').normalize()); w.children[0].position.copy(OFF(s + '_Forearm', s + '_Hand').multiplyScalar(0.7)); rig.attach(s + '_Forearm', w); }
  const k = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, p = add(k, box(0.1, 0.34, 0.025, i % 2 ? st : au), Math.sin(a) * 0.18, -0.12, Math.cos(a) * 0.145, 0, a, 0); p.rotation.order = 'YXZ'; p.rotation.x = -0.12; } rig.attach('Pelvis', k);
}
export function harness(rig) {
  const w = std(0x9a4d12, 0.75), blk = std(0x101114, 0.7), st = std(0xb9bec6, 0.25, 1), v = new THREE.Group();
  for (const q of [1, -1]) { const c = new THREE.CatmullRomCurve3([V(0.095 * q, -0.3, 0.125), V(0.1 * q, -0.1, 0.165), V(0.09 * q, 0.08, 0.125), V(0.08 * q, 0.155, 0.02), V(0.07 * q, 0.07, -0.125), V(0, -0.1, -0.15), V(-0.07 * q, -0.3, -0.135)]); const g = new THREE.TubeGeometry(c, 34, 0.021, 6); v.add(new THREE.Mesh(g, w)); }
  add(v, new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 18), st), 0, -0.1, -0.172); add(v, box(0.075, 0.075, 0.02, blk), 0, -0.1, -0.15); rig.attach('Spine2', v, V(0, 0.03, 0));
  const b = new THREE.Group(); add(b, lathe([[0.176, -0.035], [0.18, 0.035]], w, 28)).scale.set(1.02, 1, 0.86);
  add(b, new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 20), st), 0, 0.0, 0.185); add(b, box(0.09, 0.11, 0.05, blk), 0.17, -0.04, -0.03); add(b, box(0.07, 0.1, 0.05, blk), -0.16, -0.05, -0.06); add(b, box(0.12, 0.08, 0.05, blk), 0.02, -0.01, -0.165); rig.attach('Pelvis', b, V(0, 0.07, 0.0));
  for (const s of ['L', 'R']) { const t = new THREE.Group(); add(t, lathe([[0.098, -0.02], [0.1, 0.02]], w, 20)).scale.set(0.95, 1, 1.05); rig.attach(s + '_Thigh', t, V(0, -0.13, 0.0)); }
}

// ---------- weapons: barrel along +z, grip at origin ----------
export function gun(type) {
  if (type === 'revolver' || type === 'blunderbuss') return gun2(type, tex);
  const g = new THREE.Group(), st = std(0x1c1e22, 0.32, 0.85), bk = std(0x0d0e10, 0.6, 0.2), wd = new THREE.MeshStandardMaterial({ map: tex('walnut_c', 0.5, 0.5, true), roughness: 0.45, color: 0xd8b48e }), br = std(0xc29a4a, 0.3, 0.95), cy = (r, l, m, r2 = r) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, l, 14), m); c.rotation.x = Math.PI / 2; return c; }, put = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
  const tip = V(0, 0.05, 0.3);
  if (type === 'pistol') { put(box(0.026, 0.032, 0.19, st), 0, 0.052, 0.075); put(box(0.022, 0.018, 0.17, bk), 0, 0.03, 0.075); const h = put(box(0.025, 0.1, 0.042, bk), 0, -0.018, 0); h.rotation.x = 0.2; put(cy(0.008, 0.02, bk), 0, 0.054, 0.175); put(cy(0.013, 0.1, bk), 0, 0.053, 0.225); put(box(0.004, 0.008, 0.01, st), 0, 0.072, 0.16); tip.set(0, 0.053, 0.29); }
  if (type === 'smg') { put(box(0.045, 0.07, 0.26, st), 0, 0.05, 0.08); put(cy(0.017, 0.2, st), 0, 0.055, 0.3); for (let i = 0; i < 7; i++) put(cy(0.024, 0.008, st), 0, 0.055, 0.225 + i * 0.02); put(box(0.03, 0.105, 0.045, wd), 0, -0.02, -0.01).rotation.x = 0.25; put(box(0.03, 0.09, 0.04, wd), 0, -0.01, 0.2).rotation.x = -0.1; const d = put(new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.045, 24), st), 0, -0.02, 0.11); d.rotation.z = Math.PI / 2; d.rotation.y = 0; d.rotation.set(0, 0, Math.PI / 2); g.userData.mag = d; put(box(0.032, 0.075, 0.21, wd), 0, 0.02, -0.16).rotation.x = -0.12; tip.set(0, 0.055, 0.41); }
  if (type === 'rifle') { put(box(0.036, 0.055, 0.62, wd), 0, 0.03, 0.2); put(box(0.032, 0.05, 0.24, st), 0, 0.066, 0.06); put(cy(0.011, 0.34, st), 0, 0.066, 0.62); put(box(0.034, 0.1, 0.27, wd), 0, -0.015, -0.2).rotation.x = -0.2; put(box(0.03, 0.07, 0.06, wd), 0, -0.01, -0.03).rotation.x = 0.5; put(cy(0.006, 0.05, br), 0.03, 0.07, 0.02).rotation.set(0, 0, 1.2); g.userData.mag = put(box(0.028, 0.09, 0.06, st), 0, -0.02, 0.09); put(box(0.004, 0.018, 0.01, st), 0, 0.088, 0.77); tip.set(0, 0.066, 0.8); }
  if (type === 'lmg') { put(box(0.07, 0.1, 0.42, st), 0, 0.05, 0.1); put(cy(0.03, 0.4, st), 0, 0.06, 0.5); put(cy(0.014, 0.2, bk), 0, 0.06, 0.76); put(box(0.13, 0.13, 0.13, std(0x3b4027, 0.7, 0.2)), 0.06, -0.05, 0.12); put(box(0.035, 0.11, 0.05, bk), 0, -0.04, -0.03).rotation.x = 0.2; put(box(0.05, 0.1, 0.22, bk), 0, 0.03, -0.22); for (const q of [1, -1]) { const b = put(cy(0.007, 0.26, st), 0.05 * q, -0.05, 0.55); b.rotation.set(0.25, 0, 0.35 * q); } tip.set(0, 0.06, 0.87); }
  if (type === 'crossbow') { put(box(0.045, 0.06, 0.55, new THREE.MeshStandardMaterial({ map: tex('darkwood_c', 0.6, 0.6, true), color: 0xffffff, roughness: 0.4 })), 0, 0.03, 0.14); g.userData.mag = put(box(0.05, 0.13, 0.15, std(0x5a0e10, 0.35, 0.2)), 0, 0.12, 0.09); put(box(0.054, 0.012, 0.155, br), 0, 0.185, 0.09); put(box(0.054, 0.012, 0.155, br), 0, 0.06, 0.09); put(box(0.03, 0.1, 0.045, std(0x1a1010, 0.8)), 0, -0.03, -0.02).rotation.x = 0.25; const c = new THREE.CatmullRomCurve3([V(-0.27, 0, -0.1), V(-0.15, 0, 0), V(0, 0, 0.025), V(0.15, 0, 0), V(0.27, 0, -0.1)]); const a = new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.013, 7), std(0x1a0d08, 0.3)); put(a, 0, 0.055, 0.39); const s = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.27, 0, -0.1), V(0, 0, -0.14), V(0.27, 0, -0.1)]), 8, 0.002, 4), std(0xd8c9a0)); put(s, 0, 0.062, 0.39); tip.set(0, 0.07, 0.48); }
  if (type === 'relic') { const gl = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.8, 2.4) }), so = std(0xf0641e, 0.3, 0.3); put(box(0.05, 0.07, 0.34, so), 0, 0.04, 0.1); put(box(0.034, 0.1, 0.045, so), 0, -0.03, -0.02).rotation.x = 0.25; for (const q of [1, -1]) { const b = put(box(0.012, 0.045, 0.34, br), 0.035 * q, 0.05, 0.35); b.rotation.y = -0.06 * q; } g.userData.mag = g.userData.core = put(new THREE.Mesh(new THREE.OctahedronGeometry(0.034), gl), 0, 0.055, 0.31); for (let i = 0; i < 3; i++) put(new THREE.Mesh(new THREE.TorusGeometry(0.045 - i * 0.006, 0.006, 6, 20), br), 0, 0.05, 0.2 + i * 0.13); tip.set(0, 0.055, 0.54); }
  if (type === 'katana') { const s = new THREE.Shape(); s.moveTo(-0.014, 0); s.lineTo(0.014, 0); s.lineTo(0.012, 0.7); s.lineTo(-0.01, 0.76); s.lineTo(-0.014, 0.7); const b = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: false }), std(0xe8edf2, 0.12, 1)); b.rotation.x = Math.PI / 2; b.rotation.y = 0; put(b, 0, 0.0, 0.1); put(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 18), br), 0, 0, 0.095).rotation.x = Math.PI / 2; put(cy(0.014, 0.25, std(0x15151c, 0.8)), 0, 0, -0.03); tip.set(0, 0, 0.8); }
  if (type === 'bow') { const c = new THREE.CatmullRomCurve3([V(0, 0.98, -0.2), V(0, 0.7, 0.03), V(0, 0.25, 0.05), V(0, 0, 0), V(0, -0.3, 0.05), V(0, -0.5, 0.0), V(0, -0.62, -0.16)]); put(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.012, 7), std(0x140a08, 0.3)), 0, 0, 0); g.userData.str = put(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0.98, -0.2), V(0, 0, -0.2), V(0, -0.62, -0.16)]), new THREE.LineBasicMaterial({ color: 0xe8dcc0 })), 0, 0, 0); tip.set(0, 0, 0.1); }
  if (type === 'staff') { put(cy(0.02, 1.5, std(0x6b5a44, 0.8)), 0, 0, 0.1); const gl = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.2, 3) }); put(new THREE.Mesh(new THREE.OctahedronGeometry(0.06), gl), 0, 0, 0.92); put(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 8, 24, 5), br), 0, 0, 0.92); tip.set(0, 0, 1); }
  g.userData.tip = tip; g.traverse((c) => { if (c.isMesh) c.castShadow = true; }); return g;
}
