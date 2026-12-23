import { mkdir, writeFile } from 'node:fs/promises';
import { readCatalogue } from './catalogue.ts';
import { bake } from './models/bake.mjs';

const catalogue = readCatalogue();
const ids = process.argv.slice(2);
for (const id of ids) {
  if (!catalogue.some((entry) => entry.id === id && entry.recipe)) {
    throw new Error(`Unknown model: ${id}`);
  }
}

for (const { id, name, recipe } of catalogue) {
  if (!recipe || (ids.length && !ids.includes(id))) continue;
  const { default: model } = await import(recipe.source.href);
  model.name = name;
  const data = await bake(model, recipe.chip);
  await mkdir(new URL('.', recipe.output), { recursive: true });
  await writeFile(recipe.output, new Uint8Array(data));
  console.log(`${name}: ${Math.round(data.byteLength / 1024)} KiB`);
}
