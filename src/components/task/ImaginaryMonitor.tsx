import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, RotateCcw, Activity, Clock, Zap } from 'lucide-react';
import { AmplitudeAdjustment } from '../../types';
import { cn } from '../../lib/utils';

interface ImaginaryMonitorProps {
  hasImaginary: boolean;
  minImaginaryFrequency?: number;
  adjustmentHistory: AmplitudeAdjustment[];
  maxAdjustments: number;
  currentAmplitude: number;
  onRetry?: () => void;
  isAdjusting?: boolean;
}

const formatDateTime = (date: Date): string => {
  return new Date(date).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const ImaginaryMonitor: React.FC<ImaginaryMonitorProps> = ({
  hasImaginary,
  minImaginaryFrequency,
  adjustmentHistory,
  maxAdjustments,
  currentAmplitude,
  onRetry,
  isAdjusting = false
}) => {
  const currentAttempt = adjustmentHistory.length;
  const attemptsLeft = maxAdjustments - currentAttempt;
  const latestAdjustment = adjustmentHistory[adjustmentHistory.length - 1];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={cn(
        'chart-container p-6 relative overflow-hidden',
        hasImaginary && 'border-imaginary/50'
      )}
      style={hasImaginary ? {
        boxShadow: '0 0 30px rgba(139, 92, 246, 0.2), inset 0 0 30px rgba(139, 92, 246, 0.05)'
      } : {}}
    >
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-imaginary via-imaginary-glow to-imaginary" />

      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold font-display flex items-center gap-2">
            <Activity className="w-5 h-5 text-imaginary" />
            虚频监控
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            实时监测声子谱中的虚频模式
          </p>
        </div>

        {hasImaginary && (
          <motion.div
            animate={{
              opacity: [1, 0.5, 1],
              scale: [1, 1.05, 1]
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-danger/10 border border-danger/30"
          >
            <AlertTriangle className="w-5 h-5 text-danger" />
            <div>
              <span className="text-danger font-bold font-numeric text-xl">
                {minImaginaryFrequency?.toFixed(2) || '--'}
              </span>
              <span className="text-danger text-sm ml-1">THz</span>
            </div>
          </motion.div>
        )}

        {!hasImaginary && adjustmentHistory.length > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-success/10 border border-success/30">
            <Zap className="w-5 h-5 text-success" />
            <span className="text-success font-medium">虚频已消除</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-muted/30 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold font-numeric text-imaginary">
            {currentAmplitude.toFixed(4)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">当前振幅 (Å)</p>
        </div>
        <div className="bg-muted/30 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold font-numeric">
            <span className={attemptsLeft <= 1 ? 'text-danger' : 'text-foreground'}>
              {currentAttempt}
            </span>
            <span className="text-muted-foreground text-lg">/{maxAdjustments}</span>
          </p>
          <p className="text-xs text-muted-foreground mt-1">调整次数</p>
        </div>
        <div className="bg-muted/30 rounded-xl p-4 text-center">
          <p className={cn(
            'text-2xl font-bold font-numeric',
            attemptsLeft <= 1 ? 'text-danger' : attemptsLeft <= 2 ? 'text-warning' : 'text-success'
          )}>
            {attemptsLeft}
          </p>
          <p className="text-xs text-muted-foreground mt-1">剩余次数</p>
        </div>
      </div>

      {adjustmentHistory.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-imaginary" />
            振幅调整历史
          </h4>

          <div className="relative">
            <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-imaginary/30" />

            <div className="space-y-4">
              {adjustmentHistory.map((adjustment, index) => (
                <motion.div
                  key={adjustment.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="relative flex items-start gap-4 pl-10"
                >
                  <div className="absolute left-2 top-1 w-5 h-5 rounded-full bg-imaginary flex items-center justify-center">
                    <span className="text-white text-xs font-bold">{adjustment.attemptNumber}</span>
                  </div>

                  <div className="flex-1 bg-muted/20 rounded-lg p-3 border border-imaginary/20">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className="text-sm">
                          <span className="text-imaginary font-mono font-medium">
                            {adjustment.amplitude.toFixed(4)} Å
                          </span>
                        </span>
                        {adjustment.minImaginaryFrequency !== undefined && (
                          <span className={cn(
                            'text-sm font-mono',
                            adjustment.minImaginaryFrequency < 0 ? 'text-danger' : 'text-success'
                          )}>
                            最小虚频: {adjustment.minImaginaryFrequency.toFixed(2)} THz
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {formatDateTime(adjustment.createdAt)}
                      </div>
                    </div>

                    {index > 0 && (
                      <div className="text-xs text-muted-foreground">
                        振幅调整: +{((adjustment.amplitude / adjustmentHistory[index - 1].amplitude - 1) * 100).toFixed(1)}%
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )}

      {hasImaginary && attemptsLeft > 0 && onRetry && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          animate={isAdjusting ? {
            boxShadow: [
              '0 0 0 0 rgba(139, 92, 246, 0)',
              '0 0 0 10px rgba(139, 92, 246, 0.2)',
              '0 0 0 0 rgba(139, 92, 246, 0)'
            ]
          } : {}}
          transition={isAdjusting ? {
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut'
          } : {}}
          onClick={onRetry}
          disabled={isAdjusting}
          className={cn(
            'w-full py-3 px-6 rounded-xl font-medium flex items-center justify-center gap-2 transition-all',
            isAdjusting
              ? 'bg-imaginary/30 text-imaginary cursor-not-allowed'
              : 'bg-imaginary hover:bg-imaginary/90 text-white hover:shadow-lg hover:imaginary-glow'
          )}
        >
          {isAdjusting ? (
            <>
              <RotateCcw className="w-5 h-5 animate-spin" />
              正在调整振幅...
            </>
          ) : (
            <>
              <RotateCcw className="w-5 h-5" />
              手动调整并重试 (剩余 {attemptsLeft} 次)
            </>
          )}
        </motion.button>
      )}

      {hasImaginary && attemptsLeft === 0 && (
        <div className="p-4 bg-danger/10 border border-danger/30 rounded-xl text-center">
          <AlertTriangle className="w-6 h-6 text-danger mx-auto mb-2" />
          <p className="text-danger font-medium">已达最大调整次数</p>
          <p className="text-sm text-muted-foreground mt-1">
            虚频仍未消除，请检查晶体结构或调整参数范围
          </p>
        </div>
      )}

      {!hasImaginary && adjustmentHistory.length === 0 && (
        <div className="p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-success/10 flex items-center justify-center">
            <Zap className="w-8 h-8 text-success" />
          </div>
          <p className="text-foreground font-medium">无虚频检测</p>
          <p className="text-sm text-muted-foreground mt-1">
            晶体结构稳定，声子谱计算正常
          </p>
        </div>
      )}
    </motion.div>
  );
};
