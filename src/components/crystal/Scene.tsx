import { useEffect, useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { Atom as CrystalAtom, CrystalStructure } from '../../types';
import { DISPLAY_MODES, MAX_FRAMERATE, getElementColor, getAtomicRadius, DisplayMode } from './constants';
import Atom from './Atom';
import LatticeLines from './LatticeLines';

interface SceneProps {
  structure: CrystalStructure;
  displayMode: DisplayMode;
  showLattice: boolean;
  showLabels: boolean;
  showAxes: boolean;
  autoRotate: boolean;
  usePointCloud: boolean;
  onAtomClick: (atom: CrystalAtom) => void;
}

const Scene = ({
  structure,
  displayMode,
  showLattice,
  showLabels,
  showAxes,
  autoRotate,
  usePointCloud,
  onAtomClick,
}: SceneProps) => {
  const controlsRef = useRef<any>(null);
  const lastFrameTime = useRef(0);

  useFrame(() => {
    const now = performance.now();
    if (now - lastFrameTime.current < 1000 / MAX_FRAMERATE) return;
    lastFrameTime.current = now;

    if (controlsRef.current && autoRotate) {
      controlsRef.current.update();
    }
  });

  useEffect(() => {
    const handleReset = () => {
      if (controlsRef.current) {
        controlsRef.current.reset();
      }
    };
    window.addEventListener('reset-camera', handleReset);
    return () => window.removeEventListener('reset-camera', handleReset);
  }, []);

  const handleDoubleClick = () => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  const pointCloudData = useMemo(() => {
    if (!usePointCloud) return null;

    const positions = new Float32Array(structure.atoms.length * 3);
    const colors = new Float32Array(structure.atoms.length * 3);
    const sizes = new Float32Array(structure.atoms.length);

    structure.atoms.forEach((atom, i) => {
      positions[i * 3] = atom.position[0];
      positions[i * 3 + 1] = atom.position[1];
      positions[i * 3 + 2] = atom.position[2];

      const color = new THREE.Color(getElementColor(atom.element));
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;

      sizes[i] = getAtomicRadius(atom.element) * 0.3;
    });

    return { positions, colors, sizes };
  }, [structure.atoms, usePointCloud]);

  return (
    <>
      <PerspectiveCamera makeDefault position={[8, 8, 8]} fov={50} />
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.05}
        autoRotate={autoRotate}
        autoRotateSpeed={1.5}
        minDistance={2}
        maxDistance={50}
        onDoubleClick={handleDoubleClick}
      />

      <ambientLight intensity={0.4} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <pointLight position={[-10, -10, -5]} intensity={0.5} color="#4A90D9" />
      <pointLight position={[0, 10, -10]} intensity={0.3} color="#E8725B" />

      <LatticeLines lattice={structure.lattice} visible={showLattice} />

      {showAxes && <primitive object={new THREE.AxesHelper(3)} />}

      {usePointCloud && pointCloudData ? (
        <points>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={structure.atoms.length}
              array={pointCloudData.positions}
              itemSize={3}
            />
            <bufferAttribute
              attach="attributes-color"
              count={structure.atoms.length}
              array={pointCloudData.colors}
              itemSize={3}
            />
            <bufferAttribute
              attach="attributes-size"
              count={structure.atoms.length}
              array={pointCloudData.sizes}
              itemSize={1}
            />
          </bufferGeometry>
          <pointsMaterial
            size={0.3}
            vertexColors
            transparent
            opacity={0.9}
            sizeAttenuation
          />
        </points>
      ) : (
        structure.atoms.map((atom, index) => (
          <Atom
            key={`${atom.element}-${index}`}
            atom={atom}
            displayMode={displayMode}
            showLabels={showLabels}
            onClick={onAtomClick}
          />
        ))
      )}
    </>
  );
};

export default Scene;
