import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

interface ResourceGaugeProps {
  value: number;
  maxValue?: number;
  title: string;
  unit?: string;
  warningThreshold?: number;
  dangerThreshold?: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const ResourceGauge: React.FC<ResourceGaugeProps> = ({
  value,
  maxValue = 100,
  title,
  unit = '%',
  warningThreshold = 70,
  dangerThreshold = 90,
  size = 'md',
  showLabel = true
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const percentage = Math.min((value / maxValue) * 100, 100);

  useEffect(() => {
    const duration = 1500;
    const steps = 60;
    const increment = value / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setDisplayValue(value);
        clearInterval(timer);
      } else {
        setDisplayValue(current);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value]);

  const getColor = (val: number): string => {
    if (val >= dangerThreshold) return '#EF4444';
    if (val >= warningThreshold) return '#F59E0B';
    return '#10B981';
  };

  const getGradientColors = (val: number): { start: string; end: string } => {
    if (val >= dangerThreshold) {
      return { start: '#F59E0B', end: '#EF4444' };
    }
    if (val >= warningThreshold) {
      return { start: '#10B981', end: '#F59E0B' };
    }
    return { start: '#06B6D4', end: '#10B981' };
  };

  const sizeConfig = {
    sm: { container: 'w-24 h-24', strokeWidth: 6, radius: 36, fontSize: 'text-lg', labelSize: 'text-xs' },
    md: { container: 'w-36 h-36', strokeWidth: 8, radius: 52, fontSize: 'text-2xl', labelSize: 'text-sm' },
    lg: { container: 'w-48 h-48', strokeWidth: 10, radius: 70, fontSize: 'text-3xl', labelSize: 'text-base' }
  };

  const config = sizeConfig[size];
  const color = getColor(percentage);
  const gradient = getGradientColors(percentage);
  const circumference = 2 * Math.PI * config.radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  const center = config.radius + config.strokeWidth;
  const viewBox = `0 0 ${center * 2} ${center * 2}`;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className={cn('relative flex flex-col items-center justify-center', config.container)}
    >
      <svg viewBox={viewBox} className="w-full h-full transform -rotate-90">
        <defs>
          <linearGradient id={`gradient-${title}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={gradient.start} />
            <stop offset="100%" stopColor={gradient.end} />
          </linearGradient>
          <filter id={`glow-${title}`}>
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        
        <circle
          cx={center}
          cy={center}
          r={config.radius}
          fill="none"
          stroke="rgba(30, 41, 59, 0.8)"
          strokeWidth={config.strokeWidth}
        />
        
        <motion.circle
          cx={center}
          cy={center}
          r={config.radius}
          fill="none"
          stroke={`url(#gradient-${title})`}
          strokeWidth={config.strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          filter={`url(#glow-${title})`}
          style={{
            boxShadow: `0 0 20px ${color}40`
          }}
        />
      </svg>
      
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          key={displayValue}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn('font-bold font-mono tabular-nums', config.fontSize)}
          style={{ color }}
        >
          {displayValue.toFixed(1)}{unit}
        </motion.span>
        {showLabel && (
          <span className={cn('text-muted-foreground mt-1', config.labelSize)}>
            {title}
          </span>
        )}
      </div>
    </motion.div>
  );
};
