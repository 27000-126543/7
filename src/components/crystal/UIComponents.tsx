import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { Stars } from '@react-three/drei';
import { CrystalStructure } from '../../types';
import { SelectedAtomInfo, BackgroundType } from './types';
import { BACKGROUND_TYPES, getElementColor, getAtomicRadius, getEmissiveIntensity } from './constants';

export const Background = ({ type }: { type: BackgroundType }) => {
  const isDeepSpace = type === BACKGROUND_TYPES.DEEP_SPACE;

  return (
    <>
      <color attach="background" args={[isDeepSpace ? '#0a0e1a' : '#000000']} />
      {isDeepSpace && (
        <>
          <fog attach="fog" args={['#0a0e1a', 20, 60]} />
          <Stars
            radius={100}
            depth={50}
            count={5000}
            factor={4}
            saturation={0}
            fade
            speed={0.5}
          />
        </>
      )}
    </>
  );
};

export const InfoPanel = ({ structure }: { structure: CrystalStructure }) => {
  const { lattice } = structure;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="absolute top-4 left-4 z-10 backdrop-blur-xl bg-white/10 rounded-xl border border-white/20 p-4 shadow-2xl min-w-[200px]"
    >
      <h3 className="text-white font-semibold text-sm mb-3 border-b border-white/20 pb-2">
        晶格参数
      </h3>
      <div className="space-y-1.5 text-xs">
        <div className="flex justify-between">
          <span className="text-white/60">a:</span>
          <span className="text-white">{lattice.a.toFixed(3)} Å</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/60">b:</span>
          <span className="text-white">{lattice.b.toFixed(3)} Å</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/60">c:</span>
          <span className="text-white">{lattice.c.toFixed(3)} Å</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/60">α:</span>
          <span className="text-white">{lattice.alpha.toFixed(1)}°</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/60">β:</span>
          <span className="text-white">{lattice.beta.toFixed(1)}°</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/60">γ:</span>
          <span className="text-white">{lattice.gamma.toFixed(1)}°</span>
        </div>
        <div className="pt-2 mt-2 border-t border-white/20">
          <div className="flex justify-between">
            <span className="text-white/60">原子数:</span>
            <span className="text-white">{structure.atoms.length}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export const FormulaBar = ({ structure }: { structure: CrystalStructure }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 backdrop-blur-xl bg-white/10 rounded-full border border-white/20 px-6 py-2 shadow-2xl"
    >
      <div className="flex items-center gap-4 text-sm">
        <span className="text-white font-mono font-bold">{structure.formula}</span>
        <span className="text-white/30">|</span>
        <span className="text-white/80">
          {structure.spaceGroup} ({structure.spaceGroupNumber})
        </span>
      </div>
    </motion.div>
  );
};

export const AtomInfoPopup = ({
  info,
  onClose,
}: {
  info: SelectedAtomInfo;
  onClose: () => void;
}) => {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 backdrop-blur-xl bg-white/10 rounded-xl border border-white/20 p-5 shadow-2xl min-w-[250px]"
      >
        <button
          onClick={onClose}
          className="absolute top-2 right-2 p-1 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
        >
          <X size={16} />
        </button>
        <h3 className="text-white font-bold text-lg mb-3 flex items-center gap-2">
          <span
            className="w-4 h-4 rounded-full"
            style={{ backgroundColor: getElementColor(info.atom.element) }}
          />
          {info.atom.element}
          {info.atom.label && (
            <span className="text-white/50 text-sm font-normal">({info.atom.label})</span>
          )}
        </h3>
        <div className="space-y-2 text-sm">
          <div>
            <span className="text-white/60">坐标: </span>
            <span className="text-white font-mono">
              ({info.position[0].toFixed(3)}, {info.position[1].toFixed(3)},{' '}
              {info.position[2].toFixed(3)})
            </span>
          </div>
          <div>
            <span className="text-white/60">原子半径: </span>
            <span className="text-white">{getAtomicRadius(info.atom.element).toFixed(2)} Å</span>
          </div>
          <div>
            <span className="text-white/60">发光强度: </span>
            <span className="text-white">{getEmissiveIntensity(info.atom.element).toFixed(2)}</span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export const PerformanceWarning = () => {
  return (
    <div className="absolute top-4 right-4 z-10 backdrop-blur-xl bg-yellow-500/20 rounded-lg border border-yellow-500/30 px-3 py-1.5">
      <span className="text-yellow-300 text-xs">
        原子数量较多，已启用点云渲染模式
      </span>
    </div>
  );
};
