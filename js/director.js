// Keeps the fight in front of you: if there is nobody to shoot for a moment, the rope lets you down to them,
// stragglers come to the glass, and nothing is allowed to hold the boss back.
import * as THREE from 'three';
import { ST, NS } from './world.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export class Director {
  constructor(g) { this.g = g; this.reset(); }
  reset() { this.b = 0; this.n = 0; this.mw = 0; }
  go() { this.b = Math.max(this.b, 1.4); }
  seen(e) { const g = this.g, c = e.chest(), q = c.clone().project(g.cam); return q.z < 1 && Math.abs(q.x) < 1.02 && Math.abs(q.y) < 1.02 && (c.z > -0.15 || g.clear(g.cam.position, c)); }
  update(dt) {
    const g = this.g, h = g.hero, L = g.level, al = g.enemies.filter((e) => e.alive), boss = g.queue.length && g.isBoss(g.queue[0]);
    // the boss is next and the room is empty: the floor's big moment wraps up instead of keeping him waiting
    if (boss && !al.length && g.mom.id) { this.mw += dt; if (this.mw > 1 && g.mom.id === 'office') g.mom.t = Math.max(g.mom.t, 15.95); if (this.mw > 9) g.mom.off(); } else if (boss && !al.length && !g.mom.done && g.wvT > 9) g.mom.done = true; else this.mw = 0;
    if (al.some((e) => this.seen(e))) { this.b = this.n = 0; return; } if (!al.length && !g.queue.length && !(g.duelT > 0)) { this.b = 0; return; }
    this.b += dt; const boss1 = g.boss?.alive; if (this.b < (boss1 ? 3 : 1.4)) return; // a boss is never something you get dragged to
    // level with whoever is left (or with the storey they are about to walk into)
    const near = al.length ? al.reduce((a, e) => (Math.abs(e.p.y - h.p.y) < Math.abs(a.p.y - h.p.y) ? e : a)) : null, inside = !near || near.p.z < -0.15, want = clamp(inside ? (near ? near.p.y : L.y0 + Math.max(0, g.ws) * ST) + 1.75 : near.p.y, L.y0 + 0.9, L.y0 + NS * ST - 1.4), d = want - h.p.y, I = g.I, against = d < 0 ? I.up : I.down;
    if (Math.abs(d) > 1.1 && (!against || this.b > (boss1 ? 8 : 5))) h.p.y += Math.sign(d) * Math.min(Math.abs(d), (against ? 7 : 5.5) * Math.min(1, (this.b - (boss1 ? 2.8 : 1.2)) * 1.6) * dt);
    for (const e of al) if (e.T.out) { const y = L.y0 + clamp(Math.floor((h.p.y - L.y0 - 1.6) / ST), 0, 1) * ST + 3.55 + 0.62; e.p.y += clamp(y - e.p.y, -4.5 * dt, 4.5 * dt); }
    if (Math.abs(d) > 1.6) return;
    if (this.b > 5 + this.n * 3) { this.n++; al.forEach((e, i) => { if (e.T.boss || e.T.out || e.state === 'grab') return; const x = clamp(h.p.x + (i % 2 ? -1 : 1) * (1.6 + i * 1.3), -14, 14); if (e.unaware) { if (i === 0) { e.state = 'sus'; e.t = 0; e.going = 0; e.inv = new THREE.Vector3(x, 0, -1.2); } return; } if (!g.nav.free(e.s, x, -1)) return e.repath(true); e.leanG = e.cov = false; e.stag = 0; e.goal = new THREE.Vector3(x, 0, -1); e.path = g.nav.path(e.s, e.p.x, e.p.z, x, -1); e.state = 'move'; e.t = 0; }); }
    if (this.b > 16 && !g.stealth.on) { for (const e of al) if (!e.T.boss) { e.hp = 0; e.quiet = 1; e.die(new THREE.Vector3(0, 1, 2), false, null, true); } this.b = 0; }
  }
}
