// The skyline: a dozen tower designs built in metres, one facade shader, haze that takes the colour of the sky behind it
import * as THREE from 'three';
const GL = 0, STONE = 1, RIB = 2, PLAIN = 3, BEACON = 4, METAL = 5;
let LO = false; // far away: no rooftop detail
class Bld {
  constructor() { this.p = []; this.n = []; this.f = []; }
  // a prism between two outlines (counter-clockwise from above, same point count)
  loft(a, y0, b, y1, s, cap = true) {
    const N = a.length, q = (v, n, f) => { this.p.push(...v); this.n.push(...n); this.f.push(...f); };
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, A = [a[i][0], y0, a[i][1]], B = [a[j][0], y0, a[j][1]], C = [b[j][0], y1, b[j][1]], D = [b[i][0], y1, b[i][1]];
      const tri = (P, Q, R, up, uq, ur, w) => { const u = Q.map((v, k) => v - P[k]), v = R.map((x, k) => x - P[k]); const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-5) return; const m = n.map((x) => x / l); q(P, m, [up, w, s]); q(Q, m, [uq, w, s]); q(R, m, [ur, w, s]); };
      const w0 = Math.hypot(B[0] - A[0], B[2] - A[2]), w1 = Math.hypot(C[0] - D[0], C[2] - D[2]), w = Math.max(w0, w1), o = (w - w0) / 2, o1 = (w - w1) / 2;
      tri(A, C, B, o, w - o1, w - o, w); tri(A, D, C, o, o1, w - o1, w);
    }
    if (cap) for (let i = 1; i < N - 1; i++) for (const k of [0, i + 1, i]) q([b[k][0], y1, b[k][1]], [0, 1, 0], [0, 1, s === METAL ? METAL : PLAIN]);
    return this;
  }
  ex(o, y0, y1, s) { return this.loft(o, y0, o, y1, s); }
  box(x, z, w, d, y0, y1, s) { return this.ex(rect(x, z, w, d), y0, y1, s); }
  // flat roof: parapet, plant room, lift housing, a few units
  roof(x, z, w, d, y, r) {
    if (LO) return this.box(x, z, w * 0.42, d * 0.36, y, y + 4.6, METAL);
    const t = 0.5, h = 1.3; this.box(x, z - d / 2 + t / 2, w, t, y, y + h, PLAIN).box(x, z + d / 2 - t / 2, w, t, y, y + h, PLAIN).box(x - w / 2 + t / 2, z, t, d, y, y + h, PLAIN).box(x + w / 2 - t / 2, z, t, d, y, y + h, PLAIN);
    this.box(x + (r - 0.5) * w * 0.25, z + (0.5 - r) * d * 0.2, w * 0.42, d * 0.36, y, y + 4.6, METAL); this.box(x - w * 0.28, z - d * 0.26, w * 0.14, d * 0.18, y, y + 2.6, PLAIN); this.box(x + w * 0.3, z + d * 0.28, w * 0.16, d * 0.12, y, y + 1.9, METAL); return this;
  }
  spire(x, z, y0, y1, r) { this.loft(ngon(x, z, r, 6), y0, ngon(x, z, r * 0.18, 6), y1, METAL); return this.box(x, z, 0.9, 0.9, y1, y1 + 1.1, BEACON); }
  tank(x, z, y) { if (LO) return this; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.box(x + a * 1.1, z + b * 1.1, 0.25, 0.25, y, y + 3, PLAIN); this.loft(ngon(x, z, 1.9, 10), y + 3, ngon(x, z, 1.8, 10), y + 6.6, PLAIN); return this.loft(ngon(x, z, 2.1, 10), y + 6.6, ngon(x, z, 0.1, 10), y + 8, PLAIN); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(this.f, 3)); return g; }
}
const rect = (x, z, w, d) => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
const cham = (x, z, w, d, c) => { const a = w / 2, b = d / 2; return [[x - a + c, z - b], [x + a - c, z - b], [x + a, z - b + c], [x + a, z + b - c], [x + a - c, z + b], [x - a + c, z + b], [x - a, z + b - c], [x - a, z - b + c]]; };
const ngon = (x, z, r, n, o = 0) => { if (LO && n > 12) n = 12; return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + o; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; }); };
// [design, height, kind] kind: t = tower, m = mid-rise that fills a lot
const DESIGNS = [
  [() => { const b = new Bld(); b.box(0, 0, 32, 30, 0, 14, GL); b.ex(cham(0, 0, 27, 25, 2.2), 14, 168, GL); b.ex(cham(0, 0, 25.6, 23.6, 2.2), 168, 176, METAL); return b.box(4, 1, 9, 8, 176, 180, PLAIN); }, 180, 't'],
  [() => { const b = new Bld(); b.box(0, 0, 32, 32, 0, 30, STONE).box(0, 0, 27, 27, 30, 62, STONE).box(0, 0, 22, 25, 62, 88, STONE).box(0, 0, 19, 19, 88, 158, STONE).box(0, 0, 15, 15, 158, 172, STONE).box(0, 0, 11, 11, 172, 181, STONE); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(x * 11.6, z * 11.6, 3.4, 3.4, 62, 67, STONE); b.loft(rect(0, 0, 8, 8), 181, rect(0, 0, 4, 4), 191, METAL); return b.spire(0, 0, 191, 222, 1.3); }, 200, 't'],
  [() => { const b = new Bld(), s = 27; b.box(0, 0, 30, 30, 0, 18, METAL); const A = [], B = [], h = s / 2; const P = [[-h, -h], [0, -h], [h, -h], [h, 0], [h, h], [0, h], [-h, h], [-h, 0]], Q = [[-h / 2, -h / 2], [0, -h], [h / 2, -h / 2], [h, 0], [h / 2, h / 2], [0, h], [-h / 2, h / 2], [-h, 0]]; for (let i = 0; i < 8; i++) { A.push(P[i]); B.push(Q[i]); } b.loft(A, 18, B, 208, GL); b.loft(B.map(([x, z]) => [x * 0.92, z * 0.92]), 208, B.map(([x, z]) => [x * 0.92, z * 0.92]), 213, METAL); return b.spire(0, 0, 213, 252, 1.5); }, 213, 't'],
  [() => { const b = new Bld(); b.box(0, 0, 32, 30, 0, 10, GL); b.ex(ngon(0, 0, 13.5, 28), 10, 138, RIB); b.ex(ngon(0, 0, 11, 28), 138, 145, RIB); b.ex(ngon(0, 0, 5, 12), 145, 150, METAL); return b; }, 145, 't'],
  [() => { const b = new Bld(); b.box(0, 0, 32, 32, 0, 12, STONE); b.box(-6, -4, 13, 22, 12, 172, GL); b.box(7, 4, 13, 22, 12, 146, GL); b.box(0.5, 0, 3, 14, 12, 178, METAL); b.box(-6, -4, 8, 12, 172, 176, METAL); return b.roof(7, 4, 13, 22, 146, 0.6); }, 172, 't'],
  [() => { const b = new Bld(); b.box(0, 0, 30, 26, 0, 16, GL); b.box(0, 0, 26, 22, 16, 150, RIB); const a = rect(0, 0, 26, 22); b.loft(a, 150, rect(-0, -10.4, 26, 1.2), 172, METAL); return b; }, 160, 't'],
  [() => { const b = new Bld(), w = 9.6; const H = [118, 176, 142, 196, 226, 164, 132, 188, 108]; for (let i = 0; i < 9; i++) b.box((i % 3 - 1) * w, (Math.floor(i / 3) - 1) * w, w, w, 0, H[i], GL); for (const i of [1, 3, 7]) b.box((i % 3 - 1) * w, (Math.floor(i / 3) - 1) * w, 5, 5, H[i], H[i] + 3, METAL); b.spire(-2, 0, 226, 256, 0.8); return b.spire(2, 0, 226, 250, 0.8); }, 226, 't'],
  [() => { const b = new Bld(); b.box(0, 0, 30, 30, 0, 24, STONE).box(0, 0, 24, 24, 24, 74, STONE).ex(cham(0, 0, 19, 19, 2), 74, 142, STONE); let y = 142, w = 19; for (let i = 0; i < 6; i++) { const w2 = w * (0.93 - i * 0.055), h = 5.6 - i * 0.35; b.loft(cham(0, 0, w, w, w * 0.12), y, cham(0, 0, w2, w2, w2 * 0.16), y + h, METAL); w = w2 * 0.97; y += h; } return b.spire(0, 0, y, y + 34, 1.4); }, 176, 't'],
  [() => { const b = new Bld(); b.box(0, 0, 26, 24, 0, 12, STONE); b.box(0, 0, 15, 15, 12, 236, GL); for (const y of [80, 150, 212]) b.box(0, 0, 14.2, 14.2, y, y + 5, PLAIN); return b.box(0, 0, 11, 11, 236, 241, METAL); }, 236, 't'],
  [() => { const b = new Bld(); b.box(0, 0, 33, 33, 0, 9, STONE); b.box(-3, 0, 20, 30, 9, 104, RIB); b.box(10, 0, 6, 12, 9, 112, PLAIN); return b.roof(-3, 0, 20, 30, 104, 0.3); }, 104, 't'],
  [() => { const b = new Bld(); b.box(0, 0, 33, 33, 0, 34, STONE).box(1, -1, 27, 27, 34, 48, STONE).box(2, -2, 20, 20, 48, 62, STONE); b.roof(2, -2, 20, 20, 62, 0.4); b.tank(-9, 9, 48); return b.tank(10, 14, 34); }, 62, 'm'],
  [() => { const b = new Bld(); const H = [30, 42, 25, 36]; [[-8.4, -8.4], [8.4, -8.4], [8.4, 8.4], [-8.4, 8.4]].forEach(([x, z], i) => { b.box(x, z, 16.4, 16.4, 0, H[i], i === 2 ? RIB : STONE); b.roof(x, z, 16.4, 16.4, H[i], i * 0.3); }); b.tank(-4, -13, 30); return b.tank(4, -4, 42); }, 42, 'm'],
  [() => { const b = new Bld(); b.box(0, 0, 33, 33, 0, 20, GL); b.box(-5, 0, 20, 31, 20, 58, GL); b.roof(-5, 0, 20, 31, 58, 0.7); b.box(11, 6, 8, 8, 20, 24, METAL); return b.box(11, -8, 6, 9, 20, 22.4, METAL); }, 58, 'm'],
  [() => { const b = new Bld(); b.box(-9, 0, 15, 33, 0, 52, STONE).roof(-9, 0, 15, 33, 52, 0.2).tank(-9, -11, 52); b.box(8, -8, 17, 16, 0, 28, STONE).roof(8, -8, 17, 16, 28, 0.6); b.box(8, 9, 17, 15, 0, 38, RIB); return b.roof(8, 9, 17, 15, 38, 0.8); }, 52, 'm'],
];
export function buildCity(G, NOISE, SKY, EXT) {
  let seed = 4711; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const lots = DESIGNS.map(() => []), T = [], M = []; DESIGNS.forEach((d, i) => (d[2] === 't' ? T : M).push(i)); let last = -1;
  for (let ix = -19; ix <= 19; ix++) for (let iz = -19; iz <= 19; iz++) {
    const x = ix * 46 + 8, z = iz * 46 - 16, r = Math.hypot(x, z); if (r < 34 || r > 880 || (Math.abs(x) < 44 && z > 0 && z < 44)) continue;
    // two clusters of towers, low blocks between them, so the skyline rises and falls
    const cl = Math.max(Math.exp(-(((x + 210) / 150) ** 2) - ((z - 330) / 150) ** 2), 0.85 * Math.exp(-(((x - 190) / 170) ** 2) - ((z - 210) / 130) ** 2), 0.8 * Math.exp(-((r / 170) ** 2)), 0.7 * Math.exp(-(((x + 60) / 260) ** 2) - ((z + 260) / 160) ** 2));
    const front = z > 0 && z < 130 && Math.abs(x) < 90, tower = R() < 0.1 + cl * 0.72; let i; do i = tower ? T[Math.floor(R() * T.length)] : M[Math.floor(R() * M.length)]; while (tower && i === last); last = i;
    let sy = tower ? 0.55 + cl * 0.42 + R() * 0.2 : 0.7 + R() * 0.75; if (front) sy *= 0.7; lots[i].push([x, z, sy, Math.floor(R() * 4), R(), r]);
  }
  const m = new THREE.ShaderMaterial({ uniforms: G, vertexShader: `attribute vec3 aF;attribute float aId;varying vec3 wp,n;varying float id,hy;varying vec3 F;void main(){vec4 q=instanceMatrix*vec4(position,1.);vec4 p=modelMatrix*q;wp=p.xyz;hy=q.y;n=normalize(mat3(instanceMatrix)*(normal/vec3(1.,dot(instanceMatrix[1],instanceMatrix[1]),1.)));id=aId;F=aF;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `${NOISE}${SKY}uniform vec3 uFogC;uniform float uRain;varying vec3 wp,n,F;varying float id,hy;
    // exact average of a repeating stripe [a,b] over one pixel, so distant facades never shimmer
    float I(float t,float a,float b){return floor(t)*(b-a)+clamp(fract(t)-a,0.,b-a);}
    float bx(float x,float a,float b,float w){w=max(w,.0015);return clamp((I(x+w*.5,a,b)-I(x-w*.5,a,b))/w,0.,1.);}
    vec3 env(vec3 d){float a=atan(d.x,d.z);float hz=.04+.16*vn(vec2(a*9.,3.))+.09*vn(vec2(a*31.,7.));vec3 s=skyCol(normalize(vec3(d.x,abs(d.y)+.02,d.z)),false);return mix(uFogC*.42+s*.1,s,smoothstep(hz-.03,hz+.03,d.y));}
    void main(){vec3 N=normalize(n);int S=int(F.z+.5);float b=smoothstep(.15,.8,uNight),day=1.-smoothstep(0.,.45,uNight);vec3 V=normalize(wp-cameraPosition);float d=length(wp-cameraPosition);
    float id2=fract(id*17.3),id3=fract(id*53.9);float sun=max(dot(N,uSun),0.)*day;vec3 amb=skyCol(normalize(vec3(N.x*.5,.55,N.z*.5)),false);float occ=mix(.42,1.,smoothstep(0.,70.,hy));vec3 lum=vec3(2.5,1.3,.62)*sun*smoothstep(10.,80.,hy)+amb*1.05*occ+.01;vec3 c;
    if(S==4){c=vec3(1.,.07,.03)*(.25+3.*smoothstep(.55,.95,sin(uTime*2.1+id*40.)))*(.4+b);}
    else if(S==3){vec3 g=mix(vec3(.15,.14,.135),vec3(.24,.21,.18),id2);if(N.y>.5)g*=.55+.35*fbm(wp.xz*.35)+.12*bx(wp.x/5.,0.,.04,fwidth(wp.x/5.));c=g*lum;}
    else if(S==5){float w=fwidth(hy/1.1);float l=bx(hy/1.1,.0,.34,w);vec3 rf=reflect(V,N);c=mix(vec3(.21,.19,.18),vec3(.30,.27,.23),id3)*lum*(1.-.55*l)+env(rf)*.16;c+=b*vec3(1.,.72,.42)*.10*id2;}
    else{
      float mod=S==0?1.55:S==1?2.9+id2*.7:3.1,fl=S==0?3.9:S==1?3.55:3.7;float cnt=max(floor(F.y/mod+.5),1.);vec2 u=vec2(F.x/F.y*cnt,hy/fl);vec2 fw=max(fwidth(u),vec2(1e-4));vec2 i=floor(u),f=fract(u);float far=smoothstep(.3,1.1,max(fw.x,fw.y));
      float gx,gy;vec3 wall;float rel=0.;
      if(S==0){gx=1.-bx(u.x,0.,.075,fw.x);gy=bx(u.y,.27,.975,fw.y);wall=mix(vec3(.055,.065,.075),mix(vec3(.10,.085,.07),vec3(.05,.085,.095),step(.6,id3)),step(.35,id3));if(id2>.45){float k=id2>.75?2.:4.;float fin=bx(u.x/k,0.,.18/k*1.2,fw.x/k);gx*=1.-fin;wall=mix(wall,vec3(.30,.28,.26),fin);}}
      else if(S==1){float bay=3.;float pier=bx(u.x/bay+.5,0.,.17,fw.x/bay);gx=bx(u.x,.24,.76,fw.x)*(1.-pier);gy=bx(u.y,.24,.80,fw.y);wall=mix(mix(vec3(.40,.32,.24),vec3(.34,.30,.26),step(.4,id3)),vec3(.27,.13,.085),step(.72,id3));wall*=.86+.22*vn(vec2(F.x*.7,hy*.5))+.10*bx(u.y,.86,.96,fw.y);wall*=1.-.30*bx(u.x,.24,.76,fw.x)*(1.-gy)*(1.-pier);wall*=.94+.1*pier;float belt=bx(u.y/9.,0.,.05,fw.y/9.);wall*=1.+.3*belt;gy*=1.-belt;}
      else{gx=1.-bx(u.x,0.,.05,fw.x);gy=bx(u.y,.40,.90,fw.y);wall=mix(vec3(.36,.32,.28),vec3(.22,.20,.19),step(.5,id3))*(.88+.2*vn(vec2(F.x*.4,hy*.8)));wall*=1.-.35*bx(u.y,.32,.40,fw.y);}
      float g=gx*gy;
      // window recess: shadow under the lintel and down one jamb
      float rec=(S==0?.12:.55)*(1.-far)*(smoothstep(S==1?.62:.74,S==1?.80:.92,f.y)+.5*smoothstep(.36,.24,f.x)*step(.5,float(S)));
      vec3 pn=N;float jt=1.-far*.7;pn.xz+=(vec2(h21(i+id*31.),h21(i.yx+id*17.))-.5)*.035*jt;pn.y+=(h21(i*1.3+id)-.5)*.03*jt;vec3 rf=reflect(V,normalize(pn));float fr=.10+.80*pow(1.-abs(dot(V,N)),4.);
      vec3 tint=S==0?mix(vec3(.72,.86,.95),vec3(1.,.86,.70),step(.62,id2)):vec3(.9);vec3 gl=env(rf)*tint*(S==0?fr+.20:fr*.8+.10)*(1.-rec*.6);gl+=vec3(1.,.62,.3)*pow(max(dot(rf,uSun),0.),220.)*3.*day;
      // whole floors stay lit in offices; stone buildings light room by room
      float grp=S==1?1.:4.;float fr1=h21(vec2(i.y,id*77.)),rm=h21(vec2(floor(i.x/grp)+floor(dot(N.xz,vec2(3.,7.)))*13.,i.y)+id*31.);float dens=mix(.07,S==1?.30:.36,b)*(.6+.8*id2);float on=step(1.-dens,rm*.62+fr1*.38+.06);on=mix(on,dens*.8,smoothstep(.5,1.6,max(fw.x/grp,fw.y)));
      vec3 lc=mix(vec3(1.,.66,.34),vec3(.86,.90,1.),S==1?step(.9,rm):step(.62,fr1));
      // a shallow room behind the glass when it is close enough to see
      float room=.62;if(d<260.){vec3 tg=normalize(vec3(-N.z,0.,N.x)+1e-5);vec3 rv=vec3(dot(V,tg)/mod,V.y/fl,max(-dot(V,N),.05)/5.);vec3 o=vec3(fract(u.x/grp)*grp,f.y,0.);float ty=rv.y>0.?(1.-o.y)/rv.y:-o.y/rv.y,tz=1./rv.z,tt=min(ty,tz);vec3 h=o+rv*tt;float ceil_=step(ty,tz)*step(0.,rv.y);room=mix(.62,ceil_>0.?1.1+.9*step(.42,fract(h.z*2.5))*step(.3,fract(h.x*.5)):ty<tz?.28:.5+.25*h21(floor(vec2(h.x*1.3,i.y))+id),smoothstep(260.,120.,d)*(1.-far));}
      c=wall*lum;c=mix(c,gl+wall*lum*.04,g);c+=g*on*lc*room*mix(.34,1.05,b)*(.6+.6*h21(i.yx*1.7+id));}
    float el=max(wp.y,0.);vec3 fogC=mix(uFogC,skyCol(normalize(vec3(V.x,.0,V.z)),false),.9*smoothstep(120.,520.,d));float fg=1.-exp(-d*.0006*(1.+uRain*1.8)-pow(d/680.,3.));fg=max(fg,.42*exp(-el*.020)*smoothstep(70.,380.,d));c=mix(c,fogC,clamp(fg,0.,1.));c+=uFlash*.12*max(N.z*.5+.5,.2);gl_FragColor=vec4(c,1.);}` });
  const grp = new THREE.Group(), o = new THREE.Object3D(); for (const far of [false, true]) DESIGNS.forEach(([make], i) => { const L = lots[i].filter((l) => l[5] > 300 === far).sort((a, b) => a[5] - b[5]); if (!L.length) return; LO = far; const g = make().geo(); g.setAttribute('aId', new THREE.InstancedBufferAttribute(new Float32Array(L.map((l) => l[4])), 1)); const im = new THREE.InstancedMesh(g, m, L.length); L.forEach((l, k) => { o.position.set(l[0], 0, l[1]); o.rotation.y = l[3] * Math.PI / 2; o.scale.set(1, l[2], 1); o.updateMatrix(); im.setMatrixAt(k, o.matrix); }); im.frustumCulled = false; im.layers.enable(EXT); grp.add(im); });
  return grp;
}
