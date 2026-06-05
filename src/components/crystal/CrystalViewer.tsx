import { useEffect, useState, useMemo, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { Atom as CrystalAtom } from '../../types';
import { CrystalViewerProps, SelectedAtomInfo } from './types';
import {
  DISPLAY_MODES,
  BACKGROUND_TYPES,
  PERFORMANCE_THRESHOLD,
  DisplayMode,
  BackgroundType,
} from './constants';
import Scene from './Scene';
import Controls from './Controls';
import {
  Background,
  InfoPanel,
  FormulaBar,
  AtomInfoPopup,
  PerformanceWarning,
} from './UIComponents';

const CrystalViewer = ({ structure, className }: CrystalViewerProps) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>(DISPLAY_MODES.BALL_STICK);
  const [showLattice, setShowLattice] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [showAxes, setShowAxes] = useState(true);
  const [background, setBackground] = useState<BackgroundType>(BACKGROUND_TYPES.DEEP_SPACE);
  const [autoRotate, setAutoRotate] = useState(false);
  const [selectedAtom, setSelectedAtom] = useState<SelectedAtomInfo | null>(null);

  const usePointCloud = useMemo(
    () => structure.atoms.length > PERFORMANCE_THRESHOLD,
    [structure.atoms.length]
  );

  const handleAtomClick = useCallback((atom: CrystalAtom) => {
    setSelectedAtom({
      atom,
      position: [...atom.position] as [number, number, number],
    });
  }, []);

  const handleClosePopup = useCallback(() => {
    setSelectedAtom(null);
  }, []);

  useEffect(() => {
    const handleClick = () => setSelectedAtom(null);
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  return (
    <div className={`relative w-full h-full ${className || ''}`}>
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: false }}
        onClick={(e) => e.stopPropagation()}
      >
        <Background type={background} />
        <Scene
          structure={structure}
          displayMode={displayMode}
          showLattice={showLattice}
          showLabels={showLabels}
          showAxes={showAxes}
          autoRotate={autoRotate}
          usePointCloud={usePointCloud}
          onAtomClick={handleAtomClick}
        />
      </Canvas>

      <InfoPanel structure={structure} />
      <FormulaBar structure={structure} />

      <Controls
        displayMode={displayMode}
        onDisplayModeChange={setDisplayMode}
        showLattice={showLattice}
        onShowLatticeChange={setShowLattice}
        showLabels={showLabels}
        onShowLabelsChange={setShowLabels}
        showAxes={showAxes}
        onShowAxesChange={setShowAxes}
        background={background}
        onBackgroundChange={setBackground}
        autoRotate={autoRotate}
        onAutoRotateChange={setAutoRotate}
      />

      {selectedAtom && (
        <AtomInfoPopup info={selectedAtom} onClose={handleClosePopup} />
      )}

      {usePointCloud && <PerformanceWarning />}
    </div>
  );
};

export default CrystalViewer;
