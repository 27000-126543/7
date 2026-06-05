import { useMemo } from 'react';
import { Vector3, LineBasicMaterial, BufferGeometry } from 'three';
import { LatticeLinesProps } from './types';

const LatticeLines = ({ lattice, visible }: LatticeLinesProps) => {
  const { lines } = useMemo(() => {
    const { a, b, c, alpha, beta, gamma } = lattice;
    const alphaRad = (alpha * Math.PI) / 180;
    const betaRad = (beta * Math.PI) / 180;
    const gammaRad = (gamma * Math.PI) / 180;

    const cosGamma = Math.cos(gammaRad);
    const sinGamma = Math.sin(gammaRad);
    const cosAlpha = Math.cos(alphaRad);
    const cosBeta = Math.cos(betaRad);

    const ax = a;
    const ay = 0;
    const az = 0;

    const bx = b * cosGamma;
    const by = b * sinGamma;
    const bz = 0;

    const cx = c * cosBeta;
    const cy = (c * (cosAlpha - cosBeta * cosGamma)) / sinGamma;
    const cz = Math.sqrt(c * c - cx * cx - cy * cy);

    const vecA = new Vector3(ax, ay, az);
    const vecB = new Vector3(bx, by, bz);
    const vecC = new Vector3(cx, cy, cz);

    const origin = new Vector3(0, 0, 0);
    const vertices: Vector3[] = [
      origin,
      vecA,
      vecB,
      vecA.clone().add(vecB),
      vecC,
      vecA.clone().add(vecC),
      vecB.clone().add(vecC),
      vecA.clone().add(vecB).add(vecC),
    ];

    const edges: [number, number][] = [
      [0, 1], [1, 3], [3, 2], [2, 0],
      [4, 5], [5, 7], [7, 6], [6, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];

    const linePoints: Vector3[] = [];
    edges.forEach(([start, end]) => {
      linePoints.push(vertices[start].clone());
      linePoints.push(vertices[end].clone());
    });

    const geometry = new BufferGeometry().setFromPoints(linePoints);
    const material = new LineBasicMaterial({
      color: '#4A90D9',
      transparent: true,
      opacity: 0.6,
    });

    return { lines: { geometry, material } };
  }, [lattice]);

  if (!visible) return null;

  return (
    <lineSegments geometry={lines.geometry} material={lines.material} />
  );
};

export default LatticeLines;
