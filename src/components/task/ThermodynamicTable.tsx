import React, { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  Search, 
  Download, 
  ChevronUp, 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight,
  Thermometer,
  ArrowUpDown,
  FileText,
  Table2
} from 'lucide-react';
import { ThermodynamicData } from '@/types';
import { cn } from '@/lib/utils';
import { ChartContainer } from '../charts/ChartContainer';

interface ThermodynamicTableProps {
  data?: ThermodynamicData[];
  loading?: boolean;
  error?: string | null;
  className?: string;
}

type SortKey = keyof ThermodynamicData;
type SortOrder = 'asc' | 'desc';

interface ColumnConfig {
  key: SortKey;
  label: string;
  unit: string;
  align?: 'left' | 'right' | 'center';
  format?: (value: number) => string;
}

const columns: ColumnConfig[] = [
  { key: 'temperature', label: '温度', unit: 'K', align: 'center', format: (v) => v.toFixed(0) },
  { key: 'heatCapacity', label: '热容 Cv', unit: 'J/mol·K', align: 'right', format: (v) => v.toFixed(4) },
  { key: 'entropy', label: '熵 S', unit: 'J/mol·K', align: 'right', format: (v) => v.toFixed(4) },
  { key: 'freeEnergy', label: '自由能 F', unit: 'kJ/mol', align: 'right', format: (v) => v.toFixed(4) },
  { key: 'internalEnergy', label: '内能 U', unit: 'kJ/mol', align: 'right', format: (v) => v.toFixed(4) },
];

