import { describe, expect, it } from 'vitest';
import { createMockBeyblade } from '../../utils/__tests__/fixtures';
import { BeybladeDataSchema } from '../beyblade.schema';

describe('static catalogue', () => {
  const photo = createMockBeyblade();
  const model = createMockBeyblade({ id: 'second', model: '/assets/beyblades/models/second.glb' });

  it('accepts a photo and a model with the same blade but distinct IDs', () => {
    const data = { beyblades: [photo, model] };
    expect(BeybladeDataSchema.parse(data)).toEqual(data);
  });

  it('points to the duplicate ID instead of silently overwriting an entry', () => {
    const result = BeybladeDataSchema.safeParse({ beyblades: [photo, photo] });
    expect(result.error?.issues[0].path).toEqual(['beyblades', 1, 'id']);
  });

  it('rejects unrelated models and paths outside the local catalogue', () => {
    for (const change of [
      { model: model.model },
      { id: '../other' },
      { image: '/assets/beyblades/../other.webp' },
      { image: 'https://example.org/other.webp' },
    ]) {
      expect(BeybladeDataSchema.safeParse({ beyblades: [{ ...photo, ...change }] }).success).toBe(
        false,
      );
    }
  });
});
