// The Host, the Illusionist, the Captain and Voss
import * as THREE from 'three';
import { Enemy } from './actors.js';
import { Shogun, Double } from './bosses.js';
import { gun, harness } from './people.js';
import { runBody, runArms } from './wallrun.js';
import { W, ST, NS, ROOF, bayX, EXT, G } from './world.js';
import { play, setHeat } from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), UP = V(0, 1, 0), pick = (a) => a[Math.floor(Math.random() * a.length)];
const smoke = (g, p, c = [0.42, 0.38, 0.4]) => { for (let i = 0; i < 14; i++) g.fx.puff(p.clone().add(V(R(-0.4, 0.4), R(0.1, 1.9), R(-0.2, 0.3))), V(R(-0.6, 0.6), R(0, 0.8), 0.3), R(0.3, 0.5), R(0.7, 1.4), c, 0.75, 1.4); };
// ---- the Host changes the channel, and the rules with it
const CH = { talk: { gun: 'smg', kind: 'bullet', burst: 9, gap: 0.075, dmg: 6, bs: 21, spread: 0.08, wind: 0.7, sfx: 'egun', mood: [1, 1, 1] }, western: { gun: 'pistol', kind: 'bullet', burst: 3, gap: 0.16, dmg: 13, bs: 30, spread: 0.02, wind: 0.5, sfx: 'erifle', mood: [1.15, 0.95, 0.6], add: 'cowboy' }, space: { gun: 'pistol', kind: 'orb', burst: 1, dmg: 14, bs: 8.5, wind: 0.6, sfx: 'eorb', mood: [0.6, 0.85, 1.25], add: 'spaceman' }, cook: { gun: 'pistol', kind: 'lob', burst: 1, dmg: 20, wind: 0.7, mood: [1.05, 1.15, 0.8], add: 'cook' }, horror: { gun: 'smg', kind: 'bullet', burst: 14, gap: 0.06, dmg: 6, bs: 19, spread: 0.12, wind: 0.8, sfx: 'egun', mood: [1.1, 0.55, 0.7], dark: 1 } };
export class Host extends Enemy {
  constructor(...a) { super(...a); this.T0 = this.T; this.ch = 'talk'; this.cht = 7; this.order = ['western', 'space', 'cook', 'horror', 'talk']; this.ci = 0; }
  channel(n) { const g = this.g, c = CH[n]; this.ch = n; g.vo.say('host', n, 2); g.zap(); g.U.uMood.value.set(...c.mood); const old = this.T.gun; this.T = { ...this.T0, ...c, rest: this.hp < this.max * 0.4 ? [0.5, 0.9] : [0.8, 1.4] }; this.atk = c.kind; if (c.gun !== old) { g.scene.remove(this.gun); this.gun = gun(c.gun); g.scene.add(this.gun); } this.state = 'idle'; this.wind = 0; this.cool = 0.9; g.freeToken(this); g.lightT = c.dark ? 0.12 : 1; if (n === 'space') g.twist.flipGravity(7); if (c.add && g.enemies.filter((e) => e.alive).length < 3) g.spawn(c.add, this.s); }
  think(dt) { super.think(dt); this.cht -= dt; if (this.cht <= 0 && this.alive) { this.cht = this.hp < this.max * 0.4 ? 8 : 10.5; this.channel(this.order[this.ci++ % 5]); } }
  shoot() { if (this.ch === 'cook') { const g = this.g, h = g.hero; for (const o of [-2.4, 0, 2.4]) g.lob(this.p, h.p.clone().add(V(o, 0, 0)), this.T.dmg, h.v.x * 0.3); } else if (this.ch === 'space') { for (const o of [-0.22, 0, 0.22]) { const g = this.g, f = this.chest().add(V(0, 0.1, 0.3)), d = g.hero.p.clone().sub(f).normalize(); d.x += o; g.bullets.push({ p: f, v: d.normalize().multiplyScalar(8.5), dmg: 14, k: 'orb', home: 0.7, c: [5, 1.4, 4], life: 5 }); } play('eorb', this.pan()); } else super.shoot(); }
  die(...a) { this.g.U.uMood.value.set(1, 1, 1); this.g.lightT = 1; this.g.lift = Math.min(this.g.lift, 0.01); super.die(...a); }
}
// ---- the Illusionist: only the real one has a reflection
const SPOTS = [1, 2, 3, 4, 5].map(bayX), SZ = -4.75;
const act = { // shared by the man and his copies
  setup(e, i) { e.spot = i; e.p.set(SPOTS[i], e.g.level.y0 + e.s * ST + 0.04, SZ); e.at = R(1.0, 2.2); e.tt = 0; e.path = []; e.state = 'idle'; e.wind = 0; e.vis = 0; },
  think(e, dt) { const g = e.g, h = g.hero.p; e.t += dt; e.tt += dt; e.flinch = damp(e.flinch, 0, 5, dt); e.fl = damp(e.fl, 0, 13, dt); e.aimP.lerp(h, 1 - Math.exp(-dt * 7)); e.turnTo(Math.atan2(h.x - e.p.x, h.z - e.p.z), dt, 9); e.sp = 0; e.aimW = 1; if (e.tt > e.at) { e.state = 'wind'; e.wind += dt / 0.75; if (e.wind >= 1) { e.wind = 0; e.state = 'idle'; e.tt = 0; e.at = R(1.5, 2.6); const f = e.chest().add(V(0, 0.15, 0.3)), d = h.clone().sub(f).normalize(); for (const o of [-0.13, 0, 0.13]) g.bullets.push({ p: f.clone(), v: d.clone().applyAxisAngle(UP, o).multiplyScalar(13), dmg: 11, k: 'card', c: [4.6, 4.4, 4.0], life: 3, spin: R(0, 6) }); play('cards', e.pan(), 0.7); } } e.pose(dt); },
};
export class Phantom extends Double { constructor(...a) { super(...a); } think(dt) { act.think(this, dt); } sees() { return true; } repath() { this.path = []; } }
export class Illusionist extends Enemy {
  constructor(...a) {
    super(...a); this.dm = 0; this.cy = 0; this.first = 1; const mz = this.g.level.mz ?? -6.1, M = new THREE.Matrix4().makeScale(1, 1, -1).setPosition(0, 0, 2 * mz), m = this.mir = new THREE.Group(); m.matrixAutoUpdate = false; m.matrix.copy(M); m.matrixWorldNeedsUpdate = true;
    const sk = new THREE.SkinnedMesh(this.rig.mesh.geometry, this.rig.mats); sk.bindMode = THREE.DetachedBindMode; sk.bind(this.rig.mesh.skeleton, new THREE.Matrix4()); sk.frustumCulled = false; m.add(sk); for (const [, o] of this.rig.att) { const c = o.clone(); c.matrixAutoUpdate = false; c.matrix = o.matrix; m.add(c); (this.mc ||= []).push(c); } this.g.scene.add(m); act.setup(this, 2);
  }
  sees() { return true; } repath() { this.path = []; }
  hurt(d, ...a) { const h = this.hp, r = super.hurt(d, ...a); this.dm += h - this.hp; if (this.alive && this.dm > this.max * 0.12) this.shuffle(); return r; }
  shuffle() { const g = this.g; this.dm = 0; this.cy = 0; for (const e of g.enemies) if (e.alive && e.type === 'phantom') { e.quiet = 1; e.vanish(); } smoke(g, this.p); const f = this.hp / this.max, n = f < 0.35 ? 5 : f < 0.7 ? 4 : 3, S = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, n); act.setup(this, S[0]); smoke(g, this.p); for (let i = 1; i < n; i++) { const e = g.spawn('phantom', this.s, SPOTS[S[i]], SZ); act.setup(e, S[i]); smoke(g, e.p); } play('cards'); play('powerdown', 0, 0.3); }
  think(dt) { if (this.first) { this.first = 0; this.shuffle(); } this.cy += dt; if (this.cy > 9) this.shuffle(); act.think(this, dt); for (const c of this.mc || []) c.matrixWorldNeedsUpdate = true; }
  die(...a) { this.g.scene.remove(this.mir); super.die(...a); } remove() { this.g.scene.remove(this.mir); super.remove(); }
}
// ---- the Captain: commands the guns from inside, then swings out on the rigging to finish it by hand
export class Captain extends Shogun {
  constructor(...a) { super(...a); this.inside = true; this.bs = 3.5; this.ph2 = 0.55; }
  sees(f) { return this.inside ? Enemy.prototype.sees.call(this, f) : true; }
  hurt(...a) { if (!this.inside) return super.hurt(...a); this.guard = 0; return Enemy.prototype.hurt.apply(this, a); }
  think(dt) {
    if (!this.inside) return super.think(dt); this.bs -= dt; Enemy.prototype.think.call(this, dt); const g = this.g;
    if (this.bs <= 0 && this.alive) { this.bs = this.hp < this.max * 0.75 ? 6 : 8; g.twist.broadside(4); g.vo.say('captain', 'side', 2); }
    if (this.alive && this.hp < this.max * this.ph2) { this.inside = false; g.freeToken(this); this.mode = 'enter'; this.mt = 0; this.path0 = 0; this.state = 'move'; g.scene.remove(this.gun); this.gun = gun('katana'); g.scene.add(this.gun); this.T = { ...this.T, gun: 'katana', kind: 'slash', dmg: 20 }; play('roar', 0, 0.5); }
  }
  ranged(d) { const g = this.g, f = this.p.clone().addScaledVector(d, 0.6); for (let i = -2; i <= 2; i++) g.bullets.push({ p: f.clone(), v: d.clone().applyAxisAngle(V(0, 0, 1), i * 0.1).multiplyScalar(15), dmg: 9, k: 'bullet', c: [9, 4.6, 1.4], life: 2 }); g.fx.muzzle(f, d, [10, 5, 1.6], 2.4); play('blunder', this.pan(), 0.8); }
}
// ---- Voss: your own rope, your own tricks. Every fifth of his life drags you both into another era.
const ERAS = [['roof', 'pistol'], ['castle', 'katana'], ['warroom', 'rifle'], ['casino', 'smg'], ['roof', 'pistol']], GN = { pistol: { n: 5, gap: 0.15, dmg: 11, bs: 26, sp: 0.03, aim: 0.46, sfx: 'egun' }, rifle: { n: 2, gap: 0.62, dmg: 22, bs: 42, sp: 0.008, aim: 0.68, sfx: 'erifle', laser: 1 }, smg: { n: 18, gap: 0.065, dmg: 6, bs: 22, sp: 0.09, aim: 0.5, sfx: 'egun' } };
export class Voss extends Shogun {
  constructor(...a) { super(...a); harness(this.rig); const L = this.g.level; this.era = 0; this.shift = 1.2; this.p.set(6, L.y0 + NS * ST + 5, 0.8); this.v.set(0, -7, 1.2); this.out = 1; this.go('air'); this.rig.setLayer(EXT); this.rope.visible = true; this.rope.material.color.set(0x15151a); this.arm('pistol'); this.wy = 0; this.sh = 0; this.setR = R(0, 6); }
  lit() { const c = this.g.th.rim; this.rig.mats.forEach((m) => m.userData.u.uRim.value.setRGB(c[0] * 2.2 + 0.1, c[1] * 2.2 + 0.1, c[2] * 2.2 + 0.1)); this.rope.material.color.set(['news', 'vhs'].includes(this.g.th.style) ? 0xb8b8c8 : 0x15151a); }
  arm(n) { const g = this.g; g.scene.remove(this.gun); this.wp = n; this.gun = gun(n); this.gun.traverse((c) => c.layers.enable(EXT)); g.scene.add(this.gun); this.T = { ...this.T, gun: n }; this.bursts = 0; }
  hurt(d, dir, head, at, part) {
    if (this.shift > 0 || !this.alive) return false; const cut = 1 - (this.era + 1) / 5, H = this.hp; let r; if (this.wp === 'katana') r = super.hurt(d, dir, head, at, part); else { const q = this.mode === 'reload' ? 1.7 : 1, floor = this.max * cut; if (this.era < 4 && this.hp - d * q <= floor) { this.hp = floor + 0.5; this.fl = 1; this.next(); return true; } r = Enemy.prototype.hurt.call(this, d * q, dir, head, at, part); }
    if (this.era < 4 && (this.hp <= this.max * cut || !this.alive && H > 0)) { this.hp = Math.max(this.hp, this.max * cut); if (this.alive) this.next(); } return r;
  }
  next() { this.era++; this.g.vo.say('voss', 'e' + this.era, 3); this.shift = 1.5; const [id, w] = ERAS[this.era], g = this.g; g.era(id); this.arm(w); this.lit(); this.guard = 0; this.slash = 0; this.v.set((this.p.x > g.hero.p.x ? 1 : -1) * 6, 3, 4); this.p.x = clamp(this.p.x, -13, 13); this.go('air'); this.nx2 = 5; }
  think(dt) {
    this.shift -= dt; const g = this.g, L = g.level; if (this.era === 2 && (this.nx2 -= dt) < 0) { this.nx2 = 9; g.twist.raid(false); } if (this.era === 3 && this.nx2 > 0 && (this.nx2 -= dt) <= 0) g.mom.start('casino', 1);
    if (this.wp === 'katana') { if (this.mode === 'strafe' || this.mode === 'reload' || this.mode === 'aim' || this.mode === 'fire') this.go('stalk'); return super.think(dt); }
    const h = g.hero.p, w = GN[this.wp], rage = this.era === 4; this.mt += dt; this.t += dt; this.fl = damp(this.fl, 0, 13, dt); this.flinch = damp(this.flinch, 0, 6, dt); this.guard = 0; const dx = h.x - this.p.x, dy = h.y - this.p.y, side = this.p.x > h.x ? 1 : -1, lo = L.y0 + 1, hi = L.y0 + NS * ST - 1; let m = this.mode;
    if (m === 'air') { this.v.z -= 13 * dt; this.v.y = damp(this.v.y, 0, 3, dt); this.p.addScaledVector(this.v, dt); this.p.y = clamp(this.p.y, lo, hi + 6); if (this.p.z <= 0.8 && this.v.z < 0) { this.p.z = 0.8; this.v.z = 0; play('step'); this.go('strafe'); this.wy = clamp(h.y, lo, hi); } }
    else {
      if (m === 'strafe') { if (this.mt > 0.7 && Math.random() < dt * 1.6) this.wy = R(-2.8, 2.8); let wx = h.x + side * (this.wp === 'smg' ? 4.6 : 6); if (Math.abs(wx) > 13.6) wx = h.x - side * 6; this.v.x = damp(this.v.x, clamp((wx - this.p.x) * 3, -8, 8), 5, dt); this.v.y = damp(this.v.y, clamp((clamp(h.y + this.wy, lo, hi) - this.p.y) * 2.6, -5.5, 5.5), 6, dt); if (this.mt > (rage ? 0.5 : 0.85)) { if (Math.random() < 0.28) { this.v.set(-side * 9.5, R(-1, 2), 6.2); this.go('air'); play('swing', this.pan()); } else { this.go('aim'); play('warn', this.pan(), 0.6); } } }
      else if (m === 'aim') { this.v.multiplyScalar(Math.exp(-dt * 4)); const a = this.mt / w.aim, tp = this.tip(); if (this.mt < w.aim - 0.16) this.lk = h.clone().add(V(g.hero.v.x * 0.12, 0.1, 0)); g.fx.beam(tp, this.lk || h, [2.8 * a, 0.25, 0.1], 0.008 + (w.laser ? 0.01 : 0), 0.02); if (this.mt > w.aim) { this.go('fire'); this.n = 0; this.nx = 0; } }
      else if (m === 'fire') { this.v.multiplyScalar(Math.exp(-dt * (this.wp === 'smg' ? 1.5 : 4))); this.nx -= dt; if (this.nx <= 0 && this.n < w.n) { this.n++; this.nx = w.gap; const f = this.tip(), to = (w.laser && this.n === 1 ? this.lk : h).clone().add(V(0, 0.15, 0)), d = to.sub(f).normalize(); d.x += R(-1, 1) * w.sp; d.y += R(-1, 1) * w.sp; g.bullets.push({ p: f, v: d.normalize().multiplyScalar(w.bs), dmg: w.dmg, k: 'bullet', c: [9, 4.4, 1.6], life: 2.5 }); g.fx.muzzle(f, d, [9, 5, 2], 1.2); play(w.sfx, this.pan(), 0.85); this.rc = 1; } if (this.n >= w.n && this.mt > w.n * w.gap + 0.2) { this.bursts++; if (this.bursts >= (rage ? 4 : 3)) { this.bursts = 0; this.go('reload'); play('magout', this.pan()); } else this.go('strafe'); } }
      else if (m === 'reload') { this.v.multiplyScalar(Math.exp(-dt * 5)); if (this.mt > (rage ? 1 : 1.35)) { play('rack', this.pan()); this.go('strafe'); } } else this.go('strafe');
      this.p.x = clamp(this.p.x + this.v.x * dt, -14.6, 14.6); this.p.y = clamp(this.p.y + this.v.y * dt, lo, hi); this.p.z = 0.8;
    }
    this.aimP.lerp(h, 1 - Math.exp(-dt * 12)); this.wallGun(dt);
  }
  wallGun(dt) {
    const J = this.rig.J, p = this.p, m = this.mode, sp = Math.abs(this.v.x), h = this.aimP; this.rc = damp(this.rc || 0, 0, 14, dt); this.dir = sp > 1 ? Math.sign(this.v.x) : Math.sign(h.x - p.x) || 1; this.phw += sp * dt / (2.1 + sp * 0.13); const Rr = runBody(J, p, 1, { dir: this.dir, ph: this.phw, sp, skid: 0, air: m === 'air' ? 1 : 0 }), { F, U, S } = Rr; if (m === 'reload') J.chQ.premultiply(new THREE.Quaternion().setFromAxisAngle(S, 0.4)); this.rig.torso(); const sh = this.rig.shoulder('R', V()), ad = h.clone().add(V(0, 0.1, 0)).sub(sh).normalize(), up = U.clone().addScaledVector(ad, -U.dot(ad)).normalize(), rl = m === 'reload' ? 1 : 0; if (rl) ad.addScaledVector(up, 0.8).normalize();
    J.haR.copy(sh).addScaledVector(ad, 0.44 - this.rc * 0.06 - rl * 0.15); J.haRd.copy(ad); J.haRt.copy(up); J.poR.copy(S).multiplyScalar(-1).addScaledVector(U, -0.8); runArms(J, this.rig, 1, Rr, 1); if (this.wp !== 'pistol') { J.haL.copy(J.haR).addScaledVector(ad, 0.24).addScaledVector(up, -0.03); J.haLd.copy(ad); J.haLt.copy(up); } this.rig.solve(); const X = V().crossVectors(up, ad).normalize(); this.gun.position.copy(this.rig.wrR).addScaledVector(ad, 0.085); this.gun.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, V().crossVectors(ad, X), ad)); this.gun.updateMatrixWorld(); this.rig.flash(this.fl * 0.8 + Math.max(0, this.shift) * 0.4); this.line();
  }
  die(...a) { super.die(...a); if (this.doll) this.doll.gd = -0.5; }
}
export const CLS2 = { Host, Illusionist, Phantom, Captain, Voss };
