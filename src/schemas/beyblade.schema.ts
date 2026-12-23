import { z } from 'zod';

const stat = z.int().min(0).max(100);
const name = z.string().trim().min(1);
const StatsSchema = z.object({ attack: stat, defense: stat, stamina: stat });

export const BeybladeSchema = z
  .object({
    id: z.string().regex(/^[\w-]+$/),
    name,
    type: z.enum(['Attack', 'Defense', 'Stamina', 'Balance']),
    bladeName: name,
    ratchetName: name,
    bitName: name,
    blade: StatsSchema,
    ratchet: StatsSchema.extend({ height: z.int().min(0) }),
    bit: StatsSchema.extend({ dash: stat, burst: stat }),
    image: z.string().regex(/^\/assets\/beyblades\/[\w-]+\.(webp|png|jpe?g|avif)$/),
    model: z.string().optional(),
  })
  .refine(
    ({ id, model }) => model === undefined || model === `/assets/beyblades/models/${id}.glb`,
    {
      path: ['model'],
      message: 'Expected /assets/beyblades/models/<id>.glb',
    },
  );

export const BeybladeDataSchema = z.object({
  beyblades: z.array(BeybladeSchema).superRefine((entries, ctx) => {
    const ids = new Set<string>();
    for (const [index, { id }] of entries.entries()) {
      if (ids.has(id)) {
        ctx.addIssue({
          code: 'custom',
          path: [index, 'id'],
          message: `Duplicate Beyblade ID: ${id}`,
        });
      }
      ids.add(id);
    }
  }),
});
