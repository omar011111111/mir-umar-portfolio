import * as THREE from 'three';

const experience = document.querySelector('#house-experience');
const canvas = document.querySelector('#house-canvas');
const fallbackNotice = document.querySelector('[data-house-fallback]');
if (!experience || !canvas) throw new Error('House experience markup is incomplete.');

const roomInfo = [
  { id: 'about', title: 'About me', number: '01', wall: 'left' },
  { id: 'education', title: 'Education', number: '02', wall: 'right' },
  { id: 'skills', title: 'Skills', number: '03', wall: 'left' },
  { id: 'projects', title: 'Projects', number: '04', wall: 'right' },
  { id: 'experience', title: 'Experience', number: '05', wall: 'left' },
  { id: 'certifications', title: 'Certificates', number: '06', wall: 'right' },
  { id: 'contact', title: 'Contact', number: '07', wall: 'left' }
];
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmallDevice = window.matchMedia('(max-width: 700px), (pointer: coarse)').matches;
const sectionSources = {
  about: { cards: '.about-copy p', heading: null, detail: null },
  education: { cards: '.education-card', heading: 'h3', detail: '.education-period, .education-institution, .education-result, .degree-level' },
  skills: { cards: '.skill-card', heading: 'h3', detail: 'p' },
  projects: { cards: '.project-card', heading: 'h3', detail: '.project-category, .project-content > p' },
  experience: { cards: '.experience-card', heading: 'h3', detail: '.experience-position, .experience-location, .experience-description' },
  certifications: { cards: '.certificate-card', heading: '.certificate-details h3', detail: '.certificate-issuer, .certificate-holder, .certificate-date' },
  contact: { cards: '.contact-card', heading: 'h3', detail: '.contact-card-copy a, .contact-card-copy p' }
};
const ui = {
  welcome: document.querySelector('[data-house-welcome]'),
  hud: document.querySelector('[data-house-hud]'),
  instructions: document.querySelector('[data-house-instructions]'),
  doorNav: document.querySelector('[data-house-door-nav]'),
  panel: document.querySelector('[data-house-room-panel]'),
  panelTitle: document.querySelector('[data-house-room-title]'),
  panelNumber: document.querySelector('[data-house-room-index]'),
  panelContent: document.querySelector('[data-house-room-content]'),
  enter: document.querySelector('[data-enter-house]'),
  viewSection: document.querySelector('[data-view-section]')
};

let renderer;
let scene;
let camera;
let activeMode = 'welcome';
let selectedRoom = null;
let currentMotion = null;
let frameRequest = 0;
let hoveredRoom = null;
const clickableMeshes = [];
const doors = new Map();
const entryLeaves = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const planeGeometry = new THREE.PlaneGeometry(1, 1);

const mat = (color, options = {}) => new THREE.MeshStandardMaterial({
  color,
  roughness: options.roughness ?? 0.66,
  metalness: options.metalness ?? 0.08,
  emissive: options.emissive ?? 0x000000,
  emissiveIntensity: options.emissiveIntensity ?? 0
});
const materials = {
  ground: mat(0x10131c, { roughness: .93 }),
  facade: mat(0x171a25, { roughness: .76 }),
  facadeLight: mat(0x222637, { roughness: .68 }),
  trim: mat(0x34394a, { metalness: .45, roughness: .42 }),
  glass: mat(0x182c42, { metalness: .26, roughness: .2, emissive: 0x123c6e, emissiveIntensity: .32 }),
  floor: mat(0x171923, { roughness: .55 }),
  wall: mat(0x171923, { roughness: .78 }),
  ceiling: mat(0x10121a, { roughness: .83 }),
  darkDoor: mat(0x252333, { roughness: .48, metalness: .18 }),
  doorTrim: mat(0x4b3b71, { roughness: .4, metalness: .45, emissive: 0x3d246e, emissiveIntensity: .45 }),
  ledPurple: mat(0x8b5cf6, { emissive: 0x8b5cf6, emissiveIntensity: 2.3, roughness: .3 }),
  ledBlue: mat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.8, roughness: .3 }),
  warm: mat(0xffc98a, { emissive: 0xff9d57, emissiveIntensity: 1.15, roughness: .35 }),
  entry: mat(0x171b28, { roughness: .28, metalness: .3, emissive: 0x241b40, emissiveIntensity: .4 })
};
const doorColors = [0x8b5cf6, 0x38bdf8, 0xc084fc, 0x67e8f9, 0xa78bfa, 0x60a5fa, 0xd8b4fe];
const doorMaterials = doorColors.map((color) => mat(color, { roughness: .44, metalness: .22, emissive: color, emissiveIntensity: .18 }));

