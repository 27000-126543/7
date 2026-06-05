import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Atom, Eye, EyeOff, Mail, Lock, ArrowRight } from 'lucide-react';
import { useAppStore } from '../store';
import { authService } from '../services';
import { UserRole, USER_ROLE_LABELS } from '../types';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const setCurrentUser = useAppStore(state => state.setCurrentUser);
  const loading = useAppStore(state => state.loading);
  const error = useAppStore(state => state.error);
  
  const [email, setEmail] = useState('zhang.wei@materials.ac.cn');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');

    try {
      const user = await authService.login(email, password);
      setCurrentUser(user);
      
      try {
        await useAppStore.getState().loadInitialData();
        const socketService = (await import('../services')).socketService;
        socketService.connect(user.id);
        useAppStore.getState().setupSocketListeners();
      } catch (socketError) {
        console.warn('WebSocket连接失败:', socketError);
      }
      
      navigate('/dashboard');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : '登录失败，请重试');
    }
  };

  const quickLogin = (role: UserRole) => {
    const roleEmails: Record<UserRole, string> = {
      [UserRole.RESEARCHER]: 'zhang.wei@materials.ac.cn',
      [UserRole.LEADER]: 'wang.wu@lab.edu',
      [UserRole.DIRECTOR]: 'director@lab.edu',
      [UserRole.CHAIR]: 'chair@lab.edu',
      [UserRole.ADMIN]: 'admin@lab.edu',
    };
    setEmail(roleEmails[role] || 'zhang.wei@materials.ac.cn');
    setPassword('password123');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-imaginary/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-secondary/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-6xl flex gap-12 items-center">
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="flex-1 hidden lg:block"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-primary/20 rounded-2xl">
              <Atom className="w-12 h-12 text-primary animate-spin-slow" style={{ animationDuration: '8s' }} />
            </div>
            <div>
              <h1 className="text-4xl font-bold font-display text-gradient">PhononLab</h1>
              <p className="text-muted-foreground">晶格动力学计算平台</p>
            </div>
          </div>
          
          <h2 className="text-3xl font-bold mb-4 font-display">
            自动化晶格动力学
            <br />
            <span className="text-gradient">与热力学性质计算</span>
          </h2>
          
          <p className="text-muted-foreground text-lg mb-8 max-w-md">
            上传晶体结构，一键完成声子谱计算、虚频自动消除、热力学性质分析。
            支持两级审批流程，保障数据质量，自动归档至材料数据库。
          </p>

          <div className="space-y-4">
            {[
              { title: '智能虚频处理', desc: '自动检测虚频，调整位移振幅重算' },
              { title: '可视化分析', desc: '声子色散、态密度、热力学曲线' },
              { title: '规范化审批', desc: '两级审核，确保计算结果可靠' },
              { title: '数据驱动管理', desc: '多维度统计，性能看板一目了然' }
            ].map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + idx * 0.1 }}
                className="flex items-start gap-3"
              >
                <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-foreground">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="w-full max-w-md"
        >
          <div className="glass-card p-8 rounded-2xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold font-display mb-2">欢迎回来</h2>
              <p className="text-muted-foreground">请登录您的账号继续</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  邮箱地址
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your.email@lab.edu"
                    className="input-field pl-12"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  密码
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pl-12 pr-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="p-3 bg-danger/10 border border-danger/30 rounded-lg text-danger text-sm"
                >
                  {error}
                </motion.div>
              )}

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-border bg-input text-primary focus:ring-primary" />
                  <span className="text-sm text-muted-foreground">记住我</span>
                </label>
                <a href="#" className="text-sm text-primary hover:text-primary/80 transition-colors">
                  忘记密码？
                </a>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full btn-primary flex items-center justify-center gap-2 py-3 text-base"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    登录
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6">
              <p className="text-xs text-muted-foreground text-center mb-3">快速登录体验</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {[UserRole.RESEARCHER, UserRole.LEADER, UserRole.DIRECTOR, UserRole.ADMIN].map(role => (
                  <button
                    key={role}
                    onClick={() => quickLogin(role)}
                    className="px-3 py-1.5 text-xs bg-white/5 hover:bg-white/10 border border-border rounded-full text-muted-foreground hover:text-foreground transition-all"
                  >
                    {USER_ROLE_LABELS[role]}
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-6 text-xs text-muted-foreground text-center">
              密码：<code className="bg-muted px-1.5 py-0.5 rounded">password</code>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
