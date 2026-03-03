/**
 * gap-report.ts
 *
 * Generates a coverage report showing missing and low-confidence fields
 * across all species. Outputs a Markdown report to the reports directory.
 *
 * High-weight traits (from the matching engine):
 *   hymenium.type (10), stalk.volva (9), spore_print.color_hex (8),
 *   stalk.ring (7), habitat.substrate (6), smell (5)
 *
 * Toxic/deadly species are always flagged for manual review.
 */

import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import type { Species } from '../transform/species-types.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface GapEntry {
  id: string;
  data: Partial<Species>;
  gaps: string[];
}

// ---------------------------------------------------------------------------
// High-weight trait fields (matching engine weights)
// ---------------------------------------------------------------------------

const HIGH_WEIGHT_FIELDS = new Set([
  'observable_traits.hymenium.type',
  'observable_traits.stalk.volva',
  'observable_traits.spore_print.color_hex',
  'observable_traits.stalk.ring',
  'observable_traits.habitat.substrate',
  'observable_traits.smell',
  // Also flag the "defaulted" versions
  'observable_traits.smell (defaulted to none)',
]);

/**
 * Check if a gap string corresponds to a high-weight trait.
 * Some gap strings include parenthetical notes like "(defaulted to none)".
 */
function isHighWeight(gap: string): boolean {
  if (HIGH_WEIGHT_FIELDS.has(gap)) return true;
  // Check the base field path (before any parenthetical)
  const basePath = gap.replace(/\s*\(.*\)$/, '');
  return HIGH_WEIGHT_FIELDS.has(basePath);
}

/**
 * Check if a species is toxic or deadly based on its edibility field.
 */
function isToxicOrDeadly(data: Partial<Species>): boolean {
  return data.edibility === 'toxic' || data.edibility === 'deadly';
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Generate a gap report from an array of species gap entries.
 * Writes a Markdown report to `config.paths.reports/gap-report.md`.
 */
export function generateGapReport(allSpecies: GapEntry[]): void {
  // Ensure the reports directory exists
  fs.mkdirSync(config.paths.reports, { recursive: true });

  const reportPath = path.join(config.paths.reports, 'gap-report.md');
  const now = new Date().toISOString().split('T')[0];

  const complete = allSpecies.filter((s) => s.gaps.length === 0);
  const withGaps = allSpecies.filter((s) => s.gaps.length > 0);

  // Identify species with critical (high-weight) gaps
  const criticalGaps: Array<{ id: string; name: string; fields: string[] }> = [];
  for (const entry of withGaps) {
    const highWeightGaps = entry.gaps.filter(isHighWeight);
    if (highWeightGaps.length > 0) {
      criticalGaps.push({
        id: entry.id,
        name: entry.data.common_name ?? entry.id,
        fields: highWeightGaps,
      });
    }
  }

  // Identify toxic/deadly species for manual review
  const manualReview: Array<{ id: string; name: string; edibility: string }> = [];
  for (const entry of allSpecies) {
    if (isToxicOrDeadly(entry.data)) {
      manualReview.push({
        id: entry.id,
        name: entry.data.common_name ?? entry.id,
        edibility: entry.data.edibility ?? 'unknown',
      });
    }
  }

  // ---- Build the report ----

  const lines: string[] = [];

  lines.push('# Species Data Gap Report');
  lines.push(`Generated: ${now}`);
  lines.push('');

  // Summary
  lines.push('## Summary');
  lines.push(`- Total species: ${allSpecies.length}`);
  lines.push(`- Complete: ${complete.length}`);
  lines.push(`- With gaps: ${withGaps.length}`);
  lines.push('');

  // Critical gaps (high-weight traits)
  lines.push('## Critical Gaps (high-weight traits)');
  lines.push('');
  if (criticalGaps.length === 0) {
    lines.push('No critical gaps found.');
  } else {
    lines.push('| Species | Missing Fields |');
    lines.push('|---------|---------------|');
    for (const entry of criticalGaps) {
      const fields = entry.fields.join(', ');
      lines.push(`| ${entry.name} (${entry.id}) | ${fields} |`);
    }
  }
  lines.push('');

  // Manual review required
  lines.push('## Manual Review Required');
  lines.push('');
  if (manualReview.length === 0) {
    lines.push('No toxic/deadly species found requiring manual review.');
  } else {
    lines.push(
      'The following toxic/deadly species require manual sign-off before publishing:',
    );
    lines.push('');
    for (const entry of manualReview) {
      lines.push(`- **${entry.name}** (${entry.id}) - edibility: ${entry.edibility}`);
    }
  }
  lines.push('');

  // Per-species detail
  lines.push('## Per-Species Detail');
  lines.push('');

  for (const entry of allSpecies) {
    const name = entry.data.common_name ?? entry.id;
    lines.push(`### ${name} (\`${entry.id}\`)`);

    if (entry.gaps.length === 0) {
      lines.push('- All fields complete');
    } else {
      // Separate gaps into missing and low-confidence
      const missing: string[] = [];
      const lowConfidence: string[] = [];

      for (const gap of entry.gaps) {
        if (gap.includes('defaulted') || gap.includes('caution')) {
          lowConfidence.push(gap);
        } else {
          missing.push(gap);
        }
      }

      if (missing.length > 0) {
        lines.push(`- Missing: ${missing.join(', ')}`);
      }
      if (lowConfidence.length > 0) {
        lines.push(`- Low confidence: ${lowConfidence.join(', ')}`);
      }
    }
    lines.push('');
  }

  // Write the report
  const content = lines.join('\n');
  fs.writeFileSync(reportPath, content, 'utf-8');

  console.log(`[gap-report] Report written to ${reportPath}`);
  console.log(
    `[gap-report] Summary: ${allSpecies.length} total, ${complete.length} complete, ${withGaps.length} with gaps`,
  );
  if (criticalGaps.length > 0) {
    console.log(
      `[gap-report] WARNING: ${criticalGaps.length} species have critical (high-weight) gaps`,
    );
  }
  if (manualReview.length > 0) {
    console.log(
      `[gap-report] ${manualReview.length} toxic/deadly species require manual review`,
    );
  }
}
