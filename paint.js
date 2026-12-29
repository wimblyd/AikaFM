// ===== PAINT MODE ===== P = on/off · click = stick · right-click = peel · [ ] = pick · - = = size
// ; ' = width · , . = height · Q = copy the decal under the mouse
// size, width and height step by 0.05 (hold Shift for 0.25)
// R = next style (Shift+R = back), on the decal under the mouse or on your brush
// styles: assets/decals/<file>.png, listed by type in assets/decals/list.json
// lit windows glow: 'window lit', or any style whose name ends in _lit
// F = read the poster or menu in front of Aika (paint mode off)
// T = cycle tile · U = old window grid · X = export decals.json · 0 = drop local draft
(()=>{
const KEY='aikafm.paint',SHEET='assets/props.png'; // 512x512, 4x4 cells, same order as ITEMS
const ITEMS=[['window lit',3,3.5,'#e8b366'],['window dark',3,3.5,'#141c30'],['window boarded',3,3.5,'#5a4030'],['door',2.6,5,'#3a2a24'],
 ['shutter',6,5,'#555a62'],['poster',2,2.6,'#b8a888'],['tag one',4,2.6,'#e040a0'],['tag two',4,2.6,'#40c0d0'],
 ['window strip',3,2.5,'#141c30',1],['shop front',8,4.5,'#1a2438'],['menu',2,3,'#d8d0b8']]; // 5th value: repeats sideways instead of stretching
let data={decals:[],tiles:{},noWin:false},on=false,cur=0,size=1,sw=1,sh=1,mouse=null,ready=false,brush=[],wipe=0;
const ray=new T.Raycaster(),say=s=>{const t=$('toast');t.textContent=s;t.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>t.classList.remove('on'),2200)};

// placeholder sheet, swapped for SHEET as soon as that file exists
const cv=document.createElement('canvas');cv.width=cv.height=512;const g=cv.getContext('2d');
ITEMS.forEach(([name,,,col],i)=>{const x=i%4*128,y=(i>>2)*128;g.fillStyle=col;
 if(i<6||i>7){g.fillRect(x,y,128,128);g.strokeStyle='#0a0a10';g.lineWidth=10;g.strokeRect(x+5,y+5,118,118);
  if(i<3){g.fillStyle='#0a0a10';g.fillRect(x+60,y,8,128);g.fillRect(x,y+60,128,8)}if(i>7){g.fillStyle='#8a909a';g.fillRect(x+(i<9?60:40),y,6,128);if(i>8)g.fillRect(x+84,y,6,128)}if(i===4)for(let j=12;j<128;j+=14){g.fillStyle='#2a2e36';g.fillRect(x,y+j,128,4)}}
 else{g.font='bold 52px monospace';g.fillText(name.split(' ')[1].toUpperCase(),x+10,y+80)}});
const pix=t=>{t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;return t},tex={value:null};
const load=src=>new Promise(r=>{const m=new Image();m.onload=()=>r(m);m.onerror=()=>r(null);m.src=src});
const cell=(img,i,n)=>{const c=img.width/4;return{n,img,sx:i%4*c,sy:(i>>2)*c,sw:c,sh:c}};
let art=ITEMS.map((it,i)=>[cell(cv,i,'plain')]);
const pack=()=>{const all=art.flat(),W=1024;let x=0,y=0,row=0;
 all.forEach(e=>{const k=Math.min(1,256/Math.max(e.sw,e.sh));e.w=Math.round(e.sw*k);e.h=Math.round(e.sh*k);
  if(x+e.w>W){x=0;y+=row+2;row=0}e.x=x;e.y=y;x+=e.w+2;row=Math.max(row,e.h)});
 const sheet=document.createElement('canvas');sheet.width=W;sheet.height=T.MathUtils.ceilPowerOfTwo(y+row);const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;
 all.forEach(e=>{c.drawImage(e.img,e.sx,e.sy,e.sw,e.sh,e.x,e.y,e.w,e.h);e.uv=[e.x/W,1-(e.y+e.h)/sheet.height,e.w/W,e.h/sheet.height]});
 if(tex.value)tex.value.dispose();tex.value=pix(new T.CanvasTexture(sheet))};
const styles=async()=>{const base=await load(SHEET);if(base)art=ITEMS.map((it,i)=>[cell(base,i,'plain')]);
 let list={};try{const r=await fetch('assets/decals/list.json',{cache:'no-cache'});if(r.ok)list=await r.json()}catch(e){say('list.json has a typo')}
 await Promise.all(ITEMS.map(async([name],i)=>{const got=await Promise.all((list[name]||[]).map(async n=>{const img=await load('assets/decals/'+n+'.png');
   return img&&{n,img,sx:0,sy:0,sw:img.width,sh:img.height}}));
  if(got.some(Boolean))art[i]=got.filter(Boolean)}));pack()};
pack();
const style=d=>art[d.i].find(e=>e.n===d.v)||art[d.i][0];
const FREE=[5,6,7,10]; // posters, tags, menus keep their own shape (height stays, width follows the image)

// same light math as the walls: lamps outdoors, room lights indoors (U is shared, so it switches with them)
const mat=new T.ShaderMaterial({uniforms:{...U,uS:tex},side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,extensions:{derivatives:true},
 vertexShader:'attribute float glow;varying float vG;varying vec3 vW;varying vec2 vUv;void main(){vUv=uv;vG=glow;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
 fragmentShader:FS.match(/#define LIGHT_\w+ [\d.]+/g).join('\n')+`
uniform sampler2D uS,uLMap;uniform vec4 uLMr;uniform vec4 uL[12];uniform vec3 uC[12];uniform vec3 uTint,uFog,uDay;uniform float uBr,uLamp,uLM,uWinL,uExp,uSh;
varying float vG;varying vec3 vW;varying vec2 vUv;
void main(){vec4 c=texture2D(uS,vUv);if(c.a<.5)discard;
vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(!gl_FrontFacing&&dot(n,cameraPosition-vW)<0.)n=-n;
if(1.-abs(n.y)>.7)c.rgb*=mix(.6+.4*smoothstep(-9.,4.,vW.y),1.,vG);
vec3 l=(vec3(.15,.18,.3)+vec3(.1,.13,.26)*(n.y*.5+.5)+vec3(.12,.14,.24)*max(dot(n,normalize(vec3(.3,.8,.4))),0.))*uBr;
if(uLM>.5)l=l*uTint*LIGHT_AMB+texture2D(uLMap,(vW.xz+n.xz*2.-uLMr.xy)*uLMr.zw).rgb*LIGHT_LAMP*uLamp*(1.-.85*smoothstep(3.,16.,vW.y));
else l=(l+vec3(.75))*mix(vec3(1.),uDay,uWinL);
for(int i=0;i<12;i++){vec3 d=uL[i].xyz-vW;l+=uC[i]*uL[i].w/(1.+dot(d,d)*.004);}
vec3 col=mix(c.rgb*l*uExp,c.rgb*.95,vG);float d=length(vW-cameraPosition);col=mix(col,uFog,1.-exp(-d*d*.00006));
if(uSh>.5){vec3 k=vec3(.6);col=mix(col,k+(1.-k)*(1.-exp(-max(col-k,0.)/(1.-k))),step(k,col));}
vec2 q=mod(gl_FragCoord.xy,2.);float t=(mod(q.x*2.+q.y*3.,4.)+.5)/4.-.5;
gl_FragColor=vec4(floor(col*31.+.5+t)/31.,1.);}`});

// street decals keep the town light (TU) while Aika is indoors, room decals follow the room
const street=mat.clone();street.uniforms={...mat.uniforms};
const inside=d=>(window.ROOMBOXES||[]).some(b=>{const x=d.p[0]+d.n[0]*.3,z=d.p[2]+d.n[2]*.3;return x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1});

// every decal lives in ONE mesh: street group + room group
const quad=d=>{const n=new T.Vector3(...d.n),up=Math.abs(n.y)>.9?new T.Vector3(0,0,-1):new T.Vector3(0,1,0),r=up.clone().cross(n).normalize(),v=n.clone().cross(r),
 it=ITEMS[d.i],e=style(d),h=it[2]*d.s*(d.h||1)/2,w=(FREE.includes(d.i)&&e.n!=='plain'?it[2]*e.sw/e.sh:it[1])*d.s*(d.w||1)/2,m=it[4]?Math.max(1,Math.round(w*2/(it[1]*d.s))):1,o=new T.Vector3(...d.p).addScaledVector(n,.04),
 [x,y,uw,uh]=e.uv,UV=[[x,y],[x+uw,y],[x+uw,y+uh],[x,y+uh]];
 return Array.from({length:m},(_,j)=>{const P=[[0,-1],[1,-1],[1,1],[0,1]].map(([a,b])=>o.clone().addScaledVector(r,-w+(j+a)*2*w/m).addScaledVector(v,b*h));
  return[0,1,2,0,2,3].map(k=>[P[k],UV[k]])}).flat()};
const glows=d=>d.i===0||/_lit$/.test(style(d).n)?1:0;
const fill=(geo,list)=>{const v=list.flatMap(d=>{const g=glows(d);return quad(d).map(q=>[...q,g])});
 geo.setAttribute('glow',new T.Float32BufferAttribute(v.map(q=>q[2]),1));geo.setAttribute('position',new T.Float32BufferAttribute(v.flatMap(q=>q[0].toArray()),3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(v.flatMap(q=>q[1]),2))};
const mesh=new T.Mesh(new T.BufferGeometry(),[street,mat]),ghost=new T.Mesh(new T.BufferGeometry(),mat);
mesh.frustumCulled=ghost.frustumCulled=false;ghost.visible=false;sc.add(mesh,ghost);

const meshes=()=>{const a=[];sc.traverseVisible(o=>{if(!o.isMesh||o===ghost)return;const m=o.material;if(o.userData.lampFx||m&&(m.blending===T.AdditiveBlending||m.transparent&&!m.depthWrite))return;for(let p=o;p;p=p.parent)if(p.userData.aika)return;a.push(o)});return a};
const aim=()=>{if(!mouse)return;ray.setFromCamera(mouse,cam);const h=ray.intersectObjects(meshes(),false).find(h=>h.face);if(!h)return;
 const n=h.object===mesh?null:h.face.normal.clone().transformDirection(h.object.matrixWorld);if(n&&n.dot(ray.ray.direction)>0)n.negate();return{h,n}};
const draft=()=>{const a=aim();if(!a||!a.n)return;const snap=x=>Math.round(x*4)/4,p=a.h.point,n=a.n;
 // snap along the wall only, so rows of windows line up
 const q=[Math.abs(n.x)>.9?p.x:snap(p.x),Math.abs(n.y)>.9?p.y:snap(p.y),Math.abs(n.z)>.9?p.z:snap(p.z)];
 if((cur===3||cur===4)&&Math.abs(n.y)<.5){ray.set(p.clone().addScaledVector(n,.4),new T.Vector3(0,-1,0));
  const f=ray.intersectObjects(meshes(),false).find(x=>x.object!==mesh);if(f)q[1]=f.point.y+ITEMS[cur][2]*size*sh/2}
 return{i:cur,v:brush[cur],s:size,w:sw,h:sh,n:n.toArray(),p:q}};
// which decal is under the mouse (each one is 2 triangles per pane)
const pick=()=>{ray.setFromCamera(mouse,cam);const h=ray.intersectObject(mesh)[0];if(!h)return -1;
 let f=h.faceIndex*3;return data.decals.findIndex(d=>(f-=quad(d).length)<0)};
const preview=()=>{const d=on&&draft();ghost.visible=!!d;if(d){ghost.material=inside(d)?mat:street;fill(ghost.geometry,[d])}};

const apply=()=>{Object.assign(street.uniforms,window.TU);data.decals.sort((a,b)=>inside(a)-inside(b));fill(mesh.geometry,data.decals);
 const g2=mesh.geometry,out=data.decals.filter(d=>!inside(d)).reduce((n,d)=>n+quad(d).length,0);g2.clearGroups();g2.addGroup(0,out,0);g2.addGroup(out,g2.attributes.position.count-out,1);mesh.geometry.computeBoundingSphere();mesh.visible=data.decals.length>0;
 sc.traverse(o=>{const u=o.isMesh&&o.material&&o.material.uniforms;if(!u||!u.uWin)return;
  if(o.userData.win===undefined)o.userData.win=u.uWin.value;u.uWin.value=data.noWin?0:o.userData.win;
  const t=data.tiles[o.userData.mn];if(t){if(t.t!==undefined)u.uTile.value=t.t;if(t.top!==undefined)u.uTop.value=t.top}})};
const save=()=>{apply();try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){say('draft not saved, export with X')}};

const wait=setInterval(async()=>{let built=false;sc.traverse(o=>{if(o.userData.mn)built=true});if(!built)return;clearInterval(wait);
 let s=null;try{s=JSON.parse(localStorage.getItem(KEY))}catch(e){}
 if(!s)try{const r=await fetch('assets/decals.json');if(r.ok)s=await r.json()}catch(e){}
 if(s)data={...data,...s};await styles();apply();ready=true},500);

addEventListener('keydown',e=>{if(!ready||Dlg.open)return;const k=e.code;
 if(k==='KeyP'){on=!on;say(on?'paint mode: '+ITEMS[cur][0]:'paint mode off');preview();return}
 if(!on)return;
 if(k==='BracketLeft'||k==='BracketRight'){cur=(cur+(k==='BracketLeft'?ITEMS.length-1:1))%ITEMS.length;say(ITEMS[cur][0])}
 else if(/^(Minus|Equal|Semicolon|Quote|Comma|Period)$/.test(k)){const step=(e.shiftKey?.25:.05)*(/Equal|Quote|Period/.test(k)?1:-1),
  bump=v=>Math.max(.1,Math.round((v+step)*100)/100);
  if(k==='Minus'||k==='Equal')size=bump(size);else if(k==='Semicolon'||k==='Quote')sw=bump(sw);else sh=bump(sh);
  const it=ITEMS[cur];say(it[0]+' '+(it[1]*size*sw).toFixed(2)+' × '+(it[2]*size*sh).toFixed(2))}
 else if(k==='KeyQ'){const d=mouse&&data.decals[pick()];if(!d)return say('nothing to copy');cur=d.i;brush[cur]=d.v;size=d.s;sw=d.w||1;sh=d.h||1;say('copied '+ITEMS[cur][0])}
 else if(k==='KeyR'){const h=mouse?pick():-1,d=data.decals[h],i=d?d.i:cur,a=art[i];if(a.length<2)return say('only one '+ITEMS[i][0]+' style');
  const now=a.indexOf(style(d||{i,v:brush[i]})),nxt=a[(now+(e.shiftKey?a.length-1:1))%a.length].n;brush[i]=nxt;if(d){d.v=nxt;save()}say(ITEMS[i][0]+': '+nxt)}
 else if(k==='KeyT'){const a=aim(),o=a&&a.h.object,u=o&&o.material.uniforms;if(!u||!u.uTile||!o.userData.mn)return say('no tile on that');
  const f=Math.abs(a.n.y)>.7?'top':'t',un=f==='top'?u.uTop:u.uTile,v=(Math.round(un.value)+1)%8;
  (data.tiles[o.userData.mn]=data.tiles[o.userData.mn]||{})[f]=v;save();say(o.userData.mn+' → tile '+v)}
 else if(k==='KeyU'){data.noWin=!data.noWin;save();say('old windows '+(data.noWin?'off':'on'))}
 else if(k==='KeyX'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='decals.json';a.click();say('exported → put it in assets/')}
 else if(k==='Digit0'){if(!(Date.now()-wipe<2000)){wipe=Date.now();return say('press 0 again to drop the draft')}try{localStorage.removeItem(KEY)}catch(e){}location.reload()}
 else return;
 e.stopImmediatePropagation();preview()},true);
addEventListener('pointermove',e=>{mouse={x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2};if(on)preview()},true);
addEventListener('pointerdown',e=>{if(!on||e.target!==rd.domElement)return;e.stopImmediatePropagation();
 mouse={x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2};
 if(e.button===2){const k=pick();if(k>=0){data.decals.splice(k,1);save()}}
 else{const d=draft();if(d){data.decals.push(d);save()}}},true);
addEventListener('contextmenu',e=>{if(on)e.preventDefault()});

// ===== READ ===== posters and menus, shown from the full-size PNG
const box=(css,tag='div')=>{const el=document.createElement(tag);el.style.cssText='position:fixed;display:none;z-index:50;'+css;document.body.appendChild(el);return el};
const view=box('inset:0;background:#05060ce6;align-items:center;justify-content:center;'),page=document.createElement('canvas');view.appendChild(page);
page.style.cssText='position:static;height:auto;max-width:90vw;max-height:90vh;image-rendering:pixelated';
const hint=box('left:50%;bottom:96px;transform:translateX(-50%);font:inherit;padding:8px 14px;background:#0b1416;color:#9fe8d8;border:1px solid #9fe8d8;','button');hint.textContent='F = read';
let near=null;
const find=()=>{let a=null;sc.children.forEach(o=>{if(o.userData.aika)a=o.position});if(!a||on||Dlg.open)return null;let best=null,bd=7;
 data.decals.forEach(d=>{if(d.i!==5&&d.i!==10||style(d).n==='plain')return;const x=a.x-d.p[0],z=a.z-d.p[2],r=Math.hypot(x,z);
  if(r<bd&&Math.abs(a.y-d.p[1])<8&&x*d.n[0]+z*d.n[2]>0){best=d;bd=r}});return best};
const show=(img,w,h)=>{const k=Math.max(1,Math.floor(Math.min(innerWidth*.9/w,innerHeight*.9/h)));page.width=w;page.height=h;
 page.getContext('2d').drawImage(img,0,0);page.style.width=w*k+'px';view.style.display='flex';hint.style.display='none'};
const read=d=>{const e=style(d);show(e.img,e.sw,e.sh)};
let done=null;const shut=()=>{view.style.display='none';if(done){const d=done;done=null;d()}},reading=()=>view.style.display==='flex';
setInterval(()=>{near=ready&&!reading()?find():null;hint.style.display=near?'block':'none'},250);
view.addEventListener('click',shut);hint.addEventListener('click',()=>near&&read(near));
addEventListener('keydown',e=>{if(reading()){if(!e.repeat&&/^(KeyF|KeyE|Escape)$/.test(e.code))shut();e.stopImmediatePropagation()}
 else if(e.code==='KeyF'){const d=ready&&find();if(d)read(d)}},true);

// ===== LOOK ===== close-ups for EVENT objects: drawn here, or assets/views/<name>.png (no file = no close-up, just the words)
const draw=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'));return c};
const DRAWN={
 TownClock:()=>draw(128,128,g=>{const[h,m]=$('clk').textContent.split(':').map(Number),hand=(turn,len,wd)=>{g.lineWidth=wd;g.beginPath();g.moveTo(64,64);g.lineTo(64+Math.sin(turn*6.283)*len,64-Math.cos(turn*6.283)*len);g.stroke()};
  g.fillStyle='#2a2018';g.beginPath();g.arc(64,64,63,0,7);g.fill();g.fillStyle='#f2e6c8';g.beginPath();g.arc(64,64,56,0,7);g.fill();
  g.fillStyle=g.strokeStyle='#1a1410';g.font='bold 11px monospace';g.textAlign='center';g.textBaseline='middle';for(let i=1;i<=12;i++)g.fillText(i,64+Math.sin(i/12*6.283)*45,64-Math.cos(i/12*6.283)*45);
  hand((h%12+m/60)/12,26,5);hand(m/60,38,3)})};
const sign=name=>draw(240,72,g=>{g.fillStyle='#1d6444';g.fillRect(0,0,240,72);g.strokeStyle='#f4f4e8';g.lineWidth=3;g.strokeRect(5,5,230,62);
 g.fillStyle='#f4f4e8';g.font='bold 28px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(name,120,38,212)});
window.LOOK=async id=>{const st=id.startsWith('StreetSign_')&&window.STREETS[id.slice(11)];
 const img=st?sign(st.name):DRAWN[id]?DRAWN[id]():await load('assets/views/'+id+'.png');if(!img)return;
 show(img,img.width,img.height);await new Promise(r=>done=r)};
})();
