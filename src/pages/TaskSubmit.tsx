import React, { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  FileText,
  AlertCircle,
  RotateCcw,
  Send,
  Settings,
  Thermometer,
  Layers,
  Target,
  Zap,
  CheckCircle2,
  Info
} from 'lucide-react';
import CrystalViewer from '../components/crystal/CrystalViewer';
import { useAppStore } from '../store';
import { CrystalStructure, CalculationParameters } from '../types';
import { cn } from '../lib/utils';

const generateId = (): string => Math.random().toString(36).substring(2, 15);

const mockStructures: Record<string, CrystalStructure> = {
  'Si': {
    id: generateId(),
    formula: 'Si',
    spaceGroup: 'Fd-3m',
    spaceGroupNumber: 227,
    lattice: { a: 5.431, b: 5.431, c: 5.431, alpha: 90, beta: 90, gamma: 90 },
    atoms: [
      { element: 'Si', position: [0.25, 0.25, 0.25], label: 'Si1' },
      { element: 'Si', position: [0.75, 0.75, 0.75], label: 'Si2' },
      { element: 'Si', position: [0.25, 0.75, 0.75], label: 'Si3' },
      { element: 'Si', position: [0.75, 0.25, 0.25], label: 'Si4' },
      { element: 'Si', position: [0.0, 0.0, 0.0], label: 'Si5' },
      { element: 'Si', position: [0.5, 0.5, 0.0], label: 'Si6' },
      { element: 'Si', position: [0.5, 0.0, 0.5], label: 'Si7' },
      { element: 'Si', position: [0.0, 0.5, 0.5], label: 'Si8' }
    ],
    needsSupercell: false
  },
  'GaN': {
    id: generateId(),
    formula: 'GaN',
    spaceGroup: 'P63mc',
    spaceGroupNumber: 186,
    lattice: { a: 3.189, b: 3.189, c: 5.185, alpha: 90, beta: 90, gamma: 120 },
    atoms: [
      { element: 'Ga', position: [0.333, 0.666, 0.0], label: 'Ga1' },
      { element: 'Ga', position: [0.666, 0.333, 0.5], label: 'Ga2' },
      { element: 'N', position: [0.333, 0.666, 0.375], label: 'N1' },
      { element: 'N', position: [0.666, 0.333, 0.875], label: 'N2' }
    ],
    needsSupercell: false
  }
};

