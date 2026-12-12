import * as THREE from 'three';
import { STLLoader } from './vendor/loaders/STLLoader.js';

function loadGeometry(data) {
  const geometry = new STLLoader().parse(data);
  geometry.rotateX(-Math.PI / 2);
  geometry.center();
  const size = geometry.boundingBox.getSize(new THREE.Vector3());
  const dimension = Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(dimension) || dimension <= 0) {
    geometry.dispose();
    throw new Error('O arquivo STL não contém uma malha válida.');
  }
  const scale = 2.6 / dimension;
  geometry.scale(scale, scale, scale);
  return geometry;
}

export async function makeModel(model, signal) {
  const url = new URL(model.webModel || model.file, import.meta.url);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Arquivo do modelo indisponível.');
  const data = await response.arrayBuffer();
  if (signal?.aborted) throw signal.reason;

  if (model.webModel) {
    const { GLTFLoader } = await import('./vendor/loaders/GLTFLoader.js');
    if (signal?.aborted) throw signal.reason;
    return (await new GLTFLoader().parseAsync(data, new URL('.', url).href)).scene;
  }
  if (model.format === '3MF') return load3MF(data, signal);
  const geometry = loadGeometry(data);
  const vertexColors = geometry.hasAttribute('color');
  const material = new THREE.MeshStandardMaterial({
    color: vertexColors ? 0xffffff : (model.color ?? '#b0b0b0'),
    vertexColors,
    roughness: .72,
  });
  return new THREE.Mesh(geometry, material);
}

async function load3MF(data, signal) {
  const { ThreeMFLoader } = await import('./vendor/loaders/3MFLoader.js');
  if (signal?.aborted) throw signal.reason;
  const object = new ThreeMFLoader().parse(data);
  const group = new THREE.Group();
  object.rotation.x = -Math.PI / 2;
  group.add(object);
  const bounds = new THREE.Box3().setFromObject(group);
  const size = bounds.getSize(new THREE.Vector3());
  const dimension = Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(dimension) || dimension <= 0) {
    throw new Error('O arquivo 3MF não contém uma malha válida.');
  }
  object.position.sub(bounds.getCenter(new THREE.Vector3()));
  group.scale.setScalar(2.6 / dimension);
  return group;
}
