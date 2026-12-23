import { readFileSync, statSync } from 'node:fs';
import { BeybladeDataSchema } from '../src/schemas/beyblade.schema';

const publicDir = new URL('../public/', import.meta.url);

// Check the inputs before writing any GLBs. A new recipe need not have an output yet.
export function readCatalogue() {
  const json = readFileSync(new URL('data/beyblades.json', publicDir), 'utf8');
  const { beyblades } = BeybladeDataSchema.parse(JSON.parse(json));
  return beyblades.map((entry) => {
    function requireFile(url: URL) {
      const info = statSync(url, { throwIfNoEntry: false });
      if (!info?.isFile() || !info.size) {
        throw new Error(`${entry.id}: missing or empty file ${url.pathname}`);
      }
      return url;
    }

    requireFile(new URL(`.${entry.image}`, publicDir));
    if (!entry.model) {
      return { ...entry, recipe: null };
    }

    // Variants can share a blade name, but not a mutable Three.js assembly.
    const folder = new URL(`./models/${entry.id}/`, import.meta.url);
    const recipe = {
      source: requireFile(new URL('model.mjs', folder)),
      chip: requireFile(new URL('chip.png', folder)),
      output: new URL(`.${entry.model}`, publicDir),
    };
    return { ...entry, recipe };
  });
}