const addBox = (parent, material, position, size, options = {}) => {
  const mesh = new THREE.Mesh(boxGeometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...size);
  mesh.castShadow = options.shadow ?? !isSmallDevice;
  mesh.receiveShadow = options.receive ?? !isSmallDevice;
  parent.add(mesh);
  return mesh;
};
const addPlane = (parent, material, position, size, rotation = [0, 0, 0]) => {
  const mesh = new THREE.Mesh(planeGeometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...size, 1);
  mesh.rotation.set(...rotation);
  parent.add(mesh);
  return mesh;
};
const makeSignTexture = (label, index, accent) => {
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 640;
  labelCanvas.height = 160;
  const ctx = labelCanvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 640, 160);
  gradient.addColorStop(0, '#11121d');
  gradient.addColorStop(1, '#171527');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 640, 160);
  ctx.strokeStyle = `#${accent.toString(16).padStart(6, '0')}`;
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 634, 154);
  ctx.fillStyle = '#9ca3af';
  ctx.font = '600 24px Arial, sans-serif';
  ctx.fillText(`${index}. PORTFOLIO ROOM`, 26, 43);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 47px Arial, sans-serif';
  ctx.fillText(label.toUpperCase(), 26, 111);
  const texture = new THREE.CanvasTexture(labelCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

const initScene = () => {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x080a12);
  scene.fog = new THREE.FogExp2(0x080a12, .012);
  camera = new THREE.PerspectiveCamera(window.innerWidth < 520 ? 58 : 51, window.innerWidth / window.innerHeight, .1, 100);
  camera.position.set(0, 5.5, 18);
  camera.lookAt(0, 3.4, -3);

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isSmallDevice,
    alpha: false,
    powerPreference: isSmallDevice ? 'low-power' : 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallDevice ? 1.25 : 1.65));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !isSmallDevice;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const hemisphere = new THREE.HemisphereLight(0x9bb3ff, 0x17111f, 1.12);
  scene.add(hemisphere);
  const moon = new THREE.DirectionalLight(0x9a8cff, 2.4);
  moon.position.set(-8, 15, 10);
  moon.castShadow = !isSmallDevice;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.left = -20;
  moon.shadow.camera.right = 20;
  moon.shadow.camera.top = 18;
  moon.shadow.camera.bottom = -18;
  scene.add(moon);
  const blueRim = new THREE.PointLight(0x38bdf8, 28, 30, 2);
  blueRim.position.set(8, 4, -4);
  scene.add(blueRim);
  const purpleRim = new THREE.PointLight(0x8b5cf6, 22, 26, 2);
  purpleRim.position.set(-8, 5, -10);
  scene.add(purpleRim);

  buildExterior();
  buildHallway();
  scene.add(new THREE.GridHelper(100, 54, 0x242238, 0x151824));
  scene.children[scene.children.length - 1].position.y = -.055;
  renderScene();
};

