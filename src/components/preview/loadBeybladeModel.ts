import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

interface Download {
  bytes: Promise<ArrayBuffer>;
  controller: AbortController;
  users: number;
}

const downloads = new Map<string, Download>();

async function fetchGlb(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Beyblade model could not be loaded: ${response.status}`);
  }
  return response.arrayBuffer();
}

// The result can stop using a donor while its original card is still loading.
function sharedGlb(url: string, signal: AbortSignal) {
  let download = downloads.get(url);
  if (!download) {
    const controller = new AbortController();
    download = { bytes: fetchGlb(url, controller.signal), controller, users: 0 };
    downloads.set(url, download);
  }
  download.users++;
  signal.addEventListener(
    'abort',
    () => {
      if (--download.users === 0) {
        downloads.delete(url);
        download.controller.abort();
      }
    },
    { once: true },
  );
  return download.bytes;
}

export async function loadBeybladeModel(url: string, signal: AbortSignal, share: boolean) {
  signal.throwIfAborted();
  const bytes = await (share ? sharedGlb(url, signal) : fetchGlb(url, signal));
  signal.throwIfAborted();
  // Share bytes, never Three.js resources: each viewer disposes its own meshes and textures.
  const { scene } = await new GLTFLoader().parseAsync(bytes, '');
  return scene;
}
