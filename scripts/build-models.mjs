import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { bake } from './models/bake.mjs';

const out = new URL('../public/assets/beyblades/models/', import.meta.url);
const catalogue = new URL('../public/data/beyblades.json', import.meta.url);
const { beyblades } = JSON.parse(await readFile(catalogue, 'utf8'));
const models = beyblades.filter((b) => b.model);
const ids = process.argv.slice(2);
for (const id of ids) {
  if (!models.some((b) => b.id === id)) throw new Error(`Unknown model: ${id}`);
}

await mkdir(out, { recursive: true });
for (const { id, name, bladeName, model: path } of models) {
  if (ids.length && !ids.includes(id)) continue;
  const slug = bladeName.toLowerCase().replaceAll(' ', '-');
  if (!/^[a-z0-9-]+$/.test(slug) || !/^[\w-]+$/.test(id) || path !== `/assets/beyblades/models/${id}.glb`) {
    throw new Error(`Invalid model source or destination for ${name}`);
  }
  const { default: model } = await import(`./models/${slug}.mjs`);
  model.name = name;
  const data = await bake(model, slug);
  await writeFile(new URL(`${id}.glb`, out), new Uint8Array(data));
  console.log(`${name}: ${Math.round(data.byteLength / 1024)} KiB`);
}
