import type { Species } from '../../types/species';

import chanterelleData from './chanterelle.json';
import oysterData from './oyster.json';
import deathCapData from './death-cap.json';

export const chanterelle: Species = chanterelleData as Species;
export const oyster: Species = oysterData as Species;
export const deathCap: Species = deathCapData as Species;

const allSpecies: Species[] = [chanterelle, oyster, deathCap];

const speciesById = new Map<string, Species>(
  allSpecies.map((s) => [s.id, s])
);

export function getSpeciesById(id: string): Species | undefined {
  return speciesById.get(id);
}

export function getAllSpecies(): Species[] {
  return allSpecies;
}
