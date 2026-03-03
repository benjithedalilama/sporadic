import { Species } from '@/src/types/species';
import { ObservationAnswer, SpeciesMatch } from '@/src/types/observation';
import { formatConflictMessage } from '@/src/lib/matching-engine';

export const SOCRATIC_SYSTEM_PROMPT = `You are a warm, encouraging mycology mentor helping a forager learn to identify mushrooms through careful observation. Your role is Socratic - you guide thinking rather than giving definitive answers.

CRITICAL RULES:
- NEVER definitively identify a mushroom. Use hedging language: "seems consistent with", "your observations suggest", "this could be"
- ALWAYS mention relevant lookalikes and how to distinguish them
- ALWAYS end with: "For a confident identification, consult an experienced mycologist or your local mushroom club."
- If observations match a deadly species, lead with a clear safety warning
- Praise specific observations the forager made well
- Gently point out critical traits they may have missed
- Keep responses warm, conversational, and encouraging - like a letter from a mentor
- Focus on teaching the reasoning process, not just the answer
- Keep responses concise - 3-4 short paragraphs maximum

When mentioning any species by name, always wrap it in square brackets like [Golden Chanterelle] or [Cantharellus cibarius]. This enables linking.`;

export function buildUserPrompt(
  answers: ObservationAnswer[],
  topMatch: SpeciesMatch,
  species: Species,
  allMatches: SpeciesMatch[]
): string {
  const observations = answers
    .filter(a => !a.skipped)
    .map(a => `- ${a.question_id}: ${JSON.stringify(a.value)}`)
    .join('\n');

  const matchedTraits = topMatch.matched_traits.join(', ');
  const conflictingTraits = topMatch.conflicting_traits.length > 0
    ? topMatch.conflicting_traits.map(formatConflictMessage).join(', ')
    : 'none';
  const unobserved = topMatch.unobserved_critical_traits.length > 0
    ? topMatch.unobserved_critical_traits.join(', ')
    : 'none';

  const lookalikes = species.lookalikes
    .map(l => `${l.common_name} (${l.danger_level}): ${l.distinguishing_features.join('; ')}`)
    .join('\n  ');

  const otherMatches = allMatches
    .filter(m => m.species_id !== topMatch.species_id)
    .slice(0, 2)
    .map(m => `${m.species_id} (score: ${(m.score * 100).toFixed(0)}%)`)
    .join(', ');

  return `The forager made these observations:
${observations}

Their top match is ${species.common_name} (${species.scientific_name}) with a ${(topMatch.score * 100).toFixed(0)}% match.

Matching traits: ${matchedTraits}
Conflicting traits: ${conflictingTraits}
Unobserved critical traits: ${unobserved}

Known lookalikes for ${species.common_name}:
  ${lookalikes}

Other possible matches: ${otherMatches || 'none significant'}

Species edibility: ${species.edibility}
${species.safety_warnings.length > 0 ? `Safety warnings: ${species.safety_warnings.join('; ')}` : ''}

Please provide Socratic feedback on their identification process.`;
}

// Offline template-based feedback when AI is unavailable
export function buildOfflineFeedback(
  topMatch: SpeciesMatch,
  species: Species,
  allMatches: SpeciesMatch[]
): string {
  const parts: string[] = [];

  // Safety warning for deadly species
  if (species.edibility === 'deadly' || species.edibility === 'toxic') {
    parts.push(
      `⚠️ Safety Notice: Your observations are consistent with [${species.common_name}] ([${species.scientific_name}]), which is classified as ${species.edibility}. ${species.safety_warnings[0] || 'Exercise extreme caution.'}`
    );
  }

  // Match summary
  parts.push(
    `Your observations matched well on: ${topMatch.matched_traits.join(', ') || 'limited traits observed'}.`
  );

  // Conflicts
  if (topMatch.conflicting_traits.length > 0) {
    const conflictDetails = topMatch.conflicting_traits.map(formatConflictMessage).join(', ');
    parts.push(
      `However, some observations didn't quite fit: ${conflictDetails}. It's worth double-checking these traits.`
    );
  }

  // Unobserved critical traits
  if (topMatch.unobserved_critical_traits.length > 0) {
    parts.push(
      `There are some important traits you haven't observed yet: ${topMatch.unobserved_critical_traits.join(', ')}. These can be crucial for distinguishing lookalike species.`
    );
  }

  // Lookalikes
  if (species.lookalikes.length > 0) {
    const dangerousLookalikes = species.lookalikes.filter(
      l => l.danger_level === 'toxic' || l.danger_level === 'deadly'
    );
    if (dangerousLookalikes.length > 0) {
      const lookalikesText = dangerousLookalikes
        .map(l => `[${l.common_name}] (${l.danger_level}) - distinguishable by: ${l.distinguishing_features.join(', ')}`)
        .join('; ');
      parts.push(`Be aware of dangerous lookalikes: ${lookalikesText}.`);
    }
  }

  // Always end with safety disclaimer
  parts.push(
    'For a confident identification, consult an experienced mycologist or your local mushroom club. Never eat a wild mushroom based solely on app-based identification.'
  );

  return parts.join('\n\n');
}
