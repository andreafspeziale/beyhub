import catalogue from '../public/data/beyblades.json' with { type: 'json' };
import { BeybladeDataSchema } from '../src/schemas/beyblade.schema';

// Keep the real choices and scores, but exercise the photo-only path outside the WebGL suite.
export const photoCatalogue = {
  beyblades: BeybladeDataSchema.parse(catalogue).beyblades.map(
    ({ model: _model, ...entry }) => entry,
  ),
};
