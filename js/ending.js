// The way down. Cut the rope, fall back up through the years, land in the street, and look at what you left.
import * as THREE from 'three';
import * as A from './audio.js';
import { G, baseY, bayX, ST, NS, ROOF, W, EXT } from './world.js';
import { FI } from './floors.js';
import { Enemy } from './actors.js';
import { quat } from './people.js';
import { tex } from './assets.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (t) => (t = clamp(t, 0, 1), t * t * (3 - 2 * t)), mix = (a, b, t) => a + (b - a) * t;
const _m = new THREE.Matrix4(), frame = (U, F) => { const X = V().crossVectors(U, F).normalize(), Z = V().crossVectors(X, U).normalize(); return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(X, U, Z)); };
const FALL = [['castle', 1.15], ['wreck', 1.0], ['opera', 0.92], ['warroom', 0.86], ['studio', 0.8], ['casino', 0.76], ['office', 0.86]], SNAP = 1.55, FIRST = 2.0, LAND = FIRST + FALL.reduce((a, b) => a + b[1], 0);
const LIT0 = LAND + 6.0, BAND = 0.52, HOLD = 2.8, RADIO = LIT0 + HOLD + 4.7, BLACK = RADIO + 3.0;
const CAST = ['brandt', 'pitboss', 'host', 'shogun', 'general', 'illusionist', 'captain'], GZ = 10;
export class Ending {
  constructor(g) { this.g = g; this.on = false; }
  begin() {
    const g = this.g, h = g.hero; this.on = true; this.t = 0; this.i = -1; this.did = {}; this.watch = []; g.state = 'fin'; g.boss = null; g.bullets = []; g.queue = []; g.heal = []; g.slow = 1; g.slowT = g.stopT = 0; g.lift = 0; g.stealth.on = false; h.endDive(); h.flipT = h.flip = 0; h.reloading = 0; h.fire = 0; h.shotT = 9; h.grab = null; h.v.set(0, 0, 0); h.vz = 0; h.p.z = 0.8; h.shake = 0; this.x0 = h.p.x; this.cp = g.camP.clone(); this.cl = g.camL.clone(); g.screen(null); document.getElementById('hud').hidden = true; A.music(-1); A.endPre();
  }
  once(k, at) { if (this.t < at || this.did[k]) return false; return this.did[k] = true; }
  step(rdt) {
    const g = this.g, h = g.hero, U = g.U; this.t += rdt; const t = this.t; g.time += rdt; G.uTime.value += rdt; g.stT += rdt;
    U.uT.value = g.time; U.uHurt.value = U.uLow.value = U.uSlow.value = 0; U.uZap.value = Math.max(0, U.uZap.value - rdt * 3.4); U.uW.value = Math.max(0, U.uW.value - rdt * 2.6); U.uFade.value = 0; h.shake *= Math.exp(-rdt * 4);
    if (t < SNAP) this.hang(rdt, t); else if (t < LAND) this.fall(rdt, t); else this.street(rdt, t - LAND, t);
    g.enemies = g.enemies.filter((e) => { if (e.doll) e.doll.step(rdt, (n, r) => g.collide(n, r)); if (e.gone || t > FIRST) { e.remove(); return false; } return true; });
    g.fill.position.set(h.p.x + 1.2, h.p.y + 1.6, h.p.z + 2.4); g.flash.intensity = g.boomL.intensity = 0; g.tower.beacon.visible = g.time % 1.6 < 0.8; g.fx.update(rdt, g.cam); g.vo.tick(rdt);
  }
  shoot(P, L, fov, roll = 0) { const g = this.g, c = g.cam, s = g.hero.shake * 0.12, q = g.time * 31; c.position.copy(P); c.position.x += Math.sin(q) * s; c.position.y += Math.sin(q * 1.3 + 2) * s; c.up.set(roll, 1, 0).normalize(); c.lookAt(L); const f = fov * (c.aspect < 1.2 ? 1.22 : 1); if (Math.abs(c.fov - f) > 0.02) { c.fov = f; c.updateProjectionMatrix(); } c.updateMatrixWorld(); g.camP.copy(P); g.camL.copy(L); }
  // ---- out of rope
  hang(dt, t) {
    const g = this.g, h = g.hero; if (this.once('creak', 0)) { A.play('creak', 0, 0.8); h.shake = 0.5; } if (this.once('cut', 0.55)) A.play('ropecut', 0, 1);
    h.p.y -= Math.sin(clamp(t / 0.3, 0, 1) * Math.PI) * dt * 1.2; h.aim.set(h.p.x, h.p.y + 4, -1); h.pose(dt); if (h.gun) h.gun.visible = false; const k = ease(t / 1.1); this.shoot(this.cp.clone().lerp(h.p.clone().add(V(1.1, 1.5, 3.0)), k), this.cl.clone().lerp(h.p.clone().add(V(0.1, 0.1, 0)), k), mix(56, 44, k));
  }
  // ---- eight eras, bottom to top, a second each
  fall(dt, t) {
    const g = this.g, h = g.hero; if (this.once('snap', SNAP)) { h.rope.visible = false; h.shake = 0.6; this.y = h.p.y; this.vy = 0; A.endFall(LAND - SNAP); }
    let i = -1, s = FIRST; while (i + 1 < FALL.length && t >= s) { i++; s += FALL[i][1]; } if (i !== this.i) { this.i = i; const id = FALL[i][0], k = FI(id); g.k = k; g.dress(k); g.lightF = g.lightT = 1; g.level.light(1); G.uRain.value = id === 'wreck' ? 1 : 0; this.y = g.level.y0 + NS * ST + 3.4; this.vy = 0; g.fx.gs = 1; g.zap(); g.stopT = 0; if (i) for (const p of g.level.panes) if (Math.abs(p.m.position.x) < 5) p.hp = 1; }
    const q = i < 0 ? (t - SNAP) / (FIRST - SNAP) : 1 - (s - t) / FALL[i][1]; if (i < 0) { this.vy += 26 * dt; this.y -= this.vy * dt; } else this.y = g.level.y0 + NS * ST + 3.4 - q * (NS * ST + 6.5);
    h.p.set(mix(this.x0, 0.6, clamp(t - SNAP, 0, 1)), this.y, 2.5); this.pose(t);
    const L = g.level, sp = 1 + i * 0.12; if (i >= 0) { if (Math.random() < dt * 9 && !L.paper) { const w = L.hit(h.p.x + R(-5, 5), h.p.y - 1); if (w?.pane?.alive) { w.pane.hp = 1; g.hitPane(w, h.p); g.glass(0.2); } } }
    const C = g.th.style === 'news' || g.th.style === 'film' ? [2.4, 2.2, 2] : [1.6, 1.5, 1.4]; for (let n = 0; n < 5; n++) { const a = V(h.p.x + R(-8, 8), h.p.y + R(-9, 2), R(0.5, 6)); g.fx.beam(a, a.clone().add(V(0, R(1.2, 3), 0)), C, 0.009, 0.05); }
    if (Math.random() < dt * 26) g.fx.spawn(Math.random() < 0.6 ? g.fx.paper : g.fx.glass, h.p.clone().add(V(R(-3, 3), -5, R(-1.6, 1.5))), V(R(-1, 1), 5, R(-0.5, 0.5)), R(0.08, 0.2), 1.2, -4);
    h.shake = Math.max(h.shake, 0.12 + i * 0.04); const a = t * 0.9; this.shoot(h.p.clone().add(V(1.1 + Math.sin(a) * 0.7, 2.5, 2.3)), h.p.clone().add(V(0.1, -3.2, -0.9)), 60 + i * 3.4 * sp, Math.sin(t * 1.3) * 0.16);
  }
  pose(t) { // head down, arms out, coat of wind
    const h = this.g.hero, J = h.rig.J, U = V(-0.3 + Math.sin(t * 1.7) * 0.12, -0.42, -0.85).normalize(), F = V(Math.sin(t * 2.3) * 0.15, -1, 0.45), q = frame(U, F), X = V(1, 0, 0).applyQuaternion(q), Z = V(0, 0, 1).applyQuaternion(q), at = (x, u, z) => J.pel.clone().addScaledVector(X, x).addScaledVector(U, u).addScaledVector(Z, z), f = (a, b) => Math.sin(t * a + b);
    J.pel.copy(h.p); J.pelQ.copy(q); J.chQ.copy(frame(U.clone().addScaledVector(Z, -0.25).normalize(), Z)); J.hdQ.copy(frame(U.clone().addScaledVector(Z, -0.55).normalize(), Z));
    for (const [n, s] of [['L', 1], ['R', -1]]) { J['ft' + n].copy(at(s * (0.26 + f(9, s) * 0.03), -0.72 + s * 0.06, -0.3 + f(11, s * 2) * 0.07)); J['kn' + n].copy(Z).addScaledVector(X, s * 0.3); J['to' + n].copy(U).multiplyScalar(-0.8).addScaledVector(Z, -0.2).normalize(); J['up' + n].copy(Z).normalize(); }
    h.rig.torso(); for (const [n, s] of [['L', 1], ['R', -1]]) { const sh = h.rig.shoulder(n, V()); J['ha' + n].copy(sh).addScaledVector(X, s * 0.4).addScaledVector(U, 0.22 + f(10, s) * 0.05).addScaledVector(Z, -0.12 + f(12, s * 3) * 0.06); J['ha' + n + 'd'].copy(X).multiplyScalar(s).addScaledVector(U, 0.5).normalize(); J['ha' + n + 't'].copy(Z).multiplyScalar(-1); J['po' + n].copy(U).multiplyScalar(-1).addScaledVector(Z, -0.4); }
    h.rig.solve(); if (h.gun) h.gun.visible = false; if (h.magM) h.magM.visible = false; const w = h.rig.pos('Pelvis').clone(), n = h.tail; n[0].p.copy(w); for (let i = 1; i < n.length; i++) n[i].p.set(w.x + f(8, i * 0.8) * 0.05 * i, w.y + i * 0.44, w.z + 0.15 + f(6.5, i * 0.7 + 1) * 0.05 * i); this.rope();
  }
  rope() { const h = this.g.hero, T = h.tail, o = new THREE.Object3D(); for (let i = 0; i < 12; i++) { const a = T[i].p, d = V().subVectors(T[i + 1].p, a), l = d.length() || 0.01; o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)); o.scale.set(1.25, l * 1.04, 1.25); o.updateMatrix(); h.tailM.setMatrixAt(i, o.matrix); } h.tailM.visible = true; h.tailM.instanceMatrix.needsUpdate = true; }
  // ---- the street
  build() {
    const g = this.g, S = this.set = new THREE.Group(), M = (c, r = 0.6, m = 0.1, e = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMap: g.envs.dawn, envMapIntensity: 0.7, ...e }), B = (w, hh, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.layers.enable(EXT); S.add(o); return o; }, glow = (...c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(96, 46), M(0x2c2d31, 0.42, 0.1, { normalScale: new THREE.Vector2(0.35, 0.35), map: tex('concrete_c', 14, 7, true), normalMap: tex('concrete_n', 14, 7), roughnessMap: tex('noise', 5, 3), envMapIntensity: 0.9 })); pl.rotation.x = -Math.PI / 2; pl.position.set(0, 0.03, 23); pl.receiveShadow = true; S.add(pl);
    const dk = M(0x17181b, 0.35, 0.8), st = M(0x8a8782, 0.8, 0); B(9, 0.28, 3.2, 0, 4.2, 1.5, dk); B(9, 0.05, 3.1, 0, 4.03, 1.5, glow(1.15, 0.82, 0.48)); for (const x of [-4.3, 4.3]) B(0.22, 4.1, 0.22, x, 2.05, 2.9, dk); for (let i = -2; i <= 2; i++) { B(1.5, 3.4, 0.06, i * 1.7, 1.75, 0.1, glow(0.42, 0.29, 0.165)); B(0.12, 3.8, 0.16, i * 1.7 + 0.85, 1.9, 0.14, dk); B(0.12, 3.8, 0.16, i * 1.7 - 0.85, 1.9, 0.14, dk); } B(12, 0.16, 4.2, 0, 0.08, 2, st);
    for (const x of [-13, 13]) { B(0.14, 5.4, 0.14, x, 2.7, 6, dk); B(0.9, 0.12, 0.3, x - Math.sign(x) * 0.4, 5.4, 6, dk); B(0.7, 0.04, 0.22, x - Math.sign(x) * 0.42, 5.33, 6, glow(9, 6, 3)); } for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.85, 12), dk); c.position.set(-16 + i * 4, 0.42, 7.6); c.castShadow = true; S.add(c); }
    g.scene.add(S);
  }
  land() {
    const g = this.g, h = g.hero, k = FI('office'); g.k = 7; g.dress(k); g.k = 7; g.lightF = g.lightT = 1; g.fx.gs = 1; G.uNight.value = 0.16; G.uRain.value = 0.55; G.uFogC.value.setRGB(0.5, 0.36, 0.3); g.U.uZap.value = 0; g.U.uW.value = 1; this.build(); g.level.used = true; g.level.light(0); this.lt = 0;
    const L = g.level; for (const p of L.panes) if (p.s === 0) p.m.visible = false; const q = g.room; [[0, 3.4, 3.4, 0xffc890, 15], [-12.5, 5, 6.4, 0xffd8a0, 30], [12.5, 5, 6.4, 0xffd8a0, 30]].forEach(([x, y, z, c, i], j) => { q[j].position.set(x, y, z); q[j].color.set(c); q[j].userData.i = q[j].intensity = i; }); [-9, 0, 9].forEach((x, j) => { q[j + 3].position.set(x, L.y0 + 2.7, 1.5); q[j + 3].color.set(0xffd9a8); q[j + 3].userData.i = 34; q[j + 3].intensity = 0; });
    g.sun.target.position.set(0, 1, 6); g.sun.position.set(-15, 12, 34); g.sun.intensity = 4.2; g.sun.target.updateMatrixWorld(); g.hero.rig.mats.forEach((m) => m.userData.u.uRim.value.setRGB(0.16, 0.10, 0.06));
    CAST.forEach((w, i) => { const e = new Enemy(g, w, 0, bayX(i) + R(-0.4, 0.4), -0.85); e.p.z = -0.32; e.path = []; e.state = 'idle'; e.yaw = 0; e.aimW = 0.12; e.crouch = 0; e.gun.visible = !['smg', 'lmg', 'blunderbuss'].includes(e.T.gun); this.watch.push(e); });
    h.p.set(0.4, 0, GZ); this.gr = 0; A.play('land', 0, 1); A.endDawn(); h.shake = 1.4; for (let i = 0; i < 40; i++) { const a = R(0, 6.28), v = R(1, 5); g.fx.spawn(g.fx.glass, V(h.p.x, 0.1, GZ), V(Math.cos(a) * v, R(1, 4), Math.sin(a) * v), R(0.02, 0.05), 0.8); } for (let i = 0; i < 16; i++) g.fx.puff(V(h.p.x + R(-0.5, 0.5), 0.1, GZ + R(-0.5, 0.5)), V(R(-2, 2), R(0.2, 1), R(-2, 2)), 0.3, 1.2, [0.34, 0.31, 0.3], 0.4, 2);
  }
  street(dt, s, t) {
    const g = this.g, h = g.hero; if (this.once('land', LAND)) this.land(); const up = ease((s - 2.4) / 1.7), turn = ease((s - 3.7) / 1.3); this.stand(up, turn, s);
    if (h.rope.visible) h.rope.visible = false; const L0 = LIT0 - LAND; let n = -1; if (s > L0) n = s < L0 + HOLD ? 0 : Math.min(7, 1 + Math.floor((s - L0 - HOLD) / BAND)); if (n !== this.nb && n >= 0) { this.nb = n; A.play('lights', 0, 1 - n * 0.06); } this.lh = n < 0 ? 0 : mix(this.lh || 6, 35 + n * 30 + 3, 1 - Math.exp(-dt * 9)); g.tower.lit.value = n < 1 ? 0 : this.lh; const lt = n < 0 ? 0 : 1; this.lt += (lt - this.lt) * (1 - Math.exp(-dt * (Math.random() < 0.4 ? 3 : 14))); g.level.light(this.lt); for (let j = 3; j < 6; j++) g.room[j].intensity = g.room[j].userData.i * this.lt;
    for (const e of this.watch) { e.t += dt; e.fl = 0; e.aimP.lerp(V(h.p.x, h.p.y + 1, h.p.z), 1 - Math.exp(-dt * 2)); e.yaw = Math.sin(e.t * 0.5 + e.ph) * 0.09; e.pose(dt); }
    // one take: low in front of him, then round behind his shoulder and up the whole face of the tower
    const a = ease((s - 3.4) / 2.6), tl = ease((s - L0 - HOLD + 0.2) / 4.2), bk = ease((s - 4.4) / 2.2), P0 = V(h.p.x + 1.5, 0.55, GZ + 3.6), P1 = V(h.p.x - 1.5, 1.15, GZ + 7.5), P = V(mix(P0.x, P1.x, a), mix(P0.y, P1.y, a), mix(P0.z, P1.z, a) + bk * 15 + tl * 4), Lk = V(h.p.x, mix(0.75, 1.3, up), GZ).lerp(V(0, 21.7, 0), ease((s - 4.7) / 2)); Lk.y = mix(Lk.y, 178, tl * tl * 0.55 + tl * 0.45); this.shoot(P, Lk, mix(mix(mix(40, 50, a), 25, ease((s - 4.9) / 1.9)), 64, tl));
    if (this.once('radio', RADIO)) g.vo.say('voss', 'again', 3); if (this.once('black', BLACK)) this.done();
  }
  stand(up, turn, s) { // from a crouch with one hand on the ground, to standing, to facing the tower
    const h = this.g.hero, J = h.rig.J, c = 1 - up, y = turn * Math.PI, q = quat(y), at = (a, b, d) => V(a, b, d).applyQuaternion(q).add(h.p), dir = (a, b, d) => V(a, b, d).normalize().applyQuaternion(q), br = Math.sin(s * 2.6) * 0.012, look = ease((s - 4.9) / 1.4), hit = Math.exp(-s * 5) * 0.12;
    J.pel.copy(at(0, 0.93 - c * 0.43 - hit + br * 0.4, -c * 0.06)); J.pelQ.copy(quat(y, 0.02 + c * 0.5)); J.chQ.copy(quat(y, 0.02 + c * 0.85 + br - look * 0.1)); J.hdQ.copy(quat(y, c * (0.75 - ease((s - 1.4) / 0.9) * 0.75) - look * 0.62, Math.sin(s * 0.8) * 0.04));
    J.ftL.copy(at(0.14 + c * 0.05, 0.1, 0.04 + c * 0.26)); J.ftR.copy(at(-0.14 - c * 0.02, 0.1 + c * 0.1, -0.03 - c * 0.36)); J.knL.copy(dir(0.25, 0.1, 1)); J.knR.copy(dir(-0.25, -c * 0.4, 1)); J.toL.copy(dir(0.2, 0, 1)); J.toR.copy(dir(-0.2, -c * 0.9, 1)); J.upL.set(0, 1, 0); J.upR.copy(dir(0, 1, c * 0.9)); h.rig.torso();
    const dn = (n, sd) => { J['ha' + n].copy(h.rig.shoulder(n, V())).add(dir(sd * 0.2, -1, 0.1).multiplyScalar(0.55)); J['ha' + n + 'd'].copy(dir(sd * -0.05, -1, 0.15)); J['ha' + n + 't'].copy(dir(0, 0.15, 1)); J['po' + n].copy(dir(sd * 0.5, -0.2, -1)); }; dn('L', 1); dn('R', -1); J.haL.lerp(at(0.36, 0.1, 0.5), c); J.haLd.lerp(dir(0.1, -0.75, 0.7), c).normalize(); J.haLt.lerp(dir(0, 0.7, 0.75), c).normalize(); J.haR.lerp(at(-0.22, 0.52, 0.22), c); J.haRd.lerp(dir(0.3, -0.35, 1), c).normalize();
    const ops = 1 - ease((s - 1.35) / 0.5), bl = Math.max(0, 1 - Math.abs(s - 2.75) / 0.09); h.rig.face(Math.round(Math.max(ops, bl) * 20) / 20, 1, Math.round(Math.max(0, 0.5 + 0.5 * Math.sin(s * 3.1 - 0.6)) * Math.exp(-s * 0.35) * 14) / 20); h.rig.gripL = c > 0.5 ? 'open' : 'fist'; h.rig.solve(); if (h.gun) h.gun.visible = false; const w = h.rig.pos('Pelvis').clone().add(V(0, 0.02, -0.14).applyQuaternion(q)), T = h.tail, g0 = this.gr = Math.min(1, (this.gr || 0) + 0.02); T.forEach((n, i) => { const a = i * 1.15, r = 0.3 + i * 0.035, gnd = V(h.p.x + 0.1 + Math.cos(a) * r, 0.06, GZ - 0.55 - Math.sin(a) * r * 0.8); const tg = i === 0 ? w : i === 1 ? w.clone().lerp(gnd, 0.55) : gnd; n.p.y = Math.max(0.06, n.p.y); n.p.lerp(tg, i === 0 ? 1 : g0 * 0.2); if (i > 1) n.p.y = Math.max(0.06, n.p.y); }); this.rope();
  }
  clean() { const g = this.g; this.on = false; for (const e of this.watch) e.remove(); this.watch = []; if (this.set) { g.scene.remove(this.set); this.set.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.set = null; } g.tower.lit.value = 0; this.lh = 0; this.nb = -1; G.uRain.value = 0; g.hero.rope.visible = true; g.hero.rig.gripL = 'fist'; g.hero.rig.face(0, 1); }
  done() { const g = this.g; g.vo.hush(); this.clean(); A.endCut(); g.fine(); }
}
