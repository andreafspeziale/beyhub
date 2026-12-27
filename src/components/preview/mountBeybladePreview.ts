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
import { assembleBeyblade } from './assembleBeyblade';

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

export interface ModelSources {
  blade: string;
  ratchet: string;
  bit: string;
}

export type PreviewPlacement = 'left' | 'right' | 'compose';

export function mountBeybladePreview(canvas: HTMLCanvasElement, placement: PreviewPlacement) {
  const compose = placement === 'compose';
  const scene = new Scene();
  const model = new Group();
  const display = new Group();
  const asset = new Group();
  const loaded = new Map<string, Group>();
  asset.scale.setScalar(50);
  model.add(asset);
  // Leave room for the outer contact when orbiting, at the same scale for every blade.
  model.position.y = 0.12;
  model.rotation.y = -0.5;
  // Tilt the display, not the spinning model: both Beyblades keep their real handedness.
  const tilt = 0.24;
  display.rotation.z = placement === 'right' ? -tilt : tilt;
  display.add(model);
  scene.add(display);

  let frame = 0;
  let disposed = false;
  const cleanups: (() => void)[] = [];
  function dispose() {
    if (disposed) {
      return;
    }
    disposed = true;
    cancelAnimationFrame(frame);
    for (const source of loaded.values()) {
      disposeMeshes(source);
    }
    loaded.clear();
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

    const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 20);
    // A slightly lower angle keeps the chosen ratchet and bit visible in Compose.
    camera.position.set(0, compose ? 2.25 : 3.6, 5.6);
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

    // End the orbit if capture is lost or the browser never delivers pointerup.
    let mouseDrag: number | undefined;
    function guardMouseDrag({ type, pointerId, pointerType, buttons }: PointerEvent) {
      if (pointerType !== 'mouse') {
        return;
      }
      if (type === 'pointerdown') {
        mouseDrag = pointerId;
      } else if (type === 'pointerup' || type === 'pointercancel') {
        mouseDrag = undefined;
      } else if (mouseDrag === pointerId && (type === 'lostpointercapture' || buttons === 0)) {
        canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId, pointerType }));
      }
    }
    const pointerEvents = [
      'pointerdown',
      'pointerup',
      'pointercancel',
      'lostpointercapture',
      'pointermove',
    ] as const;
    for (const type of pointerEvents) {
      // Cancel before OrbitControls can apply the first button-free move to the camera.
      canvas.addEventListener(type, guardMouseDrag, true);
      cleanups.push(() => canvas.removeEventListener(type, guardMouseDrag, true));
    }

    let previousTime: number | undefined;
    let spinning = false;
    let inView = true;
    function requestRender() {
      if (!disposed && asset.children.length && inView && !document.hidden && !frame) {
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

    async function show(
      { blade, ratchet, bit }: ModelSources,
      models: ReadonlyMap<string, Promise<ArrayBuffer>>,
      signal: AbortSignal,
    ) {
      asset.clear();
      for (const [url, source] of loaded) {
        if (!models.has(url)) {
          disposeMeshes(source);
          loaded.delete(url);
        }
      }
      // Share bytes, never Three.js resources: each viewer disposes its own meshes and textures.
      await Promise.all(
        Array.from(models, async ([url, download]) => {
          if (loaded.has(url)) {
            return;
          }
          const bytes = await download;
          signal.throwIfAborted();
          const { scene: source } = await new GLTFLoader().parseAsync(bytes, '');
          if (signal.aborted || disposed) {
            disposeMeshes(source);
            return;
          }
          loaded.set(url, source);
        }),
      );
      signal.throwIfAborted();

      const top = loaded.get(blade);
      const middle = loaded.get(ratchet);
      const bottom = loaded.get(bit);
      if (!top || !middle || !bottom) {
        throw new Error('Incomplete assembly');
      }
      asset.add(models.size === 1 ? top : assembleBeyblade(top, middle, bottom));
      asset.traverse((object) => {
        if (!(object instanceof Mesh)) {
          return;
        }
        for (const material of Array.isArray(object.material)
          ? object.material
          : [object.material]) {
          if (material.map) {
            material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          }
        }
      });
      // Draw the new assembly before the canvas is revealed, including when paused.
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = undefined;
      if (inView && !document.hidden) {
        render(performance.now());
      }
    }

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
      show,
      setSpinning(value: boolean) {
        spinning = value;
        previousTime = undefined;
        requestRender();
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
