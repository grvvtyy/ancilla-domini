// One tall engraving. It starts lying on its side, as a road, and stands up to become an organ.
// Everything is drawn with lines: tone decides how thick each line is cut.
import * as T from './lib/three.module.min.js';

export const FLOOR = 64;                 // metres between two organs
const SX = 15.5, SR = 1.8, EDGE = SX - SR; // the great shaft the man walks on
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

const U = { uT: { value: 0 }, uDay: { value: 1 }, uGrow: { value: 0 }, uWalk: { value: 0 }, uPx: { value: 5 }, uLamp: { value: new T.Vector3() }, uNoise: { value: null }, uAim: { value: 0 }, uTop: { value: 0 }, uGloryY: { value: 0 }, uBase: { value: 42 } };
const COMMON = /* glsl */`
precision highp float;precision highp sampler3D;
uniform float uT,uDay,uGrow,uWalk,uPx,uAim,uTop,uGloryY,uBase;uniform vec3 uLamp;uniform sampler3D uNoise;
const vec3 PAPER=vec3(.84,.63,.38),INKD=vec3(.045,.022,.012),NIGHT=vec3(.0075,.0032,.0018),FIRE=vec3(1.0,.49,.15);
vec3 HI=vec3(1.0,.59,.27),MID=vec3(.27,.098,.030); // honey stone by default; wood and tin change these
vec3 nz(vec3 v){return v/max(length(v),1e-5);}
// engraved lines along c, about uPx pixels apart at any distance; lum is how much light the area holds
float cut(float c,float lum){float g=max(length(vec2(dFdx(c),dFdy(c))),1e-6);float w=g*uPx;float l=log2(w),f=fract(l),s=exp2(floor(l)+1.);float q=c/s;float odd=mod(floor(q),2.);
  float L=lum*(odd>.5?1.-f*.999:1.+f);float t=abs(fract(q)-.5)*2.,a=max(g/s*2.,.02);return lum>=.985?1.:clamp(smoothstep(L+a,L-a,t)*1.,0.,1.);}
// tone to ink: lines plus a little wash so that it stays soft to the eye
vec4 inkw(float lum,float warm,float c1,float c2,float wash){lum=clamp(lum,0.,1.);float h=max(cut(c1,smoothstep(.0,.92,lum)*1.02),cut(c2,smoothstep(.52,1.05,lum)));
  float tone=mix(h,lum,wash);vec3 lo=mix(NIGHT,INKD,uDay),hi=mix(HI,PAPER,uDay);hi=mix(hi,FIRE*1.15,clamp(warm,0.,1.)*mix(1.,.35,uDay));vec3 nt=tone<.45?mix(lo,mix(MID,FIRE*.35,clamp(warm,0.,1.)*.6),tone/.45):mix(mix(MID,FIRE*.35,clamp(warm,0.,1.)*.6),hi,(tone-.45)/.55);return vec4(mix(nt,mix(lo,hi,tone),uDay),1.);}
vec4 ink(float lum,float warm,float c1,float c2){return inkw(lum,warm,c1,c2,mix(.46,.30,uDay));}
// the same line at a fixed pitch, for the sky
float cutS(float c,float lum,float sp){float t=abs(fract(c/sp)-.5)*2.;return 1.-smoothstep(lum-.22,lum+.22,t);}
float fogD(float d){return 1.-exp(-max(d-34.,0.)*.021);}
float lamp(vec3 p,vec3 n){vec3 l=uLamp-p;float d=length(l);return (.35+.65*max(dot(n,l/d),0.))*.8/(1.+d*d*.16);}
`.replace('smoothstep(L+a,L-a,t)', '(1.-smoothstep(L-a,L+a,t))');
const shader = (vs, fs, extra = {}, opt = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: 'precision highp sampler3D;uniform sampler3D uNoise;uniform float uT,uGrow,uWalk;' + vs, fragmentShader: COMMON + fs, side: T.DoubleSide, ...opt });

/* ---------- the long lines: roads first, then the pipes that carry the whole building ---------- */
const LONG_VS = `attribute vec4 iP;varying vec3 vP,vN;varying vec4 vI;void main(){vec3 q=vec3(iP.x+position.x*iP.z,position.y,iP.y+position.z*iP.z);vP=q;vN=vec3(normal.x,0.,normal.z);vI=iP;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
const SCONCE = 'float sconce(vec3 P){vec2 d=vec2(abs(P.x)-15.2,mod(P.y+32.,64.)-32.);float a=length((d-vec2(0.,7.5))*vec2(1.,.62)),b=length((d-vec2(0.,27.))*vec2(1.,.62));return (exp(-a*a*.030)+exp(-b*b*.030))*smoothstep(-14.,1.,P.z);}';
const LONG_FS = SCONCE + /* glsl */`varying vec3 vP,vN;varying vec4 vI;uniform vec2 uSpan;
void main(){float own=step(vI.w,-.5);
  // each road is drawn in turn, and lengthens
  float g=own>.5?1.:clamp(uGrow*2.3-vI.w*1.3,0.,1.);float head=uSpan.x+(uSpan.y-uSpan.x)*g*g;if(own<.5&&(g<=0.||vP.y>head))discard;
  vec3 N=nz(vN),V=nz(cameraPosition-vP);float y=vP.y-(own>.5?uWalk:0.);float r=vI.z;
  float n=texture(uNoise,vec3(vP.x*.2,y*.07,vP.z*.2)).r,n2=texture(uNoise,vec3(vP.x*.9,y*.9,.2)).r;
  float k=max(dot(N,nz(vec3(-.62,0.,.60))),0.);float lum=.05+.62*k*k+.22*pow(max(dot(N,nz(vec3(.8,0.,.35))),0.),5.);
  lum*=.72+.55*n;
  // joints and rings
  float z=mod(y,16.);lum*=own>.5?1.-.55*smoothstep(.16,.05,abs(z-8.)):1.;
  float d=length(cameraPosition-vP);float back=smoothstep(0.,-17.,vP.z);
  lum*=mix(1.,.13,back)*(.5+.6*exp(-pow((mod(vP.y+32.,64.)-35.)/22.,2.)));if(abs(vP.x)>18.)lum*=.55;float lm=lamp(vP,N);
  lum+=sconce(vP)*(.10+.30*max(N.z,0.))*step(1.5,r);float fl=.5+.5*cos(atan(N.x,N.z)*18.);lum*=r>1.5?mix(.42,1.05,fl)*.85:1.;float day=.06+.50*pow(max(N.x*-1.,0.),2.)+.25*k;day+=.18*(n2-.5);day*=own>.5?mix(.82,1.05,fl):1.;
  lum=mix(lum,day,uDay)+lm*(1.-uDay)*.9;float eg=uDay*(1.-smoothstep(.10,.30,abs(dot(N,V))));float f=mix(1.-exp(-max(d-uBase-10.,0.)*.022),1.-exp(-max(-vP.z,0.)*.10)*.62,uDay);if(own>.5)f*=1.-uDay;
  f=max(f,own>.5?0.:uDay*(1.-smoothstep(.0,.25,g)));
  lum=mix(lum,uDay>.5?1.02:0.,mix(f,f,uDay));lum-=eg*(own>.5?.35:.75)*(own>.5?1.:smoothstep(0.,.25,g));lum+=smoothstep(uTop-20.,uTop+50.,vP.y)*.5*(1.-f);
  if(own<.5)lum+=smoothstep(3.5,0.,head-vP.y)*(1.-uDay)*.6*step(g,.999);
  gl_FragColor=inkw(lum,.22+lm*1.6*(1.-uDay),y+.35*abs(N.x)*r+n*.12,y*.5+N.x*r*1.2,mix(mix(.46,.86,back),.3,uDay));}`.replace('smoothstep(.16,.05,abs(z-8.))', '(1.-smoothstep(.05,.16,abs(z-8.)))').replace('smoothstep(3.5,0.,head-vP.y)', '(1.-smoothstep(0.,3.5,head-vP.y))').replace('smoothstep(0.,-17.,vP.z)', '(1.-smoothstep(-17.,0.,vP.z))');

/* ---------- masonry, carved wood, books ---------- */
const STONE_VS = `attribute float aM;varying vec3 vP,vN,vL;varying float vM,vSeed;void main(){vec4 p=vec4(position,1.);vec3 n=normal;vSeed=0.;vL=position;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;vSeed=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.9,78.2,37.7)))*437.5);
#endif
vec4 w=modelMatrix*p;vP=w.xyz;vN=mat3(modelMatrix)*n;vM=aM;gl_Position=projectionMatrix*viewMatrix*w;}`;
const LIGHT = SCONCE + /* glsl */`
float pool(float y){float q=mod(y+32.,64.)-32.;float g=mod(y,64.)-41.5;return exp(-pow((q-3.)/19.,2.))+.62*exp(-pow(g/6.,2.));} // light gathers around each organ
float tone(vec3 P,vec3 N,float gl){vec3 L=nz(vec3(-.55,.55,.62));float k=max(dot(N,L),0.);vec3 V=nz(cameraPosition-P);float sp=pow(max(dot(N,nz(L+V)),0.),gl);
  float rim=pow(clamp(1.-abs(dot(N,V)),0.,1.),3.)*.25*step(0.,N.x);
  float s=.05+.66*k*k+.12*max(N.y,0.)+sp*.5+rim;s*=.30+.85*pool(P.y);s*=mix(.45,1.,smoothstep(-9.,1.,P.z));return s;}
