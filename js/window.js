// The start button is a window in the tower. Through it you see the same city in another era, one floor after the next.
// Point at it and the glass cracks from there. Press it and it breaks along those cracks.
import * as THREE from 'three';
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const ERAS = [ // style, light, lettering (dark on pale eras)
  ['vhs', [1.15, 0.62, 1.35], 0], ['pop', [0.42, 1.0, 2.3], 1], ['news', [0.27, 0.30, 0.33], 0], ['etch', [0.95, 1.05, 1.1], 1], ['oil', [0.55, 1.0, 1.15], 0], ['ink', [0.50, 0.62, 0.86], 1], ['void', [1.0, 1.1, 1.3], 1]];
const HOLD = 2.1, MOVE = 0.6, ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export class StartWindow {
  constructor(btn, final, go) {
    this.b = btn; this.f = final; this.go = go; this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.t = 0; this.k = 0; this.crack = 0; this.want = 0; this.fall = -1; this.at = [0.5, 0.5]; this.tilt = [0, 0];
    this.cv = document.createElement('canvas'); this.tx = new THREE.CanvasTexture(this.cv); this.tx.colorSpace = THREE.NoColorSpace; const V = (value) => ({ value });
    this.u = { tP: V(this.rt.texture), tW: V(this.tx), uC: V(0), uF: V(-1), uR: V(new THREE.Vector4()), uAsp: V(2), uS: V(2), uD: V(new THREE.Vector2()), uHit: V(new THREE.Vector2(0.5, 0.5)), uM: V(new THREE.Vector2()), uPx: V(1) };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide,
      vertexShader: `attribute vec2 aQ,aC;attribute vec3 aR;uniform float uF,uAsp;uniform vec4 uR;uniform vec2 uHit;varying vec2 u,q;varying vec3 r;varying float dk,ds;
      void main(){u=position.xy;q=aQ;r=aR;vec2 A=vec2(uAsp,1.);ds=length((aC-uHit)*A);dk=0.;vec2 p=u;if(uF>=0.){float t=max(uF-ds*.07-aR.z*.05,0.);vec2 l=(u-aC)*A;float a=(aR.x-.5)*9.*t,b=1.+aR.y*7.*t;l.y*=cos(b*step(.0001,t)+0.);l=mat2(cos(a),sin(a),-sin(a),cos(a))*l;vec2 dir=normalize((aC-uHit)*A+1e-4);p=aC+(l+dir*t*(.5+aR.y*.9)+vec2(0.,t*.5*aR.z-t*t*6.5))/A;dk=abs(sin(b))*step(.0001,t);}
      vec2 s=uR.xy+p*uR.zw;gl_Position=vec4(s*2.-1.,0.,1.);}`,
      fragmentShader: `uniform sampler2D tP,tW;uniform float uC,uF,uAsp,uS,uPx;uniform vec2 uD,uM;uniform vec2 uHit;varying vec2 u,q;varying vec3 r;varying float dk,ds;
      void main(){vec2 A=vec2(uAsp,1.);float d=length((u-uHit)*A);float on=smoothstep(uC*1.9,uC*1.9-.35,d)*step(.001,uC);
      vec2 o=(r.xy-.5)*.016*on;vec3 c=texture2D(tP,clamp(u+o,.004,.996)).rgb;
      float w=texture2D(tW,u+o*.6).r;float up=step(uS,u.y);float dark=mix(uD.y,uD.x,up);vec3 ink=mix(vec3(.965,.937,.894),vec3(.075,.05,.04),dark);
      float sh=texture2D(tW,u+o*.6+vec2(-.006,.016)).r*(1.-dark);c=mix(c,c*.35,sh*.8);c=mix(c,ink,w);
      float s=u.x*uAsp+u.y*.55-uM.x*.7;float gl=smoothstep(.10,.12,fract(s*.42))*smoothstep(.34,.32,fract(s*.42))+.6*smoothstep(.38,.39,fract(s*.42))*smoothstep(.43,.42,fract(s*.42));c+=vec3(1.,.93,.82)*gl*.075;
      vec2 e=min(q,1.-q)/max(fwidth(q),vec2(1e-4));float ln=min(e.x,e.y);float k=on*(1.-smoothstep(.3,1.05*uPx,ln));c=mix(c,vec3(1.,.97,.92),k*.7);c=mix(c,c*.45,on*(1.-smoothstep(1.*uPx,2.4*uPx,ln))*(1.-k)*.5);
      c+=on*(r.z-.5)*.10;c+=exp(-d*40.)*on*.35;c=mix(c,vec3(1.,.95,.88),dk*.35);
      gl_FragColor=vec4(c,1.);}` });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), m); this.mesh.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.mesh); this.cam = new THREE.Camera(); this.cut();
    const pt = (e) => { const r = btn.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height].map((x) => Math.min(0.94, Math.max(0.06, x))); };
    btn.addEventListener('pointerenter', (e) => { if (this.fall >= 0) return; if (this.crack < 0.05) { this.at = pt(e); this.cut(); } this.want = 0.34; }); btn.addEventListener('pointerleave', () => { this.want = 0; });
    btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) this.want = 0.34; }); btn.addEventListener('blur', () => { this.want = 0; });
    addEventListener('pointermove', (e) => { this.tilt = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]; });
    btn.onclick = (e) => { if (this.fall >= 0) return; if (e.detail && this.crack < 0.05) { this.at = pt(e); this.cut(); } go(0); if (still()) return go(1); this.crack = this.want = 1; this.fall = 0; btn.classList.add('broken'); };
  }
  // shards: rays from the hit to the edge, crossed by uneven rings
  cut() {
    const [hx, hy] = this.at, A = this.u.uAsp.value, R = Math.random, N = 11, an = []; for (let i = 0; i < N; i++) an.push(((i + 0.2 + R() * 0.6) / N) * Math.PI * 2 - Math.PI); for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) an.push(Math.atan2(y - hy, (x - hx) * A)); an.sort((a, b) => a - b);
    const ray = (a) => { const dx = Math.cos(a) / A, dy = Math.sin(a), t = Math.min(dx > 0 ? (1 - hx) / dx : dx < 0 ? -hx / dx : 1e9, dy > 0 ? (1 - hy) / dy : dy < 0 ? -hy / dy : 1e9); const f = [0, 0.17 + R() * 0.12, 0.4 + R() * 0.16, 0.68 + R() * 0.16, 1]; return f.map((k) => [hx + dx * t * k, hy + dy * t * k]); };
    const Y = an.map(ray), P = [], Q = [], C = [], S = []; Y.forEach((a, i) => { const b = Y[(i + 1) % Y.length]; for (let j = 0; j < 4; j++) { const v = [a[j], a[j + 1], b[j + 1], b[j]], c = [0, 1].map((n) => (v[0][n] + v[1][n] + v[2][n] + v[3][n]) / 4), s = [R(), R(), R()], uv = [[0, 0], [0, 1], [1, 1], [1, 0]]; for (const n of [0, 1, 2, 0, 2, 3]) { P.push(...v[n], 0); Q.push(...uv[n]); C.push(...c); S.push(...s); } } });
    const g = this.mesh.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 2)); g.setAttribute('aR', new THREE.Float32BufferAttribute(S, 3)); this.u.uHit.value.set(hx, hy);
  }
  word(w, h) { const c = this.cv; c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `400 ${h * 0.6}px Synonym, system-ui, sans-serif`; x.letterSpacing = `${-h * 0.018}px`; x.fillText('Start', w / 2, h * 0.705); this.tx.dispose(); this.tx.needsUpdate = true; }
  reset() { this.fall = -1; this.crack = this.want = 0; this.t = 0; this.b.classList.remove('broken'); this.at = [0.5, 0.5]; this.cut(); }
  render(r, dt) {
    if (this.b.offsetParent === null && this.fall < 0) return; const pr = r.getPixelRatio(), B = this.b.getBoundingClientRect(); if (B.width) this.B = B; const q = this.B; if (!q) return;
    const x = q.left * pr, y = (innerHeight - q.bottom) * pr, w = Math.round(q.width * pr), h = Math.round(q.height * pr), W = innerWidth * pr, H = innerHeight * pr; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.rt.setSize(w, h); this.u.uAsp.value = w / h; this.word(w, h); this.cut(); }
    this.crack += (this.want - this.crack) * (1 - Math.exp(-dt * (this.want ? 16 : 7))); if (this.fall >= 0) { this.fall += dt; if (this.fall > 0.62 && !this.done) { this.done = 1; this.go(1); } if (this.fall > 1.5) { this.done = 0; this.reset(); return; } } else this.t += dt;
    const c = this.t % (HOLD + MOVE), n = Math.floor(this.t / (HOLD + MOVE)) % ERAS.length, a = ERAS[n], b = ERAS[(n + 1) % ERAS.length], s = c > HOLD ? (still() ? 1 : ease((c - HOLD) / MOVE)) : 0, bar = 0.05, sp = s * (1 + bar) - bar;
    const oT = r.getRenderTarget(), ac = r.autoClear, F = this.f, U = F.uniforms, g0 = U.uG.value.clone(), fd = U.uFade.value, name = F.name, rt = this.rt; r.autoClear = false; U.uFade.value = 0;
    // the next floor comes up from below as we fall past the slab between them
    const draw = (E, lo, hi) => { const y0 = Math.max(0, Math.round(lo * h)), y1 = Math.min(h, Math.round(hi * h)); if (y1 <= y0) return; U.uG.value.set(...E[1]); F.set(E[0]); rt.viewport.set(-x, -y, W, H); rt.scissor.set(0, y0, w, y1 - y0); rt.scissorTest = true; r.setRenderTarget(rt); F.q.render(r); };
    if (this.fall < 0) { rt.viewport.set(0, 0, w, h); rt.scissorTest = false; r.setRenderTarget(rt); r.setClearColor(0x120c09, 1); r.clear(); draw(a, s ? sp + bar : 0, 1); if (s) draw(b, 0, sp); this.u.uS.value = s ? sp + bar / 2 : -1; this.u.uD.value.set(a[2], b[2]); }
    F.set(name); U.uG.value.copy(g0); U.uFade.value = fd; r.setRenderTarget(null);
    const k = this.u; k.uR.value.set(x / W, y / H, w / W, h / H); k.uC.value = this.crack; k.uF.value = this.fall; k.uPx.value = Math.max(1, pr); k.uM.value.x += (this.tilt[0] - k.uM.value.x) * (1 - Math.exp(-dt * 6)); r.render(this.sc, this.cam); r.setRenderTarget(oT); r.autoClear = ac;
  }
}
