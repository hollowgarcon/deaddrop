// One look per era. Each is a full-screen shader over the same 3D scene; the orange rope survives in all of them.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const COMMON = `uniform sampler2D tDiffuse,tRaw;uniform highp sampler2D tDepth;uniform float uT,uHurt,uLow,uSlow,uExp,uFade,uW,uZap;uniform vec3 uG,uMood;uniform vec2 uRes;varying vec2 v;
#define PX (uRes.y/900.)
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.7)*.08;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 aces(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(b*x,0.,1.);}
vec3 grade(vec3 c){c=aces(max(c,0.)*uExp*uG*1.35);c=pow(c,vec3(1./2.2));return mix(c,c*c*(3.-2.*c),.28);}
vec3 tone(vec2 u){return grade(texture2D(tDiffuse,clamp(u,.001,.999)).rgb);}
float rope(vec2 u){return clamp((1.-texture2D(tRaw,u).a)*1.5,0.,1.);}
float zl(vec2 u){float d=texture2D(tDepth,u).r;return 192./(1600.-d*1599.88);}
float edge(vec2 u,float w){vec2 e=w*PX/uRes;float c=zl(u),a=zl(u+vec2(e.x,0.)),b=zl(u-vec2(e.x,0.)),d=zl(u+vec2(0.,e.y)),f=zl(u-vec2(0.,e.y));float q=(abs(a+b-2.*c)+abs(d+f-2.*c))/c;return smoothstep(.012,.05,q)*smoothstep(60.,30.,c);}
float rim(vec2 d){return smoothstep(.10,.42,dot(d,d));}
vec4 done(vec3 c){c=mix(c,vec3(1.),uW);return vec4(c*(1.-uFade),1.);}
`;
const S = {};
S.film = `void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*(.006+uSlow*.02);vec3 c=vec3(tone(v+o).r,tone(v).g,tone(v-o).b);float l=lum(c);c=mix(vec3(l),c,1.12-uSlow*.4-uLow*.6);
 c=mix(c,c*vec3(1.04,1.,.94),.7);c*=mix(.74,1.,smoothstep(.62,.12,r));
 float lk=smoothstep(.25,.95,v.x*.7+vn(vec2(v.y*2.5,uT*3.))*.55)*uHurt;c+=vec3(1.,.42,.12)*lk*.75;c+=uHurt*.12; // a light leak when you are hit
 c*=1.-uLow*rim(d)*(.75+.2*sin(uT*6.));c+=(h1(v*uRes+fract(uT)*91.)-.5)*.03;gl_FragColor=done(c);}`;
S.vhs = `void main(){float ln=floor(v.y*300.),fr=floor(uT*30.);float bar=fract(uT*.055+.3),tb=smoothstep(.05,.0,abs(v.y-bar));float sh=(vn(vec2(ln*.21,uT*7.))-.5)*.0022+tb*(h1(vec2(ln,fr))-.5)*.022;
 float gl=uHurt+uZap+uLow*.12*step(.82,h1(vec2(fr*.1,3.)));sh+=gl*(h1(vec2(floor(v.y*22.),fr))-.5)*.16;sh+=smoothstep(.035,.0,v.y)*(.03+.03*h1(vec2(ln,fr)));vec2 u=v+vec2(sh,0.);float px=1./uRes.x*PX;
 vec3 a=tone(u);float L=lum(a),Lb=lum(tone(u-vec2(3.*px,0.)));L+=(L-Lb)*.55;vec3 C=vec3(0.);for(int i=0;i<6;i++){vec3 q=tone(u+vec2((float(i)*4.5-15.)*px,0.));C+=q-lum(q);}C/=6.;
 vec3 c=vec3(L)+C*1.75;c=mix(c,a*vec3(1.15,.95,1.),rope(u)*.7);c*=.90+.10*sin(v.y*uRes.y/PX*1.9);c+=(h1(vec2(floor(v.x*uRes.x/PX/3.),ln)+fr*.37)-.5)*(.085+tb*.35+gl*.25);
 c=c*.93+vec3(.028,.018,.05);c+=step(.9965,h1(vec2(floor(v.x*90.),ln)+fr))*(tb*3.+.25);vec2 d=v-.5;c*=mix(.72,1.,smoothstep(.6,.15,dot(d,d)));c=mix(c,vec3(lum(c)),uLow*.7+uSlow*.35);gl_FragColor=done(c);}`;
S.pop = `void main(){vec2 d=v-.5;vec2 j=vec2(0.);if(uZap>0.)j.x=uZap*(h1(vec2(floor(v.y*40.),floor(uT*40.)))-.5)*.12;vec2 u=v+j;vec3 c=tone(u);c=mix(c,tone(u+vec2(2.,0.)*PX/uRes),.5);float l=lum(c);vec3 k=max(mix(vec3(l),c,1.9),0.);float m=max(k.r,max(k.g,k.b));vec3 hue=k/max(m,.04);hue=mix(hue,floor(hue*3.+.5)/3.,.65);hue=mix(hue,vec3(1.,.97,.88),smoothstep(.72,.98,l));hue*=uMood;
 float V=pow(m,.62);vec2 p=v*uRes/PX;p=mat2(.924,.383,-.383,.924)*p/6.2;float q=length(fract(p)-.5);float cov=clamp(1.12-V*1.18,0.,1.);float rr=sqrt(cov)*.78;float dt=smoothstep(rr+.09,rr-.09,q);
 vec3 shade=mix(hue*vec3(.34,.26,.44),vec3(.07,.05,.18),smoothstep(.42,.12,V));vec3 o=mix(hue,shade,dt);float e=max(edge(u,1.6),edge(u,.9));o=mix(o,vec3(.045,.03,.09),e);
 vec3 rc=vec3(1.,.42,.08);o=mix(o,rc,rope(u));float a=atan(d.y,d.x);float ray=step(.5,fract(a*2.865+floor(uT*14.)*.31));float w=(uHurt*1.1+uLow*(.35+.15*sin(uT*7.)))*smoothstep(.05,.34,dot(d,d));o=mix(o,mix(vec3(1.,.86,.1),vec3(.92,.12,.2),ray),step(.32,w+dt*.15*w));
 o=mix(o,vec3(h1(floor(v*uRes/PX/3.)+floor(uT*50.))),uZap*.75);o=mix(o,vec3(lum(o)),uSlow*.4);gl_FragColor=done(o);}`;
S.news = `void main(){float f=floor(uT*18.);vec2 u=v+vec2(sin(f*1.7)*.0009,(h1(vec2(f,1.))-.5)*.0022);u.y+=uHurt*uHurt*.09*sin(uT*50.);vec3 a=tone(u);vec3 hd=texture2D(tDiffuse,u).rgb;float l=lum(a);l=lum(mix(a,vec3(max(a.r,a.g)),.3));l=pow(l,.82);l=mix(l,smoothstep(.02,.86,l),.75);
 float g=(h1(floor(v*uRes/PX/1.6)+f*3.1)-.5)*.20+(vn(v*uRes/PX*.45+f*9.)-.5)*.13;l+=g*(.5+.5*(1.-abs(l*2.-1.)));l*=.93+.07*h1(vec2(f,9.));vec2 d=v-.5;l*=mix(.42,1.,smoothstep(.55,.12,dot(d,d)));vec3 c=vec3(l)*vec3(1.,.975,.92);
 for(int i=0;i<3;i++){float k=float(i),s=floor(uT*(2.+k));float x=h1(vec2(s,k*7.));c+=smoothstep(.0011,.0002,abs(v.x-x+.002*sin(v.y*9.+k)))*(h1(vec2(s,k))-.35)*.55;}
 float ds=vn(v*vec2(38.,24.)+f*17.3);c=mix(c,vec3(.03),smoothstep(.985,.995,ds)*.7);
 float hot=smoothstep(3.2,7.,max(hd.r,hd.g))*step(hd.b*1.5,hd.r);c=mix(c,a*vec3(1.25,.9,.6),hot*.95);c=mix(c,max(a,vec3(.42,.16,.05))*vec3(1.5,.92,.5),rope(u));
 float bn=smoothstep(.62,.9,fb(v*3.+f*.7)*.8+dot(d,d)*1.5)*uHurt;c=mix(c,vec3(1.,.93,.8),clamp(bn*1.8,0.,1.));c*=1.-uLow*rim(d)*(.7+.3*step(.5,fract(uT*2.)));gl_FragColor=done(c);}`;
S.etch = `float hat(vec2 p,float a,float w,float t){float s=sin(a),c=cos(a);float y=p.x*s+p.y*c,x=p.x*c-p.y*s;y+=(vn(vec2(x*.02,y*.05))-.5)*3.5;float q=abs(fract(y/w)-.5)*w;float th=t*w*.52;return smoothstep(th+.65,th-.65,q)*step(.02,t);}
void main(){vec2 p=v*uRes/PX;vec2 d=v-.5;vec2 e=1.3*PX/uRes;vec3 c=(tone(v)*2.+tone(v+e)+tone(v-e))/4.;float l=pow(lum(c),.78);float D=1.-l;vec3 pap=vec3(.945,.895,.79)*(.94+.09*fb(p*.02));vec3 hu=c/max(max(c.r,max(c.g,c.b)),.05);vec3 wash=mix(pap,pap*mix(vec3(1.),hu,.85),.62);wash=mix(wash,pap*1.05,smoothstep(.7,.95,l));wash*=mix(.80,1.,smoothstep(.1,.6,l));
 float k=0.;k=max(k,hat(p,.18,4.6,smoothstep(.16,.92,D)));k=max(k,hat(p,-.75,4.8,smoothstep(.46,1.05,D)));k=max(k,hat(p,1.35,4.4,smoothstep(.70,1.12,D)));k=max(k,edge(v,1.5));vec3 ink=vec3(.105,.075,.085);vec3 o=mix(wash,ink,k*.94);o=mix(o,vec3(.95,.38,.08),rope(v));
 float w=(uHurt+uLow*(.4+.15*sin(uT*6.)))*smoothstep(.04,.36,dot(d,d));float sc=hat(p+floor(uT*12.)*37.,.95,7.,clamp(w*1.25,0.,.95));o=mix(o,vec3(.72,.06,.05),sc*step(.03,w));o=mix(o,o*vec3(.9,.86,.8),uSlow*.6);gl_FragColor=done(o);}`;
S.oil = `vec3 g(vec2 u){vec3 c=min(texture2D(tDiffuse,u).rgb,vec3(9.));return c/(1.+lum(c));}
void main(){vec2 d=v-.5;vec2 p=v*uRes/PX;float n1=vn(p*.035),n2=vn(p*.035+40.);vec2 u=v+(vec2(n1,n2)-.5)*3.6*PX/uRes;float a=(vn(p*.009)-.5)*5.;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));vec2 s=PX/uRes*1.75;float best=1e9;vec3 o=vec3(0.);
 for(int q=0;q<4;q++){vec2 sg=vec2(q<2?1.:-1.,(q==0||q==2)?1.:-1.);vec3 m=vec3(0.),m2=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec3 c=g(u+(R*(vec2(float(i)*1.25,float(j)*.72)*sg))*s);m+=c;m2+=c*c;}m/=16.;m2=abs(m2/16.-m*m);float e=m2.r+m2.g+m2.b;if(e<best){best=e;o=m;}}
 float lo=lum(o);vec3 c=grade(o/max(1.-lo,.06));vec2 sd=vec2(cos(a),-sin(a));float br=0.,bx=0.;for(int i=-3;i<=3;i++){vec2 o2=sd*float(i)*3.2;br+=vn((p+o2)*.42);bx+=vn((p+o2+vec2(-.9,1.4))*.42);}br/=7.;bx/=7.;br=clamp((br-.5)*2.3+.5,0.,1.);bx=clamp((bx-.5)*2.3+.5,0.,1.);float l=lum(c);c=mix(vec3(l),c,1.45-uLow*.7);c=mix(c,c*vec3(.92,1.02,1.06)+vec3(0.,.012,.02),.7);c*=1.+(br-bx)*.75+(br-.5)*.22;c+=(br-bx)*.07*smoothstep(.0,.3,l);
 c=mix(c,vec3(1.,.42,.1),rope(v)*.92);float w=(uHurt*1.05+uLow*(.45+.12*sin(uT*5.)))*smoothstep(.02,.36,dot(d,d));float sm=smoothstep(.52,.6,w*.75+br*.42);c=mix(c,vec3(.55,.04,.03)*(.7+br*.7),sm*step(.04,w));c*=mix(.72,1.,smoothstep(.6,.14,dot(d,d)));gl_FragColor=done(c);}`;
S.ink = `void main(){vec2 d=v-.5;vec2 p=v*uRes/PX;vec2 wv=(vec2(vn(p*.03),vn(p*.03+50.))-.5)*5.*PX/uRes;vec3 c=(tone(v)+tone(v+wv)+tone(v+wv*2.2))/3.;float l=lum(c);float gr=fb(p*.018),fi=vn(p*vec2(.5,.09))*.5+vn(p*vec2(.07,.6)+20.)*.5;vec3 pap=vec3(.93,.885,.795)*(.93+.10*gr)-(fi-.5)*.045;
 float t=pow(l,.72)+(gr-.5)*.26;float w=0.;w+=smoothstep(.66,.60,t)*.20;w+=smoothstep(.47,.40,t)*.26;w+=smoothstep(.30,.24,t)*.27;w+=smoothstep(.17,.11,t)*.22;float rimk=smoothstep(.035,.0,abs(t-.435))*.10+smoothstep(.03,.0,abs(t-.27))*.12;w=clamp(w+rimk,0.,.95);w*=.86+.22*vn(p*vec2(.02,.16));
 vec3 ink=mix(vec3(.19,.20,.25),vec3(.045,.045,.06),w);vec3 o=mix(pap,ink,w);float wm=smoothstep(.06,.34,c.r-c.b)*smoothstep(.25,.6,l);o=mix(o,o*vec3(1.05,.86,.58),wm*.65);
 float bw=1.1+2.1*vn(p*.02+3.);float e=max(edge(v+wv*.35,bw),edge(v-wv*.2,bw*.55));e*=smoothstep(.18,.42,vn(p*vec2(.05,.05)+11.)+.25);o=mix(o,vec3(.05,.045,.06),e*.93);
 float rd=smoothstep(.10,.30,c.r-max(c.g,c.b)*1.30);o=mix(o,vec3(.74,.12,.07)*(.8+.3*gr),rd*.92);o=mix(o,vec3(.96,.40,.08),rope(v));
 float k=(uHurt*1.1+uLow*(.42+.1*sin(uT*5.)))*smoothstep(.03,.36,dot(d,d));float an=.6;vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*p;float st=vn(q*vec2(.004,.09)+floor(uT*3.)*5.)*.6+vn(q*vec2(.012,.4))*.4;o=mix(o,vec3(.70,.07,.05),smoothstep(.55,.62,k*.8+st*.42)*step(.04,k)*.95);
 o*=mix(.86,1.,smoothstep(.62,.2,dot(d,d)));o=mix(o,vec3(lum(o)),uSlow*.3);gl_FragColor=done(o);}`;
S.void = `void main(){vec2 d=v-.5;vec2 p=v*uRes/PX;vec3 a=tone(v);float l=lum(a);vec3 c=mix(vec3(l),a,.35);c=pow(max(c,0.),vec3(.72));c=mix(c,vec3(.985,.98,.97),smoothstep(.55,.95,l)*.8);float z=zl(v);c=mix(c,vec3(.99,.985,.975),smoothstep(26.,260.,z)*.92);float e=max(edge(v,1.),edge(v,.6)*.8);c=mix(c,vec3(.10,.10,.13),e*.8);
 c=mix(c,vec3(1.,.40,.06),rope(v));float hot=smoothstep(3.,7.,texture2D(tDiffuse,v).r);c=mix(c,vec3(1.,.55,.15),hot*step(.02,a.r-a.b)*.8);float k=(uHurt*1.15+uLow*(.45+.1*sin(uT*5.)))*smoothstep(.02,.38,dot(d,d));float s=fb(p*.012+floor(uT*2.)*3.);c=mix(c,vec3(.05,.05,.07),smoothstep(.60,.63,k*.85+s*.5)*step(.03,k));c-=(h1(p+uT)-.5)*.02;c=mix(c,vec3(lum(c)),uSlow*.3);gl_FragColor=done(c);}`;
export const STYLES = Object.keys(S);

const FIX = `uniform highp sampler2D tDiffuse;varying vec2 v;bool bad(vec3 c){uvec3 u=floatBitsToUint(c)&0x7f800000u;return u.x==0x7f800000u||u.y==0x7f800000u||u.z==0x7f800000u;}void main(){vec3 c=texture2D(tDiffuse,v).rgb;if(bad(c)){vec2 t=1./vec2(textureSize(tDiffuse,0));c=vec3(0.);float n=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec3 q=texture2D(tDiffuse,v+vec2(i,j)*t).rgb;if(!bad(q)){c+=q;n+=1.;}}c/=max(n,1.);}gl_FragColor=vec4(clamp(c,0.,60.),1.);}`;
// draws the 3D scene into its own multisampled buffer (with depth, for outlines) and hands on a cleaned copy
export class ScenePass extends Pass {
  constructor(scene, cam) { super(); this.scene = scene; this.cam = cam; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.m = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } }, vertexShader: VS, fragmentShader: FIX }); this.q = new FullScreenQuad(this.m); }
  setSize(w, h) { this.rt.setSize(w, h); }
  render(r, write) { r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam); this.m.uniforms.tDiffuse.value = this.rt.texture; r.setRenderTarget(write); this.q.render(r); }
}
export class StylePass extends Pass {
  constructor(sp) {
    super(); this.sp = sp; const V = (x) => ({ value: x }); this.uniforms = { tDiffuse: V(null), tRaw: V(null), tDepth: V(null), uT: V(0), uHurt: V(0), uLow: V(0), uSlow: V(0), uExp: V(1), uFade: V(0), uW: V(0), uZap: V(0), uG: V(new THREE.Vector3(1, 1, 1)), uMood: V(new THREE.Vector3(1, 1, 1)), uRes: V(new THREE.Vector2(1, 1)) };
    this.mats = {}; for (const k in S) this.mats[k] = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VS, fragmentShader: COMMON + S[k] }); this.name = 'film'; this.q = new FullScreenQuad(this.mats.film);
  }
  set(n) { this.name = n; this.q.material = this.mats[n]; }
  setSize(w, h) { this.uniforms.uRes.value.set(w, h); }
  warm(r) { const t = new THREE.WebGLRenderTarget(4, 4); const o = this.name; this.uniforms.tDiffuse.value = this.uniforms.tRaw.value = this.sp.rt.texture; this.uniforms.tDepth.value = this.sp.rt.depthTexture; for (const k in S) { this.set(k); r.setRenderTarget(t); this.q.render(r); } this.set(o); r.setRenderTarget(null); t.dispose(); }
  render(r, write, read) { const u = this.uniforms; u.tDiffuse.value = read.texture; u.tRaw.value = this.sp.rt.texture; u.tDepth.value = this.sp.rt.depthTexture; r.setRenderTarget(this.renderToScreen ? null : write); this.q.render(r); }
}
// the rope writes its own mask into the alpha channel
export const ropeMask = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=0.;'); }; m.customProgramCacheKey = () => 'rope'; return m; };
