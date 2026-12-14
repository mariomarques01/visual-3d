import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { makeModel } from './models.js';

export async function createViewer(stage, model, { interactive = true, signal } = {}) {
  const object = await makeModel(model, signal);
  function disposeObject() {
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    object.traverse(child => {
      if (!child.isMesh) return;
      geometries.add(child.geometry);
      for (const material of [].concat(child.material)) {
        materials.add(material);
        if (material.map) textures.add(material.map);
      }
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    textures.forEach(texture => texture.dispose());
  }

  const portrait = model.id === 'harry-potter-14cm-v3';
  const mobile = matchMedia("(pointer: coarse)").matches;
  let renderer;
  try {
    if (signal?.aborted) throw signal.reason;
    renderer = new THREE.WebGLRenderer({ antialias: portrait || !mobile, alpha: true, preserveDrawingBuffer: !interactive });
  } catch (error) {
    disposeObject();
    throw error;
  }
  const scene = new THREE.Scene();
  scene.add(object);
  if (portrait) {
    object.traverse(mesh => {
      if (!mesh.isMesh) return;
      for (const material of [].concat(mesh.material)) {
        material.metalness = 0;
        material.roughness = .78;
      }
    });
    scene.add(new THREE.AmbientLight(0xffffff, .85));
    const fill = new THREE.DirectionalLight(0xfff4eb, .85);
    fill.position.set(3, 1, 5);
    scene.add(fill);
  }
  scene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 1.35));

  const key = new THREE.DirectionalLight(0xffffff, 3.2);
  key.position.set(-3, 6, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.4);
  rim.position.set(4, 3, -4);
  scene.add(rim);

  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const camera = new THREE.PerspectiveCamera(31, 1, .1, 100);
  camera.position.set(...(model.id === 'controle-nilton' ? [0, 1.65, 7] : [3, 4, 6]));
  camera.position.setLength(model.id === 'controle-nilton' ? 4.3 : 5.1);
  if (portrait) camera.position.set(0, .85, 14);
  camera.lookAt(0, 0, 0);
  const startPosition = camera.position.clone();

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', 'Modelo 3D de ' + model.name);
  canvas.setAttribute('role', 'img');
  stage.replaceChildren(canvas);
  const orbit = interactive ? new OrbitControls(camera, canvas) : null;
  if (orbit) {
    orbit.enablePan = false;
    orbit.minDistance = 2;
    orbit.maxDistance = portrait ? 25 : 10;
    orbit.autoRotateSpeed = .85;
  }

  function draw() {
    renderer.render(scene, camera);
  }
  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1.4 ? 31 * (1.4 / Math.max(.7, camera.aspect)) : 31;
    if (portrait) camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(1.52 / (14 * Math.min(1, camera.aspect / .56))));
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();
  orbit?.addEventListener('change', draw);
  let rotating = false;
  let previousTime = 0;
  return {
    canvas,
    reset() {
      camera.position.copy(startPosition);
      orbit?.update();
      draw();
    },
    rotate(enabled) {
      if (!orbit || rotating === enabled) return;
      rotating = enabled;
      orbit.autoRotate = enabled;
      previousTime = 0;
      renderer.setAnimationLoop(enabled ? time => {
        orbit.update(previousTime ? Math.min((time - previousTime) / 1000, .05) : 0);
        previousTime = time;
      } : null);
    },
    dispose() {
      observer.disconnect();
      orbit?.dispose();
      renderer.setAnimationLoop(null);
      disposeObject();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

