/**
 * species-types.ts
 *
 * Mirror of the app's Species types for use in the pipeline.
 * These types are copied from @app/types/species.ts so the pipeline
 * doesn't depend on the app's tsconfig path aliases.
 *
 * IMPORTANT: Keep in sync with /src/types/species.ts in the app root.
 */

export type Edibility = 'choice' | 'edible' | 'caution' | 'toxic' | 'deadly';
export type DangerLevel = 'safe' | 'caution' | 'toxic' | 'deadly';

export type HymeniumType = 'gills' | 'pores' | 'teeth' | 'ridges' | 'smooth';
export type GillAttachment = 'free' | 'attached' | 'decurrent' | 'notched';
export type GillSpacing = 'crowded' | 'close' | 'distant';
export type CapShape = 'convex' | 'flat' | 'umbonate' | 'funnel' | 'bell' | 'conical' | 'irregular';
export type Substrate = 'soil' | 'dead_wood' | 'living_wood' | 'leaf_litter' | 'moss' | 'dung' | 'grass';
export type SmellType = 'fruity' | 'mushroomy' | 'anise' | 'fishy' | 'foul' | 'mealy' | 'none' | 'chemical';
export type FleshColorChange = 'none' | 'yellow' | 'blue' | 'red' | 'brown' | 'black';

export interface ObservableTraits {
  habitat: {
    substrate: Substrate[];
  };
  cap: {
    shape: CapShape[];
    color_hex: string[];
    size_range_cm: [number, number];
  };
  hymenium: {
    type: HymeniumType;
    gill_attachment?: GillAttachment;
    gill_spacing?: GillSpacing;
    gill_color_hex?: string[];
  };
  stalk: {
    present: boolean;
    ring?: boolean;
    volva?: boolean;
  };
  flesh: {
    color_hex: string[];
    color_change: FleshColorChange;
  };
  spore_print: {
    color_hex: string[];
  };
  smell: SmellType;
  bruising: {
    bruises: boolean;
    color_hex?: string;
  };
}

export interface Lookalike {
  species_id: string;
  common_name: string;
  danger_level: DangerLevel;
  distinguishing_features: string[];
}

export interface Species {
  id: string;
  common_name: string;
  scientific_name: string;
  key_features: string[];
  other_features: string[];
  where: string;
  edibility: Edibility;
  season: string;
  region: string[];
  notes: string;
  lookalikes: Lookalike[];
  observable_traits: ObservableTraits;
  safety_warnings: string[];
}
