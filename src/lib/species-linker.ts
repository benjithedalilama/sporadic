import { getAllSpecies } from '@/src/data/species';

export interface TextSegment {
  type: 'text' | 'species_link';
  content: string;
  speciesId?: string;
}

export function buildSpeciesNameMap(): Map<string, string> {
  const nameMap = new Map<string, string>();
  for (const species of getAllSpecies()) {
    nameMap.set(species.common_name.toLowerCase(), species.id);
    nameMap.set(species.scientific_name.toLowerCase(), species.id);
  }
  return nameMap;
}

export function parseSpeciesLinks(
  text: string,
  nameMap: Map<string, string>
): TextSegment[] {
  const segments: TextSegment[] = [];
  const regex = /\[([^\]]+)\]/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    // Add text before this match
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: text.slice(lastIndex, match.index),
      });
    }

    const name = match[1];
    const speciesId = nameMap.get(name.toLowerCase());

    if (speciesId) {
      segments.push({
        type: 'species_link',
        content: name,
        speciesId,
      });
    } else {
      // Not a known species — render as plain text without brackets
      segments.push({
        type: 'text',
        content: name,
      });
    }

    lastIndex = regex.lastIndex;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    segments.push({
      type: 'text',
      content: text.slice(lastIndex),
    });
  }

  return segments;
}
