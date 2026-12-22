// Sky, city, tower shell, glass, and level geometry constants
import * as THREE from 'three';
import { tex } from './assets.js';
export const BAY = 4.4, NB = 7, W = BAY * NB, ST = 4.2, NS = 3, PITCH = 30, FLOORS = 8, PIL = 1.0, SILL = 0.45, HEAD = 3.55, EXT = 1; // EXT = layer mirrored in the glass
export const baseY = (k) => 20 + (FLOORS - 1 - k) * PITCH, ROOF = baseY(0) + NS * ST + 1.2;
export const bayX = (i) => (i - (NB - 1) / 2) * BAY;
const V = (...a) => new THREE.Vector3(...a);
export const G = { uTime: { value: 0 }, uNight: { value: 0 }, uRain: { value: 0 }, uFlash: { value: 0 }, uRainT: { value: 0 }, uSun: { value: V(-0.5, 0.2, 0.84).normalize() }, uFogC: { value: new THREE.Color(0.5, 0.3, 0.25) }, uPale: { value: 0 }, uHill: { value: 0 }, uCut: { value: -99 }, uWall: { value: 0 }, uSwell: { value: 0 } };

const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const SKY = `uniform float uNight,uTime,uFlash,uPale,uHill;uniform vec3 uSun;
vec3 skyCol(vec3 d,bool detail){float y=max(d.y,0.);float s=max(dot(d,uSun),0.);
 vec3 dayT=vec3(.10,.17,.36),dayH=vec3(.98,.46,.20),dusT=vec3(.035,.05,.15),dusH=vec3(.40,.17,.24),niT=vec3(.006,.010,.026),niH=vec3(.035,.045,.085);
 float a=smoothstep(0.,.45,uNight),b=smoothstep(.4,.9,uNight);
 vec3 T=mix(mix(dayT,dusT,a),niT,b),H=mix(mix(dayH,dusH,a),niH,b);
 vec3 c=mix(H,T,pow(clamp(y*1.7,0.,1.),.55));
 c+=vec3(1.,.42,.13)*pow(s,6.)*.7*(1.-a)*(1.-b);c+=vec3(1.,.7,.4)*pow(s,90.)*2.*(1.-a);c+=vec3(9.,5.6,2.8)*smoothstep(.9992,.9996,s)*(1.-a);
 if(detail&&d.y>.0){vec2 p=d.xz/(d.y+.16);float f=fbm(p*1.1+uTime*.006);float cl=smoothstep(.42,.80,f);float ed=smoothstep(.42,.55,f)-smoothstep(.55,.8,f);
  vec3 lit=mix(mix(vec3(1.15,.50,.27),vec3(.42,.17,.25),a),vec3(.045,.05,.075),b),sh=mix(mix(vec3(.24,.16,.24),vec3(.08,.06,.13),a),vec3(.014,.017,.03),b);
  c=mix(c,mix(sh,lit,ed+.25+.5*pow(s,3.)*(1.-b)),cl*.85*smoothstep(0.,.18,d.y));
  float st=step(.9975,h21(floor(d.xz/(d.y+.3)*180.)));c+=st*b*.5*(1.-cl);
  vec3 m=normalize(vec3(.42,.5,.75));float mm=dot(d,m);c+=b*(vec3(.85,.9,1.)*2.2*smoothstep(.99935,.9995,mm)+vec3(.12,.15,.22)*pow(max(mm,0.),220.))*(1.-cl*.7);}
 if(uPale>0.){vec3 p=mix(vec3(1.05,.98,.86),vec3(.62,.62,.62),smoothstep(0.,.9,y))*(1.-.25*uHill);p=mix(p,vec3(1.45),step(uHill,.01));if(uHill>0.&&detail){float a=atan(d.x,d.z);for(int i=0;i<4;i++){float k=float(i);float hh=.30-.075*k+(fbm(vec2(a*(2.2+k*1.3)+k*9.,k))-.5)*(.36-.05*k);p=mix(p,mix(vec3(.62,.60,.56),vec3(.10,.10,.12),k/3.)*(1.+1.6*smoothstep(hh,hh-.22,d.y)),smoothstep(hh+.006,hh-.004,d.y));}vec3 m=normalize(vec3(-.42,.52,.74));p=mix(p,vec3(2.2,.22,.12),smoothstep(.9935,.9942,dot(d,m)));}c=mix(c,p,uPale);}
 c+=uFlash*vec3(.55,.62,.9)*(.4+y);return c;}`;
