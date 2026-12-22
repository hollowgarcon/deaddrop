// The wall sprint: feet on the wall, body leaning out on the rope, facing the way you run. Shared by the hero and the shogun.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const _m = new THREE.Matrix4(); const frame = (U, F) => { const X = V().crossVectors(U, F).normalize(), Z = V().crossVectors(X, U).normalize(); return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(X, U, Z)); };
export function runBody(J, p, w, o) {
  const F = V(o.dir, 0, 0), U0 = V(0, 0.53, 0.85).normalize(), sk = o.skid || 0, air = o.air || 0, gait = clamp(o.sp / 7, 0, 1), still = o.sp < 0.8 ? 1 : 0, R = { F, U: U0.clone(), ph: o.ph, sk, air, gait, still };
  if (w <= 0.01) return R; const a = o.ph * Math.PI * 2, lean = mix(mix(0.12 + gait * 0.34, -0.5, sk), 0.3, air), U = U0.clone().multiplyScalar(Math.cos(lean)).addScaledVector(F, Math.sin(lean)).normalize(), S = V().crossVectors(U0, F).normalize(); R.U = U; R.S = S; const bob = Math.abs(Math.sin(a)) * 0.06 * gait * (1 - sk) * (1 - air), tw = Math.cos(a) * 0.34 * gait * (1 - sk);
  const pel = p.clone(); pel.z = mix(p.z, 0.66 + (p.z - 0.8) + bob - sk * 0.1, 1); pel.y -= sk * 0.08; const qB = frame(U.clone().lerp(U0, 0.45).normalize(), F), qC = frame(U, F), ty = (t) => new THREE.Quaternion().setFromAxisAngle(U, t);
  J.pel.lerp(pel, w); J.pelQ.slerp(ty(-tw * 0.5).multiply(qB), w); J.chQ.slerp(ty(tw).multiply(qC), w); const hq = frame(U.clone().lerp(V(0, 1, 0.15), 0.55).normalize(), F); if (o.look) hq.slerp(o.look, 0.25 + 0.5 * (o.aim ?? 0)); J.hdQ.slerp(hq, w);
  for (const [n, sd, off] of [['L', 1, 0], ['R', -1, 0.5]]) {
    const c = (((o.ph + off) % 1) + 1) % 1, st = 0.36, L = 0.24 + gait * 0.26; let fw, h, tp; if (c < st) { const q = c / st; fw = mix(L, -L, q); h = 0; tp = q > 0.75 ? (q - 0.75) * 2.2 : 0; } else { const q = (c - st) / (1 - st); fw = mix(-L, L, ease(q)) ; h = Math.sin(Math.min(1, q * 1.15) * Math.PI) * (0.18 + gait * 0.24) * (1 - q * 0.25); tp = mix(0.9, -0.25, q); }
    if (still) { fw = sd * 0.3; h = 0; tp = 0; } fw = mix(fw, sd > 0 ? 0.52 : 0.16, sk); h = mix(h, 0, sk); tp = mix(tp, -0.2, sk);
    const ft = V(pel.x, pel.y - 0.37 + sk * 0.06, 0.1).addScaledVector(F, fw).addScaledVector(S, sd * 0.05).addScaledVector(U0, h); const lp = pel.clone().addScaledVector(F, sd > 0 ? 0.58 : -0.52).addScaledVector(U0, sd > 0 ? -0.36 : -0.42); ft.lerp(lp, air); tp = mix(tp, sd > 0 ? -0.2 : 0.8, air);
    J['ft' + n].lerp(ft, w); J['kn' + n].lerp(F.clone().addScaledVector(U0, 0.35), w).normalize(); J['to' + n].lerp(F.clone().multiplyScalar(Math.cos(tp)).addScaledVector(U0, -Math.sin(tp)), w).normalize(); J['up' + n].lerp(U0.clone().multiplyScalar(Math.cos(tp)).addScaledVector(F, Math.sin(tp)), w).normalize();
  } return R;
}
export function runArms(J, rig, w, R, aim = 0) {
  const { F, U, S, gait, sk, air } = R; if (!S) return; const a = R.ph * Math.PI * 2;
  for (const [n, sd] of [['L', 1], ['R', -1]]) { const k = n === 'R' ? w * (1 - aim) : w, sw = -sd * Math.cos(a - 0.25) * (0.35 + gait * 0.65) * (1 - sk) * (1 - air), sh = rig.shoulder(n, V()); const h = sh.clone().addScaledVector(F, 0.14 + sw * 0.34).addScaledVector(U, -0.26 + Math.max(0, sw) * 0.26).addScaledVector(S, sd * (0.05 - Math.max(0, sw) * 0.1)); const bal = sh.clone().addScaledVector(F, sd > 0 ? 0.3 : -0.2).addScaledVector(S, sd * 0.36).addScaledVector(U, 0.1); h.lerp(bal, Math.max(sk, air) * 0.9);
    J['ha' + n].lerp(h, k); const d = F.clone().multiplyScalar(0.75).addScaledVector(U, 0.15 + sw * 0.7); J['ha' + n + 'd'].lerp(d.normalize(), k).normalize(); J['ha' + n + 't'].lerp(U.clone().addScaledVector(F, -0.3), k).normalize(); J['po' + n].lerp(F.clone().multiplyScalar(-1).addScaledVector(U, -0.4).addScaledVector(S, sd * 0.35), k); }
}
