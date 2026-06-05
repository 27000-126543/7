import React, { useMemo, useState, useCallback } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { GroupPerformance } from '@/types';
import { ChartContainer } from './ChartContainer';
import { darkTechTheme, seriesColors, getGradientColor } from './chartConfig';

interface RadarChartProps {
  data?: GroupPerformance[];
  loading?: boolean;
  error?: string | null;
  height?: number | string;
  className?: string;
  title?: string;
  subtitle?: string;
}

interface RadarIndicator {
  name: string;
  max: number;
  reverse?: boolean;
  unit?: string;
}

const RadarChart: React.FC<RadarChartProps> = ({
  data,
  loading = false,
  error = null,
  height = 400,
  className,
  title = '课题组性能雷达图',
  subtitle = 'Group Performance Radar'
}) => {
  const [visibleGroups, setVisibleGroups] = useState<Set<string>>(new Set());

  const hasData = useMemo(() => {
    return data && data.length > 0;
  }, [data]);

  const indicators: RadarIndicator[] = useMemo(() => [
    { name: '完成率', max: 100, unit: '%' },
    { name: '成功率', max: 100, unit: '%' },
    { name: '虚频率', max: 40, reverse: true, unit: '%' },
    { name: '耗时', max: 200, reverse: true, unit: 'min' },
    { name: '任务量', max: 80, unit: '个' }
  ], []);

  const normalizeValue = useCallback((value: number, indicator: RadarIndicator): number => {
    if (indicator.reverse) {
      return indicator.max - (value / indicator.max) * indicator.max;
    }
    return value;
  }, []);

  const getGroupColor = useCallback((index: number) => {
    return seriesColors[index % seriesColors.length];
  }, []);

  const option: EChartsOption = useMemo(() => {
    if (!hasData || !data) return {};

    if (visibleGroups.size === 0) {
      setVisibleGroups(new Set(data.map(d => d.groupId)));
    }

    const visibleData = data.filter(d => visibleGroups.has(d.groupId));

    const series = visibleData.map((group, idx) => {
      const color = getGroupColor(idx);
      const values = [
        group.completionRate,
        group.successRate,
        normalizeValue(group.avgImaginaryRate, indicators[2]),
        normalizeValue(group.avgDuration, indicators[3]),
        group.totalTasks
      ];

      return {
        name: group.groupName,
        type: 'radar',
        data: [
          {
            value: values,
            name: group.groupName
          }
        ],
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: {
          width: 2,
          color,
          shadowBlur: 10,
          shadowColor: color
        },
        itemStyle: {
          color,
          borderColor: '#0A1628',
          borderWidth: 2
        },
        areaStyle: {
          color: {
            type: 'radial',
            x: 0.5,
            y: 0.5,
            r: 0.5,
            colorStops: [
              { offset: 0, color: getGradientColor(color, 0.1) },
              { offset: 1, color: getGradientColor(color, 0.3) }
            ]
          }
        },
        emphasis: {
          lineStyle: {
            width: 3
          },
          itemStyle: {
            symbolSize: 10
          }
        },
        animationDuration: 1500 + idx * 300,
        animationEasing: 'cubicOut',
        z: 10 - idx
      };
    });

    return {
      ...darkTechTheme,
      legend: {
        show: true,
        top: 0,
        right: 0,
        textStyle: {
          color: '#94A3B8',
          fontSize: 11
        },
        itemWidth: 20,
        itemHeight: 10,
        itemGap: 15,
        selected: data.reduce((acc, group) => {
          acc[group.groupName] = visibleGroups.has(group.groupId);
          return acc;
        }, {} as Record<string, boolean>)
      },
      tooltip: {
        ...darkTechTheme.tooltip,
        trigger: 'item',
        formatter: (params: unknown) => {
          const p = params as { name: string; value: number[]; color: string };
          if (!p || !p.value) return '';
          const group = data.find(g => g.groupName === p.name);
          if (!group) return '';

          let html = `<div style="font-family: 'JetBrains Mono', monospace;">`;
          html += `<div style="color: #E2E8F0; font-weight: 600; margin-bottom: 8px; font-size: 13px;">${p.name}</div>`;
          
          const displayValues = [
            { label: '完成率', value: group.completionRate, unit: '%' },
            { label: '成功率', value: group.successRate, unit: '%' },
            { label: '虚频率', value: group.avgImaginaryRate, unit: '%', reverse: true },
            { label: '平均耗时', value: group.avgDuration, unit: 'min', reverse: true },
            { label: '任务总量', value: group.totalTasks, unit: '个' }
          ];

          displayValues.forEach((item, i) => {
            html += `<div style="display: flex; align-items: center; gap: 8px; margin: 4px 0;">`;
            html += `<span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: ${p.color}; opacity: ${0.4 + i * 0.12};"></span>`;
            html += `<span style="color: #94A3B8; min-width: 70px;">${item.label}:</span>`;
            html += `<span style="color: ${item.reverse ? '#F59E0B' : '#E2E8F0'}; font-weight: 500;">${item.value.toFixed(1)} ${item.unit}</span>`;
            if (item.reverse) {
              html += `<span style="color: #64748B; font-size: 10px;">(反向)</span>`;
            }
            html += `</div>`;
          });
          
          html += `</div>`;
          return html;
        }
      },
      radar: {
        center: ['50%', '55%'],
        radius: '65%',
        indicator: indicators.map(ind => ({
          name: ind.name,
          max: ind.max
        })),
        shape: 'polygon',
        splitNumber: 5,
        axisName: {
          color: '#94A3B8',
          fontSize: 11,
          fontFamily: 'Space Grotesk, sans-serif',
          formatter: (value: string) => {
            const ind = indicators.find(i => i.name === value);
            if (ind?.reverse) {
              return `{reverse|${value}}\n{small|反向}`;
            }
            return value;
          },
          rich: {
            reverse: {
              color: '#F59E0B',
              fontWeight: 'bold'
            },
            small: {
              color: '#64748B',
              fontSize: 9
            }
          }
        },
        axisLine: {
          lineStyle: {
            color: '#1E3A5F'
          }
        },
        splitLine: {
          lineStyle: {
            color: '#1E3A5F',
            type: 'dashed',
            opacity: 0.6
          }
        },
        splitArea: {
          show: true,
          areaStyle: {
            color: [
              'rgba(37, 99, 235, 0.02)',
              'rgba(37, 99, 235, 0.05)',
              'rgba(37, 99, 235, 0.02)',
              'rgba(37, 99, 235, 0.05)',
              'rgba(37, 99, 235, 0.02)'
            ]
          }
        },
        triggerEvent: true
      },
      series,
      animation: true,
      animationThreshold: 2000
    };
  }, [data, hasData, visibleGroups, indicators, normalizeValue, getGroupColor]);

  const toggleGroup = useCallback((groupId: string) => {
    setVisibleGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        if (next.size > 1) {
          next.delete(groupId);
        }
      } else {
        next.add(groupId);
      }
      return next;
    });
  }, []);

  const actionButtons = hasData && data ? (
    <div className="flex flex-wrap items-center gap-1">
      {data.map((group, idx) => {
        const color = getGroupColor(idx);
        return (
          <button
            key={group.groupId}
            onClick={() => toggleGroup(group.groupId)}
            className={`px-2.5 py-1.5 text-xs rounded-md transition-all duration-200 flex items-center gap-1.5 ${
              visibleGroups.has(group.groupId)
                ? 'border'
                : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
            }`}
            style={{
              backgroundColor: visibleGroups.has(group.groupId) ? `${color}15` : 'transparent',
              borderColor: visibleGroups.has(group.groupId) ? `${color}30` : 'transparent',
              color: visibleGroups.has(group.groupId) ? color : undefined
            }}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: color }}
            />
            {group.groupName.replace('课题组', '')}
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
      action={actionButtons}
    >
      <ReactECharts
        option={option}
        style={{ height, width: '100%' }}
        notMerge
        lazyUpdate
        opts={{ renderer: 'canvas' }}
        onEvents={{
          legendselectchanged: (params: { selected: Record<string, boolean> }) => {
            if (!data) return;
            const newVisible = new Set<string>();
            data.forEach(group => {
              if (params.selected[group.groupName]) {
                newVisible.add(group.groupId);
              }
            });
            if (newVisible.size > 0) {
              setVisibleGroups(newVisible);
            }
          }
        }}
      />
    </ChartContainer>
  );
};

export default RadarChart;
