// The boss walks in, everything stops, one bang, his name.
import * as THREE from 'three';
import * as A from './audio.js';
import { ST } from './world.js';
const $ = (i) => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const CARD = { brandt: ['Brandt', 0xff8a3c], pitboss: ['Silvio', 0xff3c9a], host: ['The Host', 0x3fd0c8], general: ['General Kray', 0xffffff], illusionist: ['The Illusionist', 0xffe0a8], captain: ['The Captain', 0x4fb0c0], shogun: ['The Iron Shogun', 0xff3a22], voss: ['Voss', 0xffffff] };
const FONTS = ['brandt', 'silvio', 'host', 'general', 'illusionist', 'captain', 'shogun', 'voss'];
const LEAD = 0.6, SIDE = { brandt: [0.6, -0.6, 0.8, -0.8, 0.4, -0.4] }, LIGHT = { brandt: [7, 7], pitboss: [5, 9], host: [5, 7], general: [2.6, 6], illusionist: [0.25, 1], captain: [5, 8], shogun: [5, 8], voss: [2.5, 5] }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export class BossIntro {
  constructor(g) { this.g = g; this.on = false; this.met = new Set(); }
  warm() { for (const f of FONTS) document.fonts.load(`80px boss-${f}`, 'Voss').catch(() => {}); document.fonts.load('80px boss-shogun', '鉄将軍').catch(() => {}); }
  start(e) {
    const g = this.g, h = g.hero; this.e = e; this.t = 0; this.hit = 0; this.on = true; this.free = !g.I.fire; this.hold = this.met.has(e.type) ? 1.5 : 2.6; this.met.add(e.type); h.endDive(); g.bullets = []; g.twist.bombs = []; g.twist.ports = []; g.twist.flak = null; g.vo.hush(); A.duck(0, 0.12);
    const c = g.cam; this.keep = { fov: c.fov, fp: g.fill.position.clone(), fi: g.fill.intensity, bc: g.boomL.color.getHex(), ex: g.U.uExp.value }; if (e.type === 'illusionist') g.U.uExp.value *= 0.42; $('hud').hidden = true; $('boss').hidden = true; g.U.uHurt.value = g.U.uLow.value = g.U.uSlow.value = 0; this.side = this.pick();
  }
  aim(a) { const e = this.e, out = e.p.z > 0, f = V(Math.sin(a), 0, Math.cos(a)), k = out ? 3.1 : 3; return e.p.clone().addScaledVector(f, k).add(V(0, out ? -0.15 : e.type === 'brandt' ? 1.95 : 0.95, 0)); }
  // look for a side of him with nothing in the way: rays to his head, chest and hips from each candidate spot
  pick() {
    const g = this.g, e = this.e; this.k = 1; if (e.p.z > 0) return -0.5; const rc = new THREE.Raycaster(), L = g.level, set = [L.group]; let best = 0.35, bs = -1; L.group.updateMatrixWorld(true);
    for (const a of SIDE[e.type] || [0.4, -0.4, 0.75, -0.75, 0.1, 1.1, -1.1]) { const o = this.aim(a); let far = 1; for (const y of [0.9, 1.45, 1.85]) { const c = e.p.clone().add(V(0, y, 0)), d = o.clone().sub(c), n = d.length(); rc.set(c.addScaledVector(d.normalize(), 0.3), d); rc.far = n; const h = rc.intersectObjects(set, true)[0]; if (h) far = Math.min(far, h.distance / n); } if (Math.abs(o.x) > 14.7 || o.z > -0.4) far *= 0.5; if (far > bs + 0.06) { bs = far; best = a; } }
    this.k = clamp(bs - 0.06, 0.5, 1); return best;
  }
  shot() {
    const g = this.g, e = this.e, c = g.cam, out = e.p.z > 0, s = e.T.scale || 1.1, late = this.hit ? this.t - LEAD : 0, P = this.aim(this.side), at = e.p.clone().add(V(0, (out ? 0.05 : e.type === 'brandt' ? 1.15 : 1.02) * s, 0)); P.lerp(at, 1 - this.k); if (this.hit) P.lerp(at, 0.06 + late * 0.018); const j = this.hit ? 0.11 * Math.exp(-late * 9) : 0; P.x += Math.sin(late * 95) * j; P.y += Math.cos(late * 81) * j; c.position.copy(P); c.up.set(this.hit ? Math.sin(late * 60) * j * 0.5 : 0, 1, 0).normalize(); c.fov = c.aspect < 1.2 ? 66 : (this.hit ? 45 : 48) + (1 - this.k) * 34; c.updateProjectionMatrix(); c.lookAt(at); c.updateMatrixWorld();
    const f = P.clone().sub(at).setY(0).normalize(), r = V(f.z, 0, -f.x); g.fill.position.copy(at).addScaledVector(f, 2.2).addScaledVector(r, 1.5).add(V(0, 1.1, 0)); g.fill.intensity = LIGHT[e.type][0]; g.boomL.position.copy(at).addScaledVector(f, -0.55).addScaledVector(r, -0.95).add(V(0, 0.75, 0)); g.boomL.intensity = LIGHT[e.type][1]; g.boomL.color.set(CARD[e.type][1]);
  }
  step(rdt) {
    const g = this.g, e = this.e, I = g.I; this.t += rdt; g.time += rdt; g.U.uT.value = g.time; if (!I.fire) this.free = true;
    if (!this.hit) { const dt = rdt * 0.55; g.stopT = 0; e.cool = Math.max(e.cool, 1); e.think(dt); g.fx.update(dt, g.cam); if (this.t >= LEAD) this.bang(); }
    this.shot(); g.blind = Math.max(0, (g.blind || 0) - rdt * 5); g.U.uW.value = this.hit ? Math.max(0, 0.75 - (this.t - LEAD) * 7) : 0; I.kick = I.flip = I.reload = I.grab = 0; g.vo.tick(rdt);
    if (this.hit && (this.t > LEAD + this.hold || (this.free && I.fire && this.t > LEAD + 0.9))) this.end();
  }
  bang() { const c = $('bcard'), n = CARD[this.e.type][0]; this.hit = 1; A.play('bang_' + this.e.type, 0, 1); c.className = this.e.type; c.dataset.t = c.firstElementChild.dataset.t = c.firstElementChild.textContent = n; c.hidden = false; void c.offsetWidth; c.classList.add('in'); }
  stop() { if (!this.on) return; const g = this.g, k = this.keep; this.on = false; $('bcard').hidden = true; g.cam.fov = k.fov; g.cam.updateProjectionMatrix(); g.fill.position.copy(k.fp); g.fill.intensity = k.fi; g.boomL.color.setHex(k.bc); g.boomL.intensity = 0; g.U.uW.value = 0; g.U.uExp.value = k.ex; A.duck(1, 0.5); }
  // while the card hides the screen you are put level with him, so the fight starts face to face
  place() { const g = this.g, h = g.hero, e = this.e; if (e.p.z > 0) return; h.p.y = g.level.y0 + e.s * ST + 1.75; h.p.x = Math.min(e.p.x + 5.5, Math.max(e.p.x - 5.5, h.p.x)); h.place(Math.min(14, Math.max(-14, h.p.x)), h.p.y);
    if (e.type === 'illusionist') return; const N = g.nav, ey = e.p.y + 1.35; let best = null, bs = -1e9; // he has walked up to the glass meanwhile
    for (const dx of [2.4, -2.4, 3.4, -3.4, 1.4, 4.6, -4.6]) for (const z of [-2.4, -3.1, -3.9]) { const x = h.p.x + dx; if (Math.abs(x) > 13.6 || !N.free(e.s, x, z) || !g.level.hit(x, ey)) continue; const c = V(x, ey, z), v = e.sees(c) && !this.wall(V(h.p.x + 1, h.p.y + 1.75, 5), c), q = (v ? 10 : 0) - Math.abs(Math.abs(dx) - 2.6) - Math.abs(z + 3.1) * 0.4 + (dx > 0 ? 0.3 : 0); if (q > bs) { bs = q; best = c; } }
    if (best) { e.p.x = best.x; e.p.z = best.z; e.yaw = Math.atan2(h.p.x - best.x, -best.z); e.path0 = 0; if (e.type !== 'shogun') e.repath(true); e.cool = Math.max(e.cool, 0.9); }
  }
  wall(a, b) { const rc = new THREE.Raycaster(), d = b.clone().sub(a), n = d.length(); rc.set(a, d.normalize()); rc.far = n; return rc.intersectObject(this.g.level.group, true).length > 0; }
  end() { const g = this.g, e = this.e; this.place(); this.stop(); g.snap = 1; g.hero.settle?.(); g.hero.inv = Math.max(g.hero.inv, 1.3); $('hud').hidden = false; g.bossBar(); g.vo.enter(e); A.setHeat(2); A.play('roar', 0, 0.4); g.dir.reset(); }
}
