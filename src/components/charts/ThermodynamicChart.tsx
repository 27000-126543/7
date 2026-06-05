import React, { useMemo, useState, useCallback } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { ThermodynamicData } from '@/types';
import { ChartContainer } from './ChartContainer';
import { darkTechTheme, chartColors, createGlowEffect } from './chartConfig';

interface ThermodynamicChartProps {
  data?: ThermodynamicData[];
  loading?: boolean;
  error?: string | null;
  height?: number | string;
  className?: string;
  title?: string;
  subtitle?: string;
}

type PropertyKey = 'heatCapacity' | 'entropy' | 'freeEnergy' | 'internalEnergy';

interface PropertyConfig {
  key: PropertyKey;
  name: string;
  unit: string;
  color: string;
  yAxisIndex: number;
}

const propertyConfigs: PropertyConfig[] = [
  { key: 'heatCapacity', name: '热容 Cv', unit: 'J/mol·K', color: chartColors.primary, yAxisIndex: 0 },
  { key: 'entropy', name: '熵 S', unit: 'J/mol·K', color: chartColors.secondary, yAxisIndex: 0 },
  { key: 'freeEnergy', name: '自由能 F', unit: 'kJ/mol', color: chartColors.success, yAxisIndex: 1 },
  { key: 'internalEnergy', name: '内能 U', unit: 'kJ/mol', color: chartColors.warning, yAxisIndex: 1 }
];

const ThermodynamicChart: React.FC<ThermodynamicChartProps> = ({
  data,
  loading = false,
  error = null,
  height = 400,
  className,
  title = '热力学性质曲线',
  subtitle = 'Thermodynamic Properties'
}) => {
  const [visibleProperties, setVisibleProperties] = useState<Set<PropertyKey>>(
    new Set(['heatCapacity', 'entropy', 'freeEnergy', 'internalEnergy'])
  );

  const hasData = useMemo(() => {
    return data && data.length > 0;
  }, [data]);

  const toggleProperty = useCallback((key: PropertyKey) => {
    setVisibleProperties(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        if (next.size > 1) {
          next.delete(key);
        }
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const option: EChartsOption = useMemo(() => {
    if (!hasData || !data) return {};

    const visibleConfigs = propertyConfigs.filter(c => visibleProperties.has(c.key));
    const hasLeftAxis = visibleConfigs.some(c => c.yAxisIndex === 0);
    const hasRightAxis = visibleConfigs.some(c => c.yAxisIndex === 1);

    const series = visibleConfigs.map((config, idx) => ({
      name: config.name,
      type: 'line',
      data: data.map(d => [d.temperature, d[config.key]]),
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      showSymbol: false,
      lineStyle: {
        width: 2.5,
        color: config.color,
        ...createGlowEffect(config.color, 8)
      },
      itemStyle: {
        color: config.color,
        borderColor: '#0A1628',
        borderWidth: 2
      },
      emphasis: {
        focus: 'series',
        lineStyle: {
          width: 4
        },
        itemStyle: {
          symbolSize: 10
        }
      },
      yAxisIndex: config.yAxisIndex,
      animationDuration: 1500 + idx * 300,
      animationEasing: 'cubicOut',
      z: 10 - idx
    }));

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
        itemGap: 15
      },
      tooltip: {
        ...darkTechTheme.tooltip,
        trigger: 'axis',
        axisPointer: {
          type: 'cross',
          lineStyle: {
            color: '#1E3A5F',
            type: 'dashed'
          },
          crossStyle: {
            color: '#2563EB'
          }
        },
        formatter: (params: unknown) => {
          const p = params as Array<{ data: [number, number]; seriesName: string; color: string }>;
          if (!p || p.length === 0) return '';
          let html = `<div style="font-family: 'JetBrains Mono', monospace;">`;
          html += `<div style="color: #64748B; margin-bottom: 8px;">温度: ${p[0].data[0]} K</div>`;
          p.forEach(item => {
            const itemConfig = propertyConfigs.find(c => c.name === item.seriesName);
            html += `<div style="display: flex; align-items: center; gap: 8px; margin: 4px 0;">`;
            html += `<span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${item.color};"></span>`;
            html += `<span style="color: #94A3B8;">${item.seriesName}:</span>`;
            html += `<span style="color: #E2E8F0; font-weight: 500;">${item.data[1].toFixed(4)} ${itemConfig?.unit || ''}</span>`;
            html += `</div>`;
          });
          html += `</div>`;
          return html;
        }
      },
      grid: {
        ...darkTechTheme.grid,
        top: '15%',
        bottom: '10%',
        right: hasRightAxis ? '15%' : '4%'
      },
      xAxis: {
        type: 'value',
        name: '温度 (K)',
        nameTextStyle: {
          color: '#64748B',
          fontSize: 12
        },
        min: Math.min(...data.map(d => d.temperature)),
        max: Math.max(...data.map(d => d.temperature)),
        axisLine: {
          show: true,
          lineStyle: {
            color: '#1E3A5F'
          }
        },
        axisLabel: {
          color: '#64748B',
          fontSize: 11
        },
        splitLine: {
          show: true,
          lineStyle: {
            color: '#1E3A5F',
            type: 'dashed',
            opacity: 0.5
          }
        }
      },
      yAxis: [
        {
          type: 'value',
          name: hasLeftAxis ? 'Cv, S (J/mol·K)' : '',
          nameTextStyle: {
            color: '#64748B',
            fontSize: 11
          },
          position: 'left',
          show: hasLeftAxis,
          axisLine: {
            show: true,
            lineStyle: {
              color: '#1E3A5F'
            }
          },
          axisLabel: {
            color: '#64748B',
            fontSize: 11
          },
          splitLine: {
            show: true,
            lineStyle: {
              color: '#1E3A5F',
              type: 'dashed',
              opacity: 0.5
            }
          }
        },
        {
          type: 'value',
          name: hasRightAxis ? 'F, U (kJ/mol)' : '',
          nameTextStyle: {
            color: '#64748B',
            fontSize: 11
          },
          position: 'right',
          show: hasRightAxis,
          axisLine: {
            show: true,
            lineStyle: {
              color: '#1E3A5F'
            }
          },
          axisLabel: {
            color: '#64748B',
            fontSize: 11
          },
          splitLine: {
            show: false
          }
        }
      ],
      series,
      dataZoom: [
        {
          type: 'inside',
          xAxisIndex: 0,
          start: 0,
          end: 100,
          zoomOnMouseWheel: true,
          moveOnMouseMove: true
        }
      ],
      animation: true,
      animationThreshold: 2000
    };
  }, [data, hasData, visibleProperties]);

  const actionButtons = (
    <div className="flex flex-wrap items-center gap-1">
      {propertyConfigs.map(config => (
        <button
          key={config.key}
          onClick={() => toggleProperty(config.key)}
          className={`px-2.5 py-1.5 text-xs rounded-md transition-all duration-200 flex items-center gap-1.5 ${
            visibleProperties.has(config.key)
              ? 'border'
              : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
          }`}
          style={{
            backgroundColor: visibleProperties.has(config.key) ? `${config.color}15` : 'transparent',
            borderColor: visibleProperties.has(config.key) ? `${config.color}30` : 'transparent',
            color: visibleProperties.has(config.key) ? config.color : undefined
          }}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: config.color }}
          />
          {config.name}
        </button>
      ))}
    </div>
  );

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
      />
    </ChartContainer>
  );
};

export default ThermodynamicChart;
