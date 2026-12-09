import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { makeModel } from './models.js';

const directions = {
  'controle-nilton': [3, 5, 6.1],
  'no-orbital': [3.1, 2, 5],
  'vaso-ondulado': [3, 2.6, 5],
  prisma: [3.5, 2.4, 5],
  'toro-trancado': [2.6, 4.6, 4.5],
};

export async function createViewer(stage, model, { interactive = true } = {}) {
  const object = await makeModel(model);
  function disposeObject() {
    object.traverse(child => {
      if (!child.isMesh) return;
      child.geometry.dispose();
      child.material.dispose();
    });
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !interactive });
  } catch (error) {
    disposeObject();
    throw error;
  }
  const scene = new THREE.Scene();
  scene.add(object);
  const neutralLighting = model.format === 'STL';
  scene.add(new THREE.HemisphereLight(
    neutralLighting ? 0xffffff : 0xf6efff,
    neutralLighting ? 0x777777 : 0x5c4976,
    2.4,
  ));

  const key = new THREE.DirectionalLight(neutralLighting ? 0xffffff : 0xfdf3ff, 3.1);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(neutralLighting ? 0xffffff : 0xbab9ff, 2.1);
  rim.position.set(4, 2, -4);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(neutralLighting ? 0xffffff : 0xf0b0ff, .65);
  fill.position.set(0, -1, 4);
  scene.add(fill);

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const camera = new THREE.PerspectiveCamera(31, 1, .1, 100);
  camera.position.set(...(directions[model.id] ?? directions['controle-nilton']));
  camera.position.setLength(model.file ? 5.25 : 4.45);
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
    orbit.maxDistance = 10;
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
