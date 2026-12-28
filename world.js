// world.js : shared look + town building. Load after three.js, before a page's own script.
const T=THREE,WORLD_SCALE=3.1/1.47;
const SNAP=false; // PS1 vertex snap, one switch for everything
const VS=`
#ifndef UNIT
#define UNIT 1.
#endif
varying vec3 vW;varying vec4 vCw;attribute vec4 aCw;uniform vec2 uRes,uWave;uniform float uSnap,uTime;
void main(){vec3 q=position;if(uWave.y>0.){float k=clamp((q.x-uWave.x)/uWave.y,0.,1.);q.z+=(sin(k*7.-uTime*6.)*.2+sin(k*13.-uTime*9.7)*.06)*k;q.y+=(sin(k*5.-uTime*4.)*.05-.1*k)*k;}vec4 w=modelMatrix*vec4(q,1.);vW=w.xyz*UNIT;vCw=aCw;vec4 p=projectionMatrix*viewMatrix*w;
if(uSnap>.5)p.xy=floor(p.xy/p.w*uRes+.5)/uRes*p.w;gl_Position=p;}`;
const FS=`
#define LIGHT_AMB .6
#define LIGHT_LAMP 4.2
#ifndef UNIT
#define UNIT 1.
#endif
uniform vec3 uCol,uFog;uniform sampler2D uTex;uniform float uExp,uSh;uniform float uWin,uEmit,uTime,uRoad,uAmb,uTile,uBr,uDbg,uTop,uTS;uniform vec4 uL[12];uniform vec3 uC[12];uniform float uCw,uFade;uniform vec4 uFN;uniform float uLM,uLamp,uWinL;uniform vec3 uDay;uniform vec3 uTint;uniform sampler2D uLMap;uniform vec4 uLMr;uniform vec3 uOff;uniform vec3 uFA,uFB;uniform vec2 uFR;varying vec3 vW;varying vec4 vCw;
vec3 T(float t,vec2 f){f=fract(f);vec3 tc=texture2D(uTex,(vec2(mod(t,4.),1.-floor(t/4.))+f*.97+.015)/vec2(4.,2.)).rgb;if(uSh>.5)tc=mix(tc,vec3(.66),.85*smoothstep(7.,17.,length(vW-(cameraPosition*UNIT))));return tc;}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){if(uFade>0.){/* hole-fade: only fragments inside a tube around the camera->Aika line (and in front of her) dither away; radius uFR = (at Aika, at camera) */
vec3 fab=uFB-uFA;float fL=max(length(fab),1e-3);vec3 fdr=fab/fL;vec3 frl=vW-uFA;float fs=dot(frl,fdr);
if(fs<fL-.5){float fr=mix(uFR.y,uFR.x,clamp(fs/fL,0.,1.));float fa=1.-length(frl-fdr*fs)/fr;vec2 fq=mod(floor(gl_FragCoord.xy),2.);float ft=(mod(fq.x*2.+fq.y*3.,4.)+.5)/4.;if(fa*uFade>ft)discard;}}
vec2 dW=fwidth(vW.xz/1.4);
vec3 cr=cross(dFdx(vW),dFdy(vW));vec3 n=dot(cr,cr)>1e-10?normalize(cr):vec3(0.,1.,0.);
vec3 c=uCol*(.8+.4*h(floor((vW.xz-uOff.xz)*1.5)+floor(vW.y*1.5)));vec3 e=vec3(0.);
float sd=1.-abs(n.y),u=abs(n.z)>abs(n.x)?vW.x-uOff.x:vW.z-uOff.z;
if(uRoad<.5){vec2 uv=(sd>.7?vec2(u,vW.y+9.5):vW.xz-uOff.xz)/(4.*uTS);if(uTile>1.5&&uTile<2.5&&sd>.7)uv=vec2(u/6.,(vW.y+9.5)/8.5);c=uCol*T(sd>.7?uTile:uTop,uv)*2.2;if(sd>.7)c*=.6+.4*smoothstep(-9.,4.,vW.y);}
if(uFN.x>.5){/* FENCES: uFN = (variant, link size, weed height, -). 1 chain link, 2 chain link + weeds, 3 wooden planks. Holes are cut away, so you see straight through */
float hy=vW.y+9.5;vec2 fg=vec2(u+hy,u-hy)/max(uFN.y,.1),fgw=fwidth(fg)+1e-4;
if(sd>.5){
if(uFN.x>2.5){float pi=floor(u/.75),pf=fract(u/.75);c=uCol*(.65+.55*h(vec2(pi,3.)))*(1.-.5*step(pf,.05))*(.8+.2*h(vec2(pi,floor(hy*3.))));}
else{vec2 dw=.5-abs(fract(fg)-.5);float wire=max(step(dw.x,max(.07,fgw.x*.8)),step(dw.y,max(.07,fgw.y*.8)));
vec2 fq=mod(floor(gl_FragCoord.xy),2.);float ft=(mod(fq.x*2.+fq.y*3.,4.)+.5)/4.;
if(max(fgw.x,fgw.y)>.3)wire=step(ft,.4);/* too fine to resolve at this distance: screen-door it instead of shimmering */
c=uCol*2.3*(.85+.3*h(floor(vec2(u,hy)*4.)));
if(uFN.z>0.){float wh=uFN.z*(.3+.7*h(vec2(floor(u*2.2),5.)))+.35*h(floor(vec2(u,hy)*5.));if(hy<wh){c=vec3(.07,.2,.06)*(.7+.6*h(floor(vec2(u,hy)*7.)));wire=1.;}}
if(wire<.5)discard;}}}
if(uRoad>.5&&n.y>.8){if(uRoad<1.5){c=uCol*T(4.,vW.xz/4.)*1.3;}
else if(uRoad<2.5){c=uCol*T(5.,vW.xz/4.)*1.3;}else if(uRoad>3.5){{vec2 ckw=dW+.001,cp=vW.xz/1.4;vec2 ci=2.*(abs(fract((cp-.5*ckw)*.5)-.5)-abs(fract((cp+.5*ckw)*.5)-.5))/ckw;float ck=.5-.5*ci.x*ci.y;c=mix(mix(uCol,vec3(.1,.1,.12),ck),(uCol+vec3(.1,.1,.12))*.5,smoothstep(9.,24.,length(vW-(cameraPosition*UNIT))));}}}
if(uCw>.5&&uCw<1.5&&min(vCw.z,vCw.w)>.1){/* crosswalk ladder: vCw = (metres along UV u, along UV v, band size along u, along v); rails run down both long edges, rungs cross the thin side, the gaps are cut away to the asphalt */
bool tu=vCw.z<vCw.w;
float th=tu?vCw.z:vCw.w;
float Ln=tu?vCw.w:vCw.z;
float tt=tu?vCw.x:vCw.y;
float ss=tu?vCw.y:vCw.x;
float rail=.18*th;
float nr=max(1.,floor((Ln-1.05)/2.45+.5));
float kk=Ln/(nr*1.4+(nr+1.)*1.05);
float rg=1.4*kk;
float gg=1.05*kk;
float sp=ss-gg;
float ix=floor(sp/(rg+gg));
float wr=sp-ix*(rg+gg);
if(!(min(tt,th-tt)<rail||(sp>=0.&&ix<nr&&wr<rg)))discard;
c=uCol*(.82+.3*h(floor(vW.xz*2.2)));if(h(floor(vW.xz*5.)+7.)>.94)c*=.55;}
if(uCw>1.5){/* speed bump: black/yellow bars across the width, repeating along the long axis; an odd count so both ends are yellow */
float sl=max(vCw.z,vCw.w);
float sa=(vCw.z>=vCw.w)?vCw.x:vCw.y;
float nb=floor(sl/1.9)*2.+1.;
float bi=min(floor(sa/(sl/nb)),nb-1.);
c=(mod(bi,2.)<.5?uCol:vec3(.07,.07,.09))*(.85+.25*h(floor(vW.xz*2.2)));}
vec3 l=(vec3(.15,.18,.3)+vec3(.1,.13,.26)*(n.y*.5+.5)+vec3(.12,.14,.24)*max(dot(n,normalize(vec3(.3,.8,.4))),0.))*uBr+vec3(uAmb);
if(uLM>.5){/* outdoors: night ambient + baked lamp/neon map, sampled a little out along the normal so walls catch the lamp in front */
vec3 lm=texture2D(uLMap,(vW.xz+n.xz*2.-uLMr.xy)*uLMr.zw).rgb;l=l*uTint*LIGHT_AMB+lm*LIGHT_LAMP*uLamp*(1.-.85*smoothstep(3.,16.,vW.y));}
if(uLM<.5)l*=mix(vec3(1.),uDay,uWinL);
for(int i=0;i<12;i++){vec3 d=uL[i].xyz-vW;l+=uC[i]*uL[i].w/(1.+dot(d,d)*.004);}
if(uWin>0.&&sd>.7){vec2 g=vec2(u/2.4,(vW.y+9.5)/2.8),f=fract(g),id=floor(g)+uWin*7.;
float w=step(.2,f.x)*step(f.x,.8)*step(.2,f.y)*step(f.y,.8);float on=step(.8,h(id));
c=mix(c,c*.35,w*(1.-on));e+=w*on*vec3(1.,.72,.35)*.9;}
e+=uEmit*vec3(.9,.05,.12)*(.35+.35*sin(uTime*3.));
vec3 col=c*l*uExp+e;float d=length(vW-(cameraPosition*UNIT));col=mix(col,uFog,1.-exp(-d*d*.00006));
if(uDbg>.5&&uDbg<1.5)col=c;else if(uDbg>1.5&&uDbg<2.5)col=n*.5+.5;else if(uDbg>2.5)col=l*.3;
if(uSh>.5&&uDbg<.5){vec3 k=vec3(.6);col=mix(col,k+(1.-k)*(1.-exp(-max(col-k,0.)/(1.-k))),step(k,col));}
vec2 q=mod(gl_FragCoord.xy,2.);float t=(mod(q.x*2.+q.y*3.,4.)+.5)/4.-.5;
col=floor(col*31.+.5+t)/31.;gl_FragColor=vec4(col,1.);}`;
const FOG=new T.Color(.03,.04,.09);
const U={uFA:{value:new T.Vector3()},uFB:{value:new T.Vector3()},uFR:{value:new T.Vector2(1.2,2.8)},uExp:{value:1},uSh:{value:0},uBr:{value:3.2},uDbg:{value:0},uTime:{value:0},uRes:{value:new T.Vector2()},uFog:{value:FOG},uLM:{value:0},uWinL:{value:0},uDay:{value:new T.Vector3(1,1,1)},uLamp:{value:1},uTint:{value:new T.Vector3(1,1,1)},uLMap:{value:null},uLMr:{value:new T.Vector4()},
 uL:{value:Array.from({length:12},()=>new T.Vector4())},uC:{value:Array.from({length:12},()=>new T.Vector3())}};
