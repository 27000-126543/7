import { CrystalStructure, Atom as CrystalAtom } from '../../types';
import { DisplayMode, BackgroundType } from './constants';

export type { DisplayMode, BackgroundType };

export interface AtomProps {
  atom: CrystalAtom;
  displayMode: DisplayMode;
  showLabels: boolean;
  onClick?: (atom: CrystalAtom) => void;
  scale?: number;
}

export interface LatticeLinesProps {
  lattice: CrystalStructure['lattice'];
  visible: boolean;
}

export interface AtomLabelProps {
  position: [number, number, number];
  element: string;
  visible: boolean;
}

export interface ControlsProps {
  displayMode: DisplayMode;
  onDisplayModeChange: (mode: DisplayMode) => void;
  showLattice: boolean;
  onShowLatticeChange: (show: boolean) => void;
  showLabels: boolean;
  onShowLabelsChange: (show: boolean) => void;
  showAxes: boolean;
  onShowAxesChange: (show: boolean) => void;
  background: BackgroundType;
  onBackgroundChange: (bg: BackgroundType) => void;
  autoRotate: boolean;
  onAutoRotateChange: (auto: boolean) => void;
}

export interface CrystalViewerProps {
  structure: CrystalStructure;
  className?: string;
}

export interface SelectedAtomInfo {
  atom: CrystalAtom;
  position: [number, number, number];
}

export interface ViewerState {
  displayMode: DisplayMode;
  showLattice: boolean;
  showLabels: boolean;
  showAxes: boolean;
  background: BackgroundType;
  autoRotate: boolean;
  selectedAtom: SelectedAtomInfo | null;
  usePointCloud: boolean;
}