const exterior = new THREE.Group();
const hallway = new THREE.Group();
const buildExterior = () => {
  scene.add(exterior);
  addPlane(exterior, materials.ground, [0, -.08, -5], [160, 160], [-Math.PI / 2, 0, 0]);
  addBox(exterior, materials.facade, [-4.6, 3.25, -2.3], [5.2, 6.5, .55]);
  addBox(exterior, materials.facade, [4.6, 3.25, -2.3], [5.2, 6.5, .55]);
  addBox(exterior, materials.facadeLight, [0, 6.65, -2.3], [4.15, 1.15, .58]);
  addBox(exterior, materials.trim, [0, 7.28, -2.25], [14.3, .2, 8.5]);
  addBox(exterior, materials.facadeLight, [0, .12, -2.2], [4.2, .24, .65]);
  addBox(exterior, materials.trim, [-7.18, 3.25, -2.3], [.16, 6.6, .72]);
  addBox(exterior, materials.trim, [7.18, 3.25, -2.3], [.16, 6.6, .72]);

  // Oversized glazed windows frame the entry without hiding the hallway behind it.
  [-4.65, 4.65].forEach((x, idx) => {
    const windowMesh = addBox(exterior, materials.glass, [x, 3.65, -1.97], [3.5, 4.5, .06], { shadow: false, receive: false });
    windowMesh.material = idx ? materials.glass : materials.glass;
    addBox(exterior, materials.trim, [x - 1.8, 3.65, -1.91], [.08, 4.7, .12], { shadow: false });
    addBox(exterior, materials.trim, [x + 1.8, 3.65, -1.91], [.08, 4.7, .12], { shadow: false });
    addBox(exterior, materials.trim, [x, 3.65, -1.9], [.08, 4.7, .12], { shadow: false });
    addBox(exterior, materials.trim, [x, 1.4, -1.9], [3.65, .08, .12], { shadow: false });
    addBox(exterior, materials.trim, [x, 5.9, -1.9], [3.65, .08, .12], { shadow: false });
  });
  addBox(exterior, materials.ledPurple, [-2.25, 3.35, -1.91], [.055, 6.1, .06], { shadow: false, receive: false });
  addBox(exterior, materials.ledBlue, [2.25, 3.35, -1.91], [.055, 6.1, .06], { shadow: false, receive: false });

  // Double entry doors swing open as the camera moves through the threshold.
  [-1, 1].forEach((side) => {
    const hinge = new THREE.Group();
    hinge.position.set(side * 1.05, .2, -1.82);
    const leaf = addBox(hinge, materials.entry, [-side * .52, 2.4, 0], [1.04, 4.8, .18]);
    leaf.userData.entryLeaf = true;
    addBox(hinge, side < 0 ? materials.ledPurple : materials.ledBlue, [-side * 1.0, 2.4, .105], [.025, 4.35, .025], { shadow: false, receive: false });
    addBox(hinge, materials.trim, [-side * .13, 2.4, .11], [.055, .11, .04], { shadow: false });
    exterior.add(hinge);
    entryLeaves.push({ hinge, side });
  });
  addBox(exterior, materials.warm, [0, 5.85, -1.86], [.7, .07, .1], { shadow: false, receive: false });

  // Restrained landscape blocks and path lights keep the scene lightweight.
  addBox(exterior, materials.facadeLight, [0, .03, 4], [8.5, .08, 10]);
  [-3.5, 3.5].forEach((x, i) => {
    const lightMat = i ? materials.ledBlue : materials.ledPurple;
    addBox(exterior, lightMat, [x, .22, .5], [.12, .32, .12], { shadow: false, receive: false });
  });
  const treeMaterial = mat(0x10151e, { roughness: .95 });
  [-9, 9].forEach((x) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.16, .24, 2.2, 7), materials.trim);
    trunk.position.set(x, 1.1, -2.5);
    trunk.castShadow = !isSmallDevice;
    exterior.add(trunk);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.4, 7), treeMaterial);
    crown.position.set(x, 3.2, -2.5);
    crown.castShadow = !isSmallDevice;
    exterior.add(crown);
  });
};

