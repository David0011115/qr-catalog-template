(async()=>{
const {THREE,previewBlob,SKINS,animateHead,animateLook,alphaSafe,setAura,animateAura}=__K, W=1920,H=1080,SS=1.5;
const R=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setPixelRatio(1);R.setSize(W*SS,H*SS,false);R.setClearColor(0,0);
const S=new THREE.Scene();S.add(new THREE.HemisphereLight(0xb8b0ff,0x1a0a3a,.75));
const L=(c,i,x,y,z,d=0)=>{const l=d?new THREE.PointLight(c,i,d):new THREE.DirectionalLight(c,i);l.position.set(x,y,z);S.add(l)};
L(0xffffff,.42,1,5,7);L(0x4d8dff,.7,-7.5,4,-1,16);L(0xff5a2a,1.3,7.5,3,3,16);L(0xff4fd8,.8,0,5,-4,20);
const cam=new THREE.PerspectiveCamera(34,W/H,.1,200);cam.position.set(0,1.7,13.3);cam.lookAt(0,1.86,0);
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77);
// arena floor: the neon grid of the game
const grid=new THREE.Group();const lm=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false});
const fl=new THREE.Mesh(new THREE.PlaneGeometry(160,120),new THREE.MeshStandardMaterial({color:0x0a0524,roughness:1,metalness:0}));fl.rotation.x=-Math.PI/2;fl.position.set(0,-.02,-30);S.add(fl);
for(let i=-40;i<=40;i++){const a=new THREE.Mesh(new THREE.PlaneGeometry(.03,90),lm(i%4?0x5a35d0:0x22e6ff,i%4?.35:.4));a.rotation.x=-Math.PI/2;a.position.set(i*1.1,.001,-34);S.add(a)}
for(let j=0;j<50;j++){const a=new THREE.Mesh(new THREE.PlaneGeometry(120,.03),lm(0x7b3dff,.4*(1-j/55)));a.rotation.x=-Math.PI/2;a.position.set(0,.001,9-j*1.1);S.add(a)}
const ring=(r,w,c,o,x,z)=>{const m=new THREE.Mesh(new THREE.RingGeometry(r,r+w,96),lm(c,o));m.rotation.x=-Math.PI/2;m.position.set(x,.02,z);S.add(m)};
const put=(id,x,z,r,ry,o={})=>{const k=SKINS.find(q=>q.id===id),v=previewBlob(k,0,o.hat||null);v.look=k;const g=v.mesh;if(o.aura)setAura(v,o.aura,k.color);g.scale.setScalar(r);g.position.set(x,(o.y??.0)+r*.96,z);g.rotation.y=ry;g.rotation.z=o.rz||0;g.rotation.x=o.rx||0;S.add(g);try{animateHead(v,o.t||1500)}catch(e){}try{animateLook(v,o.t||1500,null)}catch(e){}if(v.aura)animateAura(v,1700);
 if(!o.y)ring(r*1.02,r*.05,o.c||0xffffff,.9,x,z);return v};