export default function TaskSubmit() {
  const {
    currentStructure,
    currentParameters,
    setCurrentStructure,
    setCurrentParameters,
    createTask,
    submitTask
  } = useAppStore();

  const [taskName, setTaskName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [parseProgress, setParseProgress] = useState(0);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      parseFile(files[0]);
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      parseFile(files[0]);
    }
  }, []);

  const parseFile = async (file: File) => {
    setIsParsing(true);
    setParseProgress(0);
    setParseError(null);

    const fileName = file.name.toLowerCase();
    const isCif = fileName.endsWith('.cif');
    const isPoscar = fileName.endsWith('.poscar') || fileName === 'poscar' || fileName === 'contcar';

    if (!isCif && !isPoscar) {
      setParseError('不支持的文件格式，请上传 CIF 或 POSCAR 文件');
      setIsParsing(false);
      return;
    }

    const progressSteps = [10, 25, 45, 65, 85, 100];
    for (let i = 0; i < progressSteps.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 300));
      setParseProgress(progressSteps[i]);
    }

    const formula = isCif ? 'Si' : 'GaN';
    const structure = mockStructures[formula];

    if (structure) {
      setCurrentStructure(structure);
      setTaskName(`${formula} 晶格动力学计算`);
      if (structure.needsSupercell) {
        setCurrentParameters({ supercellSize: [2, 2, 2] });
      }
    } else {
      setParseError('文件解析失败，请检查文件内容');
    }

    setIsParsing(false);
  };

  const handleSubmit = async () => {
    if (!currentStructure) {
      setParseError('请先上传晶体结构文件');
      return;
    }

    if (!taskName.trim()) {
      setParseError('请输入任务名称');
      return;
    }

    setIsSubmitting(true);

    await new Promise(resolve => setTimeout(resolve, 1000));

    const newTask = createTask(taskName, currentStructure, currentParameters);
    submitTask(newTask.id);

    setIsSubmitting(false);
    handleReset();
  };

  const handleReset = () => {
    setTaskName('');
    setCurrentStructure(null);
    setCurrentParameters({
      displacementAmplitude: 0.01,
      amplitudeRange: [0.005, 0.03],
      maxAdjustments: 5,
      supercellStrategy: 'auto',
      supercellSize: [1, 1, 1],
      temperatureRange: [0, 1000],
      temperatureStep: 10,
      calculationPrecision: 'medium'
    });
    setParseError(null);
    setParseProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const precisionOptions = [
    { value: 'low', label: '低精度', desc: '快速计算，适用于初步筛选' },
    { value: 'medium', label: '中精度', desc: '平衡计算速度和精度' },
    { value: 'high', label: '高精度', desc: '精确计算，耗时较长' }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gradient font-display mb-2">
          提交计算任务
        </h1>
        <p className="text-muted-foreground">
          上传晶体结构文件，配置计算参数，提交晶格动力学计算任务
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-3 space-y-6"
        >
          <div className="chart-container p-6">
            <h3 className="text-lg font-semibold mb-4 font-display flex items-center gap-2">
              <Upload className="w-5 h-5 text-primary" />
              上传结构文件
            </h3>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300',
                isDragging
                  ? 'border-primary bg-primary/10 shadow-glow'
                  : currentStructure
                    ? 'border-success/50 bg-success/5'
                    : 'border-border hover:border-primary/50 hover:bg-primary/5'
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".cif,.poscar,POSCAR,CONTCAR"
                onChange={handleFileSelect}
                className="hidden"
              />

              <AnimatePresence mode="wait">
                {isParsing ? (
                  <motion.div
                    key="parsing"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-3"
                  >
                    <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full"
                      />
                    </div>
                    <p className="text-foreground font-medium">正在解析文件...</p>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-primary rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${parseProgress}%` }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">{parseProgress}%</p>
                  </motion.div>
                ) : currentStructure ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-2"
                  >
                    <div className="w-16 h-16 mx-auto rounded-full bg-success/10 flex items-center justify-center">
                      <CheckCircle2 className="w-8 h-8 text-success" />
                    </div>
                    <p className="text-foreground font-medium">{currentStructure.formula}</p>
                    <p className="text-sm text-muted-foreground">
                      {currentStructure.spaceGroup} (#{currentStructure.spaceGroupNumber})
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      点击或拖拽更换文件
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="upload"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-3"
                  >
                    <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                      <FileText className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <p className="text-foreground font-medium">拖拽文件到此处</p>
                    <p className="text-sm text-muted-foreground">
                      或点击选择 CIF / POSCAR 文件
                    </p>
                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                      <span className="px-2 py-1 bg-muted rounded">.cif</span>
                      <span className="px-2 py-1 bg-muted rounded">POSCAR</span>
                      <span className="px-2 py-1 bg-muted rounded">CONTCAR</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <AnimatePresence>
              {parseError && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 p-3 bg-danger/10 border border-danger/30 rounded-lg flex items-start gap-2 overflow-hidden"
                >
                  <AlertCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-danger text-sm font-medium">解析错误</p>
                    <p className="text-danger/80 text-sm">{parseError}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="lg:col-span-5 space-y-6"
        >
          <div className="chart-container p-6">
            <h3 className="text-lg font-semibold mb-6 font-display flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary" />
              计算参数配置
            </h3>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  任务名称
                </label>
                <input
                  type="text"
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  placeholder="输入任务名称"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                  <Target className="w-4 h-4 text-imaginary" />
                  位移振幅 (Å)
                </label>
                <div className="space-y-3">
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-muted-foreground w-16">范围</span>
                    <div className="flex-1 flex items-center gap-3">
                      <input
                        type="number"
                        step="0.001"
                        value={currentParameters.amplitudeRange[0]}
                        onChange={(e) => setCurrentParameters({
                          amplitudeRange: [parseFloat(e.target.value), currentParameters.amplitudeRange[1]]
                        })}
                        className="input-field w-24 text-center"
                      />
                      <span className="text-muted-foreground">至</span>
                      <input
                        type="number"
                        step="0.001"
                        value={currentParameters.amplitudeRange[1]}
                        onChange={(e) => setCurrentParameters({
                          amplitudeRange: [currentParameters.amplitudeRange[0], parseFloat(e.target.value)]
                        })}
                        className="input-field w-24 text-center"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-muted-foreground w-16">当前</span>
                    <div className="flex-1">
                      <input
                        type="range"
                        min={currentParameters.amplitudeRange[0]}
                        max={currentParameters.amplitudeRange[1]}
                        step="0.001"
                        value={currentParameters.displacementAmplitude}
                        onChange={(e) => setCurrentParameters({
                          displacementAmplitude: parseFloat(e.target.value)
                        })}
                        className="w-full accent-primary"
                      />
                      <div className="flex justify-between mt-1">
                        <span className="text-xs text-muted-foreground">{currentParameters.amplitudeRange[0]}</span>
                        <span className="text-sm font-mono text-primary font-medium">
                          {currentParameters.displacementAmplitude.toFixed(4)} Å
                        </span>
                        <span className="text-xs text-muted-foreground">{currentParameters.amplitudeRange[1]}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-imaginary" />
                  最大调整次数
                </label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={currentParameters.maxAdjustments}
                  onChange={(e) => setCurrentParameters({
                    maxAdjustments: parseInt(e.target.value)
                  })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-secondary" />
                  超胞策略
                </label>
                <div className="flex gap-3 mb-3">
                  <button
                    onClick={() => setCurrentParameters({ supercellStrategy: 'auto' })}
                    className={cn(
                      'flex-1 py-2 px-4 rounded-lg font-medium transition-all',
                      currentParameters.supercellStrategy === 'auto'
                        ? 'bg-primary text-white shadow-glow'
                        : 'bg-muted text-muted-foreground hover:bg-muted/70'
                    )}
                  >
                    自动
                  </button>
                  <button
                    onClick={() => setCurrentParameters({ supercellStrategy: 'manual' })}
                    className={cn(
                      'flex-1 py-2 px-4 rounded-lg font-medium transition-all',
                      currentParameters.supercellStrategy === 'manual'
                        ? 'bg-primary text-white shadow-glow'
                        : 'bg-muted text-muted-foreground hover:bg-muted/70'
                    )}
                  >
                    手动
                  </button>
                </div>

                {currentParameters.supercellStrategy === 'manual' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-center gap-2">
                      {(['a', 'b', 'c'] as const).map((axis, idx) => (
                        <React.Fragment key={axis}>
                          <div className="flex-1">
                            <label className="block text-xs text-muted-foreground mb-1">{axis} 轴</label>
                            <input
                              type="number"
                              min="1"
                              max="10"
                              value={currentParameters.supercellSize[idx]}
                              onChange={(e) => {
                                const newSize = [...currentParameters.supercellSize] as [number, number, number];
                                newSize[idx] = parseInt(e.target.value);
                                setCurrentParameters({ supercellSize: newSize });
                              }}
                              className="input-field text-center"
                            />
                          </div>
                          {idx < 2 && <span className="text-muted-foreground mt-5">×</span>}
                        </React.Fragment>
                      ))}
                    </div>
                  </motion.div>
                )}

                {currentParameters.supercellStrategy === 'auto' && currentStructure?.needsSupercell && (
                  <div className="p-3 bg-secondary/10 border border-secondary/30 rounded-lg flex items-start gap-2">
                    <Info className="w-5 h-5 text-secondary flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-secondary text-sm font-medium">超胞建议</p>
                      <p className="text-secondary/80 text-sm">
                        空间群 #{currentStructure.spaceGroupNumber} 较低，建议使用 2×2×2 超胞
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                  <Thermometer className="w-4 h-4 text-warning" />
                  温度范围 (K)
                </label>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min="0"
                      max="5000"
                      value={currentParameters.temperatureRange[0]}
                      onChange={(e) => setCurrentParameters({
                        temperatureRange: [parseFloat(e.target.value), currentParameters.temperatureRange[1]]
                      })}
                      className="input-field w-24 text-center"
                    />
                    <span className="text-muted-foreground">至</span>
                    <input
                      type="number"
                      min="0"
                      max="5000"
                      value={currentParameters.temperatureRange[1]}
                      onChange={(e) => setCurrentParameters({
                        temperatureRange: [currentParameters.temperatureRange[0], parseFloat(e.target.value)]
                      })}
                      className="input-field w-24 text-center"
                    />
                    <span className="text-sm text-muted-foreground ml-2">K</span>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">温度步进</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={currentParameters.temperatureStep}
                        onChange={(e) => setCurrentParameters({
                          temperatureStep: parseInt(e.target.value)
                        })}
                        className="input-field w-24"
                      />
                      <span className="text-sm text-muted-foreground">K</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        (共 {Math.ceil((currentParameters.temperatureRange[1] - currentParameters.temperatureRange[0]) / currentParameters.temperatureStep) + 1} 个温度点)
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-success" />
                  计算精度
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {precisionOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setCurrentParameters({
                        calculationPrecision: option.value as CalculationParameters['calculationPrecision']
                      })}
                      className={cn(
                        'p-3 rounded-lg border-2 transition-all text-left',
                        currentParameters.calculationPrecision === option.value
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:border-primary/50'
                      )}
                    >
                      <p className="font-medium text-foreground">{option.label}</p>
                      <p className="text-xs text-muted-foreground mt-1">{option.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={handleReset}
              className="btn-ghost flex-1 flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              重置参数
            </button>
            <button
              onClick={handleSubmit}
              disabled={!currentStructure || isSubmitting}
              className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                  />
                  提交中...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  提交任务
                </>
              )}
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="lg:col-span-4 space-y-6"
        >
          <div className="chart-container p-4 h-[600px] overflow-hidden">
            <h3 className="text-lg font-semibold mb-4 font-display flex items-center gap-2">
              <Layers className="w-5 h-5 text-primary" />
              结构预览
            </h3>

            {currentStructure ? (
              <div className="h-[500px] rounded-xl overflow-hidden">
                <CrystalViewer structure={currentStructure} />
              </div>
            ) : (
              <div className="h-[500px] flex flex-col items-center justify-center text-muted-foreground bg-muted/20 rounded-xl">
                <Layers className="w-16 h-16 mb-4 opacity-30" />
                <p className="text-lg">上传文件以预览结构</p>
                <p className="text-sm mt-2">支持 CIF 和 POSCAR 格式</p>
              </div>
            )}
          </div>

          {currentStructure && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="chart-container p-6"
            >
              <h3 className="text-lg font-semibold mb-4 font-display">晶格参数信息</h3>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {(['a', 'b', 'c'] as const).map((axis) => (
                  <div key={axis} className="bg-muted/30 rounded-lg p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">{axis}</p>
                    <p className="text-lg font-mono font-medium">
                      {currentStructure.lattice[axis].toFixed(3)}
                    </p>
                    <p className="text-xs text-muted-foreground">Å</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {(['alpha', 'beta', 'gamma'] as const).map((angle) => (
                  <div key={angle} className="bg-muted/30 rounded-lg p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">{angle}</p>
                    <p className="text-lg font-mono font-medium">
                      {currentStructure.lattice[angle].toFixed(1)}
                    </p>
                    <p className="text-xs text-muted-foreground">°</p>
                  </div>
                ))}
              </div>

              <div className="space-y-3 pt-4 border-t border-border">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">空间群</span>
                  <span className="font-medium">{currentStructure.spaceGroup}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">空间群编号</span>
                  <span className="font-medium font-mono">#{currentStructure.spaceGroupNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">原子数</span>
                  <span className="font-medium font-mono">{currentStructure.atoms.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">需要超胞</span>
                  <span className={cn(
                    'font-medium',
                    currentStructure.needsSupercell ? 'text-warning' : 'text-success'
                  )}>
                    {currentStructure.needsSupercell ? '是' : '否'}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
