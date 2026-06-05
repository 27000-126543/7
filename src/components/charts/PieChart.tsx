import React, { useMemo, useCallback, useState } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { TaskStatus, TASK_STATUS_LABELS, TASK_STATUS_COLORS } from '@/types';
import { ChartContainer } from './ChartContainer';
import { darkTechTheme, getGradientColor } from './chartConfig';

interface PieChartDataItem {
  name: string;
  value: number;
  status: TaskStatus;
}

interface PieChartProps {
  data?: PieChartDataItem[];
  loading?: boolean;
  error?: string | null;
  height?: number | string;
  className?: string;
  title?: string;
  subtitle?: string;
  onStatusClick?: (status: TaskStatus) => void;
}

const PieChart: React.FC<PieChartProps> = ({
  data,
  loading = false,
  error = null,
  height = 400,
  className,
  title = '任务状态分布',
  subtitle = 'Task Status Distribution',
  onStatusClick
}) => {
  const [selectedStatus, setSelectedStatus] = useState<Set<TaskStatus>>(new Set());

  const hasData = useMemo(() => {
    return data && data.length > 0 && data.some(d => d.value > 0);
  }, [data]);

  const total = useMemo(() => {
    if (!data) return 0;
    return data.reduce((sum, item) => sum + item.value, 0);
  }, [data]);

  const option: EChartsOption = useMemo(() => {
    if (!hasData || !data) return {};

    const visibleData = data.filter(d => 
      selectedStatus.size === 0 || selectedStatus.has(d.status)
    );

    if (visibleData.length === 0) return {};

    const seriesData = visibleData.map(item => ({
      value: item.value,
      name: item.name,
      status: item.status,
      itemStyle: {
        color: {
          type: 'radial',
          x: 0.5,
          y: 0.5,
          r: 0.5,
          colorStops: [
            { offset: 0, color: TASK_STATUS_COLORS[item.status] },
            { offset: 1, color: getGradientColor(TASK_STATUS_COLORS[item.status], 0.6) }
          ]
        }
      }
    }));

    return {
      ...darkTechTheme,
      tooltip: {
        ...darkTechTheme.tooltip,
        trigger: 'item',
        formatter: (params: unknown) => {
          const p = params as { name: string; value: number; color: string; percent: number; data: { status: TaskStatus } };
          if (!p || !p.data) return '';
          
          const html = `
            <div style="font-family: 'JetBrains Mono', monospace; padding: 4px;">
              <div style="color: #E2E8F0; font-weight: 600; margin-bottom: 8px; font-size: 13px;">
                ${p.name}
              </div>
              <div style="display: flex; align-items: center; gap: 8px; margin: 4px 0;">
                <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: ${p.color};"></span>
                <span style="color: #94A3B8;">数量:</span>
                <span style="color: #E2E8F0; font-weight: 500;">${p.value}</span>
              </div>
              <div style="display: flex; align-items: center; gap: 8px; margin: 4px 0;">
                <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: ${p.color}; opacity: 0.6;"></span>
                <span style="color: #94A3B8;">占比:</span>
                <span style="color: ${p.color}; font-weight: 500;">${p.percent}%</span>
              </div>
            </div>
          `;
          return html;
        }
      },
      legend: {
        show: true,
        orient: 'vertical',
        right: '5%',
        top: 'center',
        textStyle: {
          color: '#94A3B8',
          fontSize: 12,
          fontFamily: 'JetBrains Mono, monospace'
        },
        itemWidth: 14,
        itemHeight: 14,
        itemGap: 12,
        icon: 'circle',
        formatter: (name: string) => {
          const item = data.find(d => d.name === name);
          if (!item) return name;
          return `{name|${name}} {value|${item.value}}`;
        },
        rich: {
          name: {
            color: '#94A3B8',
            width: 100,
            fontSize: 12
          },
          value: {
            color: '#E2E8F0',
            fontWeight: 600,
            fontSize: 12,
            align: 'right',
            width: 40
          }
        },
        selected: data.reduce((acc, item) => {
          acc[item.name] = selectedStatus.size === 0 || selectedStatus.has(item.status);
          return acc;
        }, {} as Record<string, boolean>)
      },
      graphic: [
        {
          type: 'text',
          left: '28%',
          top: '42%',
          style: {
            text: '总计',
            textAlign: 'center',
            fill: '#64748B',
            fontSize: 13,
            fontFamily: 'JetBrains Mono, monospace'
          }
        },
        {
          type: 'text',
          left: '28%',
          top: '52%',
          style: {
            text: total.toString(),
            textAlign: 'center',
            fill: '#E2E8F0',
            fontSize: 28,
            fontWeight: 700,
            fontFamily: 'Victor Mono, monospace'
          }
        }
      ],
      series: [
        {
          name: '任务状态',
          type: 'pie',
          center: ['28%', '50%'],
          radius: ['55%', '75%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: '#0A1628',
            borderWidth: 2
          },
          label: {
            show: false,
            position: 'center'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 14,
              fontWeight: 600,
              color: '#E2E8F0',
              formatter: '{b}\n{c} ({d}%)'
            },
            itemStyle: {
              shadowBlur: 20,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            },
            scale: true,
            scaleSize: 8
          },
          labelLine: {
            show: false
          },
          data: seriesData,
          animationType: 'scale',
          animationEasing: 'elasticOut',
          animationDuration: 1500,
          animationDelay: (idx: number) => idx * 150
        }
      ]
    };
  }, [data, hasData, total, selectedStatus]);

  const handleLegendSelectChanged = useCallback((params: { selected: Record<string, boolean> }) => {
    if (!data) return;
    
    const newSelected = new Set<TaskStatus>();
    data.forEach(item => {
      if (params.selected[item.name]) {
        newSelected.add(item.status);
      }
    });
    
    const allSelected = data.every(item => params.selected[item.name]);
    setSelectedStatus(allSelected ? new Set() : newSelected);
  }, [data]);

  const handleClick = useCallback((params: unknown) => {
    const p = params as { data: { status: TaskStatus } };
    if (p?.data?.status && onStatusClick) {
      onStatusClick(p.data.status);
    }
  }, [onStatusClick]);

  const legendButtons = hasData && data ? (
    <div className="flex flex-wrap items-center gap-1">
      {data.map((item) => {
        const color = TASK_STATUS_COLORS[item.status];
        const isSelected = selectedStatus.size === 0 || selectedStatus.has(item.status);
        return (
          <button
            key={item.status}
            onClick={() => {
              setSelectedStatus(prev => {
                const next = new Set(prev);
                if (next.has(item.status)) {
                  next.delete(item.status);
                } else {
                  next.add(item.status);
                }
                const allSelected = data.every(d => next.has(d.status) || next.size === 0);
                return allSelected ? new Set() : next;
              });
            }}
            className={`px-2.5 py-1.5 text-xs rounded-md transition-all duration-200 flex items-center gap-1.5 ${
              isSelected
                ? 'border'
                : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
            }`}
            style={{
              backgroundColor: isSelected ? `${color}15` : 'transparent',
              borderColor: isSelected ? `${color}30` : 'transparent',
              color: isSelected ? color : undefined
            }}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: color }}
            />
            {TASK_STATUS_LABELS[item.status]}
          </button>
        );
      })}
    </div>
  ) : undefined;

  return (
    <ChartContainer
      title={title}
      subtitle={subtitle}
      loading={loading}
      error={error}
      hasData={hasData}
      className={className}
      action={legendButtons}
    >
      <ReactECharts
        option={option}
        style={{ height, width: '100%' }}
        notMerge
        lazyUpdate
        opts={{ renderer: 'canvas' }}
        onEvents={{
          legendselectchanged: handleLegendSelectChanged,
          click: handleClick
        }}
      />
    </ChartContainer>
  );
};

export default PieChart;
