import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const qs=new URLSearchParams(location.search),TO=qs.get('to'),FROM=qs.get('from');
const data=await (await fetch('languages.json')).json();
const names=Object.keys(data).filter(k=>data[k]),n=names.length;
const phrase=i=>data[names[i]];
await document.fonts.ready;

// ---- text atlas pages (4096 x 4032 each) ----
const TW=256,TH=36,COLS=16,ROWS=112,PER=COLS*ROWS;
function atlas(p){
  const c=document.createElement('canvas');c.width=TW*COLS;c.height=TH*ROWS;
  const x=c.getContext('2d');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
  for(let k=0;k<PER;k++){const i=p*PER+k;if(i>=n)break;
    const s=phrase(i);let f=26;x.font=f+'px "Noto Sans",system-ui,sans-serif';
    while(x.measureText(s).width>TW-12&&f>10){f-=2;x.font=f+'px "Noto Sans",system-ui,sans-serif';}
    x.fillText(s,(k%COLS+.5)*TW,(Math.floor(k/COLS)+.5)*TH);}
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t;
}

// ---- scene ----
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(innerWidth,innerHeight);document.body.prepend(R.domElement);R.setClearColor(0x000000,1);document.documentElement.style.background=document.body.style.background='#000';
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,100);
C.position.set(0,.5,Math.max(11,9.5/(1.04*C.aspect)));
const O=new OrbitControls(C,R.domElement);
O.target.set(0,-.2,0);O.enableDamping=true;O.autoRotate=true;O.autoRotateSpeed=.8;O.minDistance=1.5;O.maxDistance=24;
addEventListener('resize',()=>{C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix();R.setSize(innerWidth,innerHeight)});
R.domElement.addEventListener('pointerdown',()=>O.autoRotate=false);
R.domElement.addEventListener('pointerup',()=>setTimeout(()=>O.autoRotate=true,3000));

// ---- bouquet geometry: every instance is one phrase ----
const rnd=Math.random,PI=Math.PI,mixf=(a,b,o)=>a+(b-a)*o;
function strip(az,q,t,o,L,W,phi,x0=0,y0=0,z0=0){
  let r=0,y=0;for(let k=0;k<12;k++){const f=phi((q*(k+.5))/12,o);r+=Math.sin(f)*L*q/12;y+=Math.cos(f)*L*q/12;}
  const w=W*Math.sin(PI*Math.pow(q,.7)),ca=Math.cos(az),sa=Math.sin(az);
  const up=.2*t*t*w*o+Math.sin(q*14+az*3)*.02*t*o;
  return [x0+r*ca-sa*t*w,y0+y+up,z0+r*sa+ca*t*w];
}
const pPhi=s=>(q,o)=>mixf(.1+.25*q,.25+2*s*Math.pow(q,1.4),o);
const sPhi=(q,o)=>mixf(.05+.1*q,.2+.7*Math.pow(q,1.2),o);
const lPhi=q=>.9+.9*q;
const rot=(p,tilt,dir)=>{const c=Math.cos(tilt),s=Math.sin(tilt),x1=p[0]*c+p[1]*s,y1=-p[0]*s+p[1]*c,cd=Math.cos(dir),sd=Math.sin(dir);return [x1*cd+p[2]*sd,y1,-x1*sd+p[2]*cd];};
// bloom: x,y,z position, s scale, tilt, dir (lean direction), o openness (0 = bud)
const BL0=[[0,.5,0,.62,.12,1,1],[-1.5,-.2,.3,.54,.75,3.14,1],[1.5,0,-.2,.56,.75,0,.9],[-.5,1.3,-.5,.45,.2,2.5,.08],[.9,1.1,.6,.45,.55,.3,.45],[-.1,-.8,1,.5,.6,-1.57,.8]];
const BL=BL0.map(([x,y,z,s,a,b,c])=>[x*1.15,y*1.15,z*1.15,s*1.3,a,b,c]);
const buf=[...Array(Math.ceil(n/PER))].map(()=>({o:[],b:[],t:[],k:[],q:[],c:[],s:[],g:[],z:[]}));
let id=0;const bins=new Array(200).fill(0);
function add(kind,o,b,Q,T,gate,sz){
  const lang=(id++*7919)%n,B=buf[Math.floor(lang/PER)];
  bins[Math.min(199,Math.floor(gate*200))]+=phrase(lang).trim().split(/\s+/).length;
  B.o.push(...o);B.b.push(...b);B.t.push(lang%PER);B.k.push(kind);B.q.push(Q);B.c.push(T);B.s.push(rnd());B.g.push(gate);B.z.push(sz);
}
BL.forEach(([x,y,z,s,tilt,dir,op])=>{
  const tr=p=>{p=rot(p.map(v=>v*s),tilt,dir);return [p[0]+x,p[1]+y,p[2]+z];};
  // petals
  for(let i=0;i<900;i++){const k=Math.floor(rnd()*6),az=k*1.047+(k%2?0:.08),sh=k%2?.92:1,q=rnd(),t=rnd()*2-1;
    add(0,tr(strip(az,q,t,op,2,.5,pPhi(sh))),tr(strip(az,q,t,0,2,.5,pPhi(sh))),q,t,.9,.5+.55*s);}
  // stamens
  for(let i=0;i<140;i++){const k=Math.floor(rnd()*7),az=k*.9+.3,L=k===6?1.9:1.5,q=rnd();
    add(2,tr(strip(az,q,0,op,L,0,sPhi)),tr(strip(az,q,0,0,L,0,sPhi)),q,0,.9,.5+.5*s);}
  // stem: curved path from the bunch at the bottom up to this bloom
  const p0=[(rnd()-.5)*.3,-3.4,(rnd()-.5)*.3],p1=[x*.9,y-.05,z*.9],c=[(p0[0]+p1[0])/2+(rnd()-.5)*.6,-1,(p0[2]+p1[2])/2+(rnd()-.5)*.6];
  const bez=f=>[0,1,2].map(i=>(1-f)*(1-f)*p0[i]+2*f*(1-f)*c[i]+f*f*p1[i]);
  for(let i=0;i<650;i++){const f=rnd(),p=bez(f),a=rnd()*6.283;
    const pt=[p[0]+Math.cos(a)*.045,p[1],p[2]+Math.sin(a)*.045];add(1,pt,pt,f,0,f*.9,.8);}
  // leaves
  const base=Math.atan2(z,x);
  for(let l=0;l<4;l++){const f=.2+l*.17+rnd()*.05,p=bez(f),az=base+(l%2?1:-1)*(.7+rnd()*.8),L=1.6+rnd()*.6;
    for(let i=0;i<350;i++){const q=rnd(),t=rnd()*2-1,pt=strip(az,q,t,1,L,.36,lPhi,p[0],p[1],p[2]);add(3,pt,pt,q,t,f*.9,.5);}}
});
const U={uTime:{value:0},uGrow:{value:0},uOpen:{value:0}};
const vs=`attribute vec3 aOpen,aBud;attribute float aTile,aKind,aSeed,aS,aT,aGate,aSz;
uniform float uTime,uGrow,uOpen;varying vec2 vUv;varying vec3 vCol;varying float vF;
void main(){
  vec3 p=mix(aBud,aOpen,uOpen);
  p.x+=sin(uTime*1.2+aSeed*30.)*.008;p.z+=cos(uTime*1.1+aSeed*20.)*.008;
  float vis=smoothstep(aGate,aGate+.06,uGrow);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  mv.xy+=position.xy*vec2(.36,.05)*aSz*(.75+aSeed*.5)*vis;
  gl_Position=projectionMatrix*mv;
  float col=mod(aTile,${COLS}.),row=floor(aTile/${COLS}.);
  vUv=vec2((col+uv.x)/${COLS}.,1.-(row+1.)/${ROWS}.+uv.y/${ROWS}.);
  vec3 c;
  if(aKind<.5){
    vec3 deep=vec3(.34,.03,.28),mid=vec3(.60,.09,.44),rim=vec3(.93,.48,.66),throat=vec3(.70,.78,.42);
    c=mix(deep,mid,smoothstep(.0,.6,aS));
    c=mix(c,rim,smoothstep(.55,1.,abs(aT))*.8+smoothstep(.8,1.,aS)*.4);
    c=mix(throat,c,smoothstep(.0,.2,aS));
    c*=.8+aSeed*.35;
  }else if(aKind<1.5){c=vec3(.2,.5,.2)*(.8+aSeed*.4);}
  else if(aKind<2.5){c=aS>.9?vec3(.45,.08,.2):vec3(.95,.88,.72);}
  else{c=mix(vec3(.06,.32,.12),vec3(.2,.58,.26),aSeed)*(.7+.5*aS);if(abs(aT)<.1)c=vec3(.45,.75,.4);}
  vCol=c;vF=clamp(1.4+mv.z*.045,.45,1.);}`;
