import React, { useMemo } from 'react';
import { Text, TextStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '@/src/constants/theme';
import { buildSpeciesNameMap, parseSpeciesLinks } from '@/src/lib/species-linker';

interface LinkedTextProps {
  text: string;
  style?: TextStyle;
}

export function LinkedText({ text, style }: LinkedTextProps) {
  const router = useRouter();
  const nameMap = useMemo(() => buildSpeciesNameMap(), []);
  const segments = useMemo(() => parseSpeciesLinks(text, nameMap), [text, nameMap]);

  return (
    <Text style={style}>
      {segments.map((segment, i) => {
        if (segment.type === 'species_link') {
          return (
            <Text
              key={i}
              onPress={() => router.push(`/species/${segment.speciesId}`)}
              style={{ color: colors.forest[600], textDecorationLine: 'underline' }}
            >
              {segment.content}
            </Text>
          );
        }
        return <Text key={i}>{segment.content}</Text>;
      })}
    </Text>
  );
}
