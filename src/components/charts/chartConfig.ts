export const darkTechTheme = {
  backgroundColor: 'transparent',
  textStyle: {
    color: '#94A3B8',
    fontFamily: 'JetBrains Mono, monospace'
  },
  title: {
    textStyle: {
      color: '#E2E8F0',
      fontFamily: 'Space Grotesk, sans-serif'
    },
    subtextStyle: {
      color: '#64748B'
    }
  },
  legend: {
    textStyle: {
      color: '#94A3B8'
    }
  },
  tooltip: {
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderColor: '#1E3A5F',
    borderWidth: 1,
    textStyle: {
      color: '#E2E8F0'
    },
    extraCssText: 'backdrop-filter: blur(10px); box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);'
  },
  axisLine: {
    lineStyle: {
      color: '#1E3A5F'
    }
  },
  axisLabel: {
    color: '#64748B'
  },
  splitLine: {
    lineStyle: {
      color: '#1E3A5F',
      type: 'dashed' as const
    }
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    top: '10%',
    containLabel: true
  }
};

export const chartColors = {
  primary: '#2563EB',
  secondary: '#22D3EE',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  purple: '#8B5CF6',
  pink: '#EC4899',
  orange: '#F97316',
  cyan: '#06B6D4',
  teal: '#14B8A6',
  accent: '#8B5CF6'
};

export const seriesColors = [
  '#2563EB',
  '#22D3EE',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#EC4899',
  '#F97316',
  '#06B6D4',
  '#14B8A6'
];

export const getGradientColor = (color: string, alpha: number = 0.3) => {
  const hex = color.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const createLinearGradient = (
  color: string,
  direction: 'horizontal' | 'vertical' = 'vertical',
  startAlpha: number = 0.6,
  endAlpha: number = 0
) => {
  return {
    type: 'linear',
    x: direction === 'horizontal' ? 0 : 0.5,
    y: direction === 'horizontal' ? 0.5 : 0,
    x2: direction === 'horizontal' ? 1 : 0.5,
    y2: direction === 'horizontal' ? 0.5 : 1,
    colorStops: [
      { offset: 0, color: getGradientColor(color, startAlpha) },
      { offset: 1, color: getGradientColor(color, endAlpha) }
    ]
  };
};

export const createGlowEffect = (color: string, blur: number = 10) => ({
  shadowBlur: blur,
  shadowColor: color
});

export const getBandGradient = (hasImaginary: boolean) => {
  if (hasImaginary) {
    return {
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
    };
  }
  return {
    type: 'linear',
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: '#22D3EE' },
      { offset: 0.5, color: '#2563EB' },
      { offset: 1, color: '#8B5CF6' }
    ]
  };
};
