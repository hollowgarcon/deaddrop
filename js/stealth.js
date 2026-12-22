// Unseen arrival: guards walk routes with torches. Silent shots, pulls through the window, alarm if they make you out.
import * as THREE from 'three';
import { BAY, bayX } from './world.js';
import { play, setHeat } from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const PATROL = [['guard', 'guard', 'guard', 'exec'], ['dealer', 'mobster', 'dealer', 'mobster', 'dealer'], ['mod', 'cowboy', 'spaceman', 'mod', 'cowboy'], ['trooper', 'trooper', 'rifleman', 'trooper', 'trooper'], ['masked', 'rapier', 'masked', 'rapier', 'masked'], ['pirate', 'cutlass', 'pirate', 'cutlass', 'pirate', 'gunner'], ['archer', 'samurai', 'archer', 'samurai', 'archer', 'samurai']];
const HELP = [['guard', 'agent', 'guard'], ['mobster', 'dealer', 'mobster'], ['mod', 'cook', 'cowboy'], ['trooper', 'grenadier', 'rifleman'], ['masked', 'stagehand', 'rapier'], ['pirate', 'gunner', 'cutlass'], ['samurai', 'archer', 'samurai']];
export const SECOND = (k) => [...PATROL[k].slice(1), HELP[k][0]]; // the storey below, if nobody raised the alarm
export class Stealth {
  constructor(g) { this.g = g; this.on = false; this.grace = 0; }
  begin(s, list = PATROL[this.g.k]) {
    const g = this.g, N = g.nav; this.on = true; this.grace = 3; this.clean = true; this.s = s; const n = list.length, free = (x, z) => { for (let i = 0; i < 24; i++) { const q = clamp(x + R(-0.8, 0.8) * (1 + i / 6), -14, 14), w = clamp(z + R(-0.2, 0.2) * (i / 6), -N.D + 0.7, -0.7); if (N.free(s, q, w)) return [q, w]; } return null; };
    list.forEach((t, i) => { const c = -12 + 24 * (i + 0.5) / n, w = 24 / n * 0.75, L = [];
      for (const [x, z, look, wait] of [[c - w * 0.5, -1.05, i % 2 ? Math.PI / 2 : -Math.PI / 2, 1.8], [c + w * 0.4, -1.0, i % 2 ? -Math.PI / 2 : Math.PI / 2, 1.6], [c + w * 0.2, -4.4, 0, 2.6], [c - w * 0.3, -3.2, Math.PI, 1.4]]) { const q = free(x, z); if (q) L.push({ x: q[0], z: q[1], look, wait: wait + R(0, 0.8) }); }
      if (L.length < 2) return; const k = i % L.length; const e = g.spawn(t, s, L[k].x, L[k].z, { route: [...L.slice(k), ...L.slice(0, k)] }); e.yaw = L[k].look; });
    g.hero.equip(0, true); setHeat(0);
  }
  noise(p, r) { if (!this.on) return; for (const e of this.g.enemies) if (e.alive && e.unaware && Math.hypot(e.p.x - p.x, e.p.z - p.z) < r) { e.det = Math.max(e.det, 0.35); e.inv = V(p.x, 0, Math.min(p.z, -0.9)); if (e.state === 'patrol') { e.state = 'sus'; e.t = 0; e.going = 0; } } }
  quiet() {}
  alarm(by) { if (!this.on) return; const g = this.g; this.on = false; this.clean = false; play('alarm'); play('shout', by ? by.pan() : 0); g.stopT = 0.09; g.lightT = 1; for (const e of g.enemies) if (e.alive && e.unaware) { e.state = 'idle'; e.cool = e === by ? 0.5 : R(0.6, 1.5); e.t = 0; e.aimW = 1; if (e !== by && e.state !== 'grab') e.repath(true); } if (g.tut < 0) g.queue.push(...HELP[g.k], ...(g.wave === 1 ? HELP[g.k] : [])); g.cap = 5; g.spawnT = 1.6; g.hero.equip(g.th.gun, true); setHeat(0.6); }
  update(dt) { if (!this.on) return; this.grace -= dt; const g = this.g; if (g.state === 'play' && !g.enemies.some((e) => e.alive)) { this.on = false; play('perfect'); if (g.tut < 0) { g.hero.hp = 100; if (g.lives < 3 && g.wave === 0) g.lives++; if (g.wave !== 0) g.hero.equip(g.th.gun, true); } } }
}