const fs=`uniform sampler2D uMap;varying vec2 vUv;varying vec3 vCol;varying float vF;
void main(){float a=texture2D(uMap,vUv).a;if(a<.4)discard;gl_FragColor=vec4(vCol*vF,1.);}`;
const A=(arr,s)=>new THREE.InstancedBufferAttribute(new Float32Array(arr),s);
buf.forEach((B,p)=>{
  const g=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));
  g.instanceCount=B.t.length;
  g.setAttribute('aOpen',A(B.o,3));g.setAttribute('aBud',A(B.b,3));g.setAttribute('aTile',A(B.t,1));
  g.setAttribute('aKind',A(B.k,1));g.setAttribute('aS',A(B.q,1));g.setAttribute('aT',A(B.c,1));
  g.setAttribute('aSeed',A(B.s,1));g.setAttribute('aGate',A(B.g,1));g.setAttribute('aSz',A(B.z,1));
  const m=new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:{...U,uMap:{value:atlas(p)}}});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;S.add(mesh);
});

// ---- gift message + loop ----
const msg=document.getElementById('msg'),mt=document.getElementById('mt');
const cum=[];bins.reduce((a,v,i)=>(cum[i]=a+v),0);
const hud=document.createElement('div');
hud.style.cssText='position:fixed;left:16px;top:calc(env(safe-area-inset-top,0px) + 14px);color:#f6c6ea;font:12px system-ui,sans-serif;opacity:.85;pointer-events:none;z-index:5';
hud.innerHTML='words<b style="display:block;font-size:30px;color:#fff;font-weight:600" id="wc">0</b>';
document.body.appendChild(hud);const wc=hud.querySelector('#wc');
const t0=performance.now();let gift=false;
(function loop(){
  const t=(performance.now()-t0)/1000;
  U.uTime.value=t;U.uGrow.value=Math.min(1,t/6);U.uOpen.value=Math.min(1,Math.max(0,(t-5)/7));
  wc.textContent=cum[Math.min(199,Math.floor(U.uGrow.value*200))].toLocaleString();
  if(t>13&&!gift){gift=true;mt.innerHTML=(TO?`For ${TO}`:'Love is the one language everyone speaks')+(FROM?`<small>— ${FROM}</small>`:'');msg.classList.add('on');setTimeout(()=>msg.classList.remove('on'),10000);}
  O.update();R.render(S,C);requestAnimationFrame(loop);
})();
