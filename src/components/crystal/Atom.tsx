import { useRef, useMemo } from 'react';
import { Mesh } from 'three';
import { AtomProps } from './types';
import { DISPLAY_MODES, getElementColor, getEmissiveIntensity, getAtomicRadius } from './constants';
import AtomLabel from './AtomLabel';

const Atom = ({ atom, displayMode, showLabels, onClick, scale = 1 }: AtomProps) => {
  const meshRef = useRef<Mesh>(null);

  const { color, emissiveIntensity, radius } = useMemo(() => ({
    color: getElementColor(atom.element),
    emissiveIntensity: getEmissiveIntensity(atom.element),
    radius: getAtomicRadius(atom.element) * scale
  }), [atom.element, scale]);

  const materialProps = useMemo(() => {
    const baseProps = {
      color,
      emissive: color,
      emissiveIntensity,
      metalness: 0.3,
      roughness: 0.4,
    };

    switch (displayMode) {
      case DISPLAY_MODES.BALL_STICK:
        return { ...baseProps, wireframe: false };
      case DISPLAY_MODES.SPACE_FILLING:
        return { ...baseProps, wireframe: false };
      case DISPLAY_MODES.WIREFRAME:
        return { ...baseProps, wireframe: true, emissiveIntensity: 0 };
      default:
        return baseProps;
    }
  }, [color, emissiveIntensity, displayMode]);

  const adjustedRadius = useMemo(() => {
    switch (displayMode) {
      case DISPLAY_MODES.BALL_STICK:
        return radius * 0.4;
      case DISPLAY_MODES.SPACE_FILLING:
        return radius * 0.8;
      case DISPLAY_MODES.WIREFRAME:
        return radius * 0.5;
      default:
        return radius * 0.4;
    }
  }, [radius, displayMode]);

  const handleClick = (e: { stopPropagation: () => void; }) => {
    e.stopPropagation();
    onClick?.(atom);
  };

  return (
    <group position={atom.position}>
      <mesh
        ref={meshRef}
        onClick={handleClick}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[adjustedRadius, 32, 32]} />
        <meshStandardMaterial {...materialProps} />
      </mesh>
      <AtomLabel
        position={[0, adjustedRadius + 0.1, 0]}
        element={atom.element}
        visible={showLabels}
      />
    </group>
  );
};

export default Atom;
