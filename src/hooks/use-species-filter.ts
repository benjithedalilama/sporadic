import { useMemo } from 'react';
import { ObservationAnswer, SpeciesMatch } from '@/src/types/observation';
import { Species } from '@/src/types/species';
import { rankSpecies } from '@/src/lib/matching-engine';
import { getAllSpecies } from '@/src/data/species';

export function useSpeciesFilter(answers: ObservationAnswer[]): SpeciesMatch[] {
  const allSpecies = useMemo(() => getAllSpecies(), []);

  const matches = useMemo(() => {
    if (answers.length === 0) return [];
    return rankSpecies(answers, allSpecies);
  }, [answers, allSpecies]);

  return matches;
}
