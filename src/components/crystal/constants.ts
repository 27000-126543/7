import { ELEMENT_COLORS } from '../../types';

export const DISPLAY_MODES = {
  BALL_STICK: 'ball_stick',
  SPACE_FILLING: 'space_filling',
  WIREFRAME: 'wireframe'
} as const;

export type DisplayMode = typeof DISPLAY_MODES[keyof typeof DISPLAY_MODES];

export const BACKGROUND_TYPES = {
  DEEP_SPACE: 'deep_space',
  PURE_BLACK: 'pure_black'
} as const;

export type BackgroundType = typeof BACKGROUND_TYPES[keyof typeof BACKGROUND_TYPES];

export const ELEMENT_EMISSIVE_INTENSITY: Record<string, number> = {
  'Si': 0.3,
  'C': 0.2,
  'N': 0.4,
  'O': 0.5,
  'Ga': 0.25,
  'Al': 0.2,
  'B': 0.3,
  'P': 0.35,
  'As': 0.3,
  'In': 0.25,
  'Cd': 0.3,
  'Te': 0.35,
  'Zn': 0.25,
  'S': 0.45,
  'Se': 0.4,
  'Li': 0.35,
  'Na': 0.4,
  'K': 0.45,
  'Mg': 0.3,
  'Ca': 0.35,
  'Fe': 0.25,
  'Cu': 0.3,
  'Ag': 0.35,
  'Au': 0.4,
  'Pt': 0.3,
  'Pd': 0.35,
  'Ti': 0.25,
  'default': 0.2
};

export const ATOMIC_RADII: Record<string, number> = {
  'Si': 1.11,
  'C': 0.77,
  'N': 0.75,
  'O': 0.73,
  'Ga': 1.26,
  'Al': 1.18,
  'B': 0.85,
  'P': 1.06,
  'As': 1.20,
  'In': 1.44,
  'Cd': 1.41,
  'Te': 1.35,
  'Zn': 1.31,
  'S': 1.02,
  'Se': 1.16,
  'Li': 1.52,
  'Na': 1.86,
  'K': 2.27,
  'Mg': 1.60,
  'Ca': 1.97,
  'Fe': 1.17,
  'Cu': 1.17,
  'Ag': 1.34,
  'Au': 1.34,
  'Pt': 1.38,
  'Pd': 1.37,
  'Ti': 1.32,
  'default': 1.0
};

export const getElementColor = (element: string): string => {
  return ELEMENT_COLORS[element] || ELEMENT_COLORS.default;
};

export const getEmissiveIntensity = (element: string): number => {
  return ELEMENT_EMISSIVE_INTENSITY[element] || ELEMENT_EMISSIVE_INTENSITY.default;
};

export const getAtomicRadius = (element: string): number => {
  return ATOMIC_RADII[element] || ATOMIC_RADII.default;
};

export const PERFORMANCE_THRESHOLD = 100;
export const MAX_FRAMERATE = 60;

export const DISPLAY_MODE_LABELS: Record<DisplayMode, string> = {
  [DISPLAY_MODES.BALL_STICK]: '球棍模型',
  [DISPLAY_MODES.SPACE_FILLING]: '空间填充',
  [DISPLAY_MODES.WIREFRAME]: '线框模型'
};
