// Kasanova hero scene: a sunlit citrus branch that casts a soft shadow across the page.
// Falls back silently to the normal page if WebGL or the library is unavailable.
const canvas = document.getElementById('scene');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();

if (canvas && gl) {
  import('./vendor/three.module.min.js').then(THREE => start(THREE)).catch(() => {});
}

function start(THREE) {
  const mode = canvas.dataset.scene || 'home';
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
  camera.position.set(0, 0, 10);

  const hemi = new THREE.HemisphereLight(0xfff1d6, 0x8a6a3c, 0.9);
  const sun = new THREE.DirectionalLight(0xffdca0, 3);
  sun.position.set(-5, 5, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  sun.shadow.radius = 5;
  scene.add(hemi, sun);

  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.2, color: 0x4a3418 }));
  catcher.position.z = -3;
  catcher.receiveShadow = true;
  scene.add(catcher);

  // Peel texture: speckled pores used for both colour and bump
  const peel = base => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = Math.random() < 0.55 ? `rgba(60,30,0,${Math.random() * 0.18})` : `rgba(255,235,170,${Math.random() * 0.2})`;
      g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, Math.random() * 1.7 + 0.4, 0, 7); g.fill();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
  const orangeTex = peel('#df8a1c'), lemonTex = peel('#e8cf3a');
  const fruitMat = t => new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2.2, roughness: 0.55 });
  const orangeMat = fruitMat(orangeTex), lemonMat = fruitMat(lemonTex);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4a6a2c, roughness: 0.35, side: THREE.DoubleSide });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3b22, roughness: 0.85 });

  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.bezierCurveTo(0.25, 0.2, 0.28, 0.65, 0, 1.1); shape.bezierCurveTo(-0.28, 0.65, -0.25, 0.2, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(shape, 8);
  const p = leafGeo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getY(i) * p.getY(i) * 0.14);
  leafGeo.computeVertexNormals();

  const rig = new THREE.Group(); scene.add(rig);
  const swayers = [];
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(5.6, 3.4, 0), new THREE.Vector3(4, 2.6, 0.3),
    new THREE.Vector3(2.6, 2.7, 0.5), new THREE.Vector3(1.3, 1.9, 0.2)
  ]);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const branch = new THREE.Mesh(new THREE.TubeGeometry(path, 40, 0.07, 8), woodMat);
  branch.castShadow = true; rig.add(branch);

  const leafCount = mode === 'contact' ? 90 : 64;
  for (let i = 0; i < leafCount; i++) {
    const t = Math.random(), pt = path.getPoint(t), leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.copy(pt);
    leaf.rotation.set(rnd(-1.2, 1.2), rnd(-0.6, 0.6), rnd(0, 6.28));
    leaf.scale.setScalar(rnd(0.7, 1.3) * 1.2);
    leaf.castShadow = true; rig.add(leaf); swayers.push([leaf, rnd(0, 6), 0.04]);
  }
  const fruitSpots = mode === 'contact' ? [0.2, 0.4, 0.6, 0.8, 0.95] : [0.3, 0.55, 0.85];
  fruitSpots.forEach((t, i) => {
    const lemon = i % 3 === 1, pt = path.getPoint(t);
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(lemon ? 0.42 : 0.5, 48, 32), lemon ? lemonMat : orangeMat);
    if (lemon) fruit.scale.set(0.9, 0.9, 1.3);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 5), woodMat);
    stem.position.y = 0.25;
    const g = new THREE.Group(); g.add(fruit, stem);
    fruit.position.y = -0.4; fruit.castShadow = true;
    g.position.copy(pt).add(new THREE.Vector3(0, -0.05, rnd(0, 0.5)));
    rig.add(g); swayers.push([g, rnd(0, 6), 0.05]);
  });

  let mx = 0, my = 0, tx = 0, ty = 0, progress = 0;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  const warm = new THREE.Color(0xffdca0), late = new THREE.Color(0xffa860);
  addEventListener('scroll', () => {
    progress = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    if (reduced) frame(0);
  }, { passive: true });

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const s = Math.min(1, w / h / 1.4) * (mode === 'contact' ? 1.1 : 1);
    rig.scale.setScalar(Math.max(0.55, s));
    const visW = 2 * Math.tan(THREE.MathUtils.degToRad(17.5)) * 10 * camera.aspect;
    rig.position.set(visW / 2 - 5.6 * rig.scale.x - 0.3, mode === 'contact' ? -0.4 : 0.1, 0);
    if (reduced) frame(0);
  }
  addEventListener('resize', resize);

  function frame(time) {
    const t = time / 1000;
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    if (!reduced) swayers.forEach(([o, ph, a]) => { o.rotation.z += Math.sin(t * 0.7 + ph) * a * 0.01; });
    rig.rotation.y = mx * 0.25; rig.rotation.x = my * 0.12;
    sun.position.set(-5 + progress * 7, 5 - progress * 2, 7);
    sun.color.copy(warm).lerp(late, progress);
    renderer.render(scene, camera);
    if (!reduced && !document.hidden) requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !reduced) requestAnimationFrame(frame); });

  resize();
  document.documentElement.classList.add('has-scene');
  requestAnimationFrame(frame);
}
