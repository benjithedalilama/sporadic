import type { Question } from '../types/question';

export const questions: Question[] = [
  {
    id: 'substrate',
    prompt: 'Where is the mushroom growing?',
    help_text:
      'Look at what the mushroom is growing on or out of. Is it on the ground in soil, on a dead log, on a living tree, in leaf litter, on moss, on dung, or in grass?',
    input_type: 'multi_select',
    options: [
      { id: 'soil', label: 'Soil', value: 'soil' },
      { id: 'dead_wood', label: 'Dead Wood', value: 'dead_wood' },
      { id: 'living_wood', label: 'Living Wood', value: 'living_wood' },
      { id: 'leaf_litter', label: 'Leaf Litter', value: 'leaf_litter' },
      { id: 'moss', label: 'Moss', value: 'moss' },
      { id: 'dung', label: 'Dung', value: 'dung' },
      { id: 'grass', label: 'Grass', value: 'grass' },
    ],
    trait_path: 'habitat.substrate',
    required: true,
  },
  {
    id: 'cap_shape',
    prompt: 'What shape is the cap?',
    help_text:
      'Look at the cap from the side. Is it rounded (convex), flat, has a central bump (umbonate), funnel-shaped, bell-shaped, cone-shaped, or irregularly shaped?',
    input_type: 'single_select',
    options: [
      { id: 'convex', label: 'Convex (rounded)', value: 'convex' },
      { id: 'flat', label: 'Flat', value: 'flat' },
      { id: 'umbonate', label: 'Umbonate (central bump)', value: 'umbonate' },
      { id: 'funnel', label: 'Funnel-shaped', value: 'funnel' },
      { id: 'bell', label: 'Bell-shaped', value: 'bell' },
      { id: 'conical', label: 'Conical (cone-shaped)', value: 'conical' },
      { id: 'irregular', label: 'Irregular / Shelf-like', value: 'irregular' },
    ],
    trait_path: 'cap.shape',
    required: true,
  },
  {
    id: 'cap_size',
    prompt: 'How wide is the cap?',
    help_text:
      'Measure or estimate the diameter of the cap across its widest point in centimeters. A coin is about 2 cm for reference.',
    input_type: 'range_slider',
    range_min: 1,
    range_max: 30,
    range_unit: 'cm',
    trait_path: 'cap.size_range_cm',
    required: true,
  },
  {
    id: 'cap_color',
    prompt: 'What color is the cap?',
    help_text:
      'Select the color that most closely matches the cap surface. Look at the center of the cap for the truest color; edges may be lighter.',
    input_type: 'color_picker',
    color_swatches: [
      { hex: '#FFFFFF', label: 'White' },
      { hex: '#F5F0DC', label: 'Cream' },
      { hex: '#FFD700', label: 'Yellow' },
      { hex: '#DAA520', label: 'Golden' },
      { hex: '#FF8C00', label: 'Orange' },
      { hex: '#8B4513', label: 'Brown' },
      { hex: '#D2B48C', label: 'Tan' },
      { hex: '#808000', label: 'Olive' },
      { hex: '#556B2F', label: 'Green' },
      { hex: '#A9A9A9', label: 'Gray' },
      { hex: '#CD5C5C', label: 'Red' },
      { hex: '#7B3F8D', label: 'Purple' },
      { hex: '#2B2B2B', label: 'Black' },
    ],
    trait_path: 'cap.color_hex',
    required: true,
  },
  {
    id: 'hymenium_type',
    prompt: 'What is on the underside of the cap?',
    help_text:
      'Flip the mushroom over and look under the cap. Gills are thin blade-like structures. Pores look like tiny holes (sponge-like). Teeth are small hanging spines. Ridges are blunt, forked, vein-like folds. Smooth means a flat undersurface. This is one of the most important identification features.',
    input_type: 'single_select',
    options: [
      { id: 'gills', label: 'Gills (thin blades)', value: 'gills' },
      { id: 'pores', label: 'Pores (tiny holes)', value: 'pores' },
      { id: 'teeth', label: 'Teeth (hanging spines)', value: 'teeth' },
      { id: 'ridges', label: 'Ridges (blunt folds)', value: 'ridges' },
      { id: 'smooth', label: 'Smooth', value: 'smooth' },
    ],
    trait_path: 'hymenium.type',
    required: true,
  },
  {
    id: 'gill_attachment',
    prompt: 'How do the gills attach to the stalk?',
    help_text:
      'Look at where the gills meet the stalk. Free gills do not touch the stalk at all. Attached gills connect directly. Decurrent gills run down the stalk. Notched gills have a small scoop where they meet the stalk.',
    input_type: 'single_select',
    options: [
      { id: 'free', label: 'Free (not touching stalk)', value: 'free' },
      { id: 'attached', label: 'Attached', value: 'attached' },
      { id: 'decurrent', label: 'Decurrent (running down stalk)', value: 'decurrent' },
      { id: 'notched', label: 'Notched (small scoop)', value: 'notched' },
    ],
    trait_path: 'hymenium.gill_attachment',
    skip_conditions: [
      {
        question_id: 'hymenium_type',
        answer_value: 'gills',
        operator: 'not_equals',
      },
    ],
    required: true,
  },
  {
    id: 'gill_spacing',
    prompt: 'How closely spaced are the gills?',
    help_text:
      'Look at the gaps between the gills. Crowded gills are very tightly packed with little space between them. Close gills have moderate spacing. Distant gills have wide, easily visible gaps.',
    input_type: 'single_select',
    options: [
      { id: 'crowded', label: 'Crowded (tightly packed)', value: 'crowded' },
      { id: 'close', label: 'Close (moderate spacing)', value: 'close' },
      { id: 'distant', label: 'Distant (wide gaps)', value: 'distant' },
    ],
    trait_path: 'hymenium.gill_spacing',
    skip_conditions: [
      {
        question_id: 'hymenium_type',
        answer_value: 'gills',
        operator: 'not_equals',
      },
    ],
    required: true,
  },
  {
    id: 'gill_color',
    prompt: 'What color are the gills?',
    help_text:
      'Look at the color of the gill surfaces (not the edges). Gill color can change as the mushroom matures and spores develop.',
    input_type: 'color_picker',
    color_swatches: [
      { hex: '#FFFFFF', label: 'White' },
      { hex: '#F5F0DC', label: 'Cream' },
      { hex: '#FFD700', label: 'Yellow' },
      { hex: '#FFB347', label: 'Orange' },
      { hex: '#FFB6C1', label: 'Pink' },
      { hex: '#8B4513', label: 'Brown' },
      { hex: '#D2B48C', label: 'Tan' },
      { hex: '#A9A9A9', label: 'Gray' },
      { hex: '#2B2B2B', label: 'Black' },
    ],
    trait_path: 'hymenium.gill_color_hex',
    skip_conditions: [
      {
        question_id: 'hymenium_type',
        answer_value: 'gills',
        operator: 'not_equals',
      },
    ],
    required: false,
  },
  {
    id: 'stalk_present',
    prompt: 'Does the mushroom have a stalk (stem)?',
    help_text:
      'Some mushrooms grow directly from their substrate without a distinct stalk, like shelf fungi. Others have a clear stem holding the cap up.',
    input_type: 'boolean',
    trait_path: 'stalk.present',
    required: true,
  },
  {
    id: 'ring',
    prompt: 'Is there a ring (annulus) on the stalk?',
    help_text:
      'Look for a skirt-like ring of tissue around the stalk, usually in the upper half. It may be fragile and partially torn. The ring is a remnant of the partial veil that once covered the gills.',
    input_type: 'boolean',
    trait_path: 'stalk.ring',
    skip_conditions: [
      {
        question_id: 'stalk_present',
        answer_value: 'false',
        operator: 'equals',
      },
    ],
    safety_note:
      'A ring on the stalk is a key feature of the Amanita genus, which includes some of the deadliest mushrooms in the world. If a ring is present, exercise extreme caution with identification.',
    required: true,
  },
  {
    id: 'volva',
    prompt: 'Is there a volva (cup) at the base of the stalk?',
    help_text:
      'Gently brush away soil around the very base of the stalk. A volva is a cup-shaped or sac-like structure that wraps around the bottom of the stalk. It may be buried underground and easy to miss if you pull the mushroom without digging.',
    input_type: 'boolean',
    trait_path: 'stalk.volva',
    skip_conditions: [
      {
        question_id: 'stalk_present',
        answer_value: 'false',
        operator: 'equals',
      },
    ],
    safety_note:
      'A volva (cup at the base) is a critical identifying feature of deadly Amanita species. Check carefully by gently brushing away soil at the stalk base.',
    required: true,
  },
  {
    id: 'flesh_color',
    prompt: 'What color is the flesh inside?',
    help_text:
      'Cut or break the mushroom in half and look at the color of the inner flesh. Note the color immediately, before any changes occur.',
    input_type: 'color_picker',
    color_swatches: [
      { hex: '#FFFFFF', label: 'White' },
      { hex: '#F5F0DC', label: 'Cream' },
      { hex: '#FFD700', label: 'Yellow' },
      { hex: '#FFB347', label: 'Orange' },
      { hex: '#CD5C5C', label: 'Red' },
      { hex: '#8B4513', label: 'Brown' },
      { hex: '#A9A9A9', label: 'Gray' },
    ],
    trait_path: 'flesh.color_hex',
    required: true,
  },
  {
    id: 'flesh_color_change',
    prompt: 'Does the flesh change color when cut?',
    help_text:
      'After cutting or breaking the mushroom, watch the exposed flesh for 1-2 minutes. Some species rapidly change color when their flesh is exposed to air. Note if the flesh turns yellow, blue, red, brown, or black.',
    input_type: 'single_select',
    options: [
      { id: 'none', label: 'No change', value: 'none' },
      { id: 'yellow', label: 'Turns yellow', value: 'yellow' },
      { id: 'blue', label: 'Turns blue', value: 'blue' },
      { id: 'red', label: 'Turns red', value: 'red' },
      { id: 'brown', label: 'Turns brown', value: 'brown' },
      { id: 'black', label: 'Turns black', value: 'black' },
    ],
    trait_path: 'flesh.color_change',
    required: true,
  },
  {
    id: 'spore_print_color',
    prompt: 'What color is the spore print?',
    help_text:
      'To make a spore print, place the cap gill-side down on white paper and cover with a bowl for 4-12 hours. The spore deposit color is one of the most reliable identification features. Skip this if you have not taken a spore print.',
    input_type: 'color_picker',
    color_swatches: [
      { hex: '#FFFFFF', label: 'White' },
      { hex: '#F5F0DC', label: 'Cream' },
      { hex: '#FFD700', label: 'Yellow' },
      { hex: '#FFB6C1', label: 'Pink' },
      { hex: '#C97F5A', label: 'Rust/Brown' },
      { hex: '#8B4513', label: 'Dark Brown' },
      { hex: '#6B3FA0', label: 'Purple-Brown' },
      { hex: '#2B2B2B', label: 'Black' },
    ],
    trait_path: 'spore_print.color_hex',
    required: false,
  },
  {
    id: 'smell',
    prompt: 'What does the mushroom smell like?',
    help_text:
      'Break or cut the mushroom and smell the fresh flesh. Common mushroom odors include fruity (like apricots), mushroomy (the classic "mushroom" smell), anise (licorice-like), fishy, foul/unpleasant, mealy (like flour), or chemical.',
    input_type: 'single_select',
    options: [
      { id: 'fruity', label: 'Fruity / Apricot', value: 'fruity' },
      { id: 'mushroomy', label: 'Mushroomy', value: 'mushroomy' },
      { id: 'anise', label: 'Anise / Licorice', value: 'anise' },
      { id: 'fishy', label: 'Fishy', value: 'fishy' },
      { id: 'foul', label: 'Foul / Unpleasant', value: 'foul' },
      { id: 'mealy', label: 'Mealy / Flour-like', value: 'mealy' },
      { id: 'none', label: 'No distinct smell', value: 'none' },
      { id: 'chemical', label: 'Chemical', value: 'chemical' },
    ],
    trait_path: 'smell',
    required: true,
  },
  {
    id: 'bruising',
    prompt: 'Does the mushroom bruise when pressed?',
    help_text:
      'Press firmly on the cap surface or flesh with your finger. Some mushrooms change color at the point of pressure. This is an important identification feature for certain species.',
    input_type: 'boolean',
    trait_path: 'bruising.bruises',
    required: true,
  },
];