float far(vec3 P){return exp(-max(length(cameraPosition-P)-uBase-8.,0.)*.030);}`;
const STONE_FS = LIGHT + /* glsl */`varying vec3 vP,vN,vL;varying float vM,vSeed;uniform float uBook;
void main(){if(vM<.1||uBook>.5){HI=vec3(.98,.45,.18);MID=vec3(.24,.058,.020);}vec3 N=nz(vN);if(!gl_FrontFacing)N=-N;float n=texture(uNoise,vP*.16).r,f=texture(uNoise,vP*1.1).r;float gilt=step(.5,vM);
  float lum=tone(vP,N,mix(18.,42.,gilt))*(.75+.5*n)+gilt*.16*pool(vP.y);
  float lm=lamp(vP,N);float warm=lm*1.4+gilt*(.55+.5*n);
  if(uBook>.5){lum*=.35+1.0*vSeed;float b=abs(vL.y);lum+=.30*step(.30,b)*step(b,.36)+.22*step(abs(b-.12),.02);warm=vSeed>.72?.7:.12;}
  lum=lum*1.12+lm*.8+sconce(vP)*.16*(.4+.6*max(N.z,0.));warm+=sconce(vP)*.3;lum*=far(vP);lum=mix(lum,1.02,smoothstep(.15,.95,uDay));
  vec3 a=abs(N);float c1=a.y>.75?vP.x*.8+vP.z*1.2:vP.y+.62*(vP.x*N.z-vP.z*N.x);float c2=a.y>.75?vP.z-vP.x:vP.y*.8-1.1*(vP.x*N.z-vP.z*N.x);
  gl_FragColor=ink(lum,warm,c1+f*.05,c2);}`;

/* ---------- organ pipes ---------- */
const PIPE_VS = /* glsl */`attribute vec4 iPos,iDim;attribute float iGlow;varying vec3 vP,vN,vF,vL;varying float vG,vR;
void main(){float r=iDim.x,foot=iDim.y,body=iDim.z,c=cos(iPos.w),s=sin(iPos.w),y=position.y;float rr=y<1.?mix(.3,1.,pow(y,.9)):1.;float h=y<1.?y*foot:foot+(y-1.)*body;
  vec3 l=vec3(position.x*rr*r,h,position.z*rr*r),n=normalize(vec3(normal.x,y<1.?-.7*r/foot:0.,normal.z));
  vec3 q=vec3(l.x*c+l.z*s,l.y,-l.x*s+l.z*c);vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vec4 w=modelMatrix*vec4(q+iPos.xyz,1.);vP=w.xyz;vF=vec3(s,0.,c);vL=vec3(atan(position.x,position.z),(h-foot)/r,h/(foot+body));vG=iGlow;vR=r;gl_Position=projectionMatrix*viewMatrix*w;}`;
const PIPE_FS = LIGHT + /* glsl */`varying vec3 vP,vN,vF,vL;varying float vG,vR;
void main(){HI=vec3(1.0,.80,.54);MID=vec3(.27,.135,.058);vec3 N=nz(vN),F=nz(vF);float an=clamp(vL.x,-3.2,3.2),m=vL.y;float sh=(3.4*(1.-pow(abs(an)/1.02,1.6))+.62)-m;
  float up=step(.62,m)*smoothstep(0.,.05,sh)*step(abs(an),1.02),lo=step(m,0.)*smoothstep(0.,.05,m+2.6*(1.-pow(abs(an),1.7)))*step(abs(an),1.),slit=step(0.,m)*step(m,.62)*step(abs(an),.93);
  N=nz(mix(N,nz(F+vec3(0.,lo*.2-up*.12,0.)),(up+lo)*.8));vec3 V=nz(cameraPosition-vP);
  // polished tin: one hard light on the left, a thin one on the right
  float x=dot(N,nz(cross(vec3(0.,1.,0.),V)));float side=dot(nz(vec3(vN.x,0.,vN.z)),F);
  float lum=.05+.95*exp(-pow((x+.42)/.17,2.))+.38*exp(-pow((x-.74)/.09,2.))+.20*smoothstep(.3,-.6,x);
  lum*=.22+.95*pool(vP.y);lum*=smoothstep(-.25,.35,side)*mix(.35,1.,smoothstep(-3.5,.6,vP.z));lum*=mix(.62,1.,smoothstep(0.,.5,vL.z));
  float edge=up*(1.-smoothstep(.05,.4,sh));lum=mix(lum,.30*pool(vP.y)+.6*edge+.25*lum,up);lum*=1.-slit*.97;
  float lm=lamp(vP,N);lum+=lm*.6;lum*=far(vP);
  // a sounding pipe trembles: its lines move like a string, and light climbs it
  float wv=sin(m*.55-uT*9.)*vG*.16*vR*smoothstep(0.,3.,m);float fire=vG*(slit*3.+up*1.2+step(.62,m)*(.75*exp(-m*.045)+.35));
  lum+=fire*.75;lum=mix(lum,1.02,uDay);
  vec4 c=inkw(lum,.12+vG*1.2+up*.65+lm*1.4,vP.y+.42*(1.-side)*vR+wv*3.,vP.y+wv*3.,mix(.74,.3,uDay));c.rgb+=FIRE*vG*(slit*2.2+up*.35)*(1.-uDay);gl_FragColor=c;}`.replace('smoothstep(.3,-.6,x)', '(1.-smoothstep(-.6,.3,x))');

/* ---------- geometry helpers ---------- */
class Maker {
  constructor() { this.p = []; this.n = []; this.m = []; this.i = []; }
  add(g, mat = 0) { const P = g.attributes.position.array, N = g.attributes.normal.array, k = this.p.length / 3, c = P.length / 3; for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); } for (let i = 0; i < c; i++) this.m.push(mat); const x = g.index?.array; for (let i = 0; i < (x ? x.length : c); i++) this.i.push(k + (x ? x[i] : i)); return this; }
  box(x, y, z, w, h, d, m) { return this.add(new T.BoxGeometry(w, h, d).translate(x, y, z), m); }
  cyl(x, y0, y1, z, r0, r1 = r0, m = 0, seg = 14) { return this.add(new T.CylinderGeometry(r1, r0, y1 - y0, seg, 1).translate(x, (y0 + y1) / 2, z), m); }
  // a turned moulding: profile is [radius, y], flattened in depth
  turn(x, y, z, prof, sx = 1, sz = 1, m = 0, seg = 40) { return this.add(new T.LatheGeometry(prof.map(p => new T.Vector2(...p)), seg).scale(sx, 1, sz).translate(x, y, z), m); }
  tube(f, r, seg = 40, m = 0, rad = 7) { return this.add(new T.TubeGeometry(new class extends T.Curve { getPoint(t, v = new T.Vector3()) { return v.set(...f(t)); } }(), seg, r, rad, false), m); }
  done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(this.m, 1)); g.setIndex(this.i); return g; }
}
const CORNICE = [[1e-3, 0], [.86, 0], [.90, .12], [.90, .3], [.97, .38], [1.0, .5], [1.0, .62], [1.09, .72], [1.12, .86], [1e-3, .9]], CORBEL = [[1e-3, -3.1], [.08, -3.0], [.13, -2.8], [.07, -2.65], [.16, -2.45], [.30, -2.2], [.62, -1.5], [.85, -.8], [.93, -.45], [1.02, -.38], [1.02, -.2], [1.08, -.12], [1.08, 0], [1e-3, 0]];
const arch = (hw, k, t) => { // pointed arch from foot to foot, t 0..1
  const R = hw * k, u = t * 2 - 1, x = u * hw, a = Math.abs(x) + R - hw; return [x, a >= R ? 0 : Math.sqrt(R * R - a * a)];
};
const even = t => (1 - Math.cos(Math.PI * t)) / 2;

/* ---------- the organs: towers as [x, y, half width, depth, pipes, length, outline, z], mirrored ---------- */
const SHAPES = { mitre: t => 1 - Math.abs(t * 2 - 1), valley: t => Math.abs(t * 2 - 1), in: t => 1 - t, out: t => t, wave: t => .5 + .5 * Math.cos(t * Math.PI * 4) };
const ORGANS = [
  { style: 'classic', t: [[0, 0, 2.5, 2.1, 9, 10.5, 'mitre', .6], [4.3, 0, 1.6, .5, 9, 7.6, 'in', -.4], [7.5, -1, 1.55, 1.6, 7, 13.6, 'mitre', .4], [10.2, 0, 1.0, .4, 7, 7.4, 'in', -.5], [4.3, 11.2, 1.5, .4, 9, 3.6, 'out', -.6]] },
  { style: 'gothic', t: [[0, 0, 1.6, 1.3, 7, 14.5, 'mitre', .4], [2.95, 0, 1.2, .5, 7, 11.4, 'in', -.3], [5.6, 0, 1.3, 1.1, 5, 12.4, 'mitre', .3], [8.1, 0, 1.1, .5, 7, 9.2, 'in', -.3], [10.4, -.6, 1.1, 1, 5, 10.8, 'mitre', .4]] },
  { style: 'gothic', t: [[1.75, 0, 1.6, .5, 11, 8.2, 'out', -.4], [5.4, 0, 1.9, 1.7, 7, 16.2, 'mitre', .5], [9.5, 0, 1.9, .6, 11, 11.6, 'in', 0], [1.75, 11.4, 1.6, .4, 13, 4.2, 'in', -.6]] },
  { style: 'baroque', t: [[0, 0, 1.75, 1.7, 7, 6.4, 'mitre', .6], [0, 9.4, 1.4, 1.2, 9, 5.2, 'mitre', .2], [3.05, 0, 1.15, .4, 7, 5, 'in', -.3], [3.05, 7.6, 1.15, .4, 7, 4, 'out', -.4], [5.5, 0, 1.2, 1.3, 5, 9.6, 'mitre', .5], [9.3, -3, 2, 1.95, 7, 17, 'mitre', 1]] },
  { style: 'baroque', t: [[0, .6, 2.05, 2, 7, 13.4, 'mitre', .7], [3.05, 0, .95, .4, 5, 5.6, 'in', -.2], [3.05, 8, .95, .4, 7, 4, 'out', -.3], [5.2, 0, 1.2, 1.1, 5, 8.8, 'mitre', .3], [5.2, 11.6, 1.05, .8, 7, 3.8, 'mitre', 0], [7.2, 0, .75, .3, 5, 6.8, 'out', -.2], [9.7, -2.4, 1.6, 1.7, 7, 17, 'mitre', .8]] },
  { style: 'classic', t: [[0, 0, 1.6, 1.5, 7, 10.4, 'mitre', .5], [2.75, 0, 1.1, .4, 9, 6.6, 'valley', -.3], [5.35, 0, 1.45, 1.4, 5, 13, 'mitre', .5], [8, 0, 1.15, .4, 9, 5.8, 'in', -.2]] },
  { style: 'baroque', t: [[0, 0, 1.3, .4, 9, 8.4, 'valley', -.3], [2.95, 0, 1.6, 1.5, 7, 13, 'mitre', .5], [5.95, 0, 1.3, .4, 11, 6.8, 'wave', -.2], [9.1, -1, 1.75, 1.6, 7, 15.4, 'mitre', .7]] },
  { style: 'cage', t: [[0, 1, 2.9, .5, 8, 6.4, 'in', .2]] },
];

function buildFloor(o, idx, mat, rnd) {
  const M = new Maker(), pipes = [], solo = o.style === 'cage', W = solo ? 4 : 11.6;
  // the tribune: a carved gallery on brackets
  const gy = -3.4, lay = (y, h, d, w, m) => M.box(0, y + h / 2, d / 2 - 3, w * 2, h, d, m);
  lay(gy - .5, .5, 5.2, W + .9, 0); lay(gy, .28, 5.6, W + 1.15, 1); lay(gy + .28, 1.5, 4.6, W + .6); lay(gy + 1.78, .22, 5.2, W + .95, 0); lay(gy + 2.0, .14, 5.4, W + 1.05, 1);
  for (let x = -W; x <= W + .01; x += solo ? .8 : .966) M.turn(x, gy + .3, 1.9, [[.16, 0], [.2, .1], [.09, .25], [.22, .75], [.13, 1.1], [.2, 1.4], [.2, 1.5]], 1, 1, 0, 8);
  for (let i = 0; i < (solo ? 3 : 7); i++) { const x = mix(-W + .8, W - .8, i / (solo ? 2 : 6)); M.turn(x, gy - .5, .1, CORBEL, .8, 1.7, 0, 18); M.turn(x, gy - 3.5, .1, [[1e-3, -.5], [.2, -.3], [.24, 0], [.1, .2]], 1, 1, 1, 12); }
  for (const [x0, y, rx, rz, n, len, shape, z] of o.t) for (const sx of x0 ? [1, -1] : [1]) {
    const x = x0 * sx, f = SHAPES[shape], round = rz > .8, zc = z - rz * .35, top = y + len * 1.02 + clamp(len * .16, .8, 1.9) + .7, cw = rx * 1.05;
    if (y !== 0 || round) M.turn(x, y, zc, CORBEL.map(([r, q]) => [r, q * (y > 5 ? .5 : .9)]), rx * 1.05, rz * 1.12 + .35, 0, 36); if (y <= 0) M.box(x, (y - 1.6) / 2 - .8, -1.4, rx * 2, 3.4 + y, 1.6);
    M.turn(x, y - .02, zc, [[1.06, 0], [1.1, .06], [1.1, .2], [1.0, .26]], rx * 1.05, rz * 1.12 + .35, 1, 36);
    for (let row = 0; row < (solo ? 1 : 2); row++) {
      const N = row ? n + 2 : n, k = row ? .78 : 1, w = []; let sum = 0;
      for (let i = 0; i < N; i++) { const t = N > 1 ? i / (N - 1) : .5, q = f(sx > 0 ? t : 1 - t), r = solo ? .34 - .022 * i : .74 + .5 * q; w.push([q, r]); sum += r * 2; }
      let a = 0; const L = rx * k * .95;
      for (let i = 0; i < N; i++) {
        const [q, r] = w[i], u = (a + r) / sum * 2 - 1; a += r * 2; const an = u * 1.32, px = solo ? u * 2.6 : Math.sin(an) / Math.sin(1.32) * L * .97, pz = Math.cos(an) * rz * k;
        const rad = (solo ? .27 - .018 * i : r / sum * L * 2 * (round ? 1.06 : .95)) * (row ? .8 : 1) * (solo ? 1 : round ? .62 + .38 * Math.cos(an) : .8 + .2 * Math.cos(an));
        const foot = solo ? 1.1 : clamp(len * .16, .8, 1.9) * (.85 + .25 * q), body = len * (.62 + .38 * q) * (row ? .8 + .2 * rnd() : 1) - foot * .3;
        pipes.push({ x: x + px, y: y + .22, z: zc + (solo ? 0 : pz - (row ? .25 : 0)), yaw: solo ? 0 : Math.atan2(Math.sin(an) * rz, Math.cos(an) * L) * .9, r: rad, foot, body, row });
      }
    }
    if (solo) { // a plain wooden frame
      for (const q of [-1, 1]) M.box(x + q * 3.1, 5.2, 0, .3, 9.4, .5); M.box(x, 9.9, 0, 7, .4, .8); M.box(x, 10.2, 0, 7.4, .16, 1, 1); continue;
    }
    // colonnettes and what crowns the tower
    for (const q of [-1, 1]) { M.cyl(x + q * cw, y, top, zc + (round ? .12 : .2), .11, .11, 0, 10); M.turn(x + q * cw, top - .5, zc + (round ? .12 : .2), [[.1, 0], [.24, .3], [.26, .5]], 1, 1, 1, 10); M.turn(x + q * cw, y + .1, zc + (round ? .12 : .2), [[.24, 0], [.2, .3], [.11, .5]], 1, 1, 1, 10); }
    M.turn(x, top, zc, CORNICE, cw * 1.06, rz * 1.1 + .4, 0, 40); M.turn(x, top + .5, zc, [[1.02, 0], [1.06, .06], [1.02, .14]], cw * 1.06, rz * 1.1 + .4, 1, 40);
    // carved shade that closes the space above the pipes
    for (let j = 0; j < 7; j++) { const u = j / 6 * 2 - 1, an = u * 1.25; M.turn(x + Math.sin(an) / Math.sin(1.25) * rx * .92, top - .05 - (round ? .9 : .7) * (1 - .35 * Math.abs(u)), zc + Math.cos(an) * rz * .9 + .1, [[1e-3, -.35], [.13, 0], [.24, .45], [.1, .9]], 1, .6, 1, 8); }
    const cr = top + .9;
    if (o.style === 'gothic') {
      M.cyl(x, cr, cr + (round ? 5.4 : 2.4), zc, round ? rx * .62 : .3, .02, 0, 8); M.turn(x, cr + (round ? 5.2 : 2.3), zc, [[.02, 0], [.2, .2], [.05, .4], [.13, .6], [1e-3, .95]], 1, 1, 1, 10);
      for (const q of [-1, 1]) { M.box(x + q * cw, cr + .7, zc, .34, 1.4, .34); M.cyl(x + q * cw, cr + 1.4, cr + 3.4, zc, .27, .02, 0, 4); }
      if (round) for (let j = 1; j < 7; j++) for (const q of [-1, 1]) M.turn(x + q * rx * .62 * (1 - j / 7), cr + 5.4 * j / 7, zc, [[1e-3, -.16], [.15, 0], [1e-3, .2]], 1, 1, 1, 6);
      if (!round) M.tube(t => { const [ax, ay] = arch(cw, 2.6, even(t)); return [x + ax, cr + ay * .7, zc + .15]; }, .13, 24, 0);
    } else if (o.style === 'baroque') {
      if (round) { M.turn(x, cr, zc, [[.92, 0], [.95, .25], [.75, .5], [.62, 1], [.68, 1.3], [.5, 1.6], [.3, 1.9], [.2, 2.3], [.34, 2.6], [.38, 2.9], [.2, 3.3], [.08, 3.5], [.14, 3.7], [1e-3, 4.1]].map(([r, q]) => [r * rx * .8, q * .95]), 1, .9, 0, 28); M.turn(x, cr + 2.4, zc, [[.02, 0], [.36, .15], [.02, .35]], rx * .9, rx * .8, 1, 20); } else for (const q of [-1, 1]) M.tube(t => { const a = t * 7.4, r = .75 * (1 - t * .82); return [x + q * (cw * .55 - Math.cos(a) * r), cr + .65 + Math.sin(a) * r, zc + .1]; }, .12, 44, 1);
    } else {
      if (round) { // a standing figure, as on the great Parisian cases
        M.cyl(x, cr, cr + .7, zc, .62, .55, 0, 18); M.turn(x, cr + .7, zc, [[.52, 0], [.48, .5], [.36, 1.2], [.31, 1.7], [.42, 2.2], [.36, 2.5], [.12, 2.66], [.11, 2.78]], 1, .72, 0, 18); M.add(new T.SphereGeometry(.21, 14, 10).scale(.9, 1.15, 1).translate(x, cr + 3.65, zc), 0);
        for (const q of [-1, 1]) M.tube(t => [x + q * (.38 + .3 * Math.sin(t * 2.6)), cr + 3.05 - t * .95 + (q > 0 ? t * t * 1.5 : 0), zc + .25 * t], .1, 12, 0); M.tube(t => [x + .62, cr + 1.6 + t * 2.4, zc + .22], .045, 6, 1);
      } else { M.tube(t => { const [ax, ay] = arch(cw, 1, even(t)); return [x + ax, cr + ay * .55, zc]; }, .16, 28, 0); M.turn(x, cr + .2, zc, [[1e-3, 0], [.3, .2], [.36, .6], [.12, .9], [.2, 1.1], [1e-3, 1.5]], 1, .7, 1, 14); }
    }
  }
  // the great arch that holds the organ, in four orders, with a wheel of tracery above
  const ay = 17.5, hw = 13.2; for (const [d, r, z, g] of [[0, .42, -2, .2], [.75, .2, -1.4, .2], [1.25, .34, -2.6, .2], [1.75, .14, -1.8, 1]]) M.tube(t => { const u = t * 3, h = hw - d; return u < 1 ? [-h, mix(-32, ay, u), z] : u > 2 ? [h, mix(ay, -32, u - 2), z] : [arch(h, 1.12, even(u - 1))[0], ay + arch(h, 1.12, even(u - 1))[1], z]; }, r, 90, g);
  // two galleries of books between this organ and the next
  const books = [], candles = [], G = [36.5, 41.6];
  for (const [i, g] of G.entries()) {
    M.box(0, g - .25, -2.6, 27.4, .5, 4.4); M.box(0, g + .06, -.35, 27.6, .14, .25, 1); M.box(0, g + 4.3, -4.4, 27.4, .3, .6); M.box(0, g + 2.2, -4.9, 27.4, 4.6, .1);
    for (let k = 0; k <= 10; k++) { const x = -13.2 + 2.64 * k; M.cyl(x, g, g + 3.6, -1, .13, .13, 0, 10); M.turn(x, g + 3.4, -1, [[.13, 0], [.27, .25], [.3, .4]], 1, 1, 1, 10); M.box(x, g + 2.1, -4.3, .16, 4.2, 1.1); if (k < 10) M.tube(t => { const [ax, y] = arch(1.32, 1.25, even(t)); return [x + 1.32 + ax, g + 3.7 + y * .55, -1]; }, .1, 18, 0, 6); }
    for (let x = -13.3; x < 13.3; x += .30) M.cyl(x, g + .1, g + .95, -.42, .035, .035, 0, 5); M.box(0, g + 1, -.42, 27.2, .1, .16, 0);
    for (let s = 0; s < 3; s++) { const y = g + .1 + s * 1.38; M.box(0, y - .04, -4.2, 27.2, .08, .9); for (let k = 0; k < 10; k++) { let x = -13.05 + 2.64 * k; const end = x + 2.3; while (x < end) { const w = .09 + rnd() * .13, h = .78 + rnd() * .42; if (rnd() > .05) books.push([x + w / 2, y + h / 2, -3.95 + rnd() * .1, w, h, rnd() < .06 ? .16 : 0]); x += w + .012; } } }
    candles.push([-7.9, g + 1.5, -.3], [7.9, g + 1.5, -.3], [0, g + 1.5, -.3]);
  }
  for (let i = 0; i < (solo ? 2 : 5); i++) candles.push([mix(-W + .5, W - .5, i / (solo ? 1 : 4)), gy + 2.95, 2.2]);
  // wall sconces: three candles on a gilt branch, either side of the organ
  for (const q of [-1, 1]) for (const y of [7.5, 27]) { const x = q * (SX - .3), z = SR + .5; M.turn(x, y - 2.4, z - .35, [[1e-3, -.9], [.16, -.5], [.3, 0], [.14, .5], [1e-3, .9]], 1, .5, 1, 14); for (const k of [-1, 0, 1]) { M.tube(t => [x + k * .85 * Math.sin(t * 1.57), y - 2.3 - .55 * Math.sin(t * 3.14) + (k ? .55 : 1) * t * 1.0, z + .1 + .35 * t], .05, 14, 1, 6); candles.push([x + k * .85, y - (k ? .32 : -.1), z + .45]); } }
  for (const [x, y, z] of candles) { M.cyl(x, y - .85, y - .12, z, .06, .06, 0, 8); M.turn(x, y - .9, z, [[.05, -.1], [.2, 0], [.22, .08], [.06, .1]], 1, 1, 1, 10); }
  // stair winding up the far shaft
  const steps = 128; for (let i = 0; i < steps; i++) { const a = i / 16 * Math.PI * 2, y = -32 + 64 * i / steps, g = new T.BoxGeometry(1.55, .16, .78); g.translate(SR + .75, 0, 0).rotateY(-a).translate(-SX, y, 0); M.add(g, .2); const c = new T.CylinderGeometry(.03, .03, 1.05, 5); c.translate(SR + 1.45, .55, 0).rotateY(-a).translate(-SX, y, 0); M.add(c, .2); }
  M.tube(t => { const a = t * 8 * Math.PI * 2; return [-SX + Math.cos(a) * (SR + 1.45), -32 + 64 * t + 1.08, Math.sin(a) * (SR + 1.45)]; }, .06, 420, 1, 5);
  for (let i = 0; i < 8; i++) candles.push([-SX + .2, -28 + i * 8, SR + 1.7]);

  const group = new T.Group(); group.position.y = idx * FLOOR; const stone = new T.Mesh(M.done(), mat.stone); group.add(stone);
  const bg = new T.BoxGeometry(1, 1, .62); bg.setAttribute('aM', new T.Float32BufferAttribute(new Float32Array(24), 1)); const bk = new T.InstancedMesh(bg, mat.book, books.length), O = new T.Object3D(); books.forEach(([x, y, z, w, h, tilt], i) => { O.position.set(x, y, z); O.scale.set(w, h, 1); O.rotation.z = tilt; O.updateMatrix(); bk.setMatrixAt(i, O.matrix); }); group.add(bk);
  const at = (n, f) => new T.InstancedBufferAttribute(new Float32Array(pipes.flatMap(f)), n), glow = new T.InstancedBufferAttribute(new Float32Array(pipes.length), 1); glow.setUsage(T.DynamicDrawUsage);
  const cyl = new T.CylinderGeometry(1, 1, 2, 28, 10, true).translate(0, 1, 0), pg = new T.InstancedBufferGeometry(); pg.index = cyl.index; for (const k in cyl.attributes) pg.setAttribute(k, cyl.attributes[k]); pg.setAttribute('iPos', at(4, p => [p.x, p.y, p.z, p.yaw])); pg.setAttribute('iDim', at(4, p => [p.r, p.foot, p.body, p.row])); pg.setAttribute('iGlow', glow); pg.instanceCount = pipes.length; const pm = new T.Mesh(pg, mat.pipe); group.add(pm);
  const fl = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(1, 1); fl.index = pl.index; for (const k in pl.attributes) fl.setAttribute(k, pl.attributes[k]); fl.setAttribute('iC', new T.InstancedBufferAttribute(new Float32Array(candles.flat()), 3)); fl.instanceCount = candles.length; const fm = new T.Mesh(fl, mat.flame); fm.renderOrder = 6; group.add(fm);
  for (const m of group.children) m.frustumCulled = false;
  const front = pipes.map((p, i) => [p, i]).filter(e => !e[0].row).sort((a, b) => b[0].body * b[0].r - a[0].body * a[0].r).map(e => e[1]);
  return { group, pipes, front, glow, target: new Float32Array(pipes.length) };
}

/* ---------- sky, title, light ---------- */
const QV = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const SKY_FS = COMMON + /* glsl */`varying vec2 vU;uniform vec2 uRes,uSun;uniform float uSunR;uniform float uRoll,uSky;
void main(){vec2 p=(vU-.5)*vec2(uRes.x/uRes.y,1.);float c=cos(uRoll),s=sin(uRoll);p=mat2(c,-s,s,c)*p;vec2 q=p-uSun;float r=length(q),a=atan(q.y,q.x);
  float n=texture(uNoise,vec3(p*vec2(.55,1.5)+vec2(uT*.004,0.),uT*.004)).r,m=texture(uNoise,vec3(p*vec2(1.6,4.)+vec2(uT*.007,0.),.5)).r;
  float cl=smoothstep(.46,.80,n*.78+m*.22);
  // rays cut like Dore: fine arcs around the sun, bent by cloud
  float lum=.40+.56*exp(-max(r-uSunR,0.)*3.6)-cl*.30*smoothstep(.16,.6,r);lum-=.20*(1.-smoothstep(-.5,.1,p.y));lum-=.16*smoothstep(.7,1.5,r);
  float sp=uPx*1.02/uRes.y;float h=cutS(r+n*.045,lum,sp);float R0=uSunR;float disc=1.-smoothstep(R0,R0+.002,r);float rim=1.;
  float tn=mix(h,lum,.34);tn=mix(tn,1.,disc);vec4 d=vec4(mix(INKD,PAPER*1.02,tn),1.);vec3 col=mix(NIGHT,d.rgb*mix(vec3(1.,.62,.36),vec3(1.),uSky),uSky);gl_FragColor=vec4(col,1.);}`;
// the glory at the very top: carved rays around an open eye of light
const GLORY_FS = /* glsl */`varying vec2 vU;void main(){vec2 p=(vU-.5)*2.;float r=length(p),a=atan(p.y,p.x);float n=texture(uNoise,vec3(cos(a)*1.4,sin(a)*1.4,uT*.01)).r;
  float k=floor(a/6.2832*72.);float h=fract(sin(k*91.7)*47.3);float len=.55+.42*h;float ray=smoothstep(len,len-.12,r);float edge=abs(fract(a/6.2832*72.)-.5)*2.;
  float lum=ray*(.95-.55*edge)*(1.-r*.55)+exp(-r*r*16.)*1.4+.12*n*(1.-r);lum*=step(r,.99);float w=.75-.6*exp(-r*r*18.);vec4 c=ink(lum,w,a*3.,r*4.);float al=smoothstep(.02,.12,lum);gl_FragColor=vec4(c.rgb*(1.+.7*exp(-r*r*20.)),al);}`.replace('smoothstep(len,len-.12,r)', '(1.-smoothstep(len-.12,len,r))');
const TITLE_FS = /* glsl */`varying vec2 vU;uniform sampler2D uA;uniform vec4 uBox;uniform float uStretch,uGone,uIn,uCutY;uniform vec2 uRes;
void main(){vec2 p=vU*uRes;float u=(p.x-uBox.x)/uBox.z,v=(p.y-uBox.y)/uBox.w;if(u<0.||u>1.||v<0.)discard;
  // the letters are cut at mid height and their stems drawn upward like roads
  float e=uStretch*(.55+.9*fract(sin(floor(u*34.)*12.98)*43.7));e=max(uStretch*.6,e*step(.001,uStretch));float t=v<uCutY?v:v<uCutY+e?uCutY:v-e;if(t>1.)discard;float a=texture2D(uA,vec2(u,t)).r;
  float n=texture(uNoise,vec3(p*.004,.3)).r;float on=smoothstep(0.,.15,uIn*1.3-u-n*.15);a*=on*(1.-smoothstep(0.,.3,uGone*1.35-n*.5-.05));if(a<.01)discard;
  float line=mix(1.,.80+.20*step(.4,fract(p.y/uPx*.8)),smoothstep(0.,.4,uStretch));gl_FragColor=vec4(mix(INKD,PAPER,(1.-line)*.6),a);}`;
const down = 'varying vec2 vU;uniform sampler2D uA;uniform vec2 uPx;uniform float uK;void main(){vec3 c=(texture2D(uA,vU+uPx*vec2(.5,.5)).rgb+texture2D(uA,vU+uPx*vec2(-.5,.5)).rgb+texture2D(uA,vU+uPx*vec2(.5,-.5)).rgb+texture2D(uA,vU+uPx*vec2(-.5,-.5)).rgb)*.25;if(uK>0.)c*=smoothstep(uK,uK*2.,max(c.r,c.g));gl_FragColor=vec4(min(c,vec3(8.)),1.);}';
const upS = 'varying vec2 vU;uniform sampler2D uA,uB;uniform vec2 uPx;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=texture2D(uA,vU+uPx*vec2(float(x),float(y))).rgb*w;}gl_FragColor=vec4(c/16.*.9+texture2D(uB,vU).rgb,1.);}';
const LAST = COMMON + 'varying vec2 vU;uniform sampler2D uA,uB;uniform vec2 uRes;uniform float uFoot,uTall,uBloom;void main(){vec3 x=texture2D(uA,vU).rgb;if(isnan(x.r+x.g+x.b))x=vec3(0.);x+=texture2D(uB,vU).rgb*uBloom*vec3(1.,.80,.58);vec2 c=vU-.5;float v=smoothstep(.30,.95,length(c*vec2(1.1,1.)));vec2 g=gl_FragCoord.xy;float fib=texture(uNoise,vec3(g*vec2(.0021,.0067),.7)).r*.6+texture(uNoise,vec3(g*.021,.1)).r*.4;x*=mix(1.,.90+.2*fib,mix(.6,1.,uDay));x=mix(x,x*mix(vec3(.34,.24,.18),vec3(.42,.27,.16),uDay),v);float ft=mix((1.-smoothstep(.12,.40,vU.x))*max(1.-smoothstep(.22,.66,vU.y),smoothstep(.68,.90,vU.y)),1.-smoothstep(.20,.50,vU.y),uTall)*uFoot*(1.-uDay);ft=clamp(ft*1.25,0.,1.);x*=1.-.93*ft;x=min(x,vec3(1.6));x=x/(1.+max(x-.8,0.)*.55);x=pow(max(x,0.),vec3(1./2.2));float n=fract(sin(dot(g+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(x+(n-.5)*.03,1.);}';

function noiseTexture() {
  const n = 48, d = new Uint8Array(n ** 3), f = new Float32Array(n ** 3); let s = 1234; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [c, a] of [[4, .5], [8, .28], [16, .15], [24, .07]]) { const g = Float32Array.from({ length: c ** 3 }, R), at = (x, y, z) => g[(z % c) * c * c + (y % c) * c + x % c], S = t => t * t * (3 - 2 * t);
    for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const X = x / n * c, Y = y / n * c, Z = z / n * c, x0 = X | 0, y0 = Y | 0, z0 = Z | 0, u = S(X - x0), v = S(Y - y0), w = S(Z - z0); f[i] += a * mix(mix(mix(at(x0, y0, z0), at(x0 + 1, y0, z0), u), mix(at(x0, y0 + 1, z0), at(x0 + 1, y0 + 1, z0), u), v), mix(mix(at(x0, y0, z0 + 1), at(x0 + 1, y0, z0 + 1), u), mix(at(x0, y0 + 1, z0 + 1), at(x0 + 1, y0 + 1, z0 + 1), u), v), w); } }
  for (let i = 0; i < f.length; i++) d[i] = clamp((f[i] - .5) * 1.7 + .5) * 255;
  const t = new T.Data3DTexture(d, n, n, n); t.format = T.RedFormat; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

/* ---------- the man: a paper silhouette drawn afresh for every step ---------- */
function drawMan(x, W, H, ph, day, lampOn) {
  const s = H / 2.25, X = v => W * .46 + v * s, Y = v => H - 6 - v * s; x.clearRect(0, 0, W, H); const body = day > .5 ? '#0e0906' : `rgb(${mix(74, 14, day * 1.6) | 0},${mix(44, 9, day * 1.6) | 0},${mix(24, 6, day * 1.6) | 0})`, P = (pts, c = body) => { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b))); x.closePath(); x.fill(); };
  const leg = f => { const h = .40 * Math.sin(f) + .05, k = .10 + .95 * Math.max(0, Math.cos(f + .3)) ** 1.7; return { h, k, kx: Math.sin(h) * .46, ky: -Math.cos(h) * .46, fx: Math.sin(h) * .46 + Math.sin(h - k) * .45, fy: -Math.cos(h) * .46 - Math.cos(h - k) * .45, a: h - k }; };
  const A = leg(ph), B = leg(ph + Math.PI), hip = Math.max(-A.fy, -B.fy) + .07, limb = (x0, y0, x1, y1, w0, w1) => { x.strokeStyle = body; x.lineCap = 'round'; const n = 8; for (let i = 0; i < n; i++) { x.lineWidth = mix(w0, w1, i / n) * s; x.beginPath(); x.moveTo(X(mix(x0, x1, i / n)), Y(mix(y0, y1, i / n))); x.lineTo(X(mix(x0, x1, (i + 1) / n)), Y(mix(y0, y1, (i + 1) / n))); x.stroke(); } };
  for (const L of [B, A]) { limb(0, hip, L.kx, hip + L.ky, .20, .15); limb(L.kx, hip + L.ky, L.fx, hip + L.fy, .14, .085); const t = L.a * .75 + (L.fy + hip > .1 ? -.35 : 0), c = Math.cos(t), n = Math.sin(t), fx = L.fx, fy = hip + L.fy; P([[-.09, .03], [.02, .06], [.12, 0], [.21, -.045], [.2, -.075], [-.08, -.075]].map(([a, b]) => [fx + a * c - b * n, fy + a * n + b * c])); }
  const bob = hip + .02, ln = .05, front = Math.max(A.kx, B.kx), rear = Math.min(A.kx, B.kx), sw = Math.sin(ph * 2) * .03;
  // long coat, open at the back, moving a little behind the legs
  x.fillStyle = body; x.beginPath(); x.moveTo(X(-.17 + ln), Y(bob + .50)); x.quadraticCurveTo(X(-.24), Y(bob + .22), X(-.17), Y(bob + .02)); x.quadraticCurveTo(X(rear * .8 - .15), Y(bob - .24), X(rear * .85 - .17 + sw), Y(bob - .50 + Math.abs(sw))); x.quadraticCurveTo(X((rear + front) / 2), Y(bob - .43), X(front * .8 + .08), Y(bob - .46)); x.quadraticCurveTo(X(front * .8 + .1), Y(bob - .18), X(.13), Y(bob + .05)); x.quadraticCurveTo(X(.22), Y(bob + .30), X(.16 + ln), Y(bob + .52)); x.quadraticCurveTo(X(.05 + ln), Y(bob + .64), X(-.17 + ln), Y(bob + .50)); x.fill();
  P([[-.1 + ln, bob + .54], [-.115 + ln, bob + .70], [.02 + ln, bob + .66], [.13 + ln, bob + .70], [.11 + ln, bob + .52]]);
  const hx = .06 + ln, hy = bob + .79; x.beginPath(); x.ellipse(X(hx), Y(hy), .098 * s, .125 * s, .12, 0, 7); x.fill(); P([[hx + .08, hy + .04], [hx + .128, hy - .015], [hx + .092, hy - .03], [hx + .10, hy - .075], [hx + .05, hy - .11]]);
  // wide hat
  P([[hx - .165, hy + .06], [hx - .09, hy + .075], [hx - .098, hy + .235], [hx - .03, hy + .25], [hx + .08, hy + .24], [hx + .088, hy + .08], [hx + .165, hy + .07], [hx + .15, hy + .042], [hx, hy + .05]]);
  // scarf, the one red thing
  x.fillStyle = day > .5 ? '#6d1712' : '#7a1c14'; x.beginPath(); const sc = i => [-.06 - i * .085, bob + .655 - i * .035 + Math.sin(ph * 1 - i * .75) * .012 * i]; x.moveTo(X(.13 + ln), Y(bob + .665)); x.lineTo(X(.12 + ln), Y(bob + .60)); for (let i = 0; i <= 7; i++) { const [a, b] = sc(i); x.lineTo(X(a), Y(b - .045)); } for (let i = 7; i >= 0; i--) { const [a, b] = sc(i); x.lineTo(X(a), Y(b + .035)); } x.closePath(); x.fill();
  // arm and lantern
  const sway = Math.sin(ph) * .05, hxx = .40 + sway * .6, hyy = bob + .34; limb(.02 + ln, bob + .52, .20, bob + .27, .13, .11); limb(.20, bob + .27, hxx, hyy, .10, .07); const lx = hxx + sway * .5, ly = hyy - .30; x.strokeStyle = body; x.lineWidth = .014 * s; x.beginPath(); x.moveTo(X(hxx), Y(hyy)); x.lineTo(X(lx), Y(ly + .12)); x.stroke();
  P([[lx - .065, ly + .09], [lx, ly + .145], [lx + .065, ly + .09]]); P([[lx - .06, ly - .11], [lx - .06, ly - .08], [lx + .06, ly - .08], [lx + .06, ly - .11]]); x.fillStyle = `rgba(255,${lampOn ? 190 : 214},${lampOn ? 96 : 150},1)`; x.fillRect(X(lx - .045), Y(ly + .09), .09 * s, .17 * s); x.fillStyle = body; for (const q of [-.052, -.004, .044]) x.fillRect(X(lx + q), Y(ly + .1), .009 * s, .19 * s);
  if (day < .6) { x.globalCompositeOperation = 'source-atop'; const g = x.createRadialGradient(X(lx), Y(ly), 0, X(lx), Y(ly), .62 * s); g.addColorStop(0, 'rgba(255,190,110,.95)'); g.addColorStop(.35, 'rgba(240,150,70,.5)'); g.addColorStop(1, 'rgba(200,110,40,0)'); x.fillStyle = g; x.globalAlpha = 1 - day; x.fillRect(0, 0, W, H); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  return [(X(lx) - W / 2) / s, ly];
}

/* ---------- the world ---------- */
export function createWorld(canvas, count) {
  const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.outputColorSpace = T.LinearSRGBColorSpace; R.autoClear = false; U.uNoise.value = noiseTexture(); let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .5, 700), v = x => ({ value: x }), TOP = (count - 1) * FLOOR; U.uTop.value = TOP; U.uGloryY.value = TOP + 27;
  // long lines
  const L = [[SX, 0, SR, -1], [-SX, 0, SR, .35]]; for (const [dx, z, r] of [[-1.35, 1.15, .42], [1.35, 1.15, .42]]) L.push([-SX + dx, z, r, .4], [SX - dx * 1, -1.2 + z * .0, r * .9, .3]);
  for (let i = 0; i < 25; i++) { const x = 12.2 - i * 1.02; L.push([x + (rnd() - .5) * .3, -7.5 - rnd() * 9, .34 + rnd() * .62, clamp(i / 25 * .8 + rnd() * .2)]); }
  for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1; L.push([s * (19.5 + (i >> 1) * 2.3 + rnd()), -10 - rnd() * 16, .5 + rnd() * .9, .3 + rnd() * .7]); }
  const lg = new T.InstancedBufferGeometry(), lc = new T.CylinderGeometry(1, 1, TOP + 420, 30, 1, true).translate(0, TOP / 2 - 60, 0); lg.index = lc.index; for (const k in lc.attributes) lg.setAttribute(k, lc.attributes[k]); lg.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array(L.flat()), 4)); lg.instanceCount = L.length;
  const long = new T.Mesh(lg, shader(LONG_VS, LONG_FS, { uSpan: v(new T.Vector2(-150, TOP + 80)) })); long.frustumCulled = false; scene.add(long);
  const mat = { stone: shader(STONE_VS, STONE_FS, { uBook: v(0) }), book: shader(STONE_VS, STONE_FS, { uBook: v(1) }), pipe: shader(PIPE_VS, PIPE_FS),
    flame: shader('attribute vec3 iC;varying vec2 vU;varying float vS;void main(){vU=uv*2.-1.;vS=fract(sin(iC.x*7.1+iC.y*3.3)*43.);vec4 c=viewMatrix*modelMatrix*vec4(iC,1.);c.xy+=(uv-.5)*3.4;gl_Position=projectionMatrix*c;}', 'varying vec2 vU;varying float vS;void main(){float fl=.86+.14*sin(uT*(7.+vS*5.)+vS*40.)*sin(uT*3.1+vS*9.);vec2 p=vU*1.7;float r=length(p);vec2 q=vec2(p.x+sin(uT*4.+vS*20.+p.y*6.)*.012,p.y-.03);float core=1.-smoothstep(.0,.055,length(q*vec2(1.,.42))-.03);float a=(.34*exp(-r*3.2)+.15*exp(-r*1.3))*(1.-smoothstep(1.2,1.7,r));gl_FragColor=vec4(FIRE*a*fl+vec3(1.,.82,.5)*core*2.6,1.)*(1.-uDay);}', {}, { blending: T.AdditiveBlending, transparent: true, depthWrite: false }) };
  const organs = ORGANS.slice(0, count).map((o, i) => { const f = buildFloor(o, i, mat, rnd); scene.add(f.group); return f; });
  const glory = new T.Mesh(new T.PlaneGeometry(38, 38), shader('varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', GLORY_FS, {}, { transparent: true, depthWrite: false })); glory.position.set(0, U.uGloryY.value, -5.8); glory.renderOrder = 4; scene.add(glory);
  // the man
  const mc = document.createElement('canvas'); mc.width = 330; mc.height = 440; const mx = mc.getContext('2d'), mt = new T.CanvasTexture(mc); mt.colorSpace = T.SRGBColorSpace; mt.generateMipmaps = true; mt.minFilter = T.LinearMipmapLinearFilter; mt.anisotropy = 4;
  const mh = 2.25, mw = mh * 330 / 440, man = new T.Mesh(new T.PlaneGeometry(mw, mh), new T.MeshBasicMaterial({ map: mt, transparent: true, side: T.DoubleSide, depthWrite: false })); man.rotation.z = Math.PI / 2; man.renderOrder = 7; scene.add(man);
  const halo = new T.Mesh(new T.PlaneGeometry(9, 9), shader('varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', 'varying vec2 vU;void main(){float r=length(vU);gl_FragColor=vec4(FIRE*(.24*exp(-r*7.)+.15*exp(-r*2.6))*(1.-smoothstep(.7,1.,r))*(1.-uDay*.8),1.);}', {}, { blending: T.AdditiveBlending, transparent: true, depthWrite: false })); halo.renderOrder = 8; scene.add(halo);
  // screens
  const tc = document.createElement('canvas'), tt = new T.CanvasTexture(tc); tt.generateMipmaps = false; tt.minFilter = T.LinearFilter;
  const pass = (fs, u, o = {}) => new T.ShaderMaterial({ vertexShader: QV, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...o });
  const RT = o => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o }), main = RT({ samples: 4, depthBuffer: true }), B = [0, 1, 2, 3, 4].map(() => RT()), Bu = [0, 1, 2, 3].map(() => RT());
  const res = v(new T.Vector2()), mSky = pass(SKY_FS, { ...U, uRes: res, uSun: v(new T.Vector2()), uSunR: v(.27), uRoll: v(0), uSky: v(1) }), mTitle = pass(COMMON + TITLE_FS, { ...U, uA: v(tt), uBox: v(new T.Vector4()), uStretch: v(0), uGone: v(0), uIn: v(0), uCutY: v(.4), uRes: res }, { transparent: true }), mDown = pass(down, { uA: v(null), uPx: v(new T.Vector2()), uK: v(0) }), mUp = pass(upS, { uA: v(null), uB: v(null), uPx: v(new T.Vector2()) }), mLast = pass(LAST, { ...U, uA: v(main.texture), uB: v(Bu[0].texture), uRes: res, uFoot: v(0), uTall: v(0), uBloom: v(.35) });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(); quad.frustumCulled = false; qs.add(quad); const run = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); };

  let w = 1, h = 1, q = 1, dpr = 1; const S = { p: 0, px: 0, py: 0, mx: 0, my: 0, foot: 0, vel: 0, walk: 0, title: 0, ph: 0, ly: null, lift: 0 };
  function title() {
    const tall = w / h < .9, x = tc.getContext('2d'); tc.width = tall ? 1100 : 2048; tc.height = tall ? 640 : 420; x.fillStyle = '#000'; x.fillRect(0, 0, tc.width, tc.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const put = (s, y, px) => { x.font = `${px}px "Manufacturing Consent","Old English Text MT",serif`; const k = tc.width * .96 / x.measureText(s).width; if (k < 1) x.font = `${px * k}px "Manufacturing Consent","Old English Text MT",serif`; x.fillText(s, tc.width / 2, y); };
    if (tall) { put('Ancilla', 270, 300); put('Domini', 570, 300); } else put('Ancilla Domini', 320, 330);
    tt.dispose(); tt.needsUpdate = true; const W = w * dpr, H = h * dpr, bw = tall ? W * .92 : Math.min(W * .62, H * 1.12), bh = bw * tc.height / tc.width; mTitle.uniforms.uBox.value.set((W - bw) / 2, H * (tall ? .60 : .705), bw, bh); mTitle.uniforms.uCutY.value = tall ? (640 - 200) / 640 : (420 - 255) / 420;
  }
  function resize(scale = q) {
    q = scale; w = innerWidth; h = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2) * q; R.setPixelRatio(dpr); R.setSize(w, h, false); const pw = Math.floor(w * dpr), ph = Math.floor(h * dpr), Z = (t, k) => t.setSize(Math.max(2, pw / k | 0), Math.max(2, ph / k | 0));
    Z(main, 1); B.forEach((t, i) => Z(t, 2 ** (i + 1))); Bu.forEach((t, i) => Z(t, 2 ** (i + 1))); res.value.set(pw, ph); U.uPx.value = clamp(ph / 225, 3.2, 8); cam.aspect = w / h; title();
  }
  const look = new T.Vector3(), upv = new T.Vector3();
  function frame(t, dt) {
    U.uT.value = t; const p = S.p, i = clamp(p), asp = w / h, wide = asp > 1; S.mx += (S.px - S.mx) * (1 - Math.exp(-dt * 2)); S.my += (S.py - S.my) * (1 - Math.exp(-dt * 2));
    const roll = (1 - step(.16, .74, i)) * Math.PI / 2, out = step(.10, .92, i), day = 1 - step(.34, .80, i), fl = Math.max(0, p - 1);
    U.uDay.value = day; U.uGrow.value = clamp((i - .12) / .80);
    // where the camera stands: beside the man, then before the whole wall
    const half = wide ? 0 : 1, dist = mix(wide ? 15 : 24, wide ? 42 : Math.max(42, 16.4 / asp / Math.tan(.314)), out), fy = mix(-74, 5.6, step(.12, 1, i)) + fl * FLOOR, cx = mix(EDGE - (wide ? 2.5 : 3.6), wide ? -4.2 : 0, step(.14, .88, i)), glide = clamp(S.vel * .0025, -.05, .05);
    U.uBase.value = Math.max(42, dist); cam.position.set(cx + S.mx * 2.6 * out, fy - (wide ? 7.6 : 20) * out + S.my * 1.6 * out - glide * 20, dist); look.set(cx * mix(1, .62, out), fy + (wide ? 1.6 : -9) * out + glide * 34, 0); upv.set(-Math.sin(roll) + S.mx * .012, Math.cos(roll), 0); cam.up.copy(upv.lengthSq() > .01 ? upv : upv.set(0, 1, 0)); cam.fov = 36 + Math.sin(i * Math.PI) * 10; cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // the man keeps to his road, a little below the centre of the view
    const my = fy + mix(0, 1.2, step(.45, .95, i)) + Math.sin(t * .05) * .4; const dy = S.ly === null ? 0 : my - S.ly; S.ly = my; const idle = (1 - step(.02, .3, i)) * 1.25 * dt; S.walk += idle; U.uWalk.value = -S.walk; const move = idle + clamp(dy, -.16, .16); S.ph += move * 4.3 + (Math.abs(move) < .002 ? 0 : 0);
    const [lx, ly] = drawMan(mx, 330, 440, S.ph, day, 1); mt.needsUpdate = true; const big = mix(1, 1.45, out); man.scale.setScalar(big); const fwd = 1.5 * out; man.position.set(EDGE - mh / 2 * big + .03 - fwd * (EDGE - cx) / dist, my, .25 + fwd); U.uLamp.value.set(EDGE - ly * big, my + lx * big, .9); halo.position.copy(U.uLamp.value);
    organs.forEach((o, k) => { o.group.visible = i > .46 && Math.abs(fl - k) < 1.45; if (!o.group.visible) return; let hot = 0; const g = o.glow.array; for (let j = 0; j < g.length; j++) { const e = o.target[j]; if (g[j] !== e) { const n = g[j] + (e - g[j]) * (1 - Math.exp(-dt * (e > g[j] ? 11 : 2.6))); g[j] = Math.abs(n - e) < .002 ? e : n; hot = 1; } } if (hot) o.glow.needsUpdate = true; });
    glory.visible = fl > count - 2.4; mSky.uniforms.uRoll.value = Math.PI / 2 - roll; mSky.uniforms.uSky.value = day; mSky.uniforms.uSun.value.set(0, wide ? -.10 : -.07); mSky.uniforms.uSunR.value = wide ? .285 : .17;
    const tm = mTitle.uniforms; tm.uIn.value = S.title; tm.uStretch.value = step(.0, .34, i) ** 1.5 * 7; tm.uGone.value = step(.2, .42, i);
    R.setRenderTarget(main); R.clear(); run(mSky, main); if (i < .45) run(mTitle, main); R.setRenderTarget(main); R.render(scene, cam);
    let src = main; B.forEach((g, k) => { mDown.uniforms.uA.value = src.texture; mDown.uniforms.uPx.value.set(1 / src.width, 1 / src.height); mDown.uniforms.uK.value = k ? 0 : .62; run(mDown, g); src = g; }); for (let k = 3, s = B[4]; k >= 0; k--) { mUp.uniforms.uA.value = s.texture; mUp.uniforms.uB.value = B[k].texture; mUp.uniforms.uPx.value.set(1 / s.width, 1 / s.height); run(mUp, Bu[k]); s = Bu[k]; }
    const l = mLast.uniforms; l.uFoot.value += (S.foot - l.uFoot.value) * (1 - Math.exp(-dt * 2)); l.uTall.value = +(w <= 1000 || asp < 1); l.uBloom.value = .36 * (1 - day); run(mLast, null);
  }
  const v3 = new T.Vector3(); function pick(i, X, Y) {
    const o = organs[i]; let best = -1, bd = 1e9; for (const j of o.front) { const p = o.pipes[j], y = p.y + i * FLOOR; v3.set(p.x, y, p.z).project(cam); const x0 = (v3.x + 1) / 2 * w, y0 = (1 - v3.y) / 2 * h; v3.set(p.x + p.r, y + p.foot + p.body, p.z).project(cam); const r = Math.abs((v3.x + 1) / 2 * w - x0) + 3, y1 = (1 - v3.y) / 2 * h; if (Y < y0 + 4 && Y > y1 - 4) { const d = Math.abs(X - x0); if (d < Math.max(r, 9) && d < bd) { bd = d; best = j; } } } return best;
  }
  resize(1); return { S, frame, resize, organs, pick };
}