const ThermodynamicTable: React.FC<ThermodynamicTableProps> = ({
  data,
  loading = false,
  error = null,
  className
}) => {
  const [sortKey, setSortKey] = useState<SortKey>('temperature');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [searchQuery, setSearchQuery] = useState('');
  const [tempMin, setTempMin] = useState<string>('');
  const [tempMax, setTempMax] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const hasData = useMemo(() => {
    return data && data.length > 0;
  }, [data]);

  const dataRange = useMemo(() => {
    if (!hasData || !data) return { min: 0, max: 1000 };
    const temps = data.map(d => d.temperature);
    return {
      min: Math.min(...temps),
      max: Math.max(...temps)
    };
  }, [data, hasData]);

  const filteredData = useMemo(() => {
    if (!hasData || !data) return [];
    
    let result = [...data];

    const minTemp = tempMin ? parseFloat(tempMin) : dataRange.min;
    const maxTemp = tempMax ? parseFloat(tempMax) : dataRange.max;
    
    if (!isNaN(minTemp)) {
      result = result.filter(d => d.temperature >= minTemp);
    }
    if (!isNaN(maxTemp)) {
      result = result.filter(d => d.temperature <= maxTemp);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(d => 
        d.temperature.toString().includes(query) ||
        d.heatCapacity.toFixed(4).includes(query) ||
        d.entropy.toFixed(4).includes(query) ||
        d.freeEnergy.toFixed(4).includes(query) ||
        d.internalEnergy.toFixed(4).includes(query)
      );
    }

    return result;
  }, [data, hasData, searchQuery, tempMin, tempMax, dataRange]);

  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (sortOrder === 'asc') {
        return aVal - bVal;
      }
      return bVal - aVal;
    });
  }, [filteredData, sortKey, sortOrder]);

  const totalPages = Math.ceil(sortedData.length / pageSize);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const handleSort = useCallback((key: SortKey) => {
    if (sortKey === key) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  }, [sortKey]);

  const exportCSV = useCallback(() => {
    if (!hasData) return;
    
    let csvContent = '温度(K),热容(J/mol·K),熵(J/mol·K),自由能(kJ/mol),内能(kJ/mol)\n';
    
    sortedData.forEach(d => {
      csvContent += `${d.temperature},${d.heatCapacity.toFixed(4)},${d.entropy.toFixed(4)},${d.freeEnergy.toFixed(4)},${d.internalEnergy.toFixed(4)}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `thermodynamic_data_${Date.now()}.csv`;
    link.click();
  }, [sortedData, hasData]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3 h-3 text-muted-foreground opacity-50" />;
    }
    return sortOrder === 'asc' 
      ? <ChevronUp className="w-3 h-3 text-primary" />
      : <ChevronDown className="w-3 h-3 text-primary" />;
  };

  const actionButtons = (
    <div className="flex items-center gap-2">
      <button
        onClick={exportCSV}
        disabled={!hasData}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md bg-success/10 text-success border border-success/30 hover:bg-success/20 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Download className="w-3.5 h-3.5" />
        导出 CSV
      </button>
    </div>
  );

  return (
    <ChartContainer
      title="热力学数据表格"
      subtitle="Thermodynamic Data Table"
      loading={loading}
      error={error}
      hasData={hasData}
      className={className}
      action={actionButtons}
    >
      <div className="flex flex-col h-full">
        <div className="flex flex-col md:flex-row gap-3 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="搜索数值..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-input border border-border rounded-lg px-3 py-2">
              <Thermometer className="w-4 h-4 text-muted-foreground" />
              <input
                type="number"
                value={tempMin}
                onChange={(e) => {
                  setTempMin(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={`${dataRange.min}`}
                className="w-20 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <span className="text-muted-foreground">-</span>
              <input
                type="number"
                value={tempMax}
                onChange={(e) => {
                  setTempMax(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={`${dataRange.max}`}
                className="w-20 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <span className="text-xs text-muted-foreground">K</span>
            </div>
            {(tempMin || tempMax) && (
              <button
                onClick={() => {
                  setTempMin('');
                  setTempMax('');
                  setCurrentPage(1);
                }}
                className="px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-white/5 rounded-lg transition-all"
              >
                重置
              </button>
            )}
          </div>
        </div>

        <div className="text-xs text-muted-foreground mb-3 flex items-center gap-2">
          <Table2 className="w-3.5 h-3.5" />
          共 <span className="text-primary font-medium">{sortedData.length}</span> 条数据
          {sortedData.length !== filteredData.length && (
            <span className="text-muted-foreground">
              (已筛选，原始 <span className="text-foreground">{data?.length || 0}</span> 条)
            </span>
          )}
        </div>

        <div className="flex-1 overflow-auto border border-border rounded-lg">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10">
              <tr className="bg-muted/80 backdrop-blur-sm">
                <th className="w-12 px-3 py-3 text-center text-muted-foreground font-medium text-xs border-b border-border">
                  #
                </th>
                {columns.map(col => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key)}
                    className={cn(
                      "px-3 py-3 font-medium text-xs border-b border-border cursor-pointer hover:bg-white/5 transition-colors select-none",
                      col.align === 'center' && "text-center",
                      col.align === 'right' && "text-right"
                    )}
                  >
                    <div className={cn(
                      "flex items-center gap-1.5",
                      col.align === 'center' && "justify-center",
                      col.align === 'right' && "justify-end"
                    )}>
                      <span>{col.label}</span>
                      <span className="text-muted-foreground font-normal">({col.unit})</span>
                      {renderSortIcon(col.key)}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="w-10 h-10 text-muted-foreground opacity-30" />
                      <p className="text-muted-foreground">暂无匹配数据</p>
                      {(searchQuery || tempMin || tempMax) && (
                        <button
                          onClick={() => {
                            setSearchQuery('');
                            setTempMin('');
                            setTempMax('');
                          }}
                          className="text-xs text-primary hover:underline"
                        >
                          清除筛选条件
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedData.map((row, idx) => {
                  const globalIdx = (currentPage - 1) * pageSize + idx + 1;
                  
                  return (
                    <motion.tr
                      key={row.temperature}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.02 }}
                      className={cn(
                        "border-b border-border/50 hover:bg-primary/5 transition-colors group",
                        idx % 2 === 0 ? "bg-card" : "bg-muted/20"
                      )}
                    >
                      <td className="px-3 py-2.5 text-center text-muted-foreground text-xs font-mono">
                        {globalIdx}
                      </td>
                      {columns.map(col => {
                        const value = row[col.key];
                        const formatted = col.format ? col.format(value) : value.toString();
                        const isSorted = col.key === sortKey;
                        
                        return (
                          <td
                            key={col.key}
                            className={cn(
                              "px-3 py-2.5 font-mono text-xs",
                              col.align === 'center' && "text-center",
                              col.align === 'right' && "text-right",
                              isSorted && "text-primary font-medium"
                            )}
                          >
                            {formatted}
                          </td>
                        );
                      })}
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">每页显示:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(parseInt(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-input border border-border rounded-md px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value={10}>10 条</option>
                <option value={20}>20 条</option>
                <option value={50}>50 条</option>
                <option value={100}>100 条</option>
              </select>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-md hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1 px-2">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={cn(
                        "w-8 h-8 rounded-md text-xs font-medium transition-all",
                        currentPage === pageNum
                          ? "bg-primary text-white"
                          : "hover:bg-white/5 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-md hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="ml-2 text-xs text-muted-foreground">
                第 <span className="text-primary font-medium">{currentPage}</span> / {totalPages} 页
              </span>
            </div>
          </div>
        )}
      </div>
    </ChartContainer>
  );
};

export default ThermodynamicTable;
