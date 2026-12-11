import * as THREE from 'three';

/**
 * Champ de chevrons en 3D, discret et réactif à la souris.
 * Chargé après le contenu, s'arrête hors de l'écran, qualité réduite
 * sur les appareils modestes.
 */
export function initChevronField(host) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const width = host.clientWidth || window.innerWidth;
  const height = host.clientHeight || window.innerHeight;
  if (!width || !height) return;

  const small = window.innerWidth < 900;
  const lowPower = small || (navigator.hardwareConcurrency || 4) <= 4;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !lowPower, alpha: true, powerPreference: 'low-power' });
  } catch (error) {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
  renderer.setSize(width, height);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
  camera.position.set(0, 0, 12);

  scene.add(new THREE.AmbientLight(0x93a9c7, 1.05));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(4, 6, 8);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x4d7fb5, 1.1);
  fill.position.set(-6, -3, 4);
  scene.add(fill);
  const warm = new THREE.PointLight(0xd96e0b, 26, 22, 2);
  warm.position.set(-3.4, 2.6, 5.5);
  scene.add(warm);

  /* Forme du chevron, jamais déformée */
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.5);
  shape.lineTo(0.5, 0);
  shape.lineTo(0, -0.5);
  shape.lineTo(0.15, -0.5);
  shape.lineTo(0.65, 0);
  shape.lineTo(0.15, 0.5);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 1,
  });
  geometry.center();

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5,
    metalness: 0.4,
    vertexColors: false,
  });

  const cols = small ? 5 : 8;
  const rows = small ? 3 : 4;
  const count = cols * rows;
  const field = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  const items = [];

  let i = 0;
  for (let x = 0; x < cols; x += 1) {
    for (let y = 0; y < rows; y += 1) {
      const px = (x - (cols - 1) / 2) * 1.9 + (small ? 0 : 1.5);
      const py = (y - (rows - 1) / 2) * 1.65;
      const pz = Math.sin(x * 0.9 + y * 1.4) * 0.8 - 1.8;
      dummy.position.set(px, py, pz);
      dummy.rotation.set(0, 0.16, 0);
      const scale = 0.8 + ((x + y) % 3) * 0.11;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      field.setMatrixAt(i, dummy.matrix);
      const depth = (pz + 3) / 4;
      field.setColorAt(i, new THREE.Color().setHSL(0.585, 0.42, 0.06 + depth * 0.11));
      items.push({ x: px, y: py, z: pz, phase: (x * 0.7 + y * 1.1) % Math.PI, scale });
      i += 1;
    }
  }
  field.instanceMatrix.needsUpdate = true;
  if (field.instanceColor) field.instanceColor.needsUpdate = true;
  const group = new THREE.Group();
  group.add(field);

  /* Vague de points, très discrète */
  const pointCount = lowPower ? 320 : 760;
  const positions = new Float32Array(pointCount * 3);
  const seeds = new Float32Array(pointCount);
  for (let p = 0; p < pointCount; p += 1) {
    positions[p * 3] = (Math.random() - 0.5) * 26;
    positions[p * 3 + 1] = (Math.random() - 0.5) * 15;
    positions[p * 3 + 2] = -4 - Math.random() * 4;
    seeds[p] = Math.random() * Math.PI * 2;
  }
  const pointGeometry = new THREE.BufferGeometry();
  pointGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pointMaterial = new THREE.PointsMaterial({
    color: 0x93a9c7,
    size: 0.045,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(pointGeometry, pointMaterial);
  scene.add(points);
  scene.add(group);

  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  let scrollOffset = 0;
  let targetScroll = 0;

  const onPointerMove = (event) => {
    target.x = (event.clientX / window.innerWidth - 0.5) * 2;
    target.y = (event.clientY / window.innerHeight - 0.5) * 2;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const onScroll = () => {
    targetScroll = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.4);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  const resize = () => {
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  let visible = true;
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0 }
  );
  io.observe(host);

  const clock = new THREE.Clock();
  let frame = 0;

  const render = () => {
    frame = requestAnimationFrame(render);
    if (!visible) return;

    const t = clock.getElapsedTime();
    pointer.x += (target.x - pointer.x) * 0.045;
    pointer.y += (target.y - pointer.y) * 0.045;
    scrollOffset += (targetScroll - scrollOffset) * 0.06;

    group.rotation.y = pointer.x * 0.16 + Math.sin(t * 0.16) * 0.035;
    group.rotation.x = pointer.y * 0.1;
    group.position.x = pointer.x * 0.5;
    group.position.y = -scrollOffset * 1.4 + pointer.y * -0.25;

    items.forEach((item, index) => {
      dummy.position.set(
        item.x + Math.sin(t * 0.35 + item.phase) * 0.09,
        item.y + Math.cos(t * 0.28 + item.phase) * 0.1,
        item.z
      );
      dummy.rotation.set(0, 0.16 + Math.sin(t * 0.2 + item.phase) * 0.08, 0);
      dummy.scale.setScalar(item.scale);
      dummy.updateMatrix();
      field.setMatrixAt(index, dummy.matrix);
    });
    field.instanceMatrix.needsUpdate = true;

    const attr = pointGeometry.getAttribute('position');
    for (let p = 0; p < pointCount; p += 1) {
      attr.array[p * 3 + 1] = positions[p * 3 + 1] + Math.sin(t * 0.35 + seeds[p]) * 0.16;
    }
    attr.needsUpdate = true;
    points.rotation.z = Math.sin(t * 0.06) * 0.02;

    renderer.render(scene, camera);
  };
  render();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(frame);
    else render();
  });
}
