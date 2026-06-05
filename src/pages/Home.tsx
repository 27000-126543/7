import { Calculator, CheckCircle, Clock, AlertTriangle, Users, Zap, TrendingUp, Database } from 'lucide-react';
import { StatCard } from '@/components/common/StatCard';
import { useAppStore } from '@/store';

export default function Home() {
  const { dashboardStats } = useAppStore();

  const stats = [
    {
      title: '总任务数',
      value: dashboardStats.totalTasks,
      unit: '个',
      icon: <Calculator className="w-6 h-6" />,
      trend: 12,
      color: '#3B82F6',
      delay: 0,
    },
    {
      title: '已完成',
      value: dashboardStats.completedTasks,
      unit: '个',
      icon: <CheckCircle className="w-6 h-6" />,
      trend: 8,
      color: '#10B981',
      delay: 0.1,
    },
    {
      title: '进行中',
      value: dashboardStats.runningTasks,
      unit: '个',
      icon: <Clock className="w-6 h-6" />,
      trend: -3,
      color: '#F59E0B',
      delay: 0.2,
    },
    {
      title: '异常任务',
      value: dashboardStats.errorTasks,
      unit: '个',
      icon: <AlertTriangle className="w-6 h-6" />,
      trend: 0,
      color: '#EF4444',
      delay: 0.3,
    },
    {
      title: '完成率',
      value: dashboardStats.completionRate,
      unit: '',
      icon: <TrendingUp className="w-6 h-6" />,
      trend: 5,
      color: '#8B5CF6',
      delay: 0.4,
      isPercentage: true,
    },
    {
      title: '平均计算时间',
      value: dashboardStats.avgCalculationTime,
      unit: '分钟',
      icon: <Zap className="w-6 h-6" />,
      trend: -10,
      color: '#06B6D4',
      delay: 0.5,
    },
    {
      title: '待审批',
      value: dashboardStats.pendingApprovals,
      unit: '个',
      icon: <Users className="w-6 h-6" />,
      trend: 2,
      color: '#EC4899',
      delay: 0.6,
    },
    {
      title: '平均虚频数',
      value: dashboardStats.avgImaginaryFrequency,
      unit: '个',
      icon: <Database className="w-6 h-6" />,
      trend: -15,
      color: '#F97316',
      delay: 0.7,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gradient font-display mb-2">
            性能看板
          </h1>
          <p className="text-muted-foreground">
            实时监控晶格动力学计算平台运行状态
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-card border border-border rounded-lg">
            <span className="text-sm text-muted-foreground">数据更新时间：</span>
            <span className="text-sm text-foreground font-medium ml-1">
              {new Date().toLocaleString('zh-CN')}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <StatCard
            key={index}
            {...stat}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <div className="chart-container p-6">
          <h3 className="text-lg font-semibold mb-4 font-display">系统状态</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-success animate-pulse" />
                <span className="text-foreground">计算服务</span>
              </div>
              <span className="text-success font-medium">运行正常</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-success animate-pulse" />
                <span className="text-foreground">数据库连接</span>
              </div>
              <span className="text-success font-medium">正常</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-warning" />
                <span className="text-foreground">队列负载</span>
              </div>
              <span className="text-warning font-medium">65%</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-success animate-pulse" />
                <span className="text-foreground">API 服务</span>
              </div>
              <span className="text-success font-medium">响应正常</span>
            </div>
          </div>
        </div>

        <div className="chart-container p-6">
          <h3 className="text-lg font-semibold mb-4 font-display">快速操作</h3>
          <div className="grid grid-cols-2 gap-4">
            <button className="flex flex-col items-center gap-3 p-6 bg-primary/10 border border-primary/30 rounded-xl hover:bg-primary/20 hover:shadow-glow transition-all duration-300 group">
              <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center group-hover:scale-110 transition-transform">
                <Calculator className="w-6 h-6 text-white" />
              </div>
              <span className="font-medium text-foreground">新建计算任务</span>
            </button>
            <button className="flex flex-col items-center gap-3 p-6 bg-imaginary/10 border border-imaginary/30 rounded-xl hover:bg-imaginary/20 hover:imaginary-glow transition-all duration-300 group">
              <div className="w-12 h-12 rounded-lg bg-imaginary flex items-center justify-center group-hover:scale-110 transition-transform">
                <Database className="w-6 h-6 text-white" />
              </div>
              <span className="font-medium text-foreground">查看任务列表</span>
            </button>
            <button className="flex flex-col items-center gap-3 p-6 bg-secondary/10 border border-secondary/30 rounded-xl hover:bg-secondary/20 transition-all duration-300 group">
              <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center group-hover:scale-110 transition-transform">
                <TrendingUp className="w-6 h-6 text-background" />
              </div>
              <span className="font-medium text-foreground">导出数据报表</span>
            </button>
            <button className="flex flex-col items-center gap-3 p-6 bg-success/10 border border-success/30 rounded-xl hover:bg-success/20 transition-all duration-300 group">
              <div className="w-12 h-12 rounded-lg bg-success flex items-center justify-center group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6 text-white" />
              </div>
              <span className="font-medium text-foreground">待办审批</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}