const buildHallway = () => {
  scene.add(hallway);
  hallway.visible = false;
  addPlane(hallway, materials.floor, [0, -.035, -7], [10, 37], [-Math.PI / 2, 0, 0]);
  addPlane(hallway, materials.ceiling, [0, 6.1, -7], [10, 37], [Math.PI / 2, 0, 0]);
  addBox(hallway, materials.wall, [-5, 3, -7], [.42, 6, 37]);
  addBox(hallway, materials.wall, [5, 3, -7], [.42, 6, 37]);
  addBox(hallway, materials.wall, [0, 3, -25.5], [10, 6, .5]);
  addBox(hallway, materials.trim, [0, .14, -7], [9.8, .14, 36.5]);
  addBox(hallway, materials.ledPurple, [-4.65, 5.72, -7], [.055, .045, 35], { shadow: false, receive: false });
  addBox(hallway, materials.ledBlue, [4.65, 5.72, -7], [.055, .045, 35], { shadow: false, receive: false });
  for (let i = 0; i < 6; i++) {
    const z = -4 - i * 4.0;
    addBox(hallway, i % 2 ? materials.ledBlue : materials.ledPurple, [0, 5.8, z], [1.4, .035, .06], { shadow: false, receive: false });
  }

  roomInfo.forEach((room, index) => {
    const side = room.wall === 'left' ? -1 : 1;
    const z = -6 - index * 2.8;
    const pivot = new THREE.Group();
    pivot.position.set(side * 4.76, .12, z + 1.0);
    const leaf = new THREE.Group();
    leaf.userData.roomId = room.id;
    pivot.add(leaf);
    const doorMat = doorMaterials[index];
    const panel = addBox(leaf, doorMat, [0, 1.55, -1.0], [.18, 3.1, 1.94]);
    panel.userData.roomId = room.id;
    clickableMeshes.push(panel);
    addBox(leaf, materials.trim, [-side * .12, .14, -1.0], [.24, .16, 2.12], { shadow: false });
    addBox(leaf, materials.trim, [-side * .12, 3.08, -1.0], [.24, .13, 2.12], { shadow: false });
    const labelMap = makeSignTexture(room.title, room.number, doorColors[index]);
    const plate = new THREE.Mesh(planeGeometry, new THREE.MeshBasicMaterial({ map: labelMap, transparent: false, toneMapped: false }));
    plate.position.set(-side * .12, 2.12, -1.0);
    plate.scale.set(1.5, .38, 1);
    plate.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    plate.userData.roomId = room.id;
    leaf.add(plate);
    clickableMeshes.push(plate);
    const jamb = mat(doorColors[index], { roughness: .36, metalness: .38, emissive: doorColors[index], emissiveIntensity: .78 });
    addBox(hallway, jamb, [side * 4.76, 1.68, z - 1.08], [.12, 3.45, .12], { shadow: false, receive: false });
    addBox(hallway, jamb, [side * 4.76, 1.68, z + 1.08], [.12, 3.45, .12], { shadow: false, receive: false });
    addBox(hallway, jamb, [side * 4.76, 3.38, z], [.12, .15, 2.28], { shadow: false, receive: false });
    hallway.add(pivot);
    doors.set(room.id, { pivot, leaf, panel, material: doorMat, room, side, z });
  });
};

const renderScene = () => {
  if (renderer && scene && camera) renderer.render(scene, camera);
};
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const stopFrame = () => {
  if (frameRequest) cancelAnimationFrame(frameRequest);
  frameRequest = 0;
};
const animateTransition = (duration, update, complete) => {
  stopFrame();
  const start = performance.now();
  const actualDuration = prefersReducedMotion ? 0 : duration;
  const tick = (now) => {
    const amount = actualDuration ? Math.min(1, (now - start) / actualDuration) : 1;
    update(ease(amount));
    renderScene();
    if (amount < 1) frameRequest = requestAnimationFrame(tick);
    else {
      frameRequest = 0;
      currentMotion = null;
      complete?.();
    }
  };
  currentMotion = tick;
  frameRequest = requestAnimationFrame(tick);
};
const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const tweenCamera = (position, lookTarget, duration, update, complete) => {
  const fromPosition = camera.position.clone();
  const fromTarget = new THREE.Vector3();
  camera.getWorldDirection(fromTarget).add(camera.position);
  const toPosition = vec(...position);
  const toTarget = vec(...lookTarget);
  animateTransition(duration, (t) => {
    camera.position.lerpVectors(fromPosition, toPosition, t);
    camera.lookAt(fromTarget.clone().lerp(toTarget, t));
    update?.(t);
  }, complete);
};

