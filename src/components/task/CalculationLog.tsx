import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  Filter,
  Download,
  Trash2,
  Info,
  AlertTriangle,
  XCircle,
  Terminal
} from 'lucide-react';
import { CalculationLog as CalculationLogType } from '../../types';
import { cn } from '../../lib/utils';

interface CalculationLogProps {
  logs: CalculationLogType[];
  defaultExpanded?: boolean;
  onClear?: () => void;
  onExport?: () => void;
}

type LogLevelFilter = 'all' | 'info' | 'warn' | 'error';

const formatTimestamp = (date: Date): string => {
  return new Date(date).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
};

const getLevelConfig = (level: 'info' | 'warn' | 'error') => {
  switch (level) {
    case 'info':
      return {
        color: '#94A3B8',
        bgColor: 'rgba(148, 163, 184, 0.1)',
        borderColor: 'rgba(148, 163, 184, 0.3)',
        icon: Info,
        label: 'INFO'
      };
    case 'warn':
      return {
        color: '#F59E0B',
        bgColor: 'rgba(245, 158, 11, 0.1)',
        borderColor: 'rgba(245, 158, 11, 0.3)',
        icon: AlertTriangle,
        label: 'WARN'
      };
    case 'error':
      return {
        color: '#EF4444',
        bgColor: 'rgba(239, 68, 68, 0.1)',
        borderColor: 'rgba(239, 68, 68, 0.3)',
        icon: XCircle,
        label: 'ERROR'
      };
  }
};

export const CalculationLog: React.FC<CalculationLogProps> = ({
  logs,
  defaultExpanded = true,
  onClear,
  onExport
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [levelFilter, setLevelFilter] = useState<LogLevelFilter>('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const logContainerRef = useRef<HTMLDivElement>(null);

  const filteredLogs = logs.filter(log => {
    if (levelFilter === 'all') return true;
    return log.level === levelFilter;
  });

  useEffect(() => {
    if (expanded && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, expanded]);

  const handleExport = () => {
    if (onExport) {
      onExport();
      return;
    }
    const content = filteredLogs
      .map(log => `[${formatTimestamp(log.timestamp)}] [${log.level.toUpperCase()}] ${log.message}`)
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calculation-logs-${new Date().toISOString().split('T')[0]}.log`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    if (onClear) {
      onClear();
    }
  };

  const filterOptions: { value: LogLevelFilter; label: string; color: string }[] = [
    { value: 'all', label: '全部', color: '#94A3B8' },
    { value: 'info', label: '信息', color: '#94A3B8' },
    { value: 'warn', label: '警告', color: '#F59E0B' },
    { value: 'error', label: '错误', color: '#EF4444' }
  ];

  const logCounts = {
    all: logs.length,
    info: logs.filter(l => l.level === 'info').length,
    warn: logs.filter(l => l.level === 'warn').length,
    error: logs.filter(l => l.level === 'error').length
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="chart-container overflow-hidden"
    >
      <div
        className="flex items-center justify-between p-4 cursor-pointer select-none"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <Terminal className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold font-display">计算日志</h3>
          <span className="px-2 py-0.5 rounded-full text-xs bg-muted text-muted-foreground">
            {filteredLogs.length} 条
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setShowFilterMenu(!showFilterMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/70 transition-colors text-sm"
            >
              <Filter className="w-4 h-4" />
              <span>
                {filterOptions.find(o => o.value === levelFilter)?.label}
              </span>
            </button>

            <AnimatePresence>
              {showFilterMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute right-0 top-full mt-2 bg-card border border-border rounded-lg shadow-xl overflow-hidden z-20 min-w-32"
                >
                  {filterOptions.map(option => (
                    <button
                      key={option.value}
                      onClick={() => {
                        setLevelFilter(option.value);
                        setShowFilterMenu(false);
                      }}
                      className={cn(
                        'w-full px-4 py-2 text-left text-sm flex items-center justify-between hover:bg-muted/50 transition-colors',
                        levelFilter === option.value && 'bg-primary/10'
                      )}
                    >
                      <span style={{ color: option.color }}>{option.label}</span>
                      <span className="text-muted-foreground text-xs">
                        {logCounts[option.value]}
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              handleExport();
            }}
            className="p-2 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground"
            title="导出日志"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              handleClear();
            }}
            className="p-2 rounded-lg hover:bg-danger/10 transition-colors text-muted-foreground hover:text-danger"
            title="清空日志"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          {expanded ? (
            <ChevronUp className="w-5 h-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-5 h-5 text-muted-foreground" />
          )}
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="border-t border-border" />

            <div
              ref={logContainerRef}
              className="h-80 overflow-y-auto p-4 font-mono text-sm bg-background/50"
            >
              {filteredLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <Terminal className="w-12 h-12 mb-3 opacity-30" />
                  <p>暂无日志记录</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredLogs.map((log, index) => {
                    const config = getLevelConfig(log.level);
                    const Icon = config.icon;
                    return (
                      <motion.div
                        key={log.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2, delay: index * 0.01 }}
                        className="flex items-start gap-3 py-2 px-3 rounded-lg hover:bg-muted/30 transition-colors group"
                      >
                        <span className="text-muted-foreground/70 whitespace-nowrap font-mono text-xs mt-0.5">
                          {formatTimestamp(log.timestamp)}
                        </span>
                        <span
                          className="flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium whitespace-nowrap mt-0.5"
                          style={{
                            backgroundColor: config.bgColor,
                            color: config.color,
                            border: `1px solid ${config.borderColor}`
                          }}
                        >
                          <Icon className="w-3 h-3" />
                          {config.label}
                        </span>
                        <span
                          className="flex-1"
                          style={{ color: log.level === 'error' ? config.color : undefined }}
                        >
                          {log.message}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
