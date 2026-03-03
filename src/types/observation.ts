export interface ObservationAnswer {
  question_id: string;
  value: string | string[] | number | [number, number] | boolean;
  skipped: boolean;
  timestamp: number;
}

export interface TraitConflict {
  label: string;       // "Cap shape"
  expected: string;    // "convex, flat"
  observed: string;    // "funnel"
}

export interface SpeciesMatch {
  species_id: string;
  score: number; // 0-1
  matched_traits: string[];
  conflicting_traits: (string | TraitConflict)[];
  unobserved_critical_traits: string[];
}

export interface LocationData {
  latitude: number;
  longitude: number;
  altitude?: number | null;
  accuracy?: number | null;
}

export interface ObservationSession {
  id: string;
  started_at: number;
  completed_at?: number;
  photo_uri?: string;
  location?: LocationData;
  answers: ObservationAnswer[];
  matches: SpeciesMatch[];
  selected_species_id?: string;
  ai_feedback?: string;
  notes?: string;
}