const buildRoomPanel = (room) => {
  const source = document.querySelector(`#${room.id}`);
  const recipe = sectionSources[room.id];
  ui.panelTitle.textContent = source?.querySelector('h2')?.textContent.trim() || room.title;
  ui.panelNumber.textContent = `${room.number} / 07`;
  ui.panelContent.replaceChildren();
  const items = source ? [...source.querySelectorAll(recipe.cards)] : [];
  items.forEach((item, index) => {
    const article = document.createElement('article');
    if (room.id === 'about') {
      const paragraph = document.createElement('p');
      paragraph.textContent = item.textContent.trim();
      article.append(paragraph);
    } else {
      const heading = document.createElement('strong');
      heading.textContent = item.querySelector(recipe.heading)?.textContent.trim()
        || item.querySelector('.project-category')?.textContent.trim()
        || (room.id === 'contact' ? `Contact detail ${index + 1}` : room.title);
      article.append(heading);
      const details = [...item.querySelectorAll(recipe.detail)].map((node) => node.textContent.trim()).filter(Boolean);
      if (details.length) {
        const paragraph = document.createElement('p');
        paragraph.textContent = [...new Set(details)].join(' | ');
        article.append(paragraph);
      }
    }
    ui.panelContent.append(article);
  });
  if (!items.length) {
    const p = document.createElement('p');
    p.textContent = 'Open the full portfolio section to explore this information.';
    ui.panelContent.append(p);
  }
};

const showHall = () => {
  activeMode = 'hall';
  selectedRoom = null;
  ui.panel.hidden = true;
  ui.welcome.hidden = true;
  ui.hud.hidden = false;
  ui.instructions.hidden = false;
  ui.doorNav.hidden = false;
  hallway.visible = true;
  exterior.visible = false;
  camera.position.set(0, 2.35, -3.1);
  camera.lookAt(0, 2.1, -10);
  renderScene();
};
const enterHall = () => {
  if (activeMode !== 'welcome') return;
  activeMode = 'entering';
  experience.classList.add('is-entering');
  const fromPosition = camera.position.clone();
  const fromTarget = new THREE.Vector3(0, 3.4, -3);
  const toPosition = vec(0, 2.35, -3.1);
  const toTarget = vec(0, 2.1, -10);
  entryLeaves.forEach(({ hinge, side }) => { hinge.userData.openSide = side; });
  animateTransition(1700, (t) => {
    camera.position.lerpVectors(fromPosition, toPosition, t);
    camera.lookAt(fromTarget.clone().lerp(toTarget, t));
    entryLeaves.forEach(({ hinge, side }) => { hinge.rotation.y = side * -.95 * t; });
    if (camera.position.z < -2.15) {
      exterior.visible = false;
      hallway.visible = true;
    }
  }, () => {
    experience.classList.remove('is-entering');
    experience.classList.add('is-hall');
    showHall();
  });
};
const visitRoom = (roomId) => {
  if (activeMode !== 'hall') return;
  const room = roomInfo.find((item) => item.id === roomId);
  const door = doors.get(roomId);
  if (!room || !door) return;
  activeMode = 'room-transition';
  selectedRoom = room;
  ui.instructions.hidden = true;
  ui.doorNav.hidden = true;
  door.pivot.rotation.y = 0;
  buildRoomPanel(room);
  const destinationX = door.side * 2.5;
  const destinationZ = door.z + 2.35;
  const finalPosition = [destinationX, 2.1, destinationZ];
  const finalTarget = [door.side * 4.5, 1.8, door.z];
  tweenCamera(finalPosition, finalTarget, 1000, (t) => {
    door.pivot.rotation.y = -door.side * 1.08 * t;
  }, () => {
    activeMode = 'room';
    ui.panel.hidden = false;
    ui.panelTitle.focus();
  });
};
const backToHall = () => {
  if (!selectedRoom || !['room', 'room-transition'].includes(activeMode)) return;
  const room = selectedRoom;
  const door = doors.get(room.id);
  activeMode = 'hall-transition';
  ui.panel.hidden = true;
  tweenCamera([0, 2.35, -3.1], [0, 2.1, -10], 900, (t) => {
    if (door) door.pivot.rotation.y = -door.side * 1.08 * (1 - t);
  }, () => {
    activeMode = 'hall';
    selectedRoom = null;
    ui.instructions.hidden = false;
    ui.doorNav.hidden = false;
  });
};
const exitToPortfolio = () => {
  stopFrame();
  experience.hidden = true;
  document.body.classList.remove('house-active');
  document.querySelectorAll('.site-header, main, .site-footer').forEach((element) => { element.inert = false; });
  document.querySelector('.wordmark')?.focus();
  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
};