const mat=(c,w=0,e=0,r=0,a=0,sn=0,t=0,tp=1,ts=1)=>new T.ShaderMaterial({uniforms:{...U,uWave:{value:new T.Vector2()},uCw:{value:0},uFade:{value:0},uFN:{value:new T.Vector4()},uOff:{value:new T.Vector3()},uCol:{value:new T.Color(...c)},uWin:{value:w},uEmit:{value:e},uRoad:{value:r},uAmb:{value:a},uSnap:{value:SNAP?sn:0},uTile:{value:t},uTop:{value:tp},uTS:{value:ts}},vertexShader:VS,fragmentShader:FS,side:T.DoubleSide,extensions:{derivatives:true}});
const STATION_COLS={boardcream:[.88,.85,.78,6],boarddark:[.17,.17,.19,6],micred:[.79,.1,.07,6],pad1:[.76,.2,.12,6],pad2:[.85,.48,.12,6],pad3:[.82,.72,.12,6],pad4:[.2,.62,.32,6],pad5:[.17,.43,.76,6],pad6:[.5,.23,.67,6],screenmain:[.06,.22,.18,6],'@soundproof':[.14,.14,.17,6],'@wall':[.35,.28,.22,0],door:[.4,.3,.22,0],onair:[.9,.1,.15,6],desk:[.45,.3,.2,0],mixer:[.2,.2,.24,6],turntable:[.18,.18,.2,6],clock:[.9,.9,.8,6],lawnchair:[.3,.6,.4,3],chair:[.35,.2,.2,6],crate:[.2,.2,.25,3],records:[.15,.15,.18,6],cassette:[.8,.6,.2,6],casette:[.8,.6,.2,6],headphones:[.2,.2,.25,6],phone:[.7,.7,.65,6],mic:[.5,.5,.55,3],filecabinet:[.4,.45,.4,3],shelves:[.4,.28,.2,0],partition:[.4,.4,.45,3],trash:[.3,.3,.3,3],box:[.55,.42,.28,6],biggulp:[.9,.3,.5,6],soda:[.8,.2,.2,6],backpack:[.3,.5,.7,6],foldingtable:[.5,.4,.3,0],carts:[.4,.4,.45,3],wire:[.1,.1,.1,6],albumcover:[.8,.3,.5,6],bark:[.35,.25,.18,0],beige:[.62,.56,.48,1],blackcloth:[.12,.12,.14,6],blackleather:[.1,.1,.12,6],black:[.12,.12,.14,6],cardboard:[.6,.45,.3,6],cassettetape:[.8,.6,.2,6],clockfaces:[.9,.9,.8,6],clockpost:[.5,.5,.55,3],goldmetal:[.85,.7,.25,3],interiordoors:[.45,.38,.32,0],jazzcup:[.3,.6,.7,6],leaves:[.2,.5,.25,6],linolium:[.5,.48,.45,2],mattemetal:[.5,.52,.56,3],metal:[.75,.78,.8,3],milkcrate:[.2,.2,.25,3],planterpot:[.5,.3,.2,0],purple:[.45,.2,.55,6],sodacan:[.8,.2,.2,6],tamface:[.9,.75,.65,6],tamskin:[.9,.75,.65,6],teal:[.15,.5,.5,0],tunerandneedle:[.7,.7,.65,3],videoshelves:[.4,.3,.22,0],walls:[.5,.42,.35,1],whitehair:[.9,.9,.85,6],wood:[.45,.3,.18,0],circle003:[.55,.5,.45,3]},STATION_DEF=[.5,.45,.4,6];
// Outdoor light map: every lamp is a soft coloured circle seen from above. add() any time; at() reads the light at a spot.
function makeLightMap(x0,z0,x1,z1){
 const S=1024,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,S,S);
 const tx=new T.CanvasTexture(c);tx.flipY=false;tx.generateMipmaps=false;tx.minFilter=tx.magFilter=T.LinearFilter;
 U.uLMap.value=tx;U.uLMr.value.set(x0,z0,1/(x1-x0),1/(z1-z0));U.uLM.value=1;let px=null;
 return{add(x,z,r,rgb,a){const sx=S/(x1-x0),sz=S/(z1-z0);g.save();g.globalCompositeOperation='lighter';g.translate((x-x0)*sx,(z-z0)*sz);g.scale(sx,sz);
   const q=g.createRadialGradient(0,0,0,0,0,r);[[0,1],[.35,.6],[.7,.16],[1,0]].forEach(([s,k])=>q.addColorStop(s,'rgba('+rgb+','+a*k+')'));g.fillStyle=q;g.fillRect(-r,-r,r*2,r*2);g.restore();tx.needsUpdate=true;px=null},
  at(x,z){px=px||g.getImageData(0,0,S,S).data;const i=(cl((z-z0)/(z1-z0)*S|0,0,S-1)*S+cl((x-x0)/(x1-x0)*S|0,0,S-1))*4;return[(px[i]||0)/255,(px[i+1]||0)/255,(px[i+2]||0)/255]}};
}
// How much of the sky's light gets in through each room's windows (0 = none). Night is always unchanged.
const WINDOW_LIGHT={diner:.35,laundromat:.35,convenience:.35,video:.3,aptlobby:0,bar:0,apartment:.15,station:.08};
// Gives a room's materials their own lighting, so it looks the same from the street as from inside.
function ownLight(meshes,r,win){const br={value:r.light},exp=r.exp===undefined?1:r.exp,k=Math.min(r.light,4)-1,
  own={uLM:{value:0},uBr:br,uWinL:{value:win},uExp:{value:exp},uSh:{value:r.exp===undefined?0:1},uFog:{value:new T.Color(.03+.05*k,.04+.06*k,.09+.12*k)},
  uL:{value:Array.from({length:12},(_,n)=>{const l=r.lights[n];return l?new T.Vector4(l.p.x,l.p.y,l.p.z,l.i):new T.Vector4()})},
  uC:{value:Array.from({length:12},(_,n)=>{const l=r.lights[n];return l?new T.Vector3(l.c.r,l.c.g,l.c.b):new T.Vector3()})}};
 meshes.forEach(o=>{const u=o.material&&o.material.uniforms;if(u&&u.uBr){Object.assign(u,own);o.material.dispose()}});r.bright=br}
// ===== TIMES OF NIGHT (edit freely). br = overall ambient, tint = ambient colour, lamp = lamps + neon strength,
// fog = haze and sky colour, sky = multiplier on the distant skyline, aika = her base light
const TIMES={
 dusk:    {br:2.0,tint:[1.5,.9,.8],   lamp:.55,fog:[.20,.10,.14], sky:[7,3.4,2.2],aika:.9},
 twilight:{br:1.4,tint:[1.05,.9,1.25],lamp:.85,fog:[.08,.07,.17], sky:[2.8,2.2,2.4],aika:.7},
 night:   {br:1.0,tint:[1,1,1],       lamp:1,  fog:[.03,.04,.09], sky:[1,1,1],aika:.6},
 deepnight:{br:.7,tint:[.8,.95,1.15], lamp:1,  fog:[.015,.022,.055],sky:[.6,.65,.75],aika:.5},
 predawn: {br:1.15,tint:[.8,1.05,1.3],lamp:.85,fog:[.07,.11,.19], sky:[2,2.5,2.4],aika:.65},
 dawn:    {br:2.2,tint:[1.35,1.05,.9],lamp:.35,fog:[.30,.20,.20], sky:[10,5.5,3.2],aika:.95}};
