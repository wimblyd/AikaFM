// aika.js : Aika's lights, rig and poses. Needs world.js. pose(dt,speed,skating) once per frame.
function makeAika(AK,sc){
const V=(x,y,z)=>new T.Vector3(x,y,z);
 const pl=new T.Group(),fix=new T.Group();fix.rotation.y=Math.PI;fix.add(AK);pl.add(fix);sc.add(pl);pl.userData.aika=1; // paint mode aims past her
 AK.traverse(o=>{if(o.isMesh){const c=(o.material.color||new T.Color(.7,.6,.8)).clone().convertLinearToSRGB();o.material=new T.MeshPhongMaterial({color:c,flatShading:true,shininess:0,side:T.DoubleSide})}});
 // ---- rig: put each body part on a pivot so it can be posed and animated
 const FSH=3.1/21.6;fix.scale.setScalar(FSH);sc.add(new T.HemisphereLight(0xc8d0ff,0x6a5a80,1.0));{const dl=new T.DirectionalLight(0xffffff,.5);dl.position.set(30,60,40);sc.add(dl)}
 const nd=n=>{let r;AK.traverse(o=>{if(o.name===n)r=o});return r},pv=(x,y,z,p)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
 const CH=pv(.1,0,.2,AK),BD=pv(-4.25,-12.6,.45,AK),HD=pv(0,3.3,.1,CH),AR=pv(1.9,3.3,.4,CH),AL=pv(-1.9,3.3,.4,CH),BR=pv(1.05,-5.2,.2,CH),BL=pv(-.95,-5.2,.2,CH),TL_=pv(0,-.4,1,CH),LG=pv(-0.0470,-2.2809,0.0742,CH),ER=pv(-0.1345,-2.8631,-0.2233,AR),EL=pv(0.0416,-2.8631,-0.2233,AL); /* LG = hips (the legs can swing forward), ER/EL = elbows (the forearms can bend) */
 pl.updateMatrixWorld(true);
 [['Torso',CH],['Shirt',CH],['Legs',LG],['Head',HD],['SleeveRight',AR],['BicepRight',AR],['ArmRight',ER],['SleeveLeft',AL],['BicepLeft',AL],['ArmLeft',EL],['BootRight',BR],['BootLeft',BL],['Tail',TL_],['Board',BD],['Axles',BD],['Wheels',BD]].forEach(([n,p])=>p.attach(nd(n)));
 const PV={CH,HD,AR,AL,BR,BL,TL_,LG,ER,EL},PIVS=Object.values(PV),AKx0=AK.position.x,AKz0=AK.position.z;PIVS.forEach(o=>o.userData.p0=o.position.clone());
 {const W0=nd('Wheels'),A0=nd('Axles');[[-1,1],[1,-1],[-1,-1]].forEach(([a,b])=>{const w=W0.clone();w.position.set(W0.position.x*a,W0.position.y,W0.position.z*b);BD.add(w)});const a2=A0.clone();a2.position.z=-A0.position.z;BD.add(a2)}
 let ph=0,pk=0;
 /* POSES: AIKAPOSE.name = 'sit' | 'mirror', AIKAPOSE.tgt = 1 (blend in) / 0 (blend out). Each pose: rotations [x,y,z] for BR/BL (boots), AR/AL (arms), CH (body), HD (head); dy = body height shift. Tune live: POSES.sit.dy=-2 */
 const PS=window.AIKAPOSE={name:null,k:0,tgt:0,set(n){this.name=n;this.tgt=1},clear(){this.tgt=0},dbg:()=>[HD.rotation.z,CH.rotation.x].map(v=>+v.toFixed(3))},POSES=window.POSES={listen:{HD:[0,0,.16]},sit:{dy:-3.428,dz:0,CH:[0.2204,0,0.0095],LG:[1.2124,0.0276,0.0398],ER:[1.2993,0.011,0.5023],EL:[-0.3869,-0.9893,-1.3712],BR:[-0.2204,0.001,-0.0093],BL:[0.0117,0.197,-0.3024],TL_:[-0.2204,0.001,-0.0093],off:{LG:[0.1169,0.8853,-2.7523],ER:[0.1037,-0.4123,1.7839],EL:[0.2522,-0.1649,0.4977],BR:[0.2343,2.4845,-5.5156],BL:[0.4599,2.3607,-4.8268],TL_:[0.0486,0.6461,-1.1456]}} /* measured from AikaSit.glb: lean + hips + elbows + boots + tail. dy/dz/dx shift the whole body (model units) */,mirror:{AR:[-2.6,0,.35],AL:[0,0,-.1],HD:[0,0,.16]}};
 function applyPose(){const q=POSES[PS.name];if(!q)return;const k=PS.k,ap=(o,a)=>{if(!a)return;o.rotation.x+=(a[0]-o.rotation.x)*k;o.rotation.y+=(a[1]-o.rotation.y)*k;o.rotation.z+=(a[2]-o.rotation.z)*k};for(const n in PV)if(q[n])ap(PV[n],q[n]);if(q.off)for(const n in q.off){const o=PV[n],a=q.off[n],b=o.userData.p0;o.position.set(b.x+a[0]*k,b.y+a[1]*k,b.z+a[2]*k)}if(q.dy)AK.position.y+=q.dy*k;if(q.dz)AK.position.z+=q.dz*k;if(q.dx)AK.position.x+=q.dx*k}
 function pose(dt,v,skate=false){PS.k+=(PS.tgt-PS.k)*Math.min(1,dt*6);HD.rotation.x=HD.rotation.z=CH.rotation.x=CH.rotation.z=0;LG.rotation.set(0,0,0);ER.rotation.set(0,0,0);EL.rotation.set(0,0,0);TL_.rotation.x=TL_.rotation.y=0;AK.position.x=AKx0;AK.position.z=AKz0;for(const o of PIVS)o.position.copy(o.userData.p0);AR.rotation.y=AL.rotation.y=BR.rotation.y=BR.rotation.z=BL.rotation.y=BL.rotation.z=0; /* base pose starts clean every frame, so a pose can never leave a tilt behind */
  pk+=((skate?1:0)-pk)*Math.min(1,dt*10);ph+=dt*(4+Math.abs(v)*.6);
  const w=Math.min(1,Math.abs(v)/4)*(1-pk),sw=Math.sin(ph)*w,sg=pk*Math.min(1,Math.abs(v)/6);
  BR.rotation.x=sw*.6;BL.rotation.x=-sw*.6;AR.rotation.x=-sw*.55;AL.rotation.x=sw*.55;
  AR.rotation.z=pk*.9+Math.sin(ph*.5)*.12*pk;AL.rotation.z=-pk*.9-Math.sin(ph*.5)*.12*pk;
  CH.rotation.y=pk*Math.PI/2;HD.rotation.y=-pk*Math.PI/2*.9;
  CH.rotation.z=-pk*.16-sg*.08*Math.sin(ph*.5)+sw*.04;
  CH.position.y=Math.abs(Math.cos(ph))*.45*w;TL_.rotation.z=Math.sin(ph*.7)*.25*(w+pk*.5);
  BD.visible=pk>.5;BD.position.set(.1,-13.4,.2);AK.position.y=12.4+2.65*pk;if(PS.k>.002)applyPose()}
return{pl,fix,FSH,PS,POSES,pose};
}
