/**
 * schema-validator.ts
 *
 * Zod schema that mirrors the Species TypeScript interface from
 * @app/types/species.ts for runtime validation of pipeline output.
 *
 * Ensures every species JSON file conforms to the exact shape
 * expected by the app before writing to disk.
 */

import { z } from 'zod';

// ---------- enum schemas ----------

const edibilitySchema = z.enum(['choice', 'edible', 'caution', 'toxic', 'deadly']);
const dangerLevelSchema = z.enum(['safe', 'caution', 'toxic', 'deadly']);

const hymeniumTypeSchema = z.enum(['gills', 'pores', 'teeth', 'ridges', 'smooth']);
const gillAttachmentSchema = z.enum(['free', 'attached', 'decurrent', 'notched']);
const gillSpacingSchema = z.enum(['crowded', 'close', 'distant']);
const capShapeSchema = z.enum(['convex', 'flat', 'umbonate', 'funnel', 'bell', 'conical', 'irregular']);
const substrateSchema = z.enum(['soil', 'dead_wood', 'living_wood', 'leaf_litter', 'moss', 'dung', 'grass']);
const smellTypeSchema = z.enum(['fruity', 'mushroomy', 'anise', 'fishy', 'foul', 'mealy', 'none', 'chemical']);
const fleshColorChangeSchema = z.enum(['none', 'yellow', 'blue', 'red', 'brown', 'black']);

// ---------- nested object schemas ----------

const lookalikeSchema = z.object({
  species_id: z.string(),
  common_name: z.string(),
  danger_level: dangerLevelSchema,
  distinguishing_features: z.array(z.string()),
});

const habitatSchema = z.object({
  substrate: z.array(substrateSchema),
});

const capSchema = z.object({
  shape: z.array(capShapeSchema),
  color_hex: z.array(z.string()),
  size_range_cm: z.tuple([z.number(), z.number()]),
});

const hymeniumSchema = z.object({
  type: hymeniumTypeSchema,
  gill_attachment: gillAttachmentSchema.optional(),
  gill_spacing: gillSpacingSchema.optional(),
  gill_color_hex: z.array(z.string()).optional(),
});

const stalkSchema = z.object({
  present: z.boolean(),
  ring: z.boolean().optional(),
  volva: z.boolean().optional(),
});

const fleshSchema = z.object({
  color_hex: z.array(z.string()),
  color_change: fleshColorChangeSchema,
});

const sporePrintSchema = z.object({
  color_hex: z.array(z.string()),
});

const bruisingSchema = z.object({
  bruises: z.boolean(),
  color_hex: z.string().optional(),
});

const observableTraitsSchema = z.object({
  habitat: habitatSchema,
  cap: capSchema,
  hymenium: hymeniumSchema,
  stalk: stalkSchema,
  flesh: fleshSchema,
  spore_print: sporePrintSchema,
  smell: smellTypeSchema,
  bruising: bruisingSchema,
});

// ---------- top-level Species schema ----------

export const speciesSchema = z.object({
  id: z.string(),
  common_name: z.string(),
  scientific_name: z.string(),
  key_features: z.array(z.string()).min(1),
  other_features: z.array(z.string()),
  where: z.string(),
  edibility: edibilitySchema,
  season: z.string(),
  region: z.array(z.string()).min(1),
  notes: z.string(),
  lookalikes: z.array(lookalikeSchema),
  observable_traits: observableTraitsSchema,
  safety_warnings: z.array(z.string()),
});

// ---------- inferred type ----------

export type Species = z.infer<typeof speciesSchema>;

// ---------- validation function ----------

/**
 * Validate an unknown data object against the Species schema.
 *
 * @returns An object with `success`, and either `data` (parsed Species)
 *          or `errors` (array of human-readable error strings).
 */
export function validateSpecies(
  data: unknown,
): { success: boolean; data?: Species; errors?: string[] } {
  const result = speciesSchema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors = result.error.issues.map((issue) => {
    const path = issue.path.join('.');
    return path ? `${path}: ${issue.message}` : issue.message;
  });

  return { success: false, errors };
}
