import * as T from './vendor/three.module.min.js';

const canvas = document.querySelector('#scene');
const mode = canvas?.dataset.scene;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let renderer;
try {
  if (canvas) renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'low-power'});
} catch { /* The CSS and image compositions remain available. */ }

if (renderer) {
  const close = mode === 'contact';
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 1, .1, 80);
  camera.position.set(0, 1.1, close ? 10 : 15);
  camera.lookAt(0, 0, 0);
  const ambient = new T.HemisphereLight(0xffefd5, 0xb39a77, 1.65);
  const sun = new T.DirectionalLight(0xffdfaa, 3.1);
  sun.position.set(-5, 7, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {left:-12,right:12,top:12,bottom:-12,near:1,far:40});
  sun.shadow.bias = -.0003;
  scene.add(ambient, sun);
  const rim = new T.DirectionalLight(0xfff4e1, 1.1);
  rim.position.set(4, 3, -4); scene.add(rim);

  // Seeded surface textures keep the materials consistent on every visit.
  let seed = 73;
  function random(){seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296}
  function texture(base, kind) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0,0,512,512);
    const count = kind === 'peel' ? 31000 : 19000;
    for(let i=0;i<count;i++){
      const light = random() > .52;
      g.fillStyle = light ? 'rgba(255,246,213,.16)' : 'rgba(79,46,23,.14)';
      const r = kind === 'peel' ? .4+random()*1.25 : .3+random()*1.7;
      g.beginPath();g.ellipse(random()*512,random()*512,r,kind==='stone'?r*.45:r,0,0,Math.PI*2);g.fill();
    }
    if(kind === 'stone') {
      for(let i=0;i<30;i++){
        const y=random()*512;
        g.strokeStyle='rgba(135,101,67,.075)';g.lineWidth=1+random()*4;
        g.beginPath();g.moveTo(0,y);g.bezierCurveTo(150,y-16,340,y+18,512,y-8);g.stroke();
      }
    }
    const t = new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping; return t;
  }
  const stoneTex = texture('#d9bd94','stone');
  const stone = new T.MeshStandardMaterial({map:stoneTex,bumpMap:stoneTex,bumpScale:.035,roughness:.88});
  function mesh(geo,mat,parent=scene){
    const o = new T.Mesh(geo,mat); o.castShadow=true; o.receiveShadow=true; parent.add(o);return o;
  }
  const architecture = new T.Group(); scene.add(architecture);
  function column(x,z,height) {
    const group = new T.Group(); architecture.add(group); group.position.set(x,-4,z);
    const shaft = new T.CylinderGeometry(.61,.75,height,144,12);
    const pos = shaft.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i), z=pos.getZ(i), a=Math.atan2(z,x);
      const f=1-.045*(.5+.5*Math.cos(24*a)); pos.setX(i,x*f);pos.setZ(i,z*f);
    }
    shaft.computeVertexNormals();
    const col=mesh(shaft,stone,group);col.position.y=height/2+.48;
    for(const [y,r1,r2,h] of [[.12,1.02,1.02,.24],[.32,.87,.95,.18],[.49,.77,.83,.16],[height+.5,.73,.68,.18],[height+.7,.92,.73,.22]]){
      const m=mesh(new T.CylinderGeometry(r1,r2,h,64),stone,group);m.position.y=y;
    }
    const cap=mesh(new T.BoxGeometry(1.94,.24,1.94),stone,group);cap.position.y=height+.92;
  }
  const colLeft=new T.Group(), colRight=new T.Group();
  if(!close) {
    column(-8.3,-2,10); column(-11.5,-6,10);
    column(8.3,-2,10); column(11.5,-6,10);
  }
  const citrus = new T.Group(); scene.add(citrus);
  const orangeTex=texture('#e98a1e','peel'), lemonTex=texture('#e5c13b','peel');
  const fruitMaterials=[orangeTex,lemonTex].map(t=>new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.065,roughness:.48}));
  const wood = new T.MeshStandardMaterial({color:0x64432a,roughness:.9});
  const leafMat = new T.MeshStandardMaterial({color:0x466039,roughness:.43,side:T.DoubleSide});
  function branch(points,r,parent){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    mesh(new T.TubeGeometry(curve,32,r,8,false),wood,parent); return curve;
  }
  function leaf(parent,position,angle,scale) {
    const vertices=[], indices=[];
    for(let j=0;j<=12;j++){
      const t=j/12, width=Math.sin(Math.PI*t)*.19;
      for(let k=0;k<3;k++){
        const side=k-1;
        vertices.push(side*width,t*.87,Math.sin(Math.PI*t)*(.12-Math.abs(side)*.08));
      }
      if(j<12) for(let k=0;k<2;k++){
        const n=j*3+k;indices.push(n,n+3,n+1,n+1,n+3,n+4);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
    const l=mesh(geo,leafMat,parent);l.position.copy(position);
    l.rotation.set((random()-.5)*1.2,(random()-.5)*1.2,angle);l.scale.setScalar(scale);
  }
  const curve=branch([[-2.5,1.9,0],[-1.1,1.45,.1],[.5,1.15,0],[2.2,1.6,-.1]],.07,citrus);
  for(let i=0;i<34;i++){
    const p=curve.getPoint(random());
    leaf(citrus,p,(random()-.5)*5,.65+random()*.55);
  }
  for(const [x,y,z,type] of [[-1.5,.65,.05,0],[-.25,.25,.3,1],[1.2,.6,.1,0]]){
    branch([[x,y+.8,z],[x-.07,y+.48,z],[x,y+.28,z]],.025,citrus);
    const geo=new T.SphereGeometry(type? .47:.52,64,40);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      const a=Math.atan2(z,x), f=1+.008*Math.sin(a*9)*Math.sin(y*13);
      p.setXYZ(i,x*f,y*(type?1.19:.96),z*f);
    }
    geo.computeVertexNormals();
    const f=mesh(geo,fruitMaterials[type],citrus);f.position.set(x,y-.12,z);
  }
  if(close) {
    const floor=mesh(new T.PlaneGeometry(30,30),stone);
    floor.rotation.x=-Math.PI/2;floor.position.y=-1.15;
    citrus.position.y=-.3;
  } else {
    citrus.visible=mode==='home';
    citrus.scale.setScalar(.48);
  }
  let mx=0,my=0,tx=0,ty=0,progress=0,frame=0,visible=true;
  function resize(){
    const rect=close?canvas.parentElement.getBoundingClientRect():{width:innerWidth,height:innerHeight};
    const w=Math.max(1,rect.width),h=Math.max(1,rect.height);
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    if(!close){
      const half= Math.tan(T.MathUtils.degToRad(17.5))*15*camera.aspect;
      architecture.scale.setScalar(Math.max(.42,Math.min(1,half/6)));
      const scale=architecture.scale.x;
      architecture.position.x=Math.max(0,half-8.3*scale);
      // Separate left and right columns around the viewport.
      architecture.position.x=0;
      citrus.position.set(half-1.2,3.1,0);
      architecture.visible=camera.aspect>1.05;
    }
    draw(0);
  }
  function draw(time){
    const t=time/1000;
    mx+=(tx-mx)*.06;my+=(ty-my)*.06;
    if(!reduced.matches){
      citrus.rotation.y=mx*.16+Math.sin(t*.55)*.012;
      citrus.rotation.z=Math.sin(t*.45)*.008;
      camera.position.x=mx*.18;camera.position.y=1.1+my*.12;
    }
    sun.position.x=-5+progress*5;
    renderer.render(scene,camera);
  }
  function tick(t){frame=0;if(!document.hidden&&visible){draw(t);if(!reduced.matches)frame=requestAnimationFrame(tick)}}
  function resume(){if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(tick)}
  addEventListener('pointermove',e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5},{passive:true});
  addEventListener('scroll',()=>{progress=Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight));if(reduced.matches)resume()},{passive:true});
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0}else resume()});
  reduced.addEventListener('change',resume);
  if(close) new ResizeObserver(resize).observe(canvas.parentElement);
  resize();
  document.documentElement.classList.add('has-scene');
  resume();
}