const updatePointer = (event) => {
  const bounds = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(clickableMeshes, false).find((entry) => entry.object.userData.roomId);
  const nextRoom = hit?.object.userData.roomId || null;
  if (hoveredRoom !== nextRoom) {
    if (hoveredRoom && doors.has(hoveredRoom)) doors.get(hoveredRoom).material.emissiveIntensity = .18;
    hoveredRoom = nextRoom;
    if (hoveredRoom && doors.has(hoveredRoom)) doors.get(hoveredRoom).material.emissiveIntensity = .82;
    renderer.domElement.style.cursor = hoveredRoom ? 'pointer' : 'grab';
    renderScene();
  }
};

const handleResize = () => {
  if (!renderer || !camera) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = window.innerWidth < 520 ? 58 : 51;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallDevice ? 1.25 : 1.65));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderScene();
};

try {
  initScene();
  experience.hidden = false;
  document.body.classList.add('house-active');
  document.querySelectorAll('.site-header, main, .site-footer').forEach((element) => { element.inert = true; });
  ui.enter?.focus();
  window.setTimeout(() => experience.classList.add('is-ready'), 220);
  ui.enter?.addEventListener('click', enterHall);
  document.querySelectorAll('[data-skip-house]').forEach((button) => button.addEventListener('click', (event) => {
    if (button.tagName === 'A') event.preventDefault();
    exitToPortfolio();
  }));
  document.querySelectorAll('[data-room]').forEach((button) => button.addEventListener('click', () => visitRoom(button.dataset.room)));
  document.querySelectorAll('[data-back-hall]').forEach((button) => button.addEventListener('click', backToHall));
  ui.viewSection?.addEventListener('click', () => {
    if (!selectedRoom) return;
    const target = document.querySelector(`#${selectedRoom.id}`);
    exitToPortfolio();
    window.setTimeout(() => target?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' }), 80);
  });
  canvas.addEventListener('pointermove', updatePointer, { passive: true });
  canvas.addEventListener('pointerleave', () => {
    if (hoveredRoom && doors.has(hoveredRoom)) doors.get(hoveredRoom).material.emissiveIntensity = .18;
    hoveredRoom = null;
    canvas.style.cursor = 'grab';
    renderScene();
  });
  canvas.addEventListener('click', (event) => {
    if (activeMode !== 'hall') return;
    updatePointer(event);
    if (hoveredRoom) visitRoom(hoveredRoom);
  });
  window.addEventListener('resize', handleResize, { passive: true });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activeMode === 'room') backToHall();
  });
} catch (error) {
  console.warn('Interactive house unavailable; showing the classic portfolio.', error);
  experience.hidden = true;
  if (fallbackNotice) fallbackNotice.hidden = false;
}