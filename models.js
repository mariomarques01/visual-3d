import * as THREE from 'three';
import { STLLoader } from './vendor/loaders/STLLoader.js';

const geometryRequests = new Map();

async function loadGeometry(file) {
  const geometry = await new STLLoader().loadAsync(file);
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

export async function makeModel(model) {
  let geometry;
  if (model.file.startsWith('blob:')) {
    geometry = await loadGeometry(model.file);
  } else {
    if (!geometryRequests.has(model.file)) {
      const request = loadGeometry(model.file).catch(error => {
        geometryRequests.delete(model.file);
        throw error;
      });
      geometryRequests.set(model.file, request);
    }
    geometry = (await geometryRequests.get(model.file)).clone();
  }
  const vertexColors = geometry.hasAttribute('color');
  const material = new THREE.MeshStandardMaterial({
    color: vertexColors ? 0xffffff : (model.color ?? '#b0b0b0'),
    vertexColors,
    roughness: .72,
  });
  return new THREE.Mesh(geometry, material);
}