let TIME='night';
function setTime(name,sc){const t=TIMES[name];if(!t)return;TIME=name;U.uBr.value=t.br;U.uTint.value.set(...t.tint);U.uLamp.value=t.lamp;U.uDay.value.set(...t.tint).multiplyScalar(t.br);FOG.setRGB(...t.fog);
 sc.traverse(o=>{if(o.userData.sky)o.material.color.setRGB(...t.sky);if(o.userData.lampFx)o.material.opacity=t.lamp})}
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
function makeAtlas(){
 {const cv=document.createElement('canvas');cv.width=256;cv.height=128;const x=cv.getContext('2d');let sd=3;
  const r=()=>(sd=sd*16807%2147483647)/2147483647,g=v=>'rgb('+v+','+v+','+(v+8)+')',R=(a,b,w,h,v)=>{x.fillStyle=g(v|0);x.fillRect(a|0,b|0,Math.max(1,w|0),Math.max(1,h|0))};
  for(let t=0;t<8;t++){const ox=t%4*64,oy=(t>>2)*64,S=(n,lo,hi)=>{for(let i=0;i<n;i++)R(ox+r()*64,oy+r()*64,1+r()*2,1,lo+r()*(hi-lo))},
   B=(bx,j,v)=>{const w=Math.min(15,64-bx);R(ox+bx,oy+j*8,w,7,v);if(w<15)R(ox,oy+j*8,15-w,7,v)};
   if(t===0){R(ox,oy,64,64,140);for(let j=0;j<8;j++)for(let i=0;i<4;i++)B((i*16+(j%2)*8)%64,j,170+r()*70)}
   if(t===1){R(ox,oy,64,64,205);S(300,150,235);R(ox,oy,64,1,150);R(ox,oy+32,64,1,160);R(ox,oy,1,64,160);R(ox+32,oy,1,64,170)}
   if(t===2){R(ox,oy,64,64,215);R(ox,oy,64,14,110);for(let i=0;i<8;i+=2)R(ox+i*8,oy,8,14,235);R(ox+4,oy+20,56,40,70);R(ox+31,oy+20,2,40,150);R(ox+4,oy+20,56,2,150);for(let i=0;i<6;i++)R(ox+8+i*4,oy+24+i*6,6,2,115)}
   if(t===3){for(let i=0;i<64;i+=4){R(ox+i,oy,2,64,215);R(ox+i+2,oy,2,64,165)}S(80,120,200)}
   if(t===4){R(ox,oy,64,64,180);S(500,130,235)}
   if(t===5){R(ox,oy,64,64,205);S(150,170,225);R(ox,oy,64,1,140);R(ox,oy,1,64,140);R(ox,oy+32,64,1,150);R(ox+32,oy,1,64,150)}
   if(t===6){R(ox,oy,64,64,200);S(400,165,230)}
   if(t===7){R(ox,oy,64,64,170);S(500,70,220)}}
  const tx=new T.CanvasTexture(cv);tx.magFilter=tx.minFilter=T.NearestFilter;tx.generateMipmaps=false;U.uTex={value:tx}}
}
function makeFX(){
 const FX={fish:0,gl:0,tired:0},rt=new T.WebGLRenderTarget(4,4,{minFilter:T.NearestFilter,magFilter:T.NearestFilter}),
  PU={tx:{value:rt.texture},uF:{value:0},uG:{value:0},uT:{value:0},uSq:{value:1},uTr:{value:.3}},qc=new T.OrthographicCamera(-1,1,1,-1,0,1),qs=new T.Scene();
 qs.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:PU,depthTest:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D tx;uniform float uF,uG,uT,uSq,uTr;varying vec2 vUv;float h(float n){return fract(sin(n*91.3)*43758.5);}
void main(){vec2 c=vUv*2.-1.;c.y/=uSq;if(abs(c.y)>1.){gl_FragColor=vec4(0,0,0,1);return;}
float r2=dot(c,c);vec2 f=c*(1.+uF*r2*.5)/(1.+uF*.25);vec2 uv=f*.5+.5;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){gl_FragColor=vec4(0,0,0,1);return;}
float row=floor(uv.y*32.),fr=floor(uT*14.),on=step(1.-uG*.55,h(row*1.7+fr));uv.x+=on*(h(row+fr*3.1)-.5)*.25*uG;
float tb=fract(uT*.07);uv.x+=smoothstep(.04,0.,abs(uv.y-tb))*.012*(1.+uTr*3.);float sp=.003+uG*.03;
vec3 col=vec3(texture2D(tx,uv+vec2(sp,0.)).r,texture2D(tx,uv).g,texture2D(tx,uv-vec2(sp,0.)).b);
col=mix(col,col.brg,step(.6,uG)*step(.5,h(row*.31+fr)));col=mix(col,1.-col,step(.85,uG)*step(.8,h(row+fr*7.)));
float lv=floor(mix(32.,5.,uG));col=floor(col*lv+.5)/lv;col+=(h(dot(uv,vec2(12.9,78.2))+uT)-.5)*.06;col*=.92+.08*sin(gl_FragCoord.y*3.14159);col*=1.-.3*dot(c*.5,c*.5)*(1.+uF*.5);
gl_FragColor=vec4(col,1.);}`})));
return{FX,rt,PU,qc,qs};
}
// Builds the town inside scene `sc` from the loaded world.glb scene (also expected in window.__WORLD)
function buildWorld(sc){
makeAtlas();
 let X0=-130,X1=185,Z0=-170,Z1=240;const GY=-9.5,ground=[],coll=[],parkBowl=[],INTM={},lights=[],V=(x,y,z)=>new T.Vector3(x,y,z);let streets,ni=0;let sigTick=()=>{};let signMat=()=>null;const PLACES=[],BARR=[]; // Barrier_* meshes from the world GLB (resolved to WARN keys once WARN exists)
 // ===================== WORLD (AikaFM.glb) =====================
 // Blender units are metres; the engine was tuned for a 3.1-unit Aika. Scale the world by 3.1/1.47 so every engine constant stays valid.
 {const Wd=window.__WORLD,WU=3.1/1.47,STREET_Y=-9.59;Wd.scale.setScalar(WU);Wd.position.y=GY-STREET_Y*WU;sc.add(Wd);Wd.updateMatrixWorld(true);
   {const r=Wd.getObjectByName('Aika_Ruler');if(r)r.parent.remove(r);} // scale reference only, never loaded
  // palette by material name (edit freely) : [rgb], tile, kind  (ground = walkable pattern, lit = unlit glow, glass = dark pane)
  const P0=(c,t=6,k='')=>({c,t,k}),TC={
   street:P0([.12,.12,.15],4,'road'),crosswalk:P0([.62,.62,.66],5,'floor'),sidewalk:P0([.3,.3,.34],5,'floor'),parkinglot:P0([.15,.15,.18],5,'floor'),grass:P0([.07,.2,.1],4,'grass'),
   ashhouse:P0([.3,.22,.2],4),bank:P0([.36,.34,.3]),carrierstation:P0([.3,.3,.34]),flowershop:P0([.4,.25,.3],4),glassworks:P0([.3,.2,.16],0),marble:P0([.5,.5,.52]),postoffice:P0([.32,.3,.36]),supermarket:P0([.36,.38,.34]),
   radiotower:P0([.45,.15,.15]),radiostation:P0([.4,.3,.3],0),gasstation:P0([.4,.38,.3]),laundromat:P0([.3,.34,.4]),pizzaria:P0([.4,.25,.2]),deli:P0([.36,.3,.25]),salon:P0([.4,.3,.4]),bar:P0([.3,.22,.2],0),barroof:P0([.2,.16,.16]),
   apartments:P0([.09,.1,.15],3,'city'),billboard:P0([.3,.3,.35]),skatepark:P0([.34,.34,.38],4),bridge:P0([.3,.3,.34]),watertower:P0([.3,.25,.2]),ladder:P0([.4,.4,.45]),
   hedges:P0([.06,.2,.1],4),deciduous:P0([.07,.2,.1],4),evergreens:P0([.05,.16,.09],4),wood:P0([.3,.2,.12]),fence:P0([.3,.32,.36]),metal:P0([.5,.52,.56]),mattemetal:P0([.35,.37,.4]),lamppost:P0([.2,.2,.24]),
   yellow:P0([.8,.7,.1]),'bridge.001':P0([.3,.3,.34]),gazebofloor:P0([.3,.2,.12]), 
   light:P0([1,.85,.5],6,'lit'),lanternlight:P0([1,.85,.5],6,'lit'),redlight:P0([1,.15,.12],6,'lit'),greenlight:P0([.2,1,.4],6,'lit'),yellowlight:P0([1,.8,.15],6,'lit'),opensign:P0([1,.3,.3],6,'lit'),dinersign:P0([.95,.9,.78],6,'lit'),gasstationsign:P0([1,.6,.12],6,'lit'),signmural:P0([.3,.34,.4]),barsign:P0([1,.3,.4],6,'lit'),delisign:P0([.2,.5,.3],6,'lit'),salonsign:P0([.6,.3,.9],6,'lit'),flowershopawning:P0([.76,.23,.39],2),skateparkawning:P0([.2,.25,.3],2),airpumps:P0([.2,.3,.5]),walksign:P0([.9,.9,1],6,'lit'),videorentalsign:P0([1,.3,.9],6,'lit'),
   stoplightframe:P0([.15,.15,.17]),stopsign:P0([.7,.1,.1]),deadend:P0([.8,.7,.1]),noentry:P0([.7,.1,.1]),speedbump:P0([.8,.7,.1]),trafficcone:P0([.9,.35,.1]),hydrants:P0([.7,.12,.1]),
   shopcart:P0([.55,.57,.6]),shopcartwheel:P0([.15,.15,.17]),cartwheel:P0([.15,.15,.17]),wafflertrashcan:P0([.3,.35,.35]),waffletrashcan:P0([.3,.35,.35]),vendingmachine:P0([.6,.1,.15]),dumpsters:P0([.1,.24,.15]),payphone:P0([.2,.3,.5]),
   glass:P0([.1,.14,.26],6,'glass'),drivethruwindow:P0([.1,.14,.26],6,'glass'),door:P0([.3,.22,.18]),ladiesroomdoor:P0([.3,.22,.18]),mensroomdoor:P0([.3,.22,.18]),chippedpaint:P0([.5,.45,.4]),clockpost:P0([.5,.5,.5]),clockfaces:P0([.9,.9,.8],6,'lit'),
   buslinenum:P0([.2,.35,.5]),busroute:P0([.8,.8,.85]),busstop:P0([.2,.35,.5]),busstopad:P0([.8,.8,.85]),newsawning:P0([.7,.2,.2],2),pizzaawning:P0([.7,.2,.2],2),newspapers:P0([.5,.5,.55]),booksdisplay:P0([.4,.3,.5]),communitymailers:P0([.2,.3,.6]),localmailers:P0([.2,.3,.6]),green:P0([.1,.3,.15]),train:P0([.55,.57,.62]),trainfront:P0([.7,.6,.15]),trainback:P0([.45,.47,.52]),traindoors:P0([.35,.37,.42]),trainbrand:P0([.7,.15,.15]),trainwindows:P0([.1,.14,.26],6,'glass'),traintracks:P0([.19,.18,.18],6),treeline:P0([.04,.11,.07],4),foodtruck:P0([.75,.35,.15]),foodtruckawning:P0([.7,.2,.2],2),carwindows:P0([.1,.14,.26],6,'glass'),headlightsgrill:P0([.75,.75,.65]),taillightstrunk:P0([.55,.08,.08]),wheel:P0([.08,.08,.09]),'wheel.001':P0([.08,.08,.09]),flag:P0([.6,.12,.15]),white:P0([.8,.8,.82]),crossingsign:P0([.85,.85,.8]),speedbumpsign:P0([.8,.7,.1]),shops:P0([.34,.28,.3]),shopssigns:P0([.95,.85,.6],6,'lit'),megamartsign:P0([1,.55,.15],6,'lit'),coinmachine:P0([.55,.57,.6])};
  const unknown=new Set(),mk=nm=>{const q=TC[nm]||(nm.startsWith('streetsign')?P0([.1,.4,.2]):null);if(!q){unknown.add(nm);return mat([.45,.45,.5],0,0,0,0,1,6)}
   if(q.k==='lit'||q.k==='glass')return new T.MeshBasicMaterial({color:new T.Color(...q.c),fog:false});
   if(q.k==='road')return mat(q.c,0,0,1,0,0,q.t);if(q.k==='floor')return mat(q.c,0,0,2,0,0,q.t);if(q.k==='grass')return mat(q.c,0,0,0,0,0,q.t);
   if(q.k==='city')return mat(q.c,++ni,0,0,0,1,q.t);return mat(q.c,0,0,0,0,1,q.t)};
  const intOf=o=>{for(let p=o;p&&p!==Wd;p=p.parent)if(p.name.startsWith('INT_'))return p.name},isInt=o=>{for(let p=o;p&&p!==Wd;p=p.parent)if(p.name.startsWith('INT_'))return true;return false},topW=o=>{let p=o;while(p.parent&&p.parent!==Wd)p=p.parent;return p};
  const NOCOLL=new Set(['cityinthedistance','traintracks','powerlines','bridgeandoverpass','watertower']),stats={ground:0,coll:0,hidden:0};
  // Backdrop = 4 walls around the map (normals inward). Re-unwraps UVs as one panorama strip by position, then paints far-off city lights.
 const farCity=o=>{o.updateWorldMatrix(true,false);const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,ps=g.attributes.position,M=o.matrixWorld,w=new T.Vector3(),W=[];
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y0=1e9,y1=-1e9;
  for(let i=0;i<ps.count;i++){w.fromBufferAttribute(ps,i).applyMatrix4(M);W.push([w.x,w.y,w.z]);x0=Math.min(x0,w.x);x1=Math.max(x1,w.x);z0=Math.min(z0,w.z);z1=Math.max(z1,w.z);y0=Math.min(y0,w.y);y1=Math.max(y1,w.y)}
  const LX=x1-x0,LZ=z1-z0,PR=2*(LX+LZ),uv=new Float32Array(ps.count*2);
  for(let i=0;i<ps.count;i+=3){const cx=(W[i][0]+W[i+1][0]+W[i+2][0])/3,cz=(W[i][2]+W[i+1][2]+W[i+2][2])/3,d=[cz-z0,x1-cx,z1-cz,cx-x0],wl=d.indexOf(Math.min(...d));
   for(let k=0;k<3;k++){const[x,y,z]=W[i+k];const u=[x-x0,LX+(z-z0),LX+LZ+(x1-x),2*LX+LZ+(z1-z)][wl];uv[(i+k)*2]=u/PR;uv[(i+k)*2+1]=(y-y0)/(y1-y0)}}
  const ng=g===o.geometry?g.clone():g;ng.setAttribute('uv',new T.BufferAttribute(uv,2));if(o.geometry!==ng)o.geometry.dispose();o.geometry=ng;
  // texture 4096x512 (about 0.55 world units per texel both ways); lights fill the bottom ~25%, starting right at street level so they read as a distant skyline
  const TW=4096,TH=512,c=document.createElement('canvas');c.width=TW;c.height=TH;const q=c.getContext('2d');let s=1337;
  const R=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  q.fillStyle='rgb(8,10,23)';q.fillRect(0,0,TW,TH);                                   // same colour as the scene background
  let gr=q.createLinearGradient(0,TH,0,TH-190);gr.addColorStop(0,'rgba(150,90,70,.5)');gr.addColorStop(.5,'rgba(60,45,80,.22)');gr.addColorStop(1,'rgba(60,45,80,0)');q.fillStyle=gr;q.fillRect(0,TH-190,TW,190); // horizon glow
  const COL=['255,205,130','255,190,110','255,230,180','255,205,130','200,220,255','255,120,100'],dot=(x,y,sz,col,a)=>{q.fillStyle=`rgba(${col},${a*.2})`;q.fillRect(x-sz,y-sz,sz*3,sz*3);q.fillStyle=`rgba(${col},${a})`;q.fillRect(x,y,sz,sz)};
  for(let k=0;k<150;k++){const cx=R()*TW,cw=40+R()*260,hg=20+R()*110,n=Math.floor(cw*hg/38);       // lit districts
   for(let i=0;i<n;i++)dot((cx+(R()-.5)*cw)|0,(TH-9-Math.pow(R(),1.5)*hg)|0,2+(R()<.15?1:0),COL[(R()*COL.length)|0],.45+R()*.55)}
  for(let k=0;k<40;k++){let x=R()*TW;const y=TH-14-R()*40,len=120+R()*500,st=7+R()*7,sl=(R()-.5)*.03;for(let i=0;i<len/st;i++){x+=st;dot(x|0,(y+i*st*sl)|0,2,'255,200,120',.9)}} // rows of streetlights
  for(let k=0;k<8;k++)dot((R()*TW)|0,(TH-90-R()*70)|0,3,'255,60,60',1);                // tower beacons
  gr=q.createLinearGradient(0,TH-26,0,TH);gr.addColorStop(0,'rgba(1,2,6,0)');gr.addColorStop(1,'rgba(1,2,6,.9)');q.fillStyle=gr;q.fillRect(0,TH-26,TW,26); // dark treeline at the bottom
  const tx=new T.CanvasTexture(c);tx.minFilter=T.LinearMipmapLinearFilter;tx.magFilter=T.LinearFilter;tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping;
  o.material=new T.MeshBasicMaterial({map:tx,fog:false,side:T.DoubleSide,depthWrite:false});o.renderOrder=-10;o.frustumCulled=false;o.userData.sky=1};
   {const apt=Wd.getObjectByName('INT_Apt');if(apt){Wd.updateMatrixWorld(true);for(const nm of['Takeout','FridgeLight']){const o=Wd.getObjectByName(nm);if(o&&o.parent!==apt){apt.attach(o);console.log('[world] moved',nm,'into INT_Apt (parent it in Blender to silence this)')}}}}
   Wd.traverse(o=>{if(!o.isMesh)return;if(isInt(o)){o.visible=false;stats.hidden++;const ip=intOf(o);(INTM[ip]=INTM[ip]||[]).push(o);return}
    if(topW(o).name.toLowerCase()==='backdrop'){farCity(o);return}
    {let bp=o;while(bp&&bp!==Wd&&!/^barrier/i.test(bp.name))bp=bp.parent; // Barrier_<Key> mesh, or a mesh inside a group named that
     if(bp&&bp!==Wd){const key=bp.name.toLowerCase().replace(/^barrier[\W_]*/,'').replace(/[^a-z]/g,''),m0=((o.material&&o.material.name)||'').toLowerCase();o.userData.barKey=key;BARR.push(o);
      if(TC[m0]){o.userData.barVisible=1} // a Barrier_ node with real, palette-coloured geometry (the renamed Woods trees) stays visible: it still blocks and triggers the turn-around, and falls through to the normal material/collision handling below
      else{o.material=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:0,depthWrite:false,colorWrite:false}); // plain wall (Barrier_Pylons etc): double-sided so it blocks both ways, and completely transparent
       o.visible=false;o.userData.noCam=1;coll.push(o);return}}}
   const mn=((o.material&&o.material.name)||'').toLowerCase(),top=topW(o).name.toLowerCase();o.userData.mn=mn;o.material=mk(mn);
   if(top==='streets'){ground.push(o);stats.ground++;o.userData.road=mn==='street';if(mn==='street')streets=o}
   else if(/skatepark/.test(top)&&mn!=='fence'&&mn!=='billboard'&&mn!=='skatepark'){ground.push(o);o.userData.bowl=1;parkBowl.push(o);stats.ground++}
   else if(top==='traingatearm'){}
   else if(mn==='speedbump'){ground.push(o);o.userData.stepUp=1;stats.ground++} // rideable: Aika goes over it instead of through it
   else if(mn==='gazebofloor'){ground.push(o);o.userData.stepUp=1;stats.ground++} // walkable: Aika steps up onto it
   else if(!NOCOLL.has(top)){if(mn==='fence')o.material.side=T.DoubleSide; // one-sided fence planes must block from both sides
    coll.push(o);stats.coll++}});
  // movement bounds from the street mesh
  const sbx=new T.Box3().setFromObject(streets);X0=sbx.min.x-10;X1=sbx.max.x+10;Z0=sbx.min.z-10;Z1=sbx.max.z+10;
  console.log('[world] scale',WU.toFixed(3),'bounds',X0.toFixed(0),X1.toFixed(0),Z0.toFixed(0),Z1.toFixed(0),'ground',stats.ground,'solid',stats.coll,'hidden interior meshes',stats.hidden,'| materials without a palette entry:',[...unknown].join(','));
  // ===== SIGNS: low-res canvas lettering painted onto the flat sign meshes (see SIGNS table below for the text/colours of each one).
  // UVs from Blender are ignored: every flat, mostly-vertical piece of a sign mesh gets its own 0..1 mapping, turned to face away from the building
  // (or, for free-standing signs, away from the sign's own centre) so text never mirrors. Pieces that aren't a big vertical face (tops, edges, undersides)
  // sample the canvas's bottom-left pixel, so each draw() fills the whole canvas with the colour those surfaces should be.
  {const FONT='Impact,"Arial Black","Arial Narrow",sans-serif',
   HAND='"Segoe Script","Bradley Hand","Snell Roundhand","Brush Script MT","Marker Felt","Comic Sans MS",cursive', // handwriting stack: first one the device has wins
   fit=(g,t,cx,cy,mw,mh,col,ol,fam=FONT,wt='900')=>{let s=mh;g.textAlign='center';g.textBaseline='middle';for(;s>5;s--){g.font=wt+' '+s+'px '+fam;if(g.measureText(t).width<=mw)break}
    if(ol){g.fillStyle=ol;for(const[dx,dy]of[[-1,0],[1,0],[0,-1],[0,1]])g.fillText(t,cx+dx,cy+dy)}g.fillStyle=col;g.fillText(t,cx,cy)},
   stack=(g,t,cx,y0,y1,mw,col,ol)=>{const ch=(y1-y0)/t.length;[...t].forEach((c,i)=>fit(g,c,cx,y0+ch*(i+.5),mw,ch*.88,col,ol))}, // letters stacked top to bottom
   glow=(g,col,fn)=>{g.save();g.shadowColor=col;g.shadowBlur=4;fn();g.restore()},
   SIGNS={
    signmural:{ref:'owner',dim:.85,draw:(g,w,h)=>{ // painted on the laundromat's front wall: suds bubbles + stars behind a handwritten name
      g.fillStyle='#3d4858';g.fillRect(0,0,w,h);
      g.strokeStyle='#8fe9f2';g.lineWidth=1;for(let i=0;i<14;i++){const x=(i*61+17)%w,y=(i*37+9)%h,r=2+(i*5)%5;g.beginPath();g.arc(x,y,r,0,7);g.stroke()}
      g.fillStyle='#ffe066';for(let i=0;i<9;i++){const x=(i*83+31)%w,y=(i*29+5)%h;g.fillRect(x,y,2,2);g.fillRect(x-1,y+.5,4,1);g.fillRect(x+.5,y-1,1,4)}
      fit(g,"Wash O' Rama",w*.5,h*.52,w*.86,h*.82,'#ff8cc4','#1a2230',HAND,'700')}},
    gasstationsign:{ref:'self',draw:(g,w,h)=>{ // standing price sign, lit
      g.fillStyle='#16110a';g.fillRect(0,0,w,h);g.fillStyle='#ff9a1f';g.fillRect(2,2,w-4,h*.42);
      fit(g,'GAS N GO',w/2,h*.23,w-12,h*.3,'#fff3c4');fit(g,'REG $1.49',w/2,h*.68,w-12,h*.3,'#ffd070');fit(g,'OPEN 24 HRS',w/2,h*.91,w-14,h*.14,'#8fe9f2')}},
    videorentalsign:{ref:'owner',place:'Video Plus',draw:(g,w,h,asp)=>{ // lit magenta/cyan neon
      g.fillStyle='#16041c';g.fillRect(0,0,w,h);
      if(asp>3.2)fit(g,'VIDEO PLUS',w/2,h/2,w-10,h*.7,'#ff5cd0','#5a1060');else{fit(g,'VIDEO',w/2,h*.3,w-8,h*.4,'#ff5cd0','#5a1060');fit(g,'PLUS',w/2,h*.74,w-8,h*.4,'#6ff3ff','#10505a')}}},
    dinersign:{ref:'self',halo:['255,150,90',2.4],draw:(g,w,h,asp)=>{ // standing diner sign, red neon on cream
      const lb=g.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.7);lb.addColorStop(0,'#ffffff');lb.addColorStop(.55,'#fff0c4');lb.addColorStop(1,'#e8a860');g.fillStyle=lb;g.fillRect(0,0,w,h);g.strokeStyle='#d8261c';g.lineWidth=2;g.strokeRect(2,2,w-4,h-4);
      if(asp>2.4)fit(g,"SAM'S DINER",w/2,h/2,w-12,h*.6,'#d8261c');else{fit(g,"SAM'S",w/2,h*.3,w-10,h*.38,'#d8261c');fit(g,'DINER',w/2,h*.72,w-10,h*.4,'#d8261c')}}},
    opensign:{ref:'owner',draw:(g,w,h,asp)=>{ // diner's OPEN sign: red neon in a blue frame (stacked letters if the face turns out to be tall)
      g.fillStyle='#08080e';g.fillRect(0,0,w,h);g.strokeStyle='#2a3cff';g.lineWidth=2;glow(g,'#2a3cff',()=>g.strokeRect(3,3,w-6,h-6));
      glow(g,'#ff2a2a',()=>asp<.8?stack(g,'OPEN',w/2,6,h-6,w-12,'#ff4030'):fit(g,'OPEN',w/2,h/2,w-16,h*.58,'#ff4030'))}},
    circleopensign:{ref:'self',h:64,align:true,front:'outward',back:'mirror',draw:(g,w,h)=>{ // laundromat's hanging oval: red OPEN inside two blue neon arcs, like the reference photo
      g.fillStyle='#07070c';g.fillRect(0,0,w,h);const cx=w/2,cy=h/2,rx=w*.44,ry=h*.4,P=Math.PI;g.lineWidth=3;g.strokeStyle='#2a3cff';
      glow(g,'#2a3cff',()=>{g.beginPath();g.ellipse(cx,cy,rx,ry,0,P,1.88*P);g.stroke();g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,.88*P);g.stroke()});
      glow(g,'#ff2a2a',()=>fit(g,'OPEN',cx,cy,w*.72,h*.46,'#ff4030',null,'"Arial Narrow",Arial,sans-serif','bold'))}},
    barsign:{ref:'self',draw:(g,w,h)=>{ // tall box sign, stacked letters
      g.fillStyle='#0c0710';g.fillRect(0,0,w,h);glow(g,'#ff3a60',()=>stack(g,'BAR',w/2,5,h-5,w-8,'#ff4a70'))}},
    delisign:{ref:'owner',place:'Wheaton Deli',draw:(g,w,h)=>{
      g.fillStyle='#10392a';g.fillRect(0,0,w,h);g.strokeStyle='#e8c872';g.lineWidth=2;g.strokeRect(2,2,w-4,h-4);
      fit(g,'WHEATON',w/2,h*.3,w-14,h*.3,'#f3e2a6');fit(g,'DELI',w/2,h*.72,w-14,h*.44,'#ffd24a')}},
    salonsign:{ref:'owner',place:'SuperClips',draw:(g,w,h)=>{
      g.fillStyle='#4a1f7c';g.fillRect(0,0,w,h);g.fillStyle='#ffd23f';g.fillRect(0,h-5,w,3);
      fit(g,'SUPER',w/2,h*.28,w-14,h*.36,'#ffffff');fit(g,'CLIPS',w/2,h*.64,w-14,h*.4,'#ffd23f')}},
    flowershopawning:{ref:'none',place:'Flower King',draw:(g,w,h)=>{ // awning front: pink fabric, cream lettering, little gold crown
      g.fillStyle='#c23a64';g.fillRect(0,0,w,h);g.fillStyle='#ffd23f';const cx=w*.2,cy=h*.5,s=h*.34;g.beginPath();g.moveTo(cx-s*1.2,cy+s);g.lineTo(cx-s*1.2,cy-s*.6);g.lineTo(cx-s*.6,cy);g.lineTo(cx,cy-s);g.lineTo(cx+s*.6,cy);g.lineTo(cx+s*1.2,cy-s*.6);g.lineTo(cx+s*1.2,cy+s);g.closePath();g.fill();
      fit(g,'FLOWER KING',w*.6,h*.5,w*.56,h*.74,'#fff1c9','#6a1230')}},
    skateparkawning:{ref:'owner',draw:(g,w,h)=>{ // skate park awning front
      g.fillStyle='#0e1620';g.fillRect(0,0,w,h);fit(g,'KNEE DEEP SK8',w/2,h/2,w*.5,h*.8,'#ffd23f','#ff3c8e')}},
    pizzaawning:{ref:'owner',place:"Valerio's",draw:(g,w,h)=>{ // Valerio's: dark board, red border, white script, red swoosh (the awning's other faces pick up the border red)
      g.fillStyle='#7a1c28';g.fillRect(0,0,w,h);g.fillStyle='#17151a';g.fillRect(2,2,w-4,h-4);
      fit(g,"Valerio's",w*.5,h*.46,w*.72,h*.72,'#f4f0e8','',HAND,'italic 400');
      g.strokeStyle='#c8283c';g.lineWidth=2;g.beginPath();g.moveTo(w*.2,h*.86);g.quadraticCurveTo(w*.5,h*.64,w*.82,h*.82);g.stroke()}}},
   paint=(o,cfg)=>{
    const g0=o.geometry.index?o.geometry.toNonIndexed():o.geometry,ps=g0.attributes.position,nT=ps.count/3|0;o.updateWorldMatrix(true,false);
    const tri=[];for(let i=0;i<nT;i++){const a=[0,1,2].map(k=>V(0,0,0).fromBufferAttribute(ps,i*3+k).applyMatrix4(o.matrixWorld)),c=a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0]));tri.push({a,n:c.clone().normalize(),ar:c.length()/2})}
    const par=tri.map((_,i)=>i),fd=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},vm=new Map();
    tri.forEach((t,i)=>t.a.forEach(p=>{const k=Math.round(p.x*500)+','+Math.round(p.y*500)+','+Math.round(p.z*500),l=vm.get(k)||[];l.forEach(j=>{if(tri[j].n.dot(t.n)>.98)par[fd(i)]=fd(j)});l.push(i);vm.set(k,l)}));
    const cm=new Map();tri.forEach((t,i)=>{const r=fd(i),c=cm.get(r)||{t:[],ar:0,n:V(0,0,0),c:V(0,0,0)};c.t.push(t);c.ar+=t.ar;c.n.addScaledVector(t.n,t.ar);t.a.forEach(p=>c.c.addScaledVector(p,t.ar/3));cm.set(r,c)});
    const comps=[...cm.values()].filter(c=>{c.n.normalize();c.c.divideScalar(c.ar);if(Math.abs(c.n.y)>=.5)return false;if(!cfg.maxW)return true;const r=V(0,1,0).cross(c.n).normalize();let a=1e9,b=-1e9;c.t.forEach(t=>t.a.forEach(p=>{const u=p.dot(r);a=Math.min(a,u);b=Math.max(b,u)}));return b-a<=cfg.maxW}), // maxW: skip faces wider than this (big wall panels sharing a sign's material)
    big=Math.max(0,...comps.map(c=>c.ar)),use=comps.filter(c=>c.ar>=big*.5); // only the big faces get lettering (not end caps or edges)
    const all=new T.Box3().setFromObject(o).getCenter(V(0,0,0));let own=o.parent;while(own&&!/^LOC_/.test(own.name))own=own.parent;const ref=cfg.ref==='owner'&&own?new T.Box3().setFromObject(own).getCenter(V(0,0,0)):all;
    const uv=new Float32Array(nT*6).fill(.002);let asp=1,best=0;
    let OUT;use.forEach(c=>{const d=c.c.clone().sub(ref);if(cfg.ref!=='none'&&c.n.x*d.x+c.n.z*d.z<0)c.n.negate();
     let flip=false;if(cfg.front==='outward'){ /* sign inside an INT_ room: the face pointing away from the room's centre is the front. Other face: cfg.back 'dark' = unpainted (dark oval), 'mirror' = same art reversed, as seen through the sign */
      if(OUT===undefined){OUT=null;let ip=o.parent;while(ip&&!/^INT_/.test(ip.name))ip=ip.parent;if(ip){const ic=new T.Box3().setFromObject(ip).getCenter(V(0,0,0));OUT=all.clone().sub(ic);OUT.y=0;if(OUT.lengthSq()>1e-6)OUT.normalize();else OUT=null}}
      if(OUT&&c.n.x*OUT.x+c.n.z*OUT.z<0){if(cfg.back==='dark')return;flip=true}}
     const r=V(0,1,0).cross(c.n).normalize();
     let ang=0;if(cfg.align){let su=0,sv=0,k=0,a=0,b=0,e=0;c.t.forEach(t=>t.a.forEach(p=>{su+=p.dot(r);sv+=p.y;k++}));su/=k;sv/=k;c.t.forEach(t=>t.a.forEach(p=>{const x=p.dot(r)-su,y=p.y-sv;a+=x*x;b+=y*y;e+=x*y}));ang=.5*Math.atan2(2*e,a-b)} // align=true: lay the artwork along the face's own long axis (for tilted ovals)
     ang-=(cfg.rot||0)*Math.PI/180;const ca=Math.cos(ang),sa=Math.sin(ang),uu=p=>p.dot(r)*ca+p.y*sa,vv=p=>-p.dot(r)*sa+p.y*ca; // rot = extra degrees clockwise
     let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;c.t.forEach(t=>t.a.forEach(p=>{const u=uu(p),v=vv(p);u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}));
     const du=Math.max(u1-u0,1e-4),dv=Math.max(v1-v0,1e-4);if(c.ar>best){best=c.ar;asp=du/dv}
     c.t.forEach(t=>{const i=tri.indexOf(t);t.a.forEach((p,k)=>{uv[i*6+k*2]=flip?1-(uu(p)-u0)/du:(uu(p)-u0)/du;uv[i*6+k*2+1]=(vv(p)-v0)/dv})})});
    g0.setAttribute('uv',new T.BufferAttribute(uv,2));o.geometry=g0;
    const B=cfg.h||40;let w,h;if(asp>=1){w=B*asp;h=B;if(w>640){h=B*640/w;w=640}}else{w=B;h=B/asp;if(h>240){w=B*240/h;h=240}}w=Math.max(8,Math.round(w));h=Math.max(8,Math.round(h)); // canvas keeps the face's proportions so lettering isn't squashed
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;cfg.draw(cv.getContext('2d'),w,h,asp);
    const tx=new T.CanvasTexture(cv);tx.magFilter=tx.minFilter=T.NearestFilter;tx.generateMipmaps=false;
    o.material=new T.MeshBasicMaterial({map:tx,fog:false,side:T.DoubleSide,color:new T.Color(cfg.dim||1,cfg.dim||1,cfg.dim||1)});
    if(cfg.halo){const[col,k]=cfg.halo,hc=document.createElement('canvas');hc.width=hc.height=64;const hg=hc.getContext('2d'),gr=hg.createRadialGradient(32,32,8,32,32,32);
     gr.addColorStop(0,'rgba('+col+',.9)');gr.addColorStop(.4,'rgba('+col+',.35)');gr.addColorStop(1,'rgba('+col+',0)');hg.fillStyle=gr;hg.fillRect(0,0,64,64);
     const bx=new T.Box3().setFromObject(o),sz=bx.getSize(V(0,0,0)),sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(hc),blending:T.AdditiveBlending,depthWrite:false,fog:false})),ws=o.getWorldScale(V(0,0,0)),d=Math.max(sz.x,sz.y,sz.z)*k;
     sp.position.copy(o.worldToLocal(bx.getCenter(V(0,0,0))));sp.scale.set(d/ws.x,d/ws.y,1);o.add(sp)}
    if(cfg.place)PLACES.push({n:cfg.place,b:new T.Box3().setFromObject(o).expandByScalar(5)}); // sign doubles as a HUD location label
    return use.length+' face(s), '+w+'x'+h};
   signMat=(o,mn)=>{const cfg=SIGNS[mn];if(!cfg)return null;try{paint(o,cfg);return o.material}catch(e){console.warn('[world] sign paint failed for',mn,e);return null}}; // also used by inRoom() for signs inside interiors (the laundromat's oval)
   const done=[];Wd.traverse(o=>{const cfg=o.isMesh&&SIGNS[o.userData.mn];if(!cfg)return;try{done.push(o.userData.mn+': '+paint(o,cfg))}catch(e){console.warn('[world] sign paint failed for',o.userData.mn,e)}});
   console.log('[world] signs painted:',done.join(' | ')||'none')}
  // ===== PLACES: location names for the HUD label, one per LOC_ node.
  {const NAMES={LOC_Diner:"Sam's Diner",LOC_GasnGo:'Gas N Go',LOC_SudsStation:"Wash O' Rama",LOC_Newsstand:'Newsstand',LOC_StripMall:'Strip Mall',LOC_SkatePark:'Knee Deep Sk8',LOC_HLO:'HLO 90.8 FM',LOC_Bar:'The Coop',LOC_Apt:'Apartments'};
   Wd.updateMatrixWorld(true);Wd.children.forEach(c=>{if(!/^LOC_/.test(c.name))return;const b=new T.Box3().setFromObject(c);if(!b.isEmpty())PLACES.push({n:NAMES[c.name]||c.name.slice(4).replace(/([a-z])([A-Z])/g,'$1 $2'),b})});
   console.log('[world] places:',PLACES.map(p=>p.n).join(', '))}
  // ===== CROSSWALKS: split the Crosswalk mesh into its UV bands (overlapping UV boxes = one band; tiny leftover slivers join the band they touch),
  // measure each band in metres from its UV layout, and hand the shader (local position, band size) per corner. The ladder itself is drawn in the shader.
  {const build=o=>{const g0=o.geometry,g=g0.index?g0.toNonIndexed():g0,uv=g.attributes.uv,ps=g.attributes.position;if(!uv)return 0;o.updateWorldMatrix(true,false);
    const nT=ps.count/3|0,tb=[],P=[],A=[];
    for(let t=0;t<nT;t++){let u0=9,u1=-9,v0=9,v1=-9;const q=[];for(let k=0;k<3;k++){const i=t*3+k,u=uv.getX(i),v=uv.getY(i);u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);q.push(V(0,0,0).fromBufferAttribute(ps,i).applyMatrix4(o.matrixWorld))}
     tb.push({u0,u1,v0,v1});P.push(q);A.push(q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).length()/2)}
    const par=[...Array(nT).keys()],fd=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i};
    for(let i=0;i<nT;i++)for(let j=i+1;j<nT;j++){const a=tb[i],b=tb[j];if(Math.min(a.u1,b.u1)-Math.max(a.u0,b.u0)>1e-4&&Math.min(a.v1,b.v1)-Math.max(a.v0,b.v0)>1e-4)par[fd(i)]=fd(j)}
    const ky=i=>Math.round(uv.getX(i)*4000)+','+Math.round(uv.getY(i)*4000),ed=new Map(),ar=new Map();
    for(let t=0;t<nT;t++){ar.set(fd(t),(ar.get(fd(t))||0)+A[t]);for(let k=0;k<3;k++){const a=ky(t*3+k),b=ky(t*3+(k+1)%3),e=a<b?a+'|'+b:b+'|'+a;(ed.get(e)||ed.set(e,[]).get(e)).push(t)}}
    ed.forEach(ts=>{if(ts.length<2)return;const r0=fd(ts[0]),r1=fd(ts[1]);if(r0===r1)return;const a0=ar.get(r0),a1=ar.get(r1),sm=a0<a1?r0:r1,bg=sm===r0?r1:r0;if(ar.get(sm)<6){par[sm]=bg;ar.set(bg,ar.get(bg)+ar.get(sm))}}); // slivers (< 6 m2) join the band they share an edge with
    const bands=new Map();for(let t=0;t<nT;t++){const r=fd(t),b=bands.get(r)||[];b.push(t);bands.set(r,b)}
    const arr=new Float32Array(nT*12),info=[];
    for(const ts of bands.values()){let u0=9,u1=-9,v0=9,v1=-9,su=0,sv=0,n=0;
     for(const t of ts)for(let k=0;k<3;k++){const i=t*3+k,u=uv.getX(i),v=uv.getY(i);u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);su+=u;sv+=v;n++}
     su/=n;sv/=n;let a=0,b=0,c=0,dx=[0,0],dz=[0,0];
     for(const t of ts)for(let k=0;k<3;k++){const i=t*3+k,du=uv.getX(i)-su,dv=uv.getY(i)-sv,p=P[t][k];a+=du*du;b+=du*dv;c+=dv*dv;dx[0]+=du*p.x;dx[1]+=dv*p.x;dz[0]+=du*p.z;dz[1]+=dv*p.z}
     const det=a*c-b*b||1e-12,sol=r=>[(r[0]*c-r[1]*b)/det,(a*r[1]-b*r[0])/det],gx=sol(dx),gz=sol(dz), // least-squares: how far (x,z) moves per unit of u and of v
      mU=Math.hypot(gx[0],gz[0]),mV=Math.hypot(gx[1],gz[1]),Lu=(u1-u0)*mU,Lv=(v1-v0)*mV;
     for(const t of ts)for(let k=0;k<3;k++){const i=t*3+k,o4=i*4;arr[o4]=(uv.getX(i)-u0)*mU;arr[o4+1]=(uv.getY(i)-v0)*mV;arr[o4+2]=Lu;arr[o4+3]=Lv}
     info.push(Math.max(Lu,Lv).toFixed(1)+'x'+Math.min(Lu,Lv).toFixed(1))}
    g.setAttribute('aCw',new T.BufferAttribute(arr,4));o.geometry=g;o.material.uniforms.uCw.value=1;return info};
   const done=[];Wd.traverse(o=>{if(o.isMesh&&o.userData.mn==='crosswalk'&&o.material.uniforms){try{const r=build(o);if(r)done.push(r.length+' bands ('+r.join(', ')+')')}catch(e){console.warn('[world] crosswalk build failed',e)}}});
   console.log('[world] crosswalks:',done.join(' | ')||'none')}
  // ===== SPEED BUMPS: measure each bump along its own long axis (principal axis of its footprint) and hand the shader (along, across, length, width) per vertex; the bars are drawn in the shader
  {const bump=o=>{const g=o.geometry,ps=g.attributes.position,n=ps.count,Wp=[];o.updateWorldMatrix(true,false);let mx=0,mz=0;
    for(let i=0;i<n;i++){const p=V(0,0,0).fromBufferAttribute(ps,i).applyMatrix4(o.matrixWorld);Wp.push(p);mx+=p.x;mz+=p.z}mx/=n;mz/=n;
    let a=0,b=0,c=0;for(const p of Wp){const x=p.x-mx,z=p.z-mz;a+=x*x;b+=x*z;c+=z*z}
    const th=.5*Math.atan2(2*b,a-c),dx=Math.cos(th),dz=Math.sin(th);let s0=1e9,s1=-1e9,t0=1e9,t1=-1e9;
    const S=p=>(p.x-mx)*dx+(p.z-mz)*dz,Tt=p=>-(p.x-mx)*dz+(p.z-mz)*dx;
    for(const p of Wp){s0=Math.min(s0,S(p));s1=Math.max(s1,S(p));t0=Math.min(t0,Tt(p));t1=Math.max(t1,Tt(p))}
    const L=s1-s0,Wd=t1-t0,arr=new Float32Array(n*4);Wp.forEach((p,i)=>arr.set([S(p)-s0,Tt(p)-t0,L,Wd],i*4));
    g.setAttribute('aCw',new T.BufferAttribute(arr,4));o.material.uniforms.uCw.value=2;return L.toFixed(1)+' x '+Wd.toFixed(1)+' ('+(Math.floor(Math.max(L,Wd)/1.9)*2+1)+' bars)'};
   const done=[];Wd.traverse(o=>{if(o.isMesh&&o.userData.mn==='speedbump'&&o.material.uniforms){try{done.push(bump(o))}catch(e){console.warn('[world] speed bump build failed',e)}}});
   console.log('[world] speed bumps:',done.join(' | ')||'none')}
  // ===== POWERLINES: empties PowerlinesE1, E1_1, E1_2, E1_3 are one wire; E2.. D1.. etc likewise. Each span is a soft quadratic-bezier sag.
  // E wires also run out past both ends (rising away from E1, falling away from _3); D wires only run out past _3 (rising). Tweak PW below.
  {const PW={sag:.05,ext:45,up:.15,down:.15,seg:10,exSeg:28}, // sag = dip at mid-span as a fraction of span length; ext = run-out length (Blender metres); up/down = rise per metre of run-out
   wm=new T.ShaderMaterial({uniforms:{uRes:U.uRes,uSnap:{value:SNAP?1:0}},vertexShader:VS,fragmentShader:`varying vec3 vW;void main(){float f=smoothstep(60.,230.,length(vW-cameraPosition));gl_FragColor=vec4(mix(vec3(.17,.18,.23),vec3(.03,.04,.09),f),1.);}`}),
   span=(a,b,n,out)=>{const L=a.distanceTo(b),c=a.clone().add(b).multiplyScalar(.5);c.y-=2*PW.sag*L; // quadratic control point = midpoint pulled down by 2x the wanted sag
    for(let i=out.length?1:0;i<=n;i++){const t=i/n,u=1-t;out.push(new T.Vector3(u*u*a.x+2*u*t*c.x+t*t*b.x,u*u*a.y+2*u*t*c.y+t*t*b.y,u*u*a.z+2*u*t*c.z+t*t*b.z))}},
   runOut=(from,toward,dy)=>{const d=new T.Vector3(from.x-toward.x,0,from.z-toward.z).normalize();return from.clone().addScaledVector(d,PW.ext).setY(from.y+dy*PW.ext)},
   built=[];
  for(const [kind,start,endDy] of [['E',true,-PW.down],['D',false,PW.up]])for(let k=1;k<=9;k++){
   const ob=[];for(let j=0;;j++){const o=Wd.getObjectByName('Powerlines'+kind+k+(j?'_'+j:''));if(!o)break;ob.push(o)}if(ob.length<2)continue;const z=ob.length-1;
   const P=ob.map(o=>o.position.clone()),pts=[];
   if(start)span(runOut(P[0],P[1],PW.up),P[0],PW.exSeg,pts); // run-out before the first point (E only)
   for(let i=0;i<z;i++)span(P[i],P[i+1],PW.seg,pts);
   span(P[z],runOut(P[z],P[z-1],endDy),PW.exSeg,pts); // run-out past the last point
   const ln=new T.Line(new T.BufferGeometry().setFromPoints(pts),wm);ln.name='PowerWire_'+kind+k;ln.frustumCulled=false;Wd.add(ln);built.push(ln.name)}
  console.log('[world] powerlines:',built.length?built.join(', '):'none found (expecting empties named PowerlinesE1, PowerlinesE1_1, _2, _3 ...)')}
  // ===== SIGNALS: stoplight cycle (red -> green -> yellow -> red), walk sign to match, and the radio tower beacon blink.
  // The Stoplight node's RedLight/YellowLight/GreenLight/WalkSign meshes are found by material; any other RedLight mesh in the world (the tower top) is the beacon.
  {const SG={r:[],y:[],g:[],w:[]},BE=[];
   Wd.traverse(o=>{if(!o.isMesh||!o.userData.mn)return;const mn=o.userData.mn;if(/^stoplights?$/i.test(topW(o).name)){const k={redlight:'r',yellowlight:'y',greenlight:'g',walksign:'w'}[mn];if(k)SG[k].push(o)}else if(mn==='redlight')BE.push(o)});
   const SGP=[];
   { /* a walk sign whose face points the same way as the nearest stoplight heads is PARALLEL to that light: pedestrians walking along it go on GREEN, so it gets its own mesh + inverted timing */
    const trisOf=o=>{o.updateWorldMatrix(true,false);const g=o.geometry,ps=g.attributes.position,ix=g.index,n=ix?ix.count/3|0:ps.count/3|0,out=[];for(let i=0;i<n;i++){const ids=[0,1,2].map(k=>ix?ix.getX(i*3+k):i*3+k),a=ids.map(id=>V(0,0,0).fromBufferAttribute(ps,id).applyMatrix4(o.matrixWorld)),c=a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0]));out.push({ids,a,n:c.clone().normalize(),ar:c.length()/2,c:a[0].clone().add(a[1]).add(a[2]).divideScalar(3)})}return out},
     red=[];SG.r.forEach(o=>red.push(...trisOf(o)));let nPar=0,nPerp=0;
    if(red.length)SG.w.slice().forEach(o=>{if(!o.material||!o.material.isMeshBasicMaterial||!o.geometry.attributes.position)return;
     const tw=trisOf(o),par=tw.map((_,i)=>i),fd=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},vm=new Map();
     tw.forEach((t,i)=>t.a.forEach(p=>{const k=Math.round(p.x*500)+','+Math.round(p.y*500)+','+Math.round(p.z*500),j=vm.get(k);if(j===undefined)vm.set(k,i);else par[fd(i)]=fd(j)}));
     const inst=new Map();tw.forEach((t,i)=>{const r=fd(i),e=inst.get(r)||{x:0,z:0,c:V(0,0,0),ar:0};if(Math.abs(t.n.y)<.5){e.x+=t.ar*Math.abs(t.n.x);e.z+=t.ar*Math.abs(t.n.z)}e.c.addScaledVector(t.c,t.ar);e.ar+=t.ar;inst.set(r,e)});
     const isPar=new Map();inst.forEach((e,r)=>{e.c.divideScalar(e.ar||1);let rx=0,rz=0;red.forEach(t=>{if(t.c.distanceTo(e.c)<8&&Math.abs(t.n.y)<.5){rx+=t.ar*Math.abs(t.n.x);rz+=t.ar*Math.abs(t.n.z)}});
      const p=(rx+rz>0)&&((e.x>e.z)===(rx>rz));isPar.set(r,p);p?nPar++:nPerp++});
     const ip=[],ir=[];tw.forEach((t,i)=>(isPar.get(fd(i))?ip:ir).push(...t.ids));
     if(ip.length){const mkG=ids=>{const g=new T.BufferGeometry();for(const k in o.geometry.attributes)g.setAttribute(k,o.geometry.attributes[k]);g.setIndex(ids);return g};
      const op=new T.Mesh(mkG(ip),o.material.clone());op.position.copy(o.position);op.quaternion.copy(o.quaternion);op.scale.copy(o.scale);op.renderOrder=o.renderOrder;op.frustumCulled=o.frustumCulled;op.userData={...o.userData};o.parent.add(op);o.geometry=mkG(ir);SGP.push(op)}});
    console.log('[world] walk signs: perpendicular (WALK on red) '+nPerp+', parallel (WALK on green) '+nPar)}
   const kp=a=>a.map(o=>({o,on:o.material.color.clone()})),sR=kp(SG.r),sY=kp(SG.y),sG=kp(SG.g),sW=kp(SG.w),sWp=kp(SGP),sB=kp(BE),
    SC={pFlash:3,red:9,green:8,yellow:3,walkEnd:6,flash:3,dim:.16,beacon:[1.4,.7]}, // seconds: red / green / yellow hold; walk sign is white for the first walkEnd s of red, then flashes red (flash = blinks per second); beacon = [period, on-time] (1.4 / 0.7 = the old blink)
    CYC=SC.red+SC.green+SC.yellow,wRed=new T.Color(1,.15,.12),
    lit=(a,v)=>a.forEach(({o,on})=>o.material.color.copy(on).multiplyScalar(v)),
    walk=m=>sW.forEach(({o,on})=>{const c=o.material.color;if(m==='w')c.copy(on);else c.copy(wRed).multiplyScalar(m==='r'?1:SC.dim)}); // w = white WALK, r = solid red, d = dim red (the off half of a flash)
   let lastS='',lastB=-1,lastP='';const walkP=m=>sWp.forEach(({o,on})=>{const c=o.material.color;if(m==='w')c.copy(on);else c.copy(wRed).multiplyScalar(m==='r'?1:SC.dim)});
   sigTick=t=>{const c=t%CYC;let ph,w;
    if(c<SC.red){ph='r';w=c<SC.walkEnd?'w':(Math.floor((c-SC.walkEnd)*SC.flash*2)%2?'d':'r')}else if(c<SC.red+SC.green){ph='g';w='r'}else{ph='y';w='r'}
    if(ph+w!==lastS){if(ph!==lastS[0]){lit(sR,ph==='r'?1:SC.dim);lit(sY,ph==='y'?1:SC.dim);lit(sG,ph==='g'?1:SC.dim)}walk(w);lastS=ph+w}
    {let wp; /* parallel signs: solid red hand on red; WALK for the first part of green, then the red hand flashes through the rest of green and the yellow */
     if(c<SC.red)wp='r';else if(c<SC.red+SC.green){const g=c-SC.red,wk=SC.green-SC.pFlash;wp=g<wk?'w':(Math.floor((g-wk)*SC.flash*2)%2?'d':'r')}else{const y=c-SC.red-SC.green;wp=Math.floor((SC.pFlash+y)*SC.flash*2)%2?'d':'r'}
     if(wp!==lastP){walkP(wp);lastP=wp}}
    const b=(t%SC.beacon[0])<SC.beacon[1]?1:0;if(b!==lastB){lit(sB,b?1:SC.dim);lastB=b}};
   console.log('[world] signals: stoplight r/y/g/walk meshes',SG.r.length,SG.y.length,SG.g.length,SG.w.length,'| tower beacon meshes',BE.length)}
 }
 const PARK={hole:null},glow=makeLightMap(X0,Z0,X1,Z1);

 // ground (was floating at roof height before)
 // world-map version of the bowl hole: footprint (convex hull) of every bowl triangle that dips below this ground plane
 {const yP=GY-.3-.05,pts=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  parkBowl.forEach(o=>{o.updateWorldMatrix(true,false);const ps=o.geometry.attributes.position,ix=o.geometry.index,N=ix?ix.count:ps.count;
   for(let i=0;i<N;i+=3){const g=k=>ix?ix.getX(i+k):i+k;a.fromBufferAttribute(ps,g(0)).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(ps,g(1)).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(ps,g(2)).applyMatrix4(o.matrixWorld);
    if(Math.min(a.y,b.y,c.y)<yP)pts.push([a.x,a.z],[b.x,b.z],[c.x,c.z])}});
  pts.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);const cr=(o,p,q)=>(p[0]-o[0])*(q[1]-o[1])-(p[1]-o[1])*(q[0]-o[0]),H=[];
  if(pts.length>2){const lo=[],up=[];for(const p of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
   for(const p of pts.slice().reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
   lo.pop();up.pop();H.push(...lo,...up)}
  if(H.length>2)PARK.hole=H;console.log('[park] ground-plane hole points:',H.length)}
 const gpS=new T.Shape([new T.Vector2(-450,-450),new T.Vector2(450,-450),new T.Vector2(450,450),new T.Vector2(-450,450)]);if(PARK.hole&&PARK.hole.length>2){const hp=new T.Path(PARK.hole.map(([x,z])=>new T.Vector2(x-60,100-z)));gpS.holes.push(hp)}
 const gp=new T.Mesh(new T.ShapeGeometry(gpS),mat([.08,.09,.11],0,0,2,0,0));Object.assign(gp.material,{polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:4});gp.rotation.x=-Math.PI/2;gp.position.set(60,GY-.3,100);gp.updateMatrixWorld();sc.add(gp);

// sodium streetlights: a faint light cone + ground pool under every StreetLights lamp head (positions read from the GLB at load)
 {const LH=(()=>{ // one point per StreetLights lamp head, read from the world GLB so it follows the model
const W0=window.__WORLD,CLs=[],wv=V(0,0,0);W0.updateMatrixWorld(true);
W0.traverse(o=>{if(!o.isMesh||!/^(light|lanternlight)$/.test(o.userData.mn))return;let t=o;while(t.parent&&t.parent!==W0)t=t.parent;if(!/^(streetlights|stoplights?)$/i.test(t.name))return; // the Stoplight's top lamp is a street lamp too
 const isL=o.userData.mn==='lanternlight',ps=o.geometry.attributes.position;for(let i=0;i<ps.count;i++){wv.fromBufferAttribute(ps,i).applyMatrix4(o.matrixWorld);
  const c=CLs.find(q=>Math.hypot(q.x-wv.x,q.z-wv.z)<2.5&&Math.abs(q.y-wv.y)<2.5);
  if(c){c.n++;c.x+=(wv.x-c.x)/c.n;c.y+=(wv.y-c.y)/c.n;c.z+=(wv.z-c.z)/c.n;c.lantern=c.lantern||isL}else CLs.push({x:wv.x,y:wv.y,z:wv.z,n:1,lantern:isL})}});
return CLs.map(c=>[c.x,c.y,c.z,c.lantern?1:0]);
})(),dd=V(0,-1,0),mk=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const x=new T.CanvasTexture(c);x.magFilter=x.minFilter=T.NearestFilter;return x},
  ad={transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false},
  ct=mk(1,16,x=>{for(let i=0;i<16;i++){x.fillStyle='rgba(255,185,70,'+(.3*Math.pow(1-i/16,1.5)+.02).toFixed(3)+')';x.fillRect(0,i,1,1)}}),
  pt=mk(32,32,x=>{const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,185,70,.22)');g.addColorStop(1,'rgba(255,185,70,0)');x.fillStyle=g;x.fillRect(0,0,32,32)}),
  cn=new T.InstancedMesh(new T.ConeGeometry(1,1,12,1,true),new T.MeshBasicMaterial({map:ct,side:T.DoubleSide,...ad}),LH.length),
  pp=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:pt,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,...ad}),LH.length),D=new T.Object3D(),gd=new T.Raycaster();
  LH.forEach(([x,y,z,isL],i)=>{gd.set(V(x,y,z),dd);gd.far=60;const h=gd.intersectObjects(ground)[0],gy=h?h.point.y:y-9,H=Math.max(2,y-gy);
   D.rotation.set(0,0,0);
    if(isL){const g=new T.Sprite(new T.SpriteMaterial({map:pt,...ad}));g.position.set(x,y,z);g.scale.set(3.5,3.5,1);sc.add(g);D.scale.set(0,0,0)}
   else{D.position.set(x,gy+H/2,z);D.scale.set(H*.55,H,H*.55)}   D.updateMatrix();cn.setMatrixAt(i,D.matrix);
   D.rotation.x=-Math.PI/2;D.position.set(x,gy+.3,z);D.scale.set(isL?16:26,isL?16:26,1);D.updateMatrix();pp.setMatrixAt(i,D.matrix)});
  cn.frustumCulled=pp.frustumCulled=false;sc.add(cn,pp);cn.userData.lampFx=pp.userData.lampFx=1;
  LH.forEach(([x,y,z,isL])=>glow.add(x,z,isL?11:19,isL?'255,190,110':'255,170,70',isL?.6:.85))}
 {const NEON={opensign:'255,50,50',barsign:'255,60,120',videorentalsign:'230,70,255',dinersign:'255,70,55',gasstationsign:'255,140,30',delisign:'90,220,140',salonsign:'160,80,255',shopssigns:'255,200,120',megamartsign:'255,130,40'};
  window.__WORLD.traverse(o=>{const k=o.isMesh&&NEON[o.userData.mn];if(!k)return;const b=new T.Box3().setFromObject(o),p=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());
   if(Math.max(s.x,s.z)<20)glow.add(p.x,p.z,12,k,.75)})}

  const train=window.__WORLD.getObjectByName('Train');
 // ===== TRAIN TRACKS: we're really on the right track now. Tweak RAIL, then reload.
 {const RAIL={second:1 /* 0 = just the one the train uses */,gauge:1.3 /* half the width between rails */,tie:1.5 /* spacing */,stones:700};
  const bed=window.__WORLD.getObjectByName('TrainTracks');
  if(bed&&train){const WW=window.__WORLD;WW.updateMatrixWorld(true);bed.geometry.computeBoundingBox(); // everything here is in world.glb units (WW is scaled)
   const bb=bed.geometry.boundingBox.clone().translate(bed.position),y=bb.max.y,x0=bb.min.x+7,x1=bb.max.x,len=x1-x0,zs=[train.position.z];if(RAIL.second)zs.push(bb.min.z+2.2);
   bed.traverse(o=>{if(o.isMesh){o.material.uniforms.uSnap.value=0;Object.assign(o.material,{polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:4})}}); // no vertex snap: the wobbling bed was swallowing ties
   let low=0;train.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();low=Math.min(low,o.geometry.boundingBox.min.y)}});train.position.y=y+.23-low; // sit the train ON the rails, not in them
   let sd=7;const r=()=>(sd=sd*16807%2147483647)/2147483647,ray=new T.Raycaster(V(0,0,0),V(0,-1,0),0,1.7*WW.scale.y);
   const road=(x,z)=>{if(!streets)return false;WW.localToWorld(ray.ray.origin.set(x,y+.6,z));return ray.intersectObject(streets,true).length>0}; // no ties or gravel poking through the crossing
   const unit=new T.BoxGeometry(1,1,1).toNonIndexed(),stone=new T.TetrahedronGeometry(1),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),v=new T.Vector3();
   const bin=()=>[],put=(out,geo,px,py,pz,sx,sy,sz,ry=0)=>{M.compose(V(px,py,pz),Q.setFromEuler(E.set(0,ry,0)),V(sx,sy,sz));const a=geo.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(M);out.push(v.x,v.y,v.z)}};
   const ties=bin(),rails=bin(),shine=bin(),grit=bin(),deck=bin();
   for(const z of zs){
    for(let x=x0;x<x1;x+=RAIL.tie){if(road(x,z))continue;put(ties,unit,x,y+.04,z+(r()-.5)*.12,.6,.08,3.8,(r()-.5)*.07)}
    for(const s of[-1,1]){const rz=z+s*RAIL.gauge,n=Math.ceil(len/6),w=len/n; // short pieces, so lamp light and fog shade them evenly
     for(let i=0;i<n;i++){const x=x0+w*(i+.5);put(rails,unit,x,y+.13,rz,w,.1,.12);put(shine,unit,x,y+.2,rz,w,.04,.2)}
     put(rails,unit,x0+.2,y+.35,rz,.4,.5,.45)} // buffer stop at the west end
    for(let x=x0;x<x1;x+=RAIL.tie)if(road(x,z))for(const o of[-2,0,2])put(deck,unit,x,y+.08,z+o*RAIL.gauge*.5+(o?Math.sign(o)*.35:0),RAIL.tie*.94,.14,o?.7:2.2)}
   for(let i=0;i<RAIL.stones;i++){const x=x0+r()*len,z=bb.min.z+.3+r()*8.6,s=.05+r()*.07;if(!road(x,z))put(grit,stone,x,y+s*.3,z,s,s*.7,s,r()*6.3)}
   const G=new T.Group();G.name='RailsBuilt';
   for(const[a,c]of[[ties,[.24,.15,.09]],[rails,[.3,.17,.11]],[shine,[.62,.66,.72]],[grit,[.36,.34,.33]],[deck,[.17,.15,.14]]]){if(!a.length)continue;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));const m=new T.Mesh(g,mat(c,0,0,0,0,0,0,6));G.add(m)}
   WW.add(G)}}
 // ===== city truck headlights: glow the HeadlightsandGrill material and add two beams (truck faces its local +X)
 {const tk=window.__WORLD.getObjectByName('CityTruck');if(tk){let lamp=null;tk.traverse(o=>{if(!o.isMesh||o.userData.mn!=='headlightsandgrill')return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;if(b.max.x>0){o.material=new T.MeshBasicMaterial({color:0xfff4c8,fog:false});lamp=b}});
  if(lamp){const c=document.createElement('canvas');c.width=1;c.height=32;const x=c.getContext('2d');for(let i=0;i<32;i++){x.fillStyle='rgba(255,240,190,'+(.95*Math.pow(1-i/32,1.1)).toFixed(3)+')';x.fillRect(0,i,1,1)}
   const g=new T.ConeGeometry(1.1,7,14,1,true);g.translate(0,-3.5,0);g.rotateZ(Math.PI/2);
   const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,side:T.DoubleSide});
   for(const z of[-.55,.55]){const bm=new T.Mesh(g,m);bm.position.set(lamp.max.x,(lamp.min.y+lamp.max.y)/2,z);bm.rotation.z=-.08;tk.add(bm)}}}}

 // ===== FLAG: ripple in the vertex shader, pinned along its pole edge (the mesh's low-x side)
 window.__WORLD.traverse(o=>{if(!o.isMesh||o.userData.mn!=='flag'||!o.material.uniforms)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;o.material.uniforms.uWave.value.set(b.min.x,b.max.x-b.min.x)});
 /* ===== FENCE VARIANTS: [shader variant, link size, weed height]. Which one a fence gets depends on the mesh it belongs to (lowercase name below); anything unlisted = 'chain'.
    Live from the console: setFence('Fences','wood') / setFence('ClosedBuildings','weeds'); variants: chain, weeds, chainbig, chainsmall, wood. */
 {const FV=window.FENCE_VARIANTS={chain:[1,1.15,0],weeds:[2,1.15,1.7],chainbig:[1,1.9,0],chainsmall:[1,.75,0],wood:[3,0,0]},BY=window.FENCE_BY_MESH={fences:'chain',closedbuildings:'weeds',loc_skatepark:'chainbig'},list=[];
  sc.traverse(o=>{if(!o.isMesh||o.userData.mn!=='fence'||!o.material||!o.material.uniforms||!o.material.uniforms.uFN)return;let p=o;while(p.parent&&p.parent!==window.__WORLD)p=p.parent;list.push({o,top:(p.name||'').toLowerCase()})});
  const apply=()=>list.forEach(({o,top})=>{const v=FV[BY[top]]||FV.chain,u=o.material.uniforms;u.uFN.value.set(v[0],v[1],v[2],0);if(v[0]>2.5)u.uCol.value.setRGB(.34,.23,.14);else u.uCol.value.setRGB(.3,.32,.36)});
  window.setFence=(mesh,variant)=>{BY[mesh.toLowerCase()]=variant;apply()};apply();console.log('[world] fences:',list.map(f=>f.top+' -> '+(BY[f.top]||'chain')).join(', '))}
return{X0,X1,Z0,Z1,GY,ground,coll,parkBowl,INTM,PLACES,BARR,PARK,streets,sigTick,signMat,glow};
}
