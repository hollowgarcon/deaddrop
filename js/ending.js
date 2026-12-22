// The way down. Cut the rope, fall back up through the years, and never hear the ground.
import * as THREE from 'three';
import * as A from './audio.js';
import { G, ST, NS } from './world.js';
import { FI } from './floors.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = (t) => (t = clamp(t, 0, 1), t * t * (3 - 2 * t)), mix = (a, b, t) => a + (b - a) * t;
const _m = new THREE.Matrix4(), frame = (U, F) => { const X = V().crossVectors(U, F).normalize(), Z = V().crossVectors(X, U).normalize(); return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(X, U, Z)); };
const FALL = [['castle', 1.15], ['wreck', 1.0], ['opera', 0.92], ['warroom', 0.86], ['studio', 0.8], ['casino', 0.76], ['office', 0.86]], SNAP = 1.55, FIRST = 2.0, LAND = FIRST + FALL.reduce((a, b) => a + b[1], 0);
export class Ending {
  constructor(g) { this.g = g; this.on = false; }
  begin() {
    const g = this.g, h = g.hero; this.on = true; this.t = 0; this.i = -1; this.did = {}; g.state = 'fin'; g.boss = null; g.bullets = []; g.queue = []; g.heal = []; g.slow = 1; g.slowT = g.stopT = 0; g.lift = 0; g.stealth.on = false; h.endDive(); h.flipT = h.flip = 0; h.reloading = 0; h.fire = 0; h.shotT = 9; h.grab = null; h.v.set(0, 0, 0); h.vz = 0; h.p.z = 0.8; h.shake = 0; this.x0 = h.p.x; this.cp = g.camP.clone(); this.cl = g.camL.clone(); g.screen(null); document.getElementById('hud').hidden = true; A.music(-1); A.endPre();
  }
  once(k, at) { if (this.t < at || this.did[k]) return false; return this.did[k] = true; }
  step(rdt) {
    const g = this.g, h = g.hero, U = g.U; this.t += rdt; const t = this.t; g.time += rdt; G.uTime.value += rdt; g.stT += rdt;
    U.uT.value = g.time; U.uHurt.value = U.uLow.value = U.uSlow.value = 0; U.uZap.value = Math.max(0, U.uZap.value - rdt * 3.4); U.uW.value = Math.max(0, U.uW.value - rdt * 2.6); U.uFade.value = 0; h.shake *= Math.exp(-rdt * 4);
    if (t < SNAP) this.hang(rdt, t); else if (t < LAND) this.fall(rdt, t); else this.dark(t);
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
  // ---- nothing but his voice
  dark(t) {
    const g = this.g; g.U.uFade.value = 1; if (this.once('black', LAND)) { A.endCut(); g.hero.show(false); } if (this.once('radio', LAND + 1.3)) g.vo.say('voss', 'again', 3); if (this.once('end', LAND + 5.4)) this.done();
  }
  clean() { this.on = false; this.g.level.used = true; const h = this.g.hero; h.rope.visible = true; G.uRain.value = 0; }
  done() { const g = this.g; g.vo.hush(); this.clean(); A.endTitle(); g.fine(); }
}