window.__put=put;
const look=(v,dx,dy)=>v.mesh.children.forEach(e=>{if(e.children.length===1&&Math.abs(Math.abs(e.position.x)-.35)<.01&&e.position.z>.8){{const q=g=>{g.computeBoundingSphere();return new THREE.SphereGeometry(g.boundingSphere.radius,36,26)};e.geometry=q(e.geometry);e.children[0].geometry=q(e.children[0].geometry)}e.scale.multiplyScalar(1.28);e.children[0].position.x+=dx;e.children[0].position.y+=dy}});
const low=(v,d)=>v.mesh.children.forEach(e=>{if(e.position.y>.9||(e.type==='Group'))e.position.y-=d});
const A=put('h_newyear',-4.5,.4,2.12,.6,{rx:.1,c:0x9ff0ff});look(A,.045,-.035);low(A,.27);if(A.glow)A.glow.material.opacity=.22;{const m=A.mesh.material;m.color.multiplyScalar(.72);m.color.lerp(new THREE.Color('#7fdcff'),.35);m.emissiveIntensity*=.4;}A.mesh.traverse(o=>{if(o!==A.mesh&&o.geometry&&o.geometry.type==='ConeGeometry'){o.material=o.material.clone();o.material.color.set('#8fd4ff');o.material.emissive.set('#2a7dff');o.material.emissiveIntensity=.45}});
const B=put('magma',4.55,.2,2.18,-.6,{rx:.1,c:0xff6a2d,t:900});look(B,-.045,-.035);if(B.glow)B.glow.material.opacity*=.8;B.mesh.traverse(o=>{if(o.isSprite&&o!==B.glow&&o.position.y>.9){o.position.y-=.34;o.scale.multiplyScalar(.85)}});B.mesh.children.forEach(o=>{if(o.type==='Group')o.position.y-=.25});
const N=put('neon',.05,3.1,1.0,.12,{rx:-.05,rz:-.08,c:0x22e6ff,y:.28});look(N,.0,.012);ring(1.0,.06,0x22e6ff,.9,.05,3.1);ring(1.5,.03,0x22e6ff,.45,.05,3.1);ring(2.1,.02,0xff4fd8,.35,.05,3.1);
look(put('amanita',-1.75,-5.5,1.15,.25,{c:0xff2d4d}),0,0);look(put('s_15',2.0,-7,1.35,-.3,{c:0xff4fd8}),0,0);look(put('raid_q2',-8.6,-6.5,1.5,.5,{c:0xffd23f}),0,0);look(put('c_soda',9,-7,1.4,-.5,{c:0xb9ff3d}),0,0);
// crumbs
const col=['#22e6ff','#ff4fd8','#ffd23f','#3dffa2','#b26bff'];
for(let i=0;i<330;i++){const s=.05+rnd()*.075,x=(rnd()-.5)*22,z=7-rnd()*20,near=Math.hypot(x,z-2.6);if(z>6.6||near<1.5||Math.hypot(Math.abs(x)-4.4,z-.5)<2.7)continue;const c=new THREE.Color(col[i%5]);const m=new THREE.Mesh(new THREE.OctahedronGeometry(s),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,s*1.6+(rnd()<.12?rnd()*3:0),z);m.rotation.set(rnd()*3,rnd()*3,0);S.add(m)}
alphaSafe(S);R.render(S,cam);
// background, glow and light around
const C=document.createElement('canvas');C.width=W;C.height=H;const x=C.getContext('2d');x.imageSmoothingQuality='high';
const G=(a,b,r,c)=>{const q=x.createRadialGradient(a,b,0,a,b,r);q.addColorStop(0,c);q.addColorStop(1,'transparent');x.fillStyle=q;x.fillRect(0,0,W,H)};
x.fillStyle='#070418';x.fillRect(0,0,W,H);G(960,430,900,'#5a1fa8');G(180,300,800,'#0b5a8aaa');G(1760,300,800,'#a0301eaa');G(960,520,420,'#ff4fd877');
for(let i=0;i<260;i++){x.globalAlpha=.2+rnd()*.8;x.fillStyle='#fff';const r=rnd()*1.6;x.beginPath();x.arc(rnd()*W,rnd()*620,r,0,7);x.fill()}x.globalAlpha=1;
const cv=R.domElement;x.drawImage(cv,0,0,W,H);
x.globalCompositeOperation='screen';for(const [bl,a] of [[8,.22],[34,.34]]){x.filter=`blur(${bl}px) saturate(1.4) brightness(.9)`;x.globalAlpha=a;x.drawImage(cv,0,0,W,H)}x.filter='none';x.globalAlpha=1;x.globalCompositeOperation='source-over';
const v=x.createRadialGradient(960,540,620,960,540,1250);v.addColorStop(0,'transparent');v.addColorStop(1,'#03010ce0');x.fillStyle=v;x.fillRect(0,0,W,H);
return C.toDataURL('image/png')})()
