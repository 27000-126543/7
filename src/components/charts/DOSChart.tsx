import React, { useMemo, useState, useCallback } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { DOSData, ELEMENT_COLORS } from '@/types';
import { ChartContainer } from './ChartContainer';
import { darkTechTheme, chartColors, createGlowEffect } from './chartConfig';

interface DOSChartProps {
  data?: DOSData;
  loading?: boolean;
  error?: string | null;
  height?: number | string;
  className?: string;
  title?: string;
  subtitle?: string;
}

const DOSChart: React.FC<DOSChartProps> = ({
  data,
  loading = false,
  error = null,
  height = 400,
  className,
  title = '态密度图',
  subtitle = 'Density of States'
}) => {
  const [showTotal, setShowTotal] = useState(true);
  const [showProjected, setShowProjected] = useState(true);

  const hasData = useMemo(() => {
    return data && data.frequencies && data.frequencies.length > 0 && data.totalDOS.length > 0;
  }, [data]);

  const getElementColor = useCallback((element: string) => {
    return ELEMENT_COLORS[element] || ELEMENT_COLORS.default;
  }, []);

  const option: EChartsOption = useMemo(() => {
    if (!hasData || !data) return {};

    const series = [];

    if (showTotal) {
      series.push({
        name: '总态密度',
        type: 'line',
        data: data.frequencies.map((f, i) => [f, data.totalDOS[i]]),
        smooth: true,
        symbol: 'none',
        lineStyle: {
          width: 3,
          color: chartColors.primary,
          ...createGlowEffect(chartColors.primary, 12)
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(37, 99, 235, 0.4)' },
              { offset: 0.5, color: 'rgba(37, 99, 235, 0.15)' },
              { offset: 1, color: 'rgba(37, 99, 235, 0)' }
            ]
          }
        },
        emphasis: {
          focus: 'series',
          lineStyle: {
            width: 4
          }
        },
        animationDuration: 1500,
        animationEasing: 'cubicOut',
        z: 10
      });
    }

    if (showProjected && data.projectedDOS) {
      data.projectedDOS.forEach((pdos, idx) => {
        const color = getElementColor(pdos.element);
        series.push({
          name: `${pdos.element} 分波态密度`,
          type: 'line',
          data: data.frequencies.map((f, i) => [f, pdos.dos[i]]),
          smooth: true,
          symbol: 'none',
          lineStyle: {
            width: 2,
            color,
            type: idx % 2 === 0 ? 'solid' : 'dashed',
            ...createGlowEffect(color, 6)
          },
          emphasis: {
            focus: 'series',
            lineStyle: {
              width: 3
            }
          },
          animationDuration: 1500 + (idx + 1) * 300,
          animationEasing: 'cubicOut',
          z: 5
        });
      });
    }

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
          html += `<div style="color: #64748B; margin-bottom: 8px;">频率: ${p[0].data[0].toFixed(2)} THz</div>`;
          p.forEach(item => {
            html += `<div style="display: flex; align-items: center; gap: 8px; margin: 4px 0;">`;
            html += `<span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${item.color};"></span>`;
            html += `<span style="color: #94A3B8;">${item.seriesName}:</span>`;
            html += `<span style="color: #E2E8F0; font-weight: 500;">${item.data[1].toFixed(4)}</span>`;
            html += `</div>`;
          });
          html += `</div>`;
          return html;
        }
      },
      grid: {
        ...darkTechTheme.grid,
        top: '15%',
        bottom: '10%'
      },
      xAxis: {
        type: 'value',
        name: '频率 (THz)',
        nameTextStyle: {
          color: '#64748B',
          fontSize: 12
        },
        min: Math.min(...data.frequencies),
        max: Math.max(...data.frequencies),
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
      yAxis: {
        type: 'value',
        name: '态密度 (states/THz/unit cell)',
        nameTextStyle: {
          color: '#64748B',
          fontSize: 12
        },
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
      series,
      dataZoom: [
        {
          type: 'inside',
          xAxisIndex: 0,
          start: 0,
          end: 100,
          zoomOnMouseWheel: true,
          moveOnMouseMove: true
        },
        {
          type: 'inside',
          yAxisIndex: 0,
          start: 0,
          end: 100,
          zoomOnMouseWheel: false,
          moveOnMouseMove: false
        }
      ],
      animation: true,
      animationThreshold: 2000
    };
  }, [data, hasData, showTotal, showProjected, getElementColor]);

  const actionButtons = (
    <div className="flex items-center gap-1">
      <button
        onClick={() => setShowTotal(!showTotal)}
        className={`px-3 py-1.5 text-xs rounded-md transition-all duration-200 ${
          showTotal
            ? 'bg-primary/20 text-primary border border-primary/30'
            : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
        }`}
      >
        总态密度
      </button>
      <button
        onClick={() => setShowProjected(!showProjected)}
        className={`px-3 py-1.5 text-xs rounded-md transition-all duration-200 ${
          showProjected
            ? 'bg-secondary/20 text-secondary border border-secondary/30'
            : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
        }`}
      >
        分波态密度
      </button>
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

export default DOSChart;
