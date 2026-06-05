import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '../../lib/utils';

interface StatCardProps {
  title: string;
  value: number | string;
  unit?: string;
  icon: React.ReactNode;
  trend?: number;
  color: string;
  delay?: number;
  isPercentage?: boolean;
}

const AnimatedNumber: React.FC<{ value: number; isPercentage?: boolean }> = ({ value, isPercentage }) => {
  const [displayValue, setDisplayValue] = useState(0);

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

  return (
    <span className="animate-number">
      {isPercentage ? displayValue.toFixed(1) : Math.round(displayValue)}
      {isPercentage && '%'}
    </span>
  );
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  unit,
  icon,
  trend,
  color,
  delay = 0,
  isPercentage = false
}) => {
  const numericValue = typeof value === 'number' ? value : parseFloat(value);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="chart-container group hover:shadow-card-hover transition-all duration-300 cursor-pointer"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-muted-foreground text-sm mb-2">{title}</p>
          <div className="flex items-baseline gap-2">
            <span 
              className="text-3xl font-bold font-display"
              style={{ color }}
            >
              {typeof value === 'number' ? (
                <AnimatedNumber value={numericValue} isPercentage={isPercentage} />
              ) : (
                value
              )}
            </span>
            {unit && <span className="text-muted-foreground text-sm">{unit}</span>}
          </div>
          {trend !== undefined && (
            <div className="flex items-center gap-1 mt-2">
              {trend > 0 ? (
                <TrendingUp className="w-4 h-4 text-success" />
              ) : trend < 0 ? (
                <TrendingDown className="w-4 h-4 text-danger" />
              ) : (
                <Minus className="w-4 h-4 text-muted-foreground" />
              )}
              <span className={cn(
                'text-sm',
                trend > 0 ? 'text-success' : trend < 0 ? 'text-danger' : 'text-muted-foreground'
              )}>
                {Math.abs(trend)}% 较昨日
              </span>
            </div>
          )}
        </div>
        <div 
          className="p-3 rounded-xl transition-transform duration-300 group-hover:scale-110"
          style={{ backgroundColor: `${color}15`, color }}
        >
          {icon}
        </div>
      </div>
      <div 
        className="mt-4 h-1 rounded-full overflow-hidden"
        style={{ backgroundColor: `${color}20` }}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: isPercentage ? `${numericValue}%` : '70%' }}
          transition={{ duration: 1.5, delay: delay + 0.3, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>
    </motion.div>
  );
};
