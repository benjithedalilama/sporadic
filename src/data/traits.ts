import type {
  HymeniumType,
  CapShape,
  Substrate,
  SmellType,
  GillAttachment,
  GillSpacing,
  FleshColorChange,
} from '../types/species';

export const SUBSTRATE_LABELS: Record<Substrate, string> = {
  soil: 'Soil',
  dead_wood: 'Dead Wood',
  living_wood: 'Living Wood',
  leaf_litter: 'Leaf Litter',
  moss: 'Moss',
  dung: 'Dung',
  grass: 'Grass',
};

export const CAP_SHAPE_LABELS: Record<CapShape, string> = {
  convex: 'Convex',
  flat: 'Flat',
  umbonate: 'Umbonate',
  funnel: 'Funnel',
  bell: 'Bell',
  conical: 'Conical',
  irregular: 'Irregular',
};

export const HYMENIUM_TYPE_LABELS: Record<HymeniumType, string> = {
  gills: 'Gills',
  pores: 'Pores',
  teeth: 'Teeth',
  ridges: 'Ridges',
  smooth: 'Smooth',
};

export const GILL_ATTACHMENT_LABELS: Record<GillAttachment, string> = {
  free: 'Free',
  attached: 'Attached',
  decurrent: 'Decurrent',
  notched: 'Notched',
};

export const GILL_SPACING_LABELS: Record<GillSpacing, string> = {
  crowded: 'Crowded',
  close: 'Close',
  distant: 'Distant',
};

export const SMELL_TYPE_LABELS: Record<SmellType, string> = {
  fruity: 'Fruity',
  mushroomy: 'Mushroomy',
  anise: 'Anise',
  fishy: 'Fishy',
  foul: 'Foul',
  mealy: 'Mealy',
  none: 'None',
  chemical: 'Chemical',
};

export const FLESH_COLOR_CHANGE_LABELS: Record<FleshColorChange, string> = {
  none: 'None',
  yellow: 'Yellow',
  blue: 'Blue',
  red: 'Red',
  brown: 'Brown',
  black: 'Black',
};
