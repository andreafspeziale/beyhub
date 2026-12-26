import catalogue from '../public/data/beyblades.json' with { type: 'json' };
import { BeybladeDataSchema } from '../src/schemas/beyblade.schema';

// Keep real choices and scores without loading Three.js in smoke and property tests.
export const statsCatalogue = {
  beyblades: BeybladeDataSchema.parse(catalogue).beyblades.map(
    ({ model: _model, ...entry }) => entry,
  ),
};
