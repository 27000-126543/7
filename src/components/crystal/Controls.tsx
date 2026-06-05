import { motion, AnimatePresence } from 'framer-motion';
import {
  Box,
  Grid3X3,
  Type,
  Axis3d,
  Palette,
  RotateCcw,
  Play,
  Pause,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useState } from 'react';
import { ControlsProps } from './types';
import { DISPLAY_MODES, DISPLAY_MODE_LABELS, BACKGROUND_TYPES } from './constants';

const Controls = ({
  displayMode,
  onDisplayModeChange,
  showLattice,
  onShowLatticeChange,
  showLabels,
  onShowLabelsChange,
  showAxes,
  onShowAxesChange,
  background,
  onBackgroundChange,
  autoRotate,
  onAutoRotateChange,
}: ControlsProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const displayModes = [
    { value: DISPLAY_MODES.BALL_STICK, icon: Box },
    { value: DISPLAY_MODES.SPACE_FILLING, icon: Grid3X3 },
    { value: DISPLAY_MODES.WIREFRAME, icon: Box },
  ];

  const toggleButtons = [
    {
      id: 'lattice',
      label: '晶格线',
      icon: Grid3X3,
      value: showLattice,
      onChange: onShowLatticeChange,
    },
    {
      id: 'labels',
      label: '原子标签',
      icon: Type,
      value: showLabels,
      onChange: onShowLabelsChange,
    },
    {
      id: 'axes',
      label: '坐标轴',
      icon: Axis3d,
      value: showAxes,
      onChange: onShowAxesChange,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="absolute bottom-20 right-4 z-10"
    >
      <div className="backdrop-blur-xl bg-white/10 rounded-xl border border-white/20 shadow-2xl overflow-hidden">
        <div className="p-3 flex gap-2 border-b border-white/10">
          {displayModes.map(({ value, icon: Icon }) => (
            <button
              key={value}
              onClick={() => onDisplayModeChange(value)}
              className={`p-2 rounded-lg transition-all duration-200 flex flex-col items-center gap-1 min-w-[60px] ${
                displayMode === value
                  ? 'bg-blue-500/80 text-white shadow-lg shadow-blue-500/30'
                  : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
              }`}
              title={DISPLAY_MODE_LABELS[value]}
            >
              <Icon size={18} />
              <span className="text-[10px]">{DISPLAY_MODE_LABELS[value]}</span>
            </button>
          ))}
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full p-2 flex items-center justify-center gap-1 text-white/60 hover:text-white/90 hover:bg-white/5 transition-colors"
        >
          <span className="text-xs">更多选项</span>
          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-3 pt-0 space-y-2">
                <div className="flex gap-2">
                  {toggleButtons.map(({ id, label, icon: Icon, value, onChange }) => (
                    <button
                      key={id}
                      onClick={() => onChange(!value)}
                      className={`flex-1 p-2 rounded-lg transition-all duration-200 flex flex-col items-center gap-1 ${
                        value
                          ? 'bg-blue-500/80 text-white shadow-lg shadow-blue-500/30'
                          : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
                      }`}
                      title={label}
                    >
                      <Icon size={16} />
                      <span className="text-[10px]">{label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => onAutoRotateChange(!autoRotate)}
                    className={`flex-1 p-2 rounded-lg transition-all duration-200 flex flex-col items-center gap-1 ${
                      autoRotate
                        ? 'bg-green-500/80 text-white shadow-lg shadow-green-500/30'
                        : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
                    }`}
                    title="自动旋转"
                  >
                    {autoRotate ? <Pause size={16} /> : <Play size={16} />}
                    <span className="text-[10px]">自动旋转</span>
                  </button>

                  <button
                    onClick={() =>
                      onBackgroundChange(
                        background === BACKGROUND_TYPES.DEEP_SPACE
                          ? BACKGROUND_TYPES.PURE_BLACK
                          : BACKGROUND_TYPES.DEEP_SPACE
                      )
                    }
                    className="flex-1 p-2 rounded-lg transition-all duration-200 flex flex-col items-center gap-1 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
                    title="背景切换"
                  >
                    <Palette size={16} />
                    <span className="text-[10px]">
                      {background === BACKGROUND_TYPES.DEEP_SPACE ? '深空' : '纯黑'}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      const event = new CustomEvent('reset-camera');
                      window.dispatchEvent(event);
                    }}
                    className="flex-1 p-2 rounded-lg transition-all duration-200 flex flex-col items-center gap-1 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
                    title="重置视角"
                  >
                    <RotateCcw size={16} />
                    <span className="text-[10px]">重置</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default Controls;
