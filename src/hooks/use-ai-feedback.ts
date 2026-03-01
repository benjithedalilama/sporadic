import { useState, useCallback } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { ObservationAnswer, SpeciesMatch } from '@/src/types/observation';
import { Species } from '@/src/types/species';
import { getSocraticFeedback } from '@/src/lib/ai-client';
import {
  SOCRATIC_SYSTEM_PROMPT,
  buildUserPrompt,
  buildOfflineFeedback,
} from '@/src/lib/prompt-builder';

interface AiFeedbackState {
  feedback: string | null;
  loading: boolean;
  isOffline: boolean;
  error: string | null;
}

export function useAiFeedback() {
  const [state, setState] = useState<AiFeedbackState>({
    feedback: null,
    loading: false,
    isOffline: false,
    error: null,
  });

  const generateFeedback = useCallback(
    async (
      answers: ObservationAnswer[],
      topMatch: SpeciesMatch,
      species: Species,
      allMatches: SpeciesMatch[]
    ) => {
      setState({ feedback: null, loading: true, isOffline: false, error: null });

      // Check network connectivity
      const netState = await NetInfo.fetch();
      const isConnected = netState.isConnected;

      if (!isConnected) {
        // Offline fallback
        const offlineFeedback = buildOfflineFeedback(topMatch, species, allMatches);
        setState({
          feedback: offlineFeedback,
          loading: false,
          isOffline: true,
          error: null,
        });
        return offlineFeedback;
      }

      try {
        const userPrompt = buildUserPrompt(answers, topMatch, species, allMatches);
        const aiFeedback = await getSocraticFeedback(SOCRATIC_SYSTEM_PROMPT, userPrompt);
        setState({
          feedback: aiFeedback,
          loading: false,
          isOffline: false,
          error: null,
        });
        return aiFeedback;
      } catch (err) {
        // Fall back to offline template on any error
        const offlineFeedback = buildOfflineFeedback(topMatch, species, allMatches);
        setState({
          feedback: offlineFeedback,
          loading: false,
          isOffline: true,
          error: err instanceof Error ? err.message : 'Failed to generate AI feedback',
        });
        return offlineFeedback;
      }
    },
    []
  );

  return {
    ...state,
    generateFeedback,
  };
}
