import { describe, expect, it } from 'vitest';
import { createMockBeyblade } from '../../utils/__tests__/fixtures';
import { BeybladeDataSchema } from '../beyblade.schema';

describe('static catalogue', () => {
  const statsOnly = createMockBeyblade();
  const model = createMockBeyblade({ id: 'second', model: '/assets/beyblades/models/second.glb' });

  it('accepts entries with the same blade and distinct IDs, with or without a model', () => {
    const data = { beyblades: [statsOnly, model] };
    expect(BeybladeDataSchema.parse(data)).toEqual(data);
  });

  it('points to the duplicate ID instead of silently overwriting an entry', () => {
    const result = BeybladeDataSchema.safeParse({ beyblades: [statsOnly, statsOnly] });
    expect(result.error?.issues[0].path).toEqual(['beyblades', 1, 'id']);
  });

  it('rejects unrelated models and paths outside the local catalogue', () => {
    for (const change of [
      { model: model.model },
      { id: '../other' },
      { model: '/assets/beyblades/models/../other.glb' },
      { model: 'https://example.org/other.glb' },
    ]) {
      expect(
        BeybladeDataSchema.safeParse({ beyblades: [{ ...statsOnly, ...change }] }).success,
      ).toBe(false);
    }
  });
});
