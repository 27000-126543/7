import { useMemo } from 'react';
import { Text } from '@react-three/drei';
import { AtomLabelProps } from './types';
import { getElementColor } from './constants';

const AtomLabel = ({ position, element, visible }: AtomLabelProps) => {
  const color = useMemo(() => getElementColor(element), [element]);

  if (!visible) return null;

  return (
    <Text
      position={position}
      fontSize={0.3}
      color={color}
      anchorX="center"
      anchorY="middle"
      renderOrder={100}
      outlineWidth={0.02}
      outlineColor="#000000"
    >
      {element}
    </Text>
  );
};

export default AtomLabel;
