import { useState, useRef, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus,
  ListTodo,
  Clock,
  History,
  Download,
  Users,
  Activity,
  ChevronLeft,
  ChevronRight,
  Atom,
  User,
  LogOut,
  Settings,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store';
import { USER_ROLE_LABELS } from '@/types';

const menuItems = [
  { path: '/dashboard', label: '性能看板', icon: LayoutDashboard },
  { path: '/tasks/submit', label: '任务提交', icon: FilePlus },
  { path: '/tasks/list', label: '任务列表', icon: ListTodo },
  { path: '/approval/pending', label: '待我审批', icon: Clock },
  { path: '/approval/history', label: '审批历史', icon: History },
  { path: '/data/export', label: '数据导出', icon: Download },
  { path: '/admin/users', label: '用户管理', icon: Users },
  { path: '/admin/monitor', label: '系统监控', icon: Activity },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAppStore();
  const userMenuRef = useRef<HTMLDivElement>(null);

  const isActive = (path: string) => location.pathname.startsWith(path);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside
      className={cn(
        'h-screen bg-card border-r border-border flex flex-col transition-all duration-300 ease-in-out',
        collapsed ? 'w-20' : 'w-64'
      )}
    >
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-imaginary flex items-center justify-center flex-shrink-0 shadow-glow">
            <Atom className="w-6 h-6 text-white" />
          </div>
          {!collapsed && (
            <div className="animate-slide-in">
              <h1 className="font-display font-bold text-lg text-gradient whitespace-nowrap">
                PhononLab
              </h1>
              <p className="text-xs text-muted-foreground whitespace-nowrap">
                晶格动力学计算平台
              </p>
            </div>
          )}
        </div>
      </div>

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-16 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center hover:bg-muted transition-colors z-10"
        title={collapsed ? '展开' : '折叠'}
      >
        {collapsed ? (
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronLeft className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={cn(
              'flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300 group relative',
              isActive(item.path)
                ? 'text-white bg-primary/20 shadow-glow'
                : 'text-muted-foreground hover:text-foreground hover:bg-white/5',
              collapsed && 'justify-center'
            )}
          >
            {isActive(item.path) && (
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary rounded-r-full animate-glow" />
            )}
            <item.icon
              className={cn(
                'w-5 h-5 flex-shrink-0 transition-all duration-300',
                isActive(item.path) && 'text-primary drop-shadow-[0_0_8px_rgba(37,99,235,0.8)]'
              )}
            />
            {!collapsed && (
              <span className="font-medium whitespace-nowrap animate-slide-in">
                {item.label}
              </span>
            )}
            {collapsed && (
              <div className="absolute left-full ml-2 px-2 py-1 bg-card border border-border rounded-md text-sm whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                {item.label}
              </div>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-border" ref={userMenuRef}>
        <button
          onClick={() => setUserMenuOpen(!userMenuOpen)}
          className={cn(
            'w-full flex items-center gap-3 px-4 py-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors relative',
            collapsed && 'justify-center'
          )}
        >
          <div className="relative flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-imaginary to-primary flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-success rounded-full border-2 border-card" />
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0 animate-slide-in text-left">
                <p className="font-medium text-sm text-foreground truncate">
                  {currentUser.name}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {USER_ROLE_LABELS[currentUser.role]}
                </p>
              </div>
              <ChevronDown 
                className={cn(
                  'w-4 h-4 text-muted-foreground transition-transform',
                  userMenuOpen && 'rotate-180'
                )} 
              />
            </>
          )}

          {userMenuOpen && !collapsed && (
            <div className="absolute bottom-full left-0 right-0 mb-2 p-2 bg-card border border-border rounded-lg shadow-xl z-50">
              <button
                onClick={() => { setUserMenuOpen(false); navigate('/admin/users'); }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              >
                <Settings className="w-4 h-4" />
                <span>账户设置</span>
              </button>
              <div className="my-1 border-t border-border" />
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-danger hover:bg-danger/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>退出登录</span>
              </button>
            </div>
          )}
        </button>

        {collapsed && userMenuOpen && (
          <div className="absolute left-full ml-2 bottom-3 p-2 bg-card border border-border rounded-lg shadow-xl z-50">
            <div className="px-3 py-2 border-b border-border mb-1">
              <p className="font-medium text-sm text-foreground">{currentUser.name}</p>
              <p className="text-xs text-muted-foreground">{USER_ROLE_LABELS[currentUser.role]}</p>
            </div>
            <button
              onClick={() => { setUserMenuOpen(false); navigate('/admin/users'); }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              <Settings className="w-4 h-4" />
              <span>账户设置</span>
            </button>
            <div className="my-1 border-t border-border" />
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-danger hover:bg-danger/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>退出登录</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
