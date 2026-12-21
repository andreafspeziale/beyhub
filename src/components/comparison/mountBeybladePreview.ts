import {
  ACESFilmicToneMapping,
  type BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  type Material,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PlaneGeometry,
  PMREMGenerator,
  RingGeometry,
  Scene,
  Texture,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function makeStageFloor() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Could not create stage shadow');
  }
  const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, 'rgba(23, 21, 31, 0.47)');
  fade.addColorStop(0.48, 'rgba(23, 21, 31, 0.2)');
  fade.addColorStop(1, 'rgba(23, 21, 31, 0)');
  context.fillStyle = fade;
  context.fillRect(0, 0, 64, 64);

  const texture = new CanvasTexture(canvas);
  const shadow = new Mesh(
    new PlaneGeometry(3.6, 3.6),
    new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  const guide = new Mesh(
    new RingGeometry(1.67, 1.69, 96),
    new MeshBasicMaterial({ color: 0x777080, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  shadow.rotation.x = guide.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.02;
  guide.position.y = -1.03;
  return { shadow, guide };
}

function disposeMeshes(root: Group | Scene) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  root.traverse((object) => {
    if (object instanceof Mesh) {
      geometries.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        materials.add(material);
      }
    }
  });
  for (const geometry of geometries) {
    geometry.dispose();
  }
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof Texture) {
        textures.add(value);
      }
    }
    material.dispose();
  }
  for (const texture of textures) {
    texture.dispose();
  }
}

export async function mountBeybladePreview(
  canvas: HTMLCanvasElement,
  src: string,
  signal: AbortSignal,
) {
  const response = await fetch(src, { signal });
  if (!response.ok) {
    throw new Error(`Beyblade model could not be loaded: ${response.status}`);
  }
  const { scene: asset } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
  try {
    signal.throwIfAborted();
    return createStage(canvas, asset);
  } catch (error) {
    disposeMeshes(asset);
    throw error;
  }
}

function createStage(canvas: HTMLCanvasElement, asset: Group) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new Scene();
  const model = new Group();
  // Enlarge the metre-scale asset without shifting its horizontal spin axis.
  asset.scale.setScalar(52);
  asset.position.y = 0.27;
  model.add(asset);
  const { shadow, guide } = makeStageFloor();
  const studio = new RoomEnvironment();
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, 0.04);
  studio.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.add(model, shadow, guide, new HemisphereLight(0xf4f8ff, 0xb6a5a0, 1.3));
  const key = new DirectionalLight(0xfff0dd, 2.5);
  key.position.set(3, 6, 4);
  scene.add(key);
  model.rotation.y = 0.28;

  const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 20);
  camera.position.set(3.5, 2.8, 4.6);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, -0.12, 0);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.enableDamping = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.dampingFactor = 0.17;
  controls.rotateSpeed = 0.42;
  controls.minPolarAngle = 0.16;
  controls.maxPolarAngle = 2.5;
  controls.update();
  controls.saveState();

  let frame = 0;
  let previousTime: number | undefined;
  let spinning = false;
  function requestRender() {
    if (!frame) {
      frame = requestAnimationFrame(render);
    }
  }
  function render(now: number) {
    frame = 0;
    if (spinning && previousTime !== undefined) {
      model.rotation.y =
        (model.rotation.y + Math.min((now - previousTime) / 1000, 0.05) * 4.5) % (2 * Math.PI);
    }
    previousTime = spinning ? now : undefined;
    controls.update();
    renderer.render(scene, camera);
    if (spinning) {
      requestRender();
    }
  }
  controls.addEventListener('change', requestRender);

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) {
      return;
    }
    const aspect = width / height;
    const halfHeight = Math.max(1.65, 1.72 / aspect);
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    requestRender();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.metaKey || event.ctrlKey) {
      return;
    }
    const horizontal = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
    const vertical = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
    if (!horizontal && !vertical) {
      return;
    }
    event.preventDefault();
    const radius = camera.position.distanceTo(controls.target);
    camera.position
      .setFromSphericalCoords(
        radius,
        controls.getPolarAngle() + vertical * 0.12,
        controls.getAzimuthalAngle() + horizontal * 0.16,
      )
      .add(controls.target);
    controls.update();
  }
  canvas.addEventListener('keydown', onKeyDown);

  return {
    setSpinning(value: boolean) {
      spinning = value;
      previousTime = undefined;
      requestRender();
    },
    reset() {
      const damping = controls.enableDamping;
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = damping;
      controls.reset();
      model.rotation.y = 0.28;
      requestRender();
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('keydown', onKeyDown);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      disposeMeshes(scene);
      environment.dispose();
      renderer.dispose();
    },
  };
}
