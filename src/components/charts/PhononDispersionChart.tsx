import React, { useMemo, useCallback } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { PhononDispersionData } from '@/types';
import { ChartContainer } from './ChartContainer';
import { darkTechTheme, chartColors, createGlowEffect, getGradientColor } from './chartConfig';

interface PhononDispersionChartProps {
  data?: PhononDispersionData;
  loading?: boolean;
  error?: string | null;
  height?: number | string;
  className?: string;
  title?: string;
  subtitle?: string;
}

const PhononDispersionChart: React.FC<PhononDispersionChartProps> = ({
  data,
  loading = false,
  error = null,
  height = 400,
  className,
  title = '声子色散曲线',
  subtitle = 'Phonon Dispersion'
}) => {
  const hasData = useMemo(() => {
    return data && data.bands && data.bands.length > 0 && data.qPoints.length > 0;
  }, [data]);

  const getSeries = useCallback(() => {
    if (!hasData || !data) return [];

    return data.bands.map((band, bandIdx) => {
      const hasImaginary = band.frequency.some(f => f < 0);
      const bandData = data.qPoints.map((q, i) => [q, band.frequency[i]]);

      const lineColor = hasImaginary
        ? {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#EF4444' },
              { offset: 0.5, color: '#F97316' },
              { offset: 1, color: '#2563EB' }
            ]
          }
        : {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#22D3EE' },
              { offset: 0.3, color: '#2563EB' },
              { offset: 0.7, color: '#8B5CF6' },
              { offset: 1, color: '#EC4899' }
            ]
          };

      return {
        name: `谱带 ${bandIdx + 1}`,
        type: 'line',
        data: bandData,
        smooth: true,
        symbol: 'none',
        lineStyle: {
          width: 2,
          color: lineColor,
          ...createGlowEffect(hasImaginary ? '#EF4444' : '#2563EB', 8)
        },
        emphasis: {
          focus: 'series',
          lineStyle: {
            width: 4
          }
        },
        animationDuration: 1000 + bandIdx * 200,
        animationEasing: 'cubicOut',
        z: hasImaginary ? 10 : 5
      };
    });
  }, [data, hasData]);

  const getMarkAreas = useCallback(() => {
    if (!hasData || !data || data.imaginaryRegions.length === 0) return [];

    return data.imaginaryRegions.map(region => ({
      itemStyle: {
        color: getGradientColor(chartColors.danger, 0.15)
      },
      data: [
        { xAxis: region.start, yAxis: region.minFreq - 0.5 },
        { xAxis: region.end, yAxis: 0 }
      ]
    }));
  }, [data, hasData]);

  const option: EChartsOption = useMemo(() => {
    if (!hasData || !data) return {};

    const yMin = Math.min(...data.bands.flatMap(b => b.frequency)) - 1;
    const yMax = Math.max(...data.bands.flatMap(b => b.frequency)) + 1;

    return {
      ...darkTechTheme,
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
          const p = params as Array<{ data: [number, number]; seriesName: string }>;
          if (!p || p.length === 0) return '';
          const qPoint = p[0].data[0];
          const label = data.qPointLabels.find(l => Math.abs(l.position - qPoint) < 0.01);
          let html = `<div style="font-family: 'JetBrains Mono', monospace;">`;
          html += `<div style="color: #64748B; margin-bottom: 8px;">q点: ${label ? label.label : qPoint.toFixed(3)}</div>`;
          p.forEach(item => {
            const isImaginary = item.data[1] < 0;
            html += `<div style="display: flex; align-items: center; gap: 8px; margin: 4px 0;">`;
            html += `<span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${isImaginary ? '#EF4444' : '#2563EB'};"></span>`;
            html += `<span style="color: #94A3B8;">${item.seriesName}:</span>`;
            html += `<span style="color: ${isImaginary ? '#EF4444' : '#E2E8F0'}; font-weight: 500;">${isImaginary ? `${item.data[1].toFixed(3)}i` : item.data[1].toFixed(3)} THz</span>`;
            html += `</div>`;
          });
          html += `</div>`;
          return html;
        }
      },
      grid: {
        ...darkTechTheme.grid,
        top: '8%',
        bottom: '12%'
      },
      xAxis: {
        type: 'value',
        min: 0,
        max: 1,
        name: '高对称点路径',
        nameLocation: 'middle',
        nameGap: 30,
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
        axisTick: {
          show: true,
          alignWithLabel: true,
          lineStyle: {
            color: '#1E3A5F'
          }
        },
        axisLabel: {
          show: false
        },
        splitLine: {
          show: false
        },
        minorTick: {
          show: false
        }
      },
      yAxis: {
        type: 'value',
        name: '频率 (THz)',
        nameTextStyle: {
          color: '#64748B',
          fontSize: 12
        },
        min: yMin,
        max: yMax,
        axisLine: {
          show: true,
          lineStyle: {
            color: '#1E3A5F'
          }
        },
        axisLabel: {
          color: '#64748B',
          fontSize: 11,
          formatter: (value: number) => value.toFixed(1)
        },
        splitLine: {
          show: true,
          lineStyle: {
            color: '#1E3A5F',
            type: 'dashed',
            opacity: 0.5
          }
        },
        minorSplitLine: {
          show: false
        }
      },
      graphic: [
        ...data.qPointLabels.map(label => ({
          type: 'text' as const,
          left: `${label.position * 100}%`,
          bottom: 20,
          style: {
            text: label.label,
            fill: '#94A3B8',
            fontSize: 14,
            fontWeight: 'bold' as const,
            fontFamily: 'Space Grotesk, sans-serif',
            textAlign: 'center' as const
          }
        })),
        ...data.qPointLabels.map(label => ({
          type: 'line' as const,
          shape: {
            x1: 0,
            y1: 0,
            x2: 0,
            y2: 10
          },
          left: `${label.position * 100}%`,
          bottom: 30,
          style: {
            stroke: '#1E3A5F',
            lineWidth: 1
          }
        })),
        {
          type: 'line' as const,
          shape: {
            x1: 0,
            y1: 0,
            x2: '100%',
            y2: 0
          },
          left: '3%',
          right: '4%',
          bottom: 40,
          style: {
            stroke: '#1E3A5F',
            lineWidth: 1
          }
        }
      ],
      series: [
        {
          type: 'line',
          data: [[0, 0], [1, 0]],
          symbol: 'none',
          lineStyle: {
            color: '#EF4444',
            type: 'dashed',
            width: 1.5,
            opacity: 0.7
          },
          silent: true,
          animation: false,
          z: 1
        },
        ...getSeries(),
        {
          type: 'line',
          data: [],
          markArea: {
            silent: true,
            animation: false,
            data: getMarkAreas()
          }
        }
      ],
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
  }, [data, hasData, getSeries, getMarkAreas]);

  return (
    <ChartContainer
      title={title}
      subtitle={subtitle}
      loading={loading}
      error={error}
      hasData={hasData}
      className={className}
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

export default PhononDispersionChart;
