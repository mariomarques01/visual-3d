import * as THREE from 'three';
import { STLLoader } from './vendor/loaders/STLLoader.js';

export const models = [
  { id: 'controle-nilton', name: 'Controle Nilton', type: 'Objeto 3D', format: 'STL', backdrop: '#292039', file: './models/controle-nilton.stl' },
  { id: 'no-orbital', name: 'Nó orbital', type: 'Escultura', format: '3D', color: 0x9780ff, backdrop: '#26213c' },
  { id: 'vaso-ondulado', name: 'Vaso ondulado', type: 'Decoração', format: '3D', color: 0xf6996f, backdrop: '#382820' },
  { id: 'prisma', name: 'Prisma lapidado', type: 'Geometria', format: '3D', color: 0x5fd8c2, backdrop: '#19332f' },
  { id: 'toro-trancado', name: 'Toro trançado', type: 'Escultura', format: '3D', color: 0xe77db9, backdrop: '#362034' },
];

const geometryRequests = new Map();

function vaseGeometry() {
  const profile = [
    [0, -.93], [.39, -.93], [.48, -.86], [.58, -.62], [.67, -.31],
    [.67, -.02], [.57, .29], [.45, .62], [.43, .88], [.48, .98],
    [.42, 1], [.36, .92], [.37, .65], [.45, .27], [.57, -.08],
    [.57, -.38], [.48, -.66], [.38, -.81], [0, -.81],
  ];
  const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)));
  const points = curve.getPoints(96);
  points[0].x = 0;
  points[points.length - 1].x = 0;
  const geometry = new THREE.LatheGeometry(points, 160);
  const position = geometry.attributes.position;
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const y = position.getY(index);
    const z = position.getZ(index);
    const ripple = 1 + .075 * Math.sin(20 * Math.atan2(x, z) + 4 * y);
    position.setXYZ(index, x * ripple, y, z * ripple);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function braidedTorus() {
  const group = new THREE.Group();
  for (let strand = 0; strand < 3; strand++) {
    const phase = strand * Math.PI * 2 / 3;
    const points = Array.from({ length: 192 }, (_, index) => {
      const angle = index * Math.PI / 96;
      const twist = 10 * angle + phase;
      const radius = .79 + .107 * Math.cos(twist);
      return new THREE.Vector3(radius * Math.cos(angle), .107 * Math.sin(twist), radius * Math.sin(angle));
    });
    const path = new THREE.CatmullRomCurve3(points, true);
    const material = new THREE.MeshStandardMaterial({ color: [0xdb71a9, 0xf798c6, 0xbe508e][strand], roughness: .32 });
    group.add(new THREE.Mesh(new THREE.TubeGeometry(path, 240, .083, 10, true), material));
  }
  group.rotation.x = .55;
  return group;
}

export async function makeModel(model) {
  if (model.id === 'toro-trancado') return braidedTorus();

  let geometry;
  if (model.file) {
    if (!geometryRequests.has(model.file)) {
      const request = new STLLoader().loadAsync(model.file).then(loaded => {
        loaded.rotateX(-Math.PI / 2);
        loaded.center();
        loaded.computeBoundingBox();
        const size = loaded.boundingBox.getSize(new THREE.Vector3());
        const scale = 2.6 / Math.max(size.x, size.y, size.z);
        loaded.scale(scale, scale, scale);
        return loaded;
      }).catch(error => {
        geometryRequests.delete(model.file);
        throw error;
      });
      geometryRequests.set(model.file, request);
    }
    geometry = (await geometryRequests.get(model.file)).clone();
  } else if (model.id === 'no-orbital') {
    geometry = new THREE.TorusKnotGeometry(.66, .235, 200, 32, 2, 3);
  } else if (model.id === 'vaso-ondulado') {
    geometry = vaseGeometry();
  } else {
    geometry = new THREE.IcosahedronGeometry(.87, 0);
    geometry.scale(.9, 1.35, .9);
  }

  const vertexColors = geometry.hasAttribute('color');
  const material = new THREE.MeshStandardMaterial({
    color: vertexColors ? 0xffffff : (model.color ?? 0xb0b0b0),
    vertexColors,
    roughness: model.file ? .62 : .37,
    flatShading: model.id === 'prisma',
  });
  return new THREE.Mesh(geometry, material);
}
