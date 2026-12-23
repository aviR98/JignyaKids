/**
 * Local copy of three's `examples/jsm/environments/RoomEnvironment.js` (r188, MIT)
 * so Metro/Hermes never has to resolve a deep `three/examples/jsm/...` path.
 *
 * A basic room scene used as input for `PMREMGenerator.fromScene()` to produce
 * offline image-based lighting. The r188 constructor takes no arguments.
 */
import {
  BackSide,
  BoxGeometry,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  Scene,
  type BufferGeometry,
  type Material,
} from 'three';

function createAreaLightMaterial(intensity: number): MeshLambertMaterial {
  // Emissive-only material (see three.js issue #31348).
  return new MeshLambertMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveIntensity: intensity,
  });
}

export class RoomEnvironment extends Scene {
  constructor() {
    super();

    this.name = 'RoomEnvironment';
    this.position.y = -3.5;

    const geometry = new BoxGeometry();
    geometry.deleteAttribute('uv');

    const roomMaterial = new MeshStandardMaterial({ side: BackSide });
    const boxMaterial = new MeshStandardMaterial();

    const mainLight = new PointLight(0xffffff, 900, 28, 2);
    mainLight.position.set(0.418, 16.199, 0.3);
    this.add(mainLight);

    const room = new Mesh(geometry, roomMaterial);
    room.position.set(-0.757, 13.219, 0.717);
    room.scale.set(31.713, 28.305, 28.591);
    this.add(room);

    const boxes = new InstancedMesh(geometry, boxMaterial, 6);
    const transform = new Object3D();

    const boxSpecs: readonly {
      p: [number, number, number];
      ry: number;
      s: [number, number, number];
    }[] = [
      { p: [-10.906, 2.009, 1.846], ry: -0.195, s: [2.328, 7.905, 4.651] },
      { p: [-5.607, -0.754, -0.758], ry: 0.994, s: [1.97, 1.534, 3.955] },
      { p: [6.167, 0.857, 7.803], ry: 0.561, s: [3.927, 6.285, 3.687] },
      { p: [-2.017, 0.018, 6.124], ry: 0.333, s: [2.002, 4.566, 2.064] },
      { p: [2.291, -0.756, -2.621], ry: -0.286, s: [1.546, 1.552, 1.496] },
      { p: [-2.193, -0.369, -5.547], ry: 0.516, s: [3.875, 3.487, 2.986] },
    ];
    boxSpecs.forEach((spec, i) => {
      transform.position.set(spec.p[0], spec.p[1], spec.p[2]);
      transform.rotation.set(0, spec.ry, 0);
      transform.scale.set(spec.s[0], spec.s[1], spec.s[2]);
      transform.updateMatrix();
      boxes.setMatrixAt(i, transform.matrix);
    });
    this.add(boxes);

    const areaLights: readonly {
      intensity: number;
      p: [number, number, number];
      s: [number, number, number];
    }[] = [
      // -x right
      { intensity: 50, p: [-16.116, 14.37, 8.208], s: [0.1, 2.428, 2.739] },
      // -x left
      { intensity: 50, p: [-16.109, 18.021, -8.207], s: [0.1, 2.425, 2.751] },
      // +x
      { intensity: 17, p: [14.904, 12.198, -1.832], s: [0.15, 4.265, 6.331] },
      // +z
      { intensity: 43, p: [-0.462, 8.89, 14.52], s: [4.38, 5.441, 0.088] },
      // -z
      { intensity: 20, p: [3.235, 11.486, -12.541], s: [2.5, 2.0, 0.1] },
      // +y
      { intensity: 100, p: [0.0, 20.0, 0.0], s: [1.0, 0.1, 1.0] },
    ];
    for (const spec of areaLights) {
      const light = new Mesh(geometry, createAreaLightMaterial(spec.intensity));
      light.position.set(spec.p[0], spec.p[1], spec.p[2]);
      light.scale.set(spec.s[0], spec.s[1], spec.s[2]);
      this.add(light);
    }
  }

  /** Frees internal geometries/materials. Call when the environment is no longer needed. */
  disposeResources(): void {
    const resources = new Set<BufferGeometry | Material>();
    this.traverse((object) => {
      if (object instanceof Mesh) {
        resources.add(object.geometry as BufferGeometry);
        const mat = object.material as Material | Material[];
        if (Array.isArray(mat)) mat.forEach((m) => resources.add(m));
        else resources.add(mat);
      }
    });
    resources.forEach((resource) => resource.dispose());
  }
}
