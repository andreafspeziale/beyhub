import {
  type BufferGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  type Material,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  OrthographicCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Texture,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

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
    if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) {
      texture.image.close();
    }
  }
}

function studioEnvironment(renderer: WebGLRenderer) {
  const studio = new Scene();
  studio.background = new Color(0.065, 0.08, 0.12);
  const panel = new PlaneGeometry(1, 1);
  panel.setAttribute(
    'color',
    new Float32BufferAttribute([1, 1, 1, 1, 1, 1, 0.09, 0.09, 0.09, 0.09, 0.09, 0.09], 3),
  );
  // Softboxes, not points: long highlight gradients reveal the swept contact faces.
  const boxes = [
    [-5, 8, 4, 10, 7, 6, 0.25, 0xfff9f3],
    [4, 7, -6, 11, 3.1, 12, 0.45, 0xf3f9ff],
    [-6, 1, -7, 2.1, 11, 9, -0.28, 0xf3f9ff],
    [10, 2, 2, 5, 12, 8, 0.12, 0xf3f9ff],
    [-8, -0.5, 5, 3, 10, 9, -0.25, 0xf3f9ff],
    [1, -5, 8, 13, 3.5, 4, -0.15, 0xd7e4ff],
    [0, -9, -5, 12, 7, 3, 0, 0xe3edff],
  ];
  for (const [x, y, z, width, height, power, roll, color] of boxes) {
    const light = new Mesh(
      panel,
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), vertexColors: true }),
    );
    light.position.set(x, y, z);
    light.scale.set(width, height, 1);
    light.lookAt(0, 0, 0);
    light.rotateZ(roll);
    studio.add(light);
  }
  const pmrem = new PMREMGenerator(renderer);
  try {
    return pmrem.fromScene(studio, 0.02, 0.1, 50, { size: 128 });
  } finally {
    pmrem.dispose();
    disposeMeshes(studio);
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
  if (signal.aborted) {
    disposeMeshes(asset);
    signal.throwIfAborted();
  }
  return createStage(canvas, asset);
}

function createStage(canvas: HTMLCanvasElement, asset: Group) {
  const scene = new Scene();
  const model = new Group();
  const display = new Group();
  asset.scale.setScalar(50);
  model.add(asset);
  model.position.y = 0.25;
  model.rotation.y = -0.5;
  display.rotation.z = 0.24;
  display.add(model);
  scene.add(display);

  let frame = 0;
  let disposed = false;
  const cleanups: (() => void)[] = [() => disposeMeshes(scene)];
  function dispose() {
    if (disposed) {
      return;
    }
    disposed = true;
    cancelAnimationFrame(frame);
    for (const cleanup of cleanups.reverse()) {
      cleanup();
    }
  }
  try {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    cleanups.push(() => {
      renderer.dispose();
      renderer.forceContextLoss();
    });
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.transmissionResolutionScale = 0.5;
    const environment = studioEnvironment(renderer);
    cleanups.push(() => environment.dispose());
    scene.environment = environment.texture;
    const key = new DirectionalLight(0xfff3e2, 1.42);
    key.position.set(-5, 9, 5);
    scene.add(key, new HemisphereLight(0xf2f8ff, 0xcccffd, 0.62));
    asset.traverse((object) => {
      if (!(object instanceof Mesh)) {
        return;
      }
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (material.map) {
          material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        }
      }
    });

    const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 20);
    camera.position.set(0, 3.6, 5.6);
    const controls = new OrbitControls(camera, canvas);
    cleanups.push(() => controls.dispose());
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.dampingFactor = 0.17;
    controls.rotateSpeed = 0.48;
    controls.minPolarAngle = 0.01;
    controls.maxPolarAngle = Math.PI - 0.01;
    controls.update();
    controls.saveState();

    let previousTime: number | undefined;
    let spinning = false;
    let active = true;
    let inView = true;
    function requestRender() {
      if (!disposed && active && inView && !document.hidden && !frame) {
        frame = requestAnimationFrame(render);
      }
    }
    function render(now: number) {
      frame = 0;
      if (spinning && previousTime !== undefined) {
        model.rotation.y =
          (model.rotation.y + Math.min((now - previousTime) / 1000, 0.05) * 0.65) % (2 * Math.PI);
      }
      previousTime = spinning ? now : undefined;
      controls.update();
      renderer.render(scene, camera);
      if (spinning) {
        requestRender();
      }
    }
    controls.addEventListener('change', requestRender);
    cleanups.push(() => controls.removeEventListener('change', requestRender));
    function visibilityChanged() {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = undefined;
      requestRender();
    }
    document.addEventListener('visibilitychange', visibilityChanged);
    cleanups.push(() => document.removeEventListener('visibilitychange', visibilityChanged));
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      visibilityChanged();
    });
    // The canvas starts hidden; observe the stable stage to avoid a stale initial false entry.
    visibility.observe(canvas.parentElement ?? canvas);
    cleanups.push(() => visibility.disconnect());

    function resize() {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) {
        return;
      }
      const aspect = width / height;
      const halfHeight = Math.max(1.37, 1.55 / aspect);
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2, Math.sqrt(1_600_000 / (width * height))),
      );
      renderer.setSize(width, height, false);
      requestRender();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    cleanups.push(() => observer.disconnect());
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
      camera.position
        .setFromSphericalCoords(
          camera.position.distanceTo(controls.target),
          Math.max(
            controls.minPolarAngle,
            Math.min(controls.maxPolarAngle, controls.getPolarAngle() + vertical * 0.12),
          ),
          controls.getAzimuthalAngle() + horizontal * 0.16,
        )
        .add(controls.target);
      controls.update();
    }
    canvas.addEventListener('keydown', onKeyDown);
    cleanups.push(() => canvas.removeEventListener('keydown', onKeyDown));

    return {
      setSpinning(value: boolean) {
        spinning = value;
        previousTime = undefined;
        requestRender();
      },
      setActive(value: boolean) {
        active = value;
        visibilityChanged();
      },
      reset() {
        const damping = controls.enableDamping;
        controls.enableDamping = false;
        controls.update();
        controls.reset();
        controls.enableDamping = damping;
        model.rotation.y = -0.5;
        requestRender();
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
