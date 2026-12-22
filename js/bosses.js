// Five bosses, five different fights
import * as THREE from 'three';
import { Enemy } from './actors.js';
import { runBody, runArms } from './wallrun.js';
import { BAY, W, ST, NS, ROOF, bayX, EXT } from './world.js';
import { play } from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), UP = V(0, 1, 0);
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Brandt: a riot shield that tracks you slowly. Outrun it, hit him from the side, or blow him off balance.
export class Brandt extends Enemy {
  constructor(...a) {
    super(...a); const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.42, metalness: 0.7 }), gl = new THREE.MeshStandardMaterial({ color: 0x9fc4d8, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.35 }); const c = new THREE.CylinderGeometry(0.75, 0.75, 1.42, 18, 1, true, -0.56, 1.12); c.translate(0, 0, -0.75); const b = new THREE.Mesh(c, m); m.side = THREE.DoubleSide; g.add(b); const w = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.17), gl); w.position.set(0, 0.45, 0.012); g.add(w); for (const y of [-0.69, 0.69]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 0.05), m); r.position.set(0, y, -0.05); g.add(r); } const s = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.012), new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.6 })); s.position.set(0, 0.12, 0.012); g.add(s); g.traverse((o) => (o.castShadow = true)); this.shield = g; this.g.scene.add(g); this.sf = 0; this.fk = 0;
  }
  hurt(d, dir, head, at, part) {
    const h = this.g.hero.p, off = Math.abs(ang(Math.atan2(h.x - this.p.x, h.z - this.p.z) - this.yaw)); if (this.alive && this.stag <= 0 && off < 0.72 && !(head && this.state === 'fire')) { play('metal', this.pan()); this.sf = 1; this.g.fx.spark(at.clone().add(V(0, 0, 0.35)), V(0, 0.2, 1), 10, [6, 5, 3.5], 6); return false; } return super.hurt(d, dir, head, at, part);
  }
  special(dt) { if (this.g.lightF > 0.5 && (this.fk -= dt) < 0 && this.cool > 0.2 && this.sees()) { this.fk = 5.5; const h = this.g.hero; this.g.lob(this.p, h.p.clone(), 0, h.v.x * 0.5, { flash: 1 }); } super.special(dt); }
  blast() { this.stag = 3.4; this.state = 'idle'; this.wind = 0; this.g.freeToken(this); play('metal', 0, 1); }
  pose(dt) { super.pose(dt); const s = this.shield; if (!s) return; this.sf = damp(this.sf, 0, 9, dt); const f = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), dn = clamp(this.stag, 0, 1), fire = this.state === 'fire' || this.state === 'wind' ? 1 : 0; this.dn = damp(this.dn || 0, dn > 0 ? 1 : 0, 9, dt); this.fr = damp(this.fr || 0, fire, 8, dt); s.position.copy(this.p).add(V(0, 0.86 * 1.1 - this.dn * 0.5 - this.fr * 0.12, 0)).addScaledVector(f, 0.56 - this.sf * 0.06).add(V(f.z, 0, -f.x).multiplyScalar(this.dn * 0.62)); s.rotation.set(this.dn * 1.1, this.yaw, 0, 'YXZ'); }
  die(...a) { super.die(...a); this.g.dropGun(this.shield, V(R(-1, 1), 2, 3)); this.shield = null; }
  remove() { if (this.shield) this.g.scene.remove(this.shield); super.remove(); }
}
// Silvio: hides among two doubles. Only the real one flashes gold. Hit a fake and it bursts into bombs.
export class Silvio extends Enemy {
  constructor(...a) { super(...a); this.gold = 1; this.cut = 0.78; this.fan = 0; }
  hurt(...a) { const r = super.hurt(...a); if (this.alive && this.hp / this.max < this.cut) { this.cut -= 0.26; this.shuffle(); } return r; }
  shuffle() { const g = this.g, L = [-11, 0, 11].sort(() => Math.random() - 0.5); for (const e of g.enemies) if (e.alive && e.type === 'double') { e.quiet = 1; e.gone || e.vanish(); } this.smoke(); this.p.set(L[0], this.p.y, -8.3); this.smoke(); this.wind = 0; g.freeToken(this); this.repath(true); this.cool = 1.6; for (let i = 1; i < 3; i++) { const e = g.spawn('double', this.s, L[i], -8.3); e.smoke(); } play('cards'); }
  smoke() { smoke(this); }
  think(dt) { super.think(dt); if (this.alive && !this.gone && Math.random() < dt * 9) this.g.fx.puff(this.rig.pos('Head').clone().add(V(R(-0.14, 0.14), R(0.05, 0.3), 0.12)), V(0, 0.2, 0), 0.05, 0.4, [6, 4, 0.8], -1, 0.2); }
  shoot() { if (this.fan % 2 === 0 && this.shots === this.T.burst) { // a fan of razor cards: slip through a gap
    const g = this.g, h = g.hero.p, f = this.chest().add(V(0, 0.1, 0.3)), d = h.clone().sub(f).normalize(); for (let i = -4; i <= 4; i++) { const q = d.clone().applyAxisAngle(UP, i * 0.15 + 0.06); g.bullets.push({ p: f.clone(), v: q.multiplyScalar(11.5), dmg: 14, k: 'card', c: [5.5, 4.2, 1.4], life: 3, spin: R(0, 6) }); } play('cards', this.pan()); this.shots = 1; } else super.shoot(); if (this.shots <= 1) this.fan++; }
}
const smoke = (e) => { for (let i = 0; i < 12; i++) e.g.fx.puff(e.p.clone().add(V(R(-0.4, 0.4), R(0.2, 1.8), R(-0.2, 0.3))), V(R(-0.6, 0.6), R(0, 0.8), 0.3), R(0.3, 0.5), R(0.7, 1.4), [0.42, 0.38, 0.4], 0.75, 1.4); };
export class Double extends Enemy {
  smoke() { smoke(this); }
  vanish() { if (this.gone) return; smoke(this); this.alive = false; this.g.freeToken(this); this.remove(); }
  die(...a) { const g = this.g, c = this.chest(); for (let i = 0; i < 40; i++) g.fx.spawn(i % 2 ? g.fx.shell : g.fx.paper, c, V(R(-3, 3), R(0, 4), R(-1, 4)), i % 2 ? 0.05 : R(0.05, 0.12), 2.4, 9, i % 2 ? { long: 0.35 } : { drag: 1 }); g.fx.boom(c, 0.6, [8, 5, 1.4]); play('cards', this.pan()); if (!this.quiet && g.boss) for (let i = -1; i <= 1; i++) g.lob(this.p, g.hero.p.clone().add(V(i * 2.6, 0, 0)), 16, 0); this.alive = false; g.freeToken(this); this.remove(); }
}
// Kray: mans the field gun, and calls bombers down the face of the tower. Shoot the shells beside him.
export class Kray extends Enemy {
  constructor(...a) { super(...a); this.cy = 0; }
  special(dt) {
    super.special(dt); if (this.cool > 0.1) return; const g = this.g, c = this.cy % 3; if (c === 1) { this.cy++; g.vo.say('general', 'raid', 2); g.twist.raid(this.hp < this.max * 0.5); this.cool = 2.2; } else if (c === 2) { g.vo.say('general', 'gun', 2); this.state = 'goto'; this.path = g.nav.path(this.s, this.p.x, this.p.z, 0, -7.7); this.t = 0; }
  }
  think(dt) {
    const g = this.g; if (this.state !== 'goto' && this.state !== 'cannon') { const f = this.state; super.think(dt); if (f === 'fire' && this.state !== 'fire') this.cy++; return; }
    this.flinch = damp(this.flinch, 0, 5, dt); this.fl = damp(this.fl, 0, 13, dt); this.stag -= dt; this.t += dt; const h = g.hero.p; let mv = 0; if (this.stag > 0) { this.state = 'idle'; this.cy++; this.cool = 1; return; }
    if (this.state === 'goto') { mv = this.step(4.4, dt); if (mv) this.turnTo(this.head, dt, 9); if (!this.path.length || this.t > 6) { this.state = 'cannon'; this.t = 0; this.n = 0; this.lock = null; play('warn'); } }
    else { this.turnTo(0, dt, 8); const w = 1.7, m = V(0, this.p.y + 1.95, -4.2); if (this.t < w) { const T = this.t < w - 0.42 ? (this.lock = V(h.x, h.y, 0.3)) : this.lock, a = this.t / w; g.fx.beam(m, T.clone(), [5 * a, 1.1 * a, 0.3 * a], 0.03 + a * 0.05, 0.02); const r = 2.5; for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283 + this.t, q2 = q + 0.3; g.fx.beam(V(T.x + Math.cos(q) * r, T.y + Math.sin(q) * r, 0.12), V(T.x + Math.cos(q2) * r, T.y + Math.sin(q2) * r, 0.12), [7 * a, 1.4 * a, 0.3 * a], 0.055, 0.02); } } else { const T = this.lock; g.fx.muzzle(m, V(T.x, T.y - m.y, 5).normalize(), [12, 6, 2], 4); g.fx.beam(m, T, [14, 9, 4], 0.14, 0.12); g.explode(T.clone(), 3.4, 0, 1.6, true); play('boom', 0, 1); if (Math.hypot(h.x - T.x, h.y - T.y) < 2.5) g.hero.damage(42, T); g.hero.shake = 1; this.n++; this.t = 0; if (this.n >= (this.hp < this.max * 0.5 ? 3 : 2)) { this.state = 'idle'; this.cy++; this.cool = 1.3; this.t = 0; } } }
    this.aimP.lerp(h, 1 - Math.exp(-dt * 6)); this.sp = damp(this.sp, mv, 10, dt); this.crouch = damp(this.crouch, 0, 8, dt); this.aimW = damp(this.aimW, mv ? 0.2 : 0.8, 6, dt); this.pose(dt);
  }
  blast(p) { if (p) { this.stag = 3; this.hp -= this.max * 0.1; if (this.hp <= 0) this.die(V(0, 2, 3), false, null, true); } }
}
// The iron shogun: smashes out of the window and fights you on the wall, on a rope of his own.
export class Shogun extends Enemy {
  constructor(...a) { super(...a); this.mode = 'enter'; this.mt = 0; this.v = V(); this.dir = 1; this.phw = 0; this.combo = 0; this.guard = 9; this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 7), new THREE.MeshStandardMaterial({ color: 0x7a1016, roughness: 0.7 })); this.rope.layers.enable(EXT); this.rope.visible = false; this.g.scene.add(this.rope); }
  sees() { return true; }
  hurt(d, dir, head, at, part) { if (this.mode === 'enter') return false; const open = this.mode === 'recover'; if (!open && this.guard > 0) { play('clang', this.pan()); this.spk = 1; this.g.fx.spark(at.clone().add(V(0, 0, 0.3)), V(0, 0.3, 1), 9, [6, 6, 7], 7); return false; } this.guard = 0; return super.hurt(d * (open ? 1.7 : 1), dir, head, at, part); }
  go(m) { this.mode = m; this.mt = 0; }
  think(dt) {
    const g = this.g, h = g.hero.p, L = g.level; this.mt += dt; this.t += dt; this.fl = damp(this.fl, 0, 13, dt); this.flinch = damp(this.flinch, 0, 6, dt); this.spk = damp(this.spk || 0, 0, 8, dt); const rage = this.hp < this.max * 0.5, m = this.mode, lo = L.y0 + 0.8, hi = L.y0 + NS * ST - 0.4;
    if (m === 'enter') { const i = clamp(Math.round((h.x > 0 ? h.x - 5 : h.x + 5) / BAY + 3), 0, 6), x = bayX(i); if (!this.path0) { this.path0 = 1; this.path = g.nav.path(this.s, this.p.x, this.p.z, x, -0.7); this.tx = x; } const mv = this.step(6, dt); this.turnTo(this.head || 0, dt, 9); this.sp = damp(this.sp, mv, 10, dt); this.aimP.copy(h); this.guard = 1; this.pose(dt); if (!this.path.length || this.mt > 5) { const w = L.hit(this.tx, this.p.y + 1.6); if (w?.pane?.alive) { w.pane.hp = 1; g.hitPane(w, this.p); } this.p.set(this.tx, this.p.y + 1.3, 0.2); this.out = 1; this.v.set(0, 2.5, 5); this.rope.visible = true; this.rig.setLayer(EXT); this.gun.traverse((c) => c.layers.enable(EXT)); g.fx.boom(this.p.clone(), 0.7, [3, 2, 1.4]); play('glass'); play('roar', 0, 0.6); g.hero.shake = 0.8; this.go('air'); g.stopT = 0.1; } return; }
    const dx = h.x - this.p.x, dy = h.y - this.p.y, face = Math.sign(dx) || 1; let sp = Math.abs(this.v.x); const side = this.p.x > h.x ? 1 : -1;
    if (m === 'air') { this.v.z -= 13 * dt; this.p.addScaledVector(this.v, dt); this.v.y -= 4 * dt; this.guard = 1; if (this.p.z <= 0.8 && this.v.z < 0) { this.p.z = 0.8; this.v.set(0, 0, 0); play('step'); this.go('stalk'); } }
    else if (m === 'stalk') { this.dir = face; const want = h.x + side * 4.6, wx = Math.abs(want) > 14 ? h.x - side * 4.6 : want; this.v.x = damp(this.v.x, clamp((wx - this.p.x) * 3, -7.5, 7.5), 6, dt); this.v.y = damp(this.v.y, clamp(dy * 2.5, -5, 5), 6, dt); if (Math.sign(this.v.x) && Math.abs(this.v.x) > 3) this.dir = Math.sign(this.v.x); this.guard = (this.t % 2.6) < 1.9 ? 0.2 : 0; if (this.mt > ((rage ? 0.9 : 1.5) / g.pace) + (this.rr ??= R(0, 0.45))) { this.rr = null; const r = Math.random(); this.go(r < 0.48 ? 'coil' : r < 0.68 ? 'throw' : 'rise'); play('warn', this.pan()); } }
    else if (m === 'coil') { this.dir = face; this.v.x = damp(this.v.x, -face * 1.2, 8, dt); this.v.y = damp(this.v.y, clamp(dy * 6, -7, 7), 10, dt); this.guard = 0; const T = rage ? 0.38 : 0.5; g.fx.puff(this.tip(), V(), 0.08 + this.mt * 0.16, 0.05, [7, 1, 0.6], -1, 0.4); g.fx.beam(this.p, V(h.x, h.y, 0.8), [2.4 * this.mt / T, 0.25, 0.15], 0.02, 0.02); if (this.mt > T) { this.go('dash'); this.dv = V(dx, dy * 0.9, 0).normalize(); this.hitN = 0; play('slash', this.pan()); this.slash = 1; } }
    else if (m === 'dash') { this.v.copy(this.dv).multiplyScalar(21); this.dir = Math.sign(this.dv.x) || 1; this.slash = Math.max(0.05, this.slash - dt * 2.2); g.fx.beam(this.tip(), this.tip().addScaledVector(this.dv, -1.3), [5, 1, 0.7], 0.05, 0.16); if (!this.hitN && Math.hypot(dx, dy * 0.8) < 1.15) { this.hitN = 1; if (h.z < 1.55 && g.hero.inv <= 0) g.hero.damage(this.T.dmg, this.p); } if (this.mt > 0.34 || Math.abs(this.p.x) > 14.2) { if (rage && this.combo++ % 2 === 0) this.go('coil'); else this.go('recover'); this.v.multiplyScalar(0.35); } }
    else if (m === 'throw') { this.dir = face; this.v.multiplyScalar(Math.exp(-dt * 5)); this.guard = 0; const n = rage ? 3 : 2; if (this.mt > 0.45 + (this.nT || 0) * 0.3 && (this.nT || 0) < n) { this.nT = (this.nT || 0) + 1; this.slash = 1; const d = V(dx, dy, 0).normalize(); if (this.ranged) this.ranged(d); else g.bullets.push({ p: this.p.clone().addScaledVector(d, 0.7), v: d.multiplyScalar(14), dmg: 18, k: 'slash', c: [6, 0.9, 0.5], life: 1.2, wide: 0.95, tilt: Math.PI / 2, flat: 1 }); play('slash', this.pan()); } if (this.mt > 0.6 + n * 0.3) { this.nT = 0; this.go('stalk'); } }
    else if (m === 'rise') { this.guard = 0.2; const ty = Math.min(hi, h.y + 5.2); this.v.x = clamp(dx * 5, -9, 9); this.v.y = clamp((ty - this.p.y) * 6, -11, 11); this.dir = face; if (this.mt > 1) { this.go('drop'); this.hitN = 0; this.v.set(0, -4, 0); play('swing'); } }
    else if (m === 'drop') { this.guard = 0; this.v.y -= 62 * dt; this.slash = 1; this.v.x *= 0.9; g.fx.beam(this.p.clone().add(V(0, 1.6, 0)), this.p, [5, 1, 0.7], 0.07, 0.12); if (!this.hitN && Math.abs(dx) < 1.0 && Math.abs(dy) < 1.1) { this.hitN = 1; if (g.hero.inv <= 0 && h.z < 1.6) g.hero.damage(30, this.p); } if (this.p.y < h.y - 2.2 || this.p.y <= lo + 0.1) { this.v.set(0, 0, 0); g.hero.shake = 0.4; play('step'); this.go('recover'); } }
    else if (m === 'recover') { this.guard = 0; this.v.multiplyScalar(Math.exp(-dt * 6)); this.flinch = Math.max(this.flinch, 0.3); if (this.mt > (rage ? 0.95 : 1.25)) this.go('stalk'); }
    if (m !== 'air') { this.p.x = clamp(this.p.x + this.v.x * dt, -14.6, 14.6); this.p.y = clamp(this.p.y + this.v.y * dt, lo, hi); this.p.z = 0.8; } this.slash = Math.max(0, this.slash - dt * 1.4); this.wall(dt);
  }
  wall(dt) {
    const J = this.rig.J, p = this.p, g = this.g, sp = Math.abs(this.v.x), m = this.mode, rec = m === 'recover', dash = m === 'dash'; this.phw += sp * dt / (2.1 + sp * 0.13); const Rr = runBody(J, p, 1, { dir: this.dir, ph: this.phw, sp: dash ? 0 : sp, skid: rec && sp > 1 ? 1 : 0, air: m === 'air' || dash || m === 'drop' ? 1 : 0 }), { F, U, S } = Rr; if (rec) J.chQ.premultiply(new THREE.Quaternion().setFromAxisAngle(S, 0.75)); this.rig.torso(); const ch = this.rig.pos('Neck').clone().addScaledVector(U, -0.12), s = this.slash; let a, hp;
    if (rec) { hp = ch.clone().addScaledVector(F, 0.3).addScaledVector(U, -0.4); a = F.clone().addScaledVector(U, -0.9).normalize(); } else if (s > 0.02 && (dash || m === 'throw' || m === 'drop')) { const an = 2.2 - (1 - s) * 3.4; a = F.clone().multiplyScalar(Math.cos(an)).addScaledVector(U, Math.sin(an)).normalize(); hp = ch.clone().addScaledVector(F, 0.38).addScaledVector(U, 0.1 - (1 - s) * 0.3); } else if (m === 'coil' || m === 'rise') { hp = ch.clone().addScaledVector(F, -0.05).addScaledVector(U, 0.22); a = F.clone().multiplyScalar(-0.75).addScaledVector(U, 0.6).normalize(); } else { hp = ch.clone().addScaledVector(F, 0.34); a = U.clone().addScaledVector(S, -0.45).addScaledVector(F, 0.25).normalize(); }
    J.haR.copy(hp); J.haL.copy(hp).addScaledVector(a, -0.12); J.haRd.copy(F).addScaledVector(a, -F.dot(a)).normalize(); J.haLd.copy(J.haRd); J.haRt.copy(a); J.haLt.copy(a); J.poL.copy(S).addScaledVector(U, -0.8); J.poR.copy(S).multiplyScalar(-1).addScaledVector(U, -0.8); this.rig.solve(); const z = a, X = V().crossVectors(J.haRd, z).normalize(); this.gun.position.copy(this.rig.wrR).addScaledVector(J.haRd, 0.09); this.gun.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, V().crossVectors(z, X), z)); this.gun.updateMatrixWorld();
    if (this.guard > 0) { const b = this.gun.position; g.fx.beam(b, this.tip(), [0.8 + this.spk * 5, 2 + this.spk * 4, 4.6 + this.spk * 3], 0.035 + this.spk * 0.05, 0.02); } if (rec && Math.random() < dt * 14) g.fx.puff(this.rig.pos('Head').clone().add(V(R(-0.2, 0.2), 0.3, 0.1)), V(0, 0.4, 0), 0.06, 0.5, [3, 2.4, 0.8], -0.7, 0.4);
    this.rig.flash(this.fl * 0.8); this.line();
  }
  line() { const p = this.p, k = this.rig.pos('Spine1').clone().add(V(0, 0, 0.1)), top = V(p.x * 0.85, ROOF + 1, 0.4), d = top.clone().sub(k), l = d.length(); this.rope.position.copy(k).addScaledVector(d, 0.5); this.rope.scale.y = l; this.rope.quaternion.setFromUnitVectors(UP, d.divideScalar(l));
  }
  die(...a) { this.rope.visible = false; super.die(V(this.dir * -1, 2.6, 4), a[1], null, true); }
  remove() { this.g.scene.remove(this.rope); super.remove(); }
}
export const CLS = { Brandt, Silvio, Double, Kray, Shogun };