export function makeSky(scene) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: G, vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`, fragmentShader: `${NOISE}${SKY}varying vec3 d;void main(){gl_FragColor=vec4(skyCol(normalize(d),true),1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 24), m); s.frustumCulled = false; s.renderOrder = -10; s.layers.enable(EXT); scene.add(s); return s;
}
export function makeCity(scene) {
  let seed = 11; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); const L = [];
  for (let ix = -15; ix <= 15; ix++) for (let iz = -15; iz <= 15; iz++) {
    const x = ix * 46 + 8, z = iz * 46 - 16, r = Math.hypot(x, z); if (Math.abs(ix) < 1 && iz > -1 && iz < 1 || r < 34 || r > 700) continue; if (Math.abs(x) < 44 && z > 0 && z < 44) continue;
    const n = R() < 0.45 ? 2 : 1; for (let k = 0; k < n; k++) { const core = Math.exp(-r / 330), h = 16 + R() * 60 + (R() < 0.28 ? 130 * R() * core + 30 : 0) + core * 45, w = n === 2 ? 14 : 18 + R() * 14, d = 16 + R() * 14; L.push([x + (n === 2 ? (k ? 9 : -9) : 0), z, w, h * (z > 0 && z < 130 && Math.abs(x) < 90 ? 0.75 : 1), d]); if (R() < 0.4) L.push([x + (n === 2 ? (k ? 9 : -9) : 0), z, w * 0.6, h * 1.18, d * 0.6]); }
  }
  const m = new THREE.ShaderMaterial({ uniforms: G, vertexShader: `varying vec3 wp,n;varying float id;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);wp=p.xyz;n=normal;id=fract(sin(dot(instanceMatrix[3].xz,vec2(1.31,7.7)))*437.5);gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `${NOISE}${SKY}uniform vec3 uFogC;varying vec3 wp,n;varying float id;void main(){vec3 N=normalize(n);float b=smoothstep(.15,.8,uNight);
    vec3 base=mix(vec3(.13,.12,.125),mix(vec3(.23,.17,.13),vec3(.10,.13,.17),step(.5,id)),step(.3,id));float sun=max(dot(N,uSun),0.)*(1.-smoothstep(0.,.45,uNight));
    vec3 c=base*(vec3(2.4,1.25,.62)*sun+skyCol(vec3(N.x*.4,.6,N.z*.4),false)*1.1+.012);
    if(abs(N.y)<.5){vec2 u=vec2(abs(N.x)>.5?wp.z:wp.x,wp.y)/vec2(2.2+id*1.4,3.4);vec2 f=fract(u),i=floor(u);vec2 fw2=fwidth(u);float far=smoothstep(.22,.75,max(fw2.x,fw2.y));float dist=length(wp-cameraPosition);float aa=clamp(1.-dist/420.,0.,1.);
      float w=step(.14,f.x)*step(f.x,.86)*step(.22,f.y)*step(f.y,.84);float r=h21(i+id*91.);float on=step(mix(.93,.52+.3*fract(id*7.),b),r);
      vec3 V=normalize(wp-cameraPosition),rf=reflect(V,N);vec3 gl=skyCol(normalize(vec3(rf.x,abs(rf.y)*.6+.05,rf.z)),false)*(.25+.65*pow(max(1.-abs(dot(V,N)),0.),3.));
      w=mix(w,.44,far);c=mix(c,gl+c*.2,w*.8);vec3 lc=mix(vec3(1.,.62,.28),vec3(.75,.85,1.),step(.72,h21(i.yx+id)));on=mix(on,.4*b+.06,far);lc=mix(lc,vec3(.9,.68,.45),far);c+=w*on*lc*mix(.35,.85,b)*(.35+.65*h21(i*1.7))*(.5+.5*aa+.3);
      float crown=smoothstep(.0,1.,0.);}
    else c*=.6;
    float d=length(wp-cameraPosition);float fg=1.-exp(-d*.0015*(1.+uRain*1.2));fg=max(fg,.55*exp(-max(wp.y,0.)*.03)*smoothstep(60.,320.,d));c=mix(c,uFogC,clamp(fg,0.,1.));c+=uFlash*.12*max(N.z*.5+.5,.2);gl_FragColor=vec4(c,1.);}`.replace('uniform vec3 uFogC;', 'uniform vec3 uFogC;uniform float uRain;') });
  const im = new THREE.InstancedMesh(g, m, L.length), o = new THREE.Object3D(); L.forEach((b, i) => { o.position.set(b[0], 0, b[1]); o.scale.set(b[2], b[3], b[4]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; im.layers.enable(EXT); scene.add(im); const up = im.clone(); up.scale.y = -1; up.visible = false; scene.add(up);
  const gm = new THREE.ShaderMaterial({ uniforms: G, vertexShader: `varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `${NOISE}${SKY}uniform vec3 uFogC;varying vec3 wp;float car(float along,float lane,float sp,float s){float x=along/13.+uTime*sp+s*17.;float i=floor(x);float f=fract(x)-.5;return step(.35,h21(vec2(i,s)))*exp(-f*f*160.)*exp(-lane*lane*5.);}
    void main(){vec2 q=(wp.xz-vec2(8.-23.,-16.-23.))/46.;vec2 f=(fract(q)-.5)*46.;vec2 i=floor(q);float n=smoothstep(.1,.7,uNight);
    vec2 rd=23.-abs(f);bool onx=rd.x<7.,onz=rd.y<7.;vec3 c=vec3(.055)*(.6+.6*fbm(wp.xz*.4));if(!onx&&!onz)c=vec3(.10,.095,.09)*(.7+.5*fbm(wp.xz*.2));
    c*=skyCol(vec3(0.,1.,0.),false)*3.+.25;vec2 s=sign(f);
    if(onx&&!onz){float l=rd.x;c+=(1.-step(.12,abs(l)))*step(.5,fract(wp.z/6.))*.12;float a=car(wp.z,l-3.,.55*s.x,i.x*2.+s.x);c+=a*(s.x>0.?vec3(1.,.93,.75):vec3(1.,.06,.03))*mix(.5,2.6,n);}
    if(onz&&!onx){float l=rd.y;c+=(1.-step(.12,abs(l)))*step(.5,fract(wp.x/6.))*.12;float a=car(wp.x,l-3.,.5*s.y,i.y*2.+s.y+9.);c+=a*(s.y>0.?vec3(1.,.93,.75):vec3(1.,.06,.03))*mix(.5,2.6,n);}
    vec2 lp=vec2(rd.x-7.6,fract(wp.z/23.)*23.-11.5);vec2 lq=vec2(rd.y-7.6,fract(wp.x/23.)*23.-11.5);c+=vec3(1.,.55,.2)*n*(exp(-dot(lp,lp)*.06)+exp(-dot(lq,lq)*.06))*.42;
    float d=length(wp-cameraPosition);c=mix(c,uFogC,1.-exp(-d*.0019));gl_FragColor=vec4(c,1.);}` });
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(1700, 1700), gm); gr.rotation.x = -Math.PI / 2; gr.layers.enable(EXT); scene.add(gr);
  // the sea, for the wreck
  const sg = new THREE.PlaneGeometry(260, 200, 200, 150); sg.rotateX(-Math.PI / 2); const sm = new THREE.ShaderMaterial({ uniforms: G, side: THREE.DoubleSide, vertexShader: `${NOISE}uniform float uTime,uSwell;varying vec3 wp;varying float hh;float wv(vec2 p){float t=uTime;return sin(p.x*.16+t*1.1)*.55+sin(p.x*.09-p.y*.21+t*1.5)*.7+(vn(p*.22+t*.5)-.5)*1.9+(vn(p*.6-t*.8)-.5)*.7;}void main(){vec4 p=modelMatrix*vec4(position,1.);hh=wv(p.xz)*(1.+uSwell*.6);p.y+=hh;wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `${NOISE}${SKY}uniform vec3 uFogC;varying vec3 wp;varying float hh;void main(){vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));if(N.y<0.)N=-N;N=normalize(N+vec3(fbm(wp.xz*1.3+uTime*.6)-.5,0.,fbm(wp.xz*1.3-uTime*.5+9.)-.5)*.7);vec3 V=normalize(wp-cameraPosition);float F=.04+.8*pow(1.-max(dot(-V,N),0.),4.);vec3 c=mix(vec3(.012,.055,.07),vec3(.05,.20,.20),smoothstep(-.6,1.8,hh));c+=skyCol(reflect(V,N),false)*F*2.2+vec3(.05,.08,.09)*max(N.y*.4+N.z*.5,0.);float fo=smoothstep(.55,.8,fbm(wp.xz*.8+vec2(uTime*.35,0.))+hh*.16);c=mix(c,vec3(.55,.62,.62),fo*.75);c+=uFlash*.2;c=mix(c,uFogC*1.2,1.-exp(-length(wp-cameraPosition)*.007));gl_FragColor=vec4(c,1.);}` });
  const sea = new THREE.Mesh(sg, sm); sea.frustumCulled = false; sea.visible = false; sea.layers.enable(EXT); scene.add(sea); return { city: im, up, ground: gr, sea };
}
// plain curtain wall for the parts of the tower between playable floors
export function makeTower(scene) {
  const m = new THREE.ShaderMaterial({ uniforms: { ...G, uHole: { value: new THREE.Vector2(0, 0) }, uLit: { value: 0 } }, vertexShader: `varying vec3 wp,n;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `${NOISE}${SKY}uniform vec2 uHole;uniform float uCut,uWall,uLit;varying vec3 wp,n;void main(){if(wp.y<uCut)discard;vec3 N=normalize(n);if(N.z>.5&&wp.y>uHole.x&&wp.y<uHole.y&&abs(wp.x)<${(W / 2 + 0.01).toFixed(3)})discard;
    float xx=abs(N.x)>.5?wp.z:wp.x;vec2 u=vec2(xx/2.2+.5,wp.y/4.2);vec2 f=fract(u),i=floor(u);float fw=clamp(length(fwidth(u))*1.2,0.,.5);
    float mu=smoothstep(.035+fw,.03,min(f.x,1.-f.x)),sp=smoothstep(.13+fw,.12,f.y);float fr=max(mu,sp);
    vec3 V=normalize(wp-cameraPosition);vec3 NN=normalize(N+vec3(h21(i)-.5,h21(i+3.)-.5,0.)*.025);vec3 r=reflect(V,NN);float F=.10+.75*pow(max(1.-abs(dot(V,N)),0.),4.);
    float bk=floor(r.x*16.+wp.y*.02),hs=h21(vec2(bk,3.));float sk=smoothstep(.0,.012,r.y+.04-.30*hs*hs*step(.25,h21(vec2(bk,7.))));vec3 g=mix(vec3(.03,.028,.03),skyCol(normalize(vec3(r.x,abs(r.y),r.z)),false),sk)*F*1.6+vec3(.004,.006,.009);
    float on=step(.80-.12*uNight,h21(i*1.3+4.));vec3 wc=mix(vec3(1.,.72,.42),vec3(.8,.9,1.),step(.6,h21(i+9.)));float bl=smoothstep(1.,.55,f.y+.35*h21(i+2.));float bd=smoothstep(.25,.5,abs(fract(wp.y*9.)-.5)*2.)*step(h21(i+5.)*1.1,f.y)*.75;float dt=.55+.45*vn(wp.xy*vec2(1.7,1.1)+i*3.);g+=on*wc*(.05+.12*h21(i+1.))*bl*(1.-bd)*dt*(.6+.5*uNight);
    vec3 c=vec3(.055,.057,.062)*(skyCol(vec3(0.,.7,.5),false)*2.+vec3(1.8,.9,.45)*max(dot(N,uSun),0.)*(1.-smoothstep(0.,.45,uNight))+.02);if(uLit>0.&&N.z>.5&&wp.y<uLit-h21(i+17.)*4.&&wp.y>8.4){float bn=floor(clamp((wp.y-5.)/30.,0.,7.));float hh=h21(i*1.7+2.);vec3 k=bn<.5?vec3(1.,.80,.55):bn<1.5?vec3(1.,.55,.26):bn<2.5?vec3(.45,.85,.62):bn<3.5?vec3(1.,.70,.32):bn<4.5?vec3(.86,.88,.80):bn<5.5?vec3(.35,.85,.90):bn<6.5?vec3(1.,.32,.62):vec3(.85,.93,1.);
     vec2 q=vec2((f.x-.5)*2.2-(hh-.5)*.7-.10*sin(uTime*(.5+hh)+hh*40.),f.y*4.2-.42);float ht=1.70+.18*(h21(i+31.)-.5);float px=clamp(fw*1.8,.012,.5);float ax=abs(q.x);
     float hd=smoothstep(.115+px,.10,length((q-vec2(0.,ht-.13))*vec2(1.12,.88)));float ty=(q.y-.80)/(ht-1.10);float tw=mix(.165,.245,clamp(ty,0.,1.))-.09*smoothstep(.86,1.08,ty);float to=smoothstep(tw+px,tw-.005,ax)*step(0.,ty)*step(ty,1.06);float nk=step(ax,.055)*step(ht-.34,q.y)*step(q.y,ht-.18);float ar=smoothstep(.045+px,.035,abs(ax-mix(.285,.235,clamp(ty,0.,1.))))*step(.70,q.y)*step(ty,.93);float lg=smoothstep(.075+px,.065,abs(ax-.088-.02*step(.5,hh)))*step(q.y,.84)*step(0.,q.y);
     float hat=step(.72,h21(i+53.))*max(step(ax,.20)*step(abs(q.y-ht+.055),.018),step(ax,.105)*step(ht-.06,q.y)*step(q.y,ht+.07));float fg=max(max(max(hd,to),max(nk,ar)),max(lg,hat))*(1.-smoothstep(.18,.45,fw));
     vec3 rm=k*(.62+.5*smoothstep(1.,.2,f.y))*(.75+.4*hh);g=mix(rm,rm*.02,max(fg,.22*smoothstep(.18,.45,fw)))+g*.25;}c=mix(g,c,fr);if(uWall>.5){vec2 q=vec2(xx,wp.y);float gr=fbm(q*.9);vec3 w;float lt=.35+.9*(1.-smoothstep(0.,.8,uNight));
     if(uWall<1.5){vec2 bq=q/vec2(.46,.16);bq.x+=.5*mod(floor(bq.y),2.);vec2 bf=fract(bq);float m=step(.06,bf.x)*step(.13,bf.y);w=mix(vec3(.20,.185,.17),mix(vec3(.30,.13,.09),vec3(.22,.10,.075),h21(floor(bq))),m)*(.7+.6*gr)*lt*1.3;}
     else if(uWall<2.5){vec2 bq=q/vec2(1.5,.7);bq.x+=.5*mod(floor(bq.y),2.);vec2 bf=fract(bq);float m=step(.025,bf.x)*step(.05,bf.y);w=vec3(.62,.56,.47)*(.72+.3*gr+.12*h21(floor(bq)))*mix(.35,1.,m)*lt*1.5;}
     else if(uWall<3.5){float pr=q.y/.36;float pf=fract(pr);w=vec3(.24,.16,.10)*(.45+.6*fbm(vec2(q.x*.5+floor(pr)*7.,q.y*6.)))*smoothstep(0.,.14,pf)*lt*2.1;w*=1.-.6*smoothstep(.045,.02,length(vec2(fract(q.x/2.2+floor(pr)*.37)*2.2-.2,(pf-.5)*.36)));}
     else if(uWall<4.5){float pl=smoothstep(.16,.13,min(f.x,1.-f.x)*2.2)+smoothstep(.15,.13,f.y);w=mix(vec3(.80,.75,.66)*(.85+.25*gr),vec3(.12,.10,.09)*(.8+.5*gr),clamp(pl,0.,1.));}
     else w=vec3(.72)*(.86+.18*gr)*mix(1.,.4,fr);
     c=w;}c+=uFlash*.1;
    float d=length(wp-cameraPosition);c=mix(c,skyCol(vec3(0.,.02,-1.),false),1.-exp(-d*.0016));gl_FragColor=vec4(c,1.);}` });
  const TW = W + 2.4, t = new THREE.Mesh(new THREE.BoxGeometry(TW, ROOF, TW), m); t.position.set(0, ROOF / 2, -TW / 2 + 0.02); scene.add(t);
  const g = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ map: tex('concrete_c', 8, 1, true), normalMap: tex('concrete_n', 8, 1), roughness: 0.9, color: 0x9a958e });
  const bx = (w, h, d, x, y, z, mt = cm) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  bx(TW + 0.5, 1.1, 0.5, 0, ROOF + 0.5, -0.05); bx(0.5, 1.1, TW, -TW / 2, ROOF + 0.5, -TW / 2); bx(0.5, 1.1, TW, TW / 2, ROOF + 0.5, -TW / 2); bx(9, 5, 7, 5, ROOF + 2.5, -13); bx(5, 3, 4, -8, ROOF + 1.5, -10);
  const dk = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.4, metalness: 0.8 }); for (const x of [-0.6, 0.6]) { bx(0.12, 1.8, 0.12, x, ROOF + 1.6, -1.0, dk); const a = bx(0.12, 0.12, 2.4, x, ROOF + 2.4, 0, dk); } bx(1.4, 0.12, 0.12, 0, ROOF + 2.4, 1.15, dk); bx(0.35, 24, 0.35, 5, ROOF + 15, -13, dk);
  const rl = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 0.3, 0.2) })); rl.position.set(5, ROOF + 27.2, -13); g.add(rl);
  scene.add(g); return { mesh: t, hole: m.uniforms.uHole, lit: m.uniforms.uLit, beacon: rl, crane: V(0, ROOF + 2.35, 1.15) };
}
// ---------- mirrored view used by the glass ----------
export class Mirror {
  constructor(w, h) { this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 0 }); this.cam = new THREE.PerspectiveCamera(); this.cam.layers.set(EXT); this.mat = { value: new THREE.Matrix4() }; this.tex = { value: this.rt.texture }; }
  render(r, scene, cam) {
    const c = this.cam; c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    const p = cam.getWorldPosition(V()), d = V(0, 0, -1).applyQuaternion(cam.quaternion), u = V(0, 1, 0).applyQuaternion(cam.quaternion); p.z *= -1; d.z *= -1; u.z *= -1; c.position.copy(p); c.up.copy(u); c.lookAt(p.clone().add(d)); c.updateMatrixWorld(true);
    this.mat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const o = r.getRenderTarget(), sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(o); r.shadowMap.autoUpdate = sm;
  }
}
export function glassMaterial(mirror, o = {}) {
  return new THREE.ShaderMaterial({ transparent: !o.paper, depthWrite: !!o.paper, side: THREE.DoubleSide, blending: o.paper ? THREE.NoBlending : THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...G, uMir: mirror.tex, uMat: mirror.mat, uCrack: { value: 0 }, uBulge: { value: 0 }, uHit: { value: new THREE.Vector2() }, uTint: { value: new THREE.Color(o.tint ?? 0x0a1216) }, uPaper: { value: o.paper ? 1 : 0 }, uStr: { value: o.str ?? 1 }, uNoise: { value: tex('noise', 1, 1) } },
    vertexShader: `uniform float uBulge;uniform vec2 uHit;varying vec3 wp;varying vec2 vUv;void main(){vUv=uv;vec4 p=modelMatrix*vec4(position,1.);float eg=16.*uv.x*(1.-uv.x)*uv.y*(1.-uv.y);p.z+=uBulge*eg*(.35+.65*exp(-6.*dot(uv-uHit,uv-uHit)));wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `${NOISE}uniform sampler2D uMir,uNoise;uniform mat4 uMat;uniform float uCrack,uTime,uRain,uPaper,uStr,uFlash;uniform vec2 uHit;uniform vec3 uTint;varying vec3 wp;varying vec2 vUv;
    void main(){vec3 V=normalize(cameraPosition-wp);float F=mix(.075,1.,pow(max(1.-abs(V.z),0.),3.2))*uStr;vec2 nn=vec2(0.);float wet=0.;
     nn+=(texture2D(uNoise,wp.xy*.11).rg-.5)*.012;
     if(uRain>0.){for(int k=0;k<2;k++){float s=k==0?7.:13.;vec2 q=wp.xy*vec2(s,s*.32);float c=floor(q.x);q.y+=uTime*(.5+h21(vec2(c,k))*1.3)*(k==0?1.:.6)+h21(vec2(c,3.))*9.;vec2 i=floor(q),f=fract(q)-.5;float r=h21(i+float(k)*7.);f.x+=(r-.5)*.5;float d=length(f*vec2(1.,.55+.5*r));float m=smoothstep(.17,.05,d)*step(.45,r)*uRain;nn+=f*m*.5;wet+=m;float tr=smoothstep(.07,.0,abs(f.x))*step(0.,f.y)*step(.45,r)*uRain;nn.x+=f.x*tr*.25;wet+=tr*.25;}}
     vec2 e=vec2(0.);float ck=0.;if(uCrack>0.){vec2 p=(vUv-uHit)*vec2(3.4,3.1);float r=length(p),a=atan(p.y,p.x);float k=a*2.2+vn(vec2(r*5.,a*3.))*.7;float sp=abs(fract(k)-.5)*r;ck=smoothstep(.022,.004,sp)*smoothstep(1.9,.2,r)*step(.05,r);float rg=abs(fract(r*3.2+vn(vec2(a*4.,2.))*.35)-.5);ck+=smoothstep(.06,.02,rg)*step(h21(vec2(floor(r*3.2),floor(k))),.45)*smoothstep(1.2,.1,r);ck+=smoothstep(.09,.05,r)*.8;ck=min(ck,1.)*uCrack;nn+=vec2(h21(vec2(floor(k),floor(r*3.2)))-.5,h21(vec2(floor(r*3.2),floor(k)))-.5)*.06*uCrack*smoothstep(1.8,.3,r);}
     if(uPaper>.5){float g=texture2D(uNoise,wp.xy*.9).b;float tn=smoothstep(.12,.07,length((vUv-uHit)*vec2(3.4,3.1))+g*.04)*uCrack;vec3 c=vec3(1.,.66,.34)*(.42+.5*(1.-abs(vUv.y-.62)))*(.85+.3*g);if(tn>.5)discard;vec2 lg=vUv*vec2(6.,5.),lf=abs(fract(lg)-.5);float ln=max(step(.475,lf.x),step(.478,lf.y))*step(.02,vUv.x)*step(vUv.x,.98);c=mix(c,vec3(.10,.055,.03),ln);gl_FragColor=vec4(c,1.);return;}
     vec4 m=uMat*vec4(wp,1.);vec2 uv=m.xy/max(m.w,1e-4)+nn;vec3 R=texture2D(uMir,clamp(uv,.002,.998)).rgb;R=min(R,vec3(7.));
     vec3 c=R*F+uTint*.05+wet*R*.35+ck*(R*.5+.10)+uFlash*.03;float a=clamp(F*.55+.07+wet*.15+ck*.55,0.,1.);gl_FragColor=vec4(c,a);}` });
}
export const LEVELSKY = [{ n: 0.0, r: 0, fog: [0.62, 0.34, 0.22] }, { n: 0.4, r: 0, fog: [0.24, 0.12, 0.17] }, { n: 0.5, r: 0, fog: [0.16, 0.09, 0.15] }, { n: 0.72, r: 0, fog: [0.055, 0.045, 0.075] }, { n: 0.12, r: 0, fog: [0.8, 0.62, 0.44] }, { n: 0.95, r: 1, fog: [0.05, 0.075, 0.08] }, { n: 0.8, r: 0.5, fog: [0.75, 0.7, 0.62] }, { n: 0, r: 0, fog: [1.3, 1.3, 1.3] }];
export { NOISE };
