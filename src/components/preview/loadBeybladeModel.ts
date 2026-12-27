import type { ModelSources } from './mountBeybladePreview';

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
    const bytes = fetchGlb(url, controller.signal);
    download = { bytes, controller, users: 0 };
    downloads.set(url, download);
    controller.signal.addEventListener('abort', () => downloads.delete(url), { once: true });
    // A request can fail before Three.js loads. Evict it so the next selection can retry.
    void bytes.catch(() => controller.abort());
  }
  download.users++;
  signal.addEventListener(
    'abort',
    () => {
      // A search or Strict Mode cleanup can hand the download to a card in the same commit.
      queueMicrotask(() => {
        if (--download.users === 0) {
          download.controller.abort();
        }
      });
    },
    { once: true },
  );
  return download.bytes;
}

export function preloadPreview(model?: string) {
  const { connection } = navigator as Navigator & { connection?: { saveData: boolean } };
  if (connection?.saveData) {
    return;
  }
  // Selection handles viewer failures. A speculative load must not interrupt search.
  void import('./mountBeybladePreview').catch(() => undefined);
  if (model) {
    const controller = new AbortController();
    void sharedGlb(model, controller.signal);
    return () => controller.abort();
  }
}

export function downloadModels({ blade, ratchet, bit }: ModelSources, signal: AbortSignal) {
  const urls = new Set([blade, ratchet, bit]);
  return new Map([...urls].map((url) => [url, sharedGlb(url, signal)]));
}
