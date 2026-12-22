// Learn by doing: one move at a time, on the first floor
import * as THREE from 'three';
import { bayX, ST } from './world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const K = (...a) => a.map((k) => `<kbd>${k}</kbd>`).join('');
export const STEPS = [
  { h: K('A', 'D') + 'Run along the wall', on: (g, d) => { d.x = 0; }, ok: (g, d, dt) => (d.x += Math.abs(g.hero.v.x) * dt) > 11 },
  { h: K('W', 'S') + 'Climb and drop', on: (g, d) => { d.y = 0; }, ok: (g, d, dt) => (d.y += Math.abs(g.hero.v.y) * dt) > 6 },
  { h: K('Touchpad') + 'Aim' + K('Space') + 'Shoot out a window', on: (g, d) => { d.n = g.level.panes.filter((p) => p.alive).length; }, ok: (g, d) => g.level.panes.filter((p) => p.alive).length < d.n },
  { h: K('R') + 'Reload, then ' + K('R') + 'again as the bar crosses the bright part', on: (g) => { g.hero.did = {}; g.hero.ammo = Math.min(g.hero.ammo, 5); }, ok: (g, d) => { if (g.hero.did.reload && !g.hero.did.perfect && (d.tries = (d.tries || 0) + 1) < 3) { g.hero.did.reload = 0; g.hero.ammo = 5; } return g.hero.did.perfect || d.tries >= 3; } },
  { h: K('Shift') + 'Dive off the wall. The world slows, your aim does not', on: (g) => { g.hero.did = {}; g.hero.focus = 1; }, ok: (g) => g.hero.did.dive },
  { h: K('E') + 'Hang upside down to hit harder', on: (g) => { g.hero.did = {}; }, ok: (g) => g.hero.did.flip && g.hero.flip > 0.95 },
  { h: 'A guard. Stay out of his light. Hang beside his window and pull him out' + K('F'), on: (g) => { g.hero.flipT = 0; g.clearActors(); const s = 1, y = g.level.y0 + ST; g.nextStorey = s; g.hero.did = {}; g.stealth.begin(s, []); g.stealth.on = true; const x = g.hero.p.x > 0 ? -8.8 : 8.8; const e = g.spawn('guard', s, x, -1, { route: [{ x: x - 0.6, z: -1, look: Math.PI / 2, wait: 3 }, { x: x + 0.7, z: -1, look: -Math.PI / 2, wait: 3 }] }); e.yaw = Math.PI / 2; }, ok: (g) => !g.enemies.some((e) => e.alive), slow: 1 },
];
export class Tutorial {
  constructor(g) { this.g = g; this.i = -1; this.d = {}; this.wait = 0; }
  next() { this.i++; this.wait = 0; const s = STEPS[this.i]; if (!s) { this.g.endTutorial(); return; } this.g.tut = this.i; this.d = {}; s.on?.(this.g, this.d); this.g.hud.hint(s.h); }
  update(dt) { const s = STEPS[this.i]; if (!s) return; if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.next(); return; } if (s.ok(this.g, this.d, dt)) { this.wait = s.slow ? 1.6 : 0.7; this.g.hud.hint(s.h, true); this.g.good(); } }
}
