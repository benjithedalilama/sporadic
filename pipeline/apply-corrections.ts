/**
 * apply-corrections.ts
 *
 * Reads corrections.json and applies mycologist-reviewed fixes to all species
 * JSON files. Run with: npx tsx apply-corrections.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SPECIES_DIR = path.resolve(__dirname, '../src/data/species');
const CORRECTIONS_PATH = path.resolve(__dirname, 'corrections.json');
const MANIFEST_PATH = path.resolve(__dirname, 'manifest.json');

// Skip hand-crafted and already-fixed files
const SKIP_FILES = new Set(['chanterelle', 'oyster', 'death-cap', 'fly-agaric', 'index']);

interface Corrections {
  edibility: Record<string, string>;
  ring_true: string[];
  volva_true: string[];
  hymenium: Record<string, string[]>;
  gill_attachment: Record<string, string[]>;
  smell: Record<string, string>;
  substrate: Record<string, string[]>;
  safety_warnings: Record<string, string[]>;
}

function main() {
  const corrections: Corrections = JSON.parse(fs.readFileSync(CORRECTIONS_PATH, 'utf-8'));
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));

  // Build reverse lookup for hymenium: species_id -> type
  const hymeniumMap = new Map<string, string>();
  for (const [type, species] of Object.entries(corrections.hymenium)) {
    for (const id of species) {
      hymeniumMap.set(id, type);
    }
  }

  // Build reverse lookup for gill_attachment: species_id -> attachment
  const gillAttachmentMap = new Map<string, string>();
  for (const [attachment, species] of Object.entries(corrections.gill_attachment)) {
    for (const id of species) {
      gillAttachmentMap.set(id, attachment);
    }
  }

  const ringSet = new Set(corrections.ring_true);
  const volvaSet = new Set(corrections.volva_true);

  const jsonFiles = fs.readdirSync(SPECIES_DIR).filter(f => f.endsWith('.json')).sort();

  let totalFixes = 0;
  let filesFixed = 0;

  for (const file of jsonFiles) {
    const baseName = file.replace('.json', '');
    if (SKIP_FILES.has(baseName)) continue;

    const filePath = path.join(SPECIES_DIR, file);
    const species = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const id = species.id;
    // Use baseName (filename without .json) for lookup since corrections use filename format
    const key = baseName;

    let fixes = 0;

    // --- Edibility ---
    if (corrections.edibility[key] && species.edibility !== corrections.edibility[key]) {
      species.edibility = corrections.edibility[key];
      fixes++;
    }

    // --- Ring ---
    if (ringSet.has(key) && species.observable_traits?.stalk?.ring === false) {
      species.observable_traits.stalk.ring = true;
      fixes++;
    }

    // --- Volva ---
    if (volvaSet.has(key) && species.observable_traits?.stalk?.volva === false) {
      species.observable_traits.stalk.volva = true;
      fixes++;
    }

    // --- Hymenium type ---
    const correctHymenium = hymeniumMap.get(key);
    if (correctHymenium && species.observable_traits?.hymenium?.type !== correctHymenium) {
      species.observable_traits.hymenium.type = correctHymenium;
      fixes++;
    }

    // --- Gill attachment ---
    const correctAttachment = gillAttachmentMap.get(key);
    if (correctAttachment) {
      if (!species.observable_traits.hymenium) {
        species.observable_traits.hymenium = {};
      }
      if (species.observable_traits.hymenium.gill_attachment !== correctAttachment) {
        species.observable_traits.hymenium.gill_attachment = correctAttachment;
        fixes++;
      }
    }

    // --- Smell ---
    if (corrections.smell[key] && species.observable_traits?.smell !== corrections.smell[key]) {
      species.observable_traits.smell = corrections.smell[key];
      fixes++;
    }

    // --- Substrate ---
    if (corrections.substrate[key]) {
      const currentSub = JSON.stringify(species.observable_traits?.habitat?.substrate);
      const correctSub = JSON.stringify(corrections.substrate[key]);
      if (currentSub !== correctSub) {
        species.observable_traits.habitat.substrate = corrections.substrate[key];
        fixes++;
      }
    }

    // --- Safety warnings ---
    if (corrections.safety_warnings[key]) {
      species.safety_warnings = corrections.safety_warnings[key];
      fixes++;
    }

    if (fixes > 0) {
      fs.writeFileSync(filePath, JSON.stringify(species, null, 2) + '\n', 'utf-8');
      totalFixes += fixes;
      filesFixed++;
      console.log(`  [FIXED] ${file}: ${fixes} correction(s)`);

      // Lock corrected fields in manifest
      const manifestKey = id.replace(/-/g, '_');
      if (!manifest.species[manifestKey]) {
        manifest.species[manifestKey] = {
          locked_fields: [],
          last_auto_run: new Date().toISOString(),
          manual_review: false
        };
      }
      manifest.species[manifestKey].manual_review = true;
    }
  }

  // Write updated manifest
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');

  console.log(`\nDone: ${totalFixes} fixes applied across ${filesFixed} files.`);
}

main();
