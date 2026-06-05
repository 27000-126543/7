import { create } from 'zustand';
import {
  CalculationTask,
  User,
  ResearchGroup,
  CalculationParameters,
  CrystalStructure,
  TaskStatus,
  ApprovalStatus,
  DashboardStats,
  GroupPerformance,
  Notification,
  UserRole
} from '../types';
import {
  mockTasks,
  mockCurrentUser,
  mockUsers,
  mockGroups,
  mockDashboardStats,
  mockGroupPerformances,
  mockNotifications,
  mockDefaultParameters
} from '../data/mockData';
import {
  taskService,
  authService,
  approvalService,
  dashboardService,
  socketService
} from '../services';

interface AppState {
  currentUser: User | null;
  users: User[];
  groups: ResearchGroup[];
  tasks: CalculationTask[];
  notifications: Notification[];
  dashboardStats: DashboardStats;
  groupPerformances: GroupPerformance[];
  currentParameters: CalculationParameters;
  currentStructure: CrystalStructure | null;
  isCalculating: boolean;
  loading: boolean;
  error: string | null;
  socketConnected: boolean;
  
  setCurrentUser: (user: User) => void;
  logout: () => void;
  getTaskById: (id: string) => CalculationTask | undefined;
  getTasksByUser: (userId: string) => CalculationTask[];
  getTasksByGroup: (groupId: string) => CalculationTask[];
  getTasksByStatus: (status: TaskStatus) => CalculationTask[];
  getPendingApprovals: (role: UserRole, userId: string) => CalculationTask[];
  
  createTask: (name: string, structure: CrystalStructure, parameters: CalculationParameters) => CalculationTask;
  submitTask: (taskId: string) => void;
  updateTaskStatus: (taskId: string, status: TaskStatus, progress?: number) => void;
  updateTaskResults: (taskId: string, results: CalculationTask['results']) => void;
  addCalculationLog: (taskId: string, level: 'info' | 'warn' | 'error', message: string) => void;
  adjustAmplitude: (taskId: string, newAmplitude: number, minImaginaryFreq?: number) => void;
  
  approveTask: (taskId: string, role: 'leader' | 'director', userId: string, comments: string) => void;
  rejectTask: (taskId: string, role: 'leader' | 'director', userId: string, comments: string) => void;
  archiveTask: (taskId: string) => void;
  
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  getUnreadNotifications: () => Notification[];
  
  setCurrentStructure: (structure: CrystalStructure | null) => void;
  setCurrentParameters: (params: Partial<CalculationParameters>) => void;
  
  searchTasks: (filters: {
    materialName?: string;
    spaceGroup?: string;
    dateFrom?: Date;
    dateTo?: Date;
    status?: TaskStatus;
    groupId?: string;
  }) => CalculationTask[];
  
  exportThermodynamicData: (taskIds: string[], tempRange?: [number, number]) => string;
  simulateCalculation: (taskId: string) => void;
  stopCalculation: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  
  init: () => Promise<void>;
  setupSocketListeners: () => () => void;
  cleanupSocketListeners: () => void;
  loadInitialData: () => Promise<void>;
}

const generateId = (): string => Math.random().toString(36).substring(2, 15);

export const useAppStore = create<AppState>((set, get) => ({
  currentUser: null,
  users: [],
  groups: [],
  tasks: [],
  notifications: [],
  dashboardStats: mockDashboardStats,
  groupPerformances: [],
  currentParameters: mockDefaultParameters,
  currentStructure: null,
  isCalculating: false,
  loading: false,
  error: null,
  socketConnected: false,

  init: async () => {
    set({ loading: true, error: null });
    try {
      const user = await authService.getCurrentUser();
      
      if (user) {
        set({ currentUser: user });
        
        await Promise.all([
          get().loadInitialData(),
          (async () => {
            try {
              socketService.connect(user.id);
              set({ socketConnected: true });
              get().setupSocketListeners();
            } catch {
              set({ socketConnected: false });
            }
          })()
        ]);
      } else {
        set({
          users: mockUsers,
          groups: mockGroups,
          tasks: mockTasks,
          notifications: mockNotifications,
          groupPerformances: mockGroupPerformances,
        });
      }
    } catch (error) {
      console.error('Init failed:', error);
      set({ 
        error: error instanceof Error ? error.message : '初始化失败',
        users: mockUsers,
        groups: mockGroups,
        tasks: mockTasks,
        notifications: mockNotifications,
        groupPerformances: mockGroupPerformances,
      });
    } finally {
      set({ loading: false });
    }
  },

  loadInitialData: async () => {
    try {
      const [tasks, stats, performances] = await Promise.all([
        taskService.getTasks(),
        dashboardService.getStats(),
        dashboardService.getGroupPerformance(),
      ]);

      const mappedStats: DashboardStats = {
        totalTasks: stats.totalTasks,
        completedTasks: stats.completedTasks,
        runningTasks: stats.runningTasks,
        errorTasks: stats.errorTasks,
        completionRate: parseFloat(stats.completionRate),
        avgImaginaryFrequency: stats.tasksWithImaginary,
        avgCalculationTime: 120,
        pendingApprovals: stats.pendingApprovals,
      };

      const mappedPerformances: GroupPerformance[] = performances.map(p => ({
        groupId: p.groupId,
        groupName: p.groupName,
        completionRate: parseFloat(p.completionRate),
        avgImaginaryRate: parseFloat(p.imaginaryRate),
        avgDuration: 120,
        totalTasks: p.totalTasks,
        successRate: parseFloat(p.completionRate),
      }));

      set({
        users: mockUsers,
        groups: mockGroups,
        tasks,
        notifications: mockNotifications,
        dashboardStats: mappedStats,
        groupPerformances: mappedPerformances,
      });
    } catch (error) {
      console.error('Load initial data failed, using mock data:', error);
      set({
        users: mockUsers,
        groups: mockGroups,
        tasks: mockTasks,
        notifications: mockNotifications,
        dashboardStats: mockDashboardStats,
        groupPerformances: mockGroupPerformances,
      });
    }
  },

  setupSocketListeners: () => {
    const handleStatus = (data: any) => {
      get().updateTaskStatus(data.taskId, data.status, data.progress);
    };

    const handleResult = (data: any) => {
      get().updateTaskResults(data.taskId, data.result);
      set({ isCalculating: false });
    };

    const handleLog = (data: any) => {
      get().addCalculationLog(data.taskId, data.level, data.message);
    };

    socketService.onStatus(handleStatus);
    socketService.onResult(handleResult);
    socketService.onLog(handleLog);

    get().cleanupSocketListeners = () => {
      socketService.off('task:status', handleStatus);
      socketService.off('task:result', handleResult);
      socketService.off('task:log', handleLog);
    };

    return get().cleanupSocketListeners;
  },

  cleanupSocketListeners: () => {},

  setCurrentUser: (user) => {
    set({ loading: true, error: null });
    authService.login(user.email, 'password')
      .then(async (response) => {
        set({ currentUser: response });
        await get().loadInitialData();
        
        try {
          socketService.connect(response.id);
          set({ socketConnected: true });
          get().setupSocketListeners();
        } catch {
          set({ socketConnected: false });
        }
      })
      .catch((error) => {
        console.warn('Login API failed, using mock data:', error);
        set({ 
          currentUser: mockCurrentUser,
          users: mockUsers,
          groups: mockGroups,
          tasks: mockTasks,
          notifications: mockNotifications,
          dashboardStats: mockDashboardStats,
          groupPerformances: mockGroupPerformances,
        });
      })
      .finally(() => {
        set({ loading: false });
      });
  },

  logout: () => {
    set({ loading: true });
    try {
      socketService.disconnect();
      get().cleanupSocketListeners();
    } catch (e) {
      console.error('Socket disconnect failed:', e);
    }
    
    authService.logout()
      .catch((error) => {
        console.error('Logout failed:', error);
        set({ error: error instanceof Error ? error.message : '退出登录失败' });
      })
      .finally(() => {
        set({ 
          currentUser: null,
          socketConnected: false,
          loading: false,
        });
      });
  },

  getTaskById: (id) => {
    const localTask = get().tasks.find(t => t.id === id);
    if (localTask) {
      return localTask;
    }
    
    taskService.getTask(id)
      .then(task => {
        if (task) {
          set(state => ({
            tasks: [...state.tasks, task],
          }));
        }
      })
      .catch(error => {
        console.error('Failed to fetch task:', error);
      });
    
    return undefined;
  },

  getTasksByUser: (userId) => get().tasks.filter(t => t.userId === userId),

  getTasksByGroup: (groupId) => get().tasks.filter(t => t.researchGroupId === groupId),

  getTasksByStatus: (status) => get().tasks.filter(t => t.status === status),

  getPendingApprovals: (role, userId) => {
    set({ loading: true });
    approvalService.getPendingApprovals()
      .then((approvals) => {
        const existingIds = new Set(get().tasks.map(t => t.id));
        
        approvals.forEach(approval => {
          if (!existingIds.has(approval.taskId)) {
            const taskData = approval.task;
            const mockTask = mockTasks.find(t => t.id === approval.taskId);
            
            if (mockTask) {
              set(state => ({
                tasks: [...state.tasks, mockTask],
              }));
            }
          }
        });
        
        set({ loading: false });
      })
      .catch((error) => {
        console.error('Failed to fetch pending approvals:', error);
        set({ 
          error: error instanceof Error ? error.message : '获取待审批任务失败',
          loading: false,
        });
      });
    
    const { tasks } = get();
    if (role === UserRole.LEADER) {
      return tasks.filter(t => 
        t.approval.status === ApprovalStatus.PENDING_LEADER && 
        t.researchGroup.leaderId === userId
      );
    } else if (role === UserRole.DIRECTOR) {
      return tasks.filter(t => 
        t.approval.status === ApprovalStatus.PENDING_DIRECTOR
      );
    }
    return [];
  },

  createTask: (name, structure, parameters) => {
    set({ loading: true, error: null });
    
    const { currentUser, groups } = get();
    const user = currentUser || mockCurrentUser;
    const group = groups.find(g => g.id === user.researchGroupId) || mockGroups[0];
    
    const newTask: CalculationTask = {
      id: generateId(),
      name,
      userId: user.id,
      user,
      researchGroupId: group.id,
      researchGroup: group,
      structure,
      parameters,
      status: TaskStatus.PENDING_SUBMIT,
      progress: 0,
      imaginaryFrequencyCount: 0,
      amplitudeAdjustmentCount: 0,
      amplitudeAdjustmentHistory: [],
      hasUnresolvedImaginaryFreq: false,
      approval: {
        id: generateId(),
        taskId: generateId(),
        status: ApprovalStatus.PENDING_LEADER,
        archived: false,
      },
      logs: [{
        id: generateId(),
        taskId: generateId(),
        level: 'info',
        message: '任务创建成功',
        timestamp: new Date(),
      }],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    set(state => ({ 
      tasks: [...state.tasks, newTask],
      loading: false,
    }));

    taskService.createTask({
      name,
      userId: user.id,
      researchGroupId: group.id,
      crystalStructure: structure,
      parameters,
    })
      .then((serverTask) => {
        set(state => ({
          tasks: state.tasks.map(t => t.id === newTask.id ? serverTask : t),
        }));
      })
      .catch((error) => {
        console.error('Create task API failed, using local task:', error);
        set({ 
          error: error instanceof Error ? error.message : '创建任务失败，使用本地模式',
        });
      });

    return newTask;
  },

  submitTask: (taskId) => {
    set({ loading: true, error: null, isCalculating: true });
    
    set(state => ({
      tasks: state.tasks.map(t => 
        t.id === taskId 
          ? { ...t, status: TaskStatus.STRUCTURE_VALIDATING, progress: 5, updatedAt: new Date() }
          : t
      ),
    }));

    taskService.submitTask(taskId)
      .then(() => {
        socketService.joinTask(taskId);
      })
      .catch((error) => {
        console.error('Submit task failed:', error);
        set({ 
          error: error instanceof Error ? error.message : '提交任务失败',
          isCalculating: false,
        });
        
        set(state => ({
          tasks: state.tasks.map(t => 
            t.id === taskId 
              ? { ...t, status: TaskStatus.PENDING_SUBMIT, progress: 0, updatedAt: new Date() }
              : t
          ),
        }));
      })
      .finally(() => {
        set({ loading: false });
      });
  },

  updateTaskStatus: (taskId, status, progress) => {
    set(state => ({
      tasks: state.tasks.map(t => 
        t.id === taskId 
          ? { 
              ...t, 
              status, 
              progress: progress ?? t.progress, 
              updatedAt: new Date(),
            }
          : t
      ),
    }));
  },

  updateTaskResults: (taskId, results) => {
    set(state => ({
      tasks: state.tasks.map(t => 
        t.id === taskId 
          ? { ...t, results, status: TaskStatus.COMPLETED, progress: 100, updatedAt: new Date() }
          : t
      ),
    }));
  },

  addCalculationLog: (taskId, level, message) => {
    set(state => ({
      tasks: state.tasks.map(t => 
        t.id === taskId 
          ? {
              ...t,
              logs: [...t.logs, {
                id: generateId(),
                taskId,
                level,
                message,
                timestamp: new Date(),
              }],
            }
          : t
      ),
    }));
  },

  adjustAmplitude: (taskId, newAmplitude, minImaginaryFreq) => {
    set(state => ({
      tasks: state.tasks.map(t => 
        t.id === taskId 
          ? {
              ...t,
              amplitudeAdjustmentCount: t.amplitudeAdjustmentCount + 1,
              imaginaryFrequencyCount: t.imaginaryFrequencyCount + 1,
              parameters: {
                ...t.parameters,
                displacementAmplitude: newAmplitude,
              },
              amplitudeAdjustmentHistory: [
                ...t.amplitudeAdjustmentHistory,
                {
                  id: generateId(),
                  taskId,
                  attemptNumber: t.amplitudeAdjustmentCount + 1,
                  amplitude: newAmplitude,
                  minImaginaryFrequency: minImaginaryFreq,
                  createdAt: new Date(),
                },
              ],
            }
          : t
      ),
    }));
  },

  approveTask: (taskId, role, userId, comments) => {
    set({ loading: true, error: null });
    
    const userRole = role === 'leader' ? UserRole.LEADER : UserRole.DIRECTOR;
    
    approvalService.approveTask(taskId, userRole, comments)
      .then(() => {
        if (role === 'leader') {
          set(state => ({
            tasks: state.tasks.map(t => 
              t.id === taskId 
                ? {
                    ...t,
                    approval: {
                      ...t.approval,
                      status: ApprovalStatus.PENDING_DIRECTOR,
                      leaderId: userId,
                      leaderApprovedAt: new Date(),
                      leaderComments: comments,
                    },
                  }
                : t
            ),
          }));
        } else if (role === 'director') {
          set(state => ({
            tasks: state.tasks.map(t => 
              t.id === taskId 
                ? {
                    ...t,
                    approval: {
                      ...t.approval,
                      status: ApprovalStatus.APPROVED,
                      directorId: userId,
                      directorApprovedAt: new Date(),
                      directorComments: comments,
                    },
                  }
                : t
            ),
          }));
        }
      })
      .catch((error) => {
        console.error('Approve task failed:', error);
        set({ 
          error: error instanceof Error ? error.message : '审批失败',
        });
      })
      .finally(() => {
        set({ loading: false });
      });
  },

  rejectTask: (taskId, role, userId, comments) => {
    set({ loading: true, error: null });
    
    const userRole = role === 'leader' ? UserRole.LEADER : UserRole.DIRECTOR;
    
    approvalService.rejectTask(taskId, userRole, comments)
      .then(() => {
        if (role === 'leader') {
          set(state => ({
            tasks: state.tasks.map(t => 
              t.id === taskId 
                ? {
                    ...t,
                    status: TaskStatus.FORCE_CONSTANT_CALCULATING,
                    approval: {
                      ...t.approval,
                      status: ApprovalStatus.PENDING_LEADER,
                      leaderId: userId,
                      leaderComments: comments,
                    },
                  }
                : t
            ),
          }));
        } else if (role === 'director') {
          set(state => ({
            tasks: state.tasks.map(t => 
              t.id === taskId 
                ? {
                    ...t,
                    approval: {
                      ...t.approval,
                      status: ApprovalStatus.PENDING_LEADER,
                      directorId: userId,
                      directorComments: comments,
                    },
                  }
                : t
            ),
          }));
        }
      })
      .catch((error) => {
        console.error('Reject task failed:', error);
        set({ 
          error: error instanceof Error ? error.message : '驳回失败',
        });
      })
      .finally(() => {
        set({ loading: false });
      });
  },

  archiveTask: (taskId) => {
    set({ loading: true, error: null });
    const task = get().getTaskById(taskId);
    if (!task) {
      set({ loading: false });
      return;
    }

    approvalService.archiveTask(taskId)
      .then(() => {
        const group = get().groups.find(g => g.id === task.researchGroupId);
        
        if (task.hasUnresolvedImaginaryFreq && group) {
          const newCount = group.consecutiveImaginaryCount + 1;
          const isSuspended = newCount >= 3;
          
          set(state => ({
            groups: state.groups.map(g => 
              g.id === group.id
                ? {
                    ...g,
                    consecutiveImaginaryCount: isSuspended ? 0 : newCount,
                    isSuspended,
                    suspendedAt: isSuspended ? new Date() : undefined,
                  }
                : g
            ),
          }));

          if (isSuspended) {
            const chairs = get().users.filter(u => u.role === UserRole.CHAIR);
            chairs.forEach(chair => {
              set(state => ({
                notifications: [
                  ...state.notifications,
                  {
                    id: generateId(),
                    userId: chair.id,
                    type: 'error',
                    title: '课题组异常预警',
                    message: `${group.name}连续3次计算出现不可消除虚频，已自动暂停新任务。`,
                    read: false,
                    createdAt: new Date(),
                  },
                ],
              }));
            });
          }
        } else if (group && !task.hasUnresolvedImaginaryFreq) {
          set(state => ({
            groups: state.groups.map(g => 
              g.id === group.id
                ? { ...g, consecutiveImaginaryCount: 0 }
                : g
            ),
          }));
        }

        set(state => ({
          tasks: state.tasks.map(t => 
            t.id === taskId 
              ? {
                  ...t,
                  approval: {
                    ...t.approval,
                    status: ApprovalStatus.ARCHIVED,
                    archived: true,
                    archivedAt: new Date(),
                  },
                }
              : t
          ),
        }));
      })
      .catch((error) => {
        console.error('Archive task failed:', error);
        set({ 
          error: error instanceof Error ? error.message : '归档失败',
        });
      })
      .finally(() => {
        set({ loading: false });
      });
  },

  markNotificationRead: (notificationId) => {
    set(state => ({
      notifications: state.notifications.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      ),
    }));
  },

  markAllNotificationsRead: () => {
    set(state => ({
      notifications: state.notifications.map(n => ({ ...n, read: true })),
    }));
  },

  getUnreadNotifications: () => {
    return get().notifications.filter(n => !n.read && n.userId === get().currentUser?.id);
  },

  setCurrentStructure: (structure) => set({ currentStructure: structure }),

  setCurrentParameters: (params) => {
    set(state => ({
      currentParameters: { ...state.currentParameters, ...params },
    }));
  },

  searchTasks: (filters) => {
    let { tasks } = get();
    
    if (filters.materialName) {
      tasks = tasks.filter(t => 
        t.structure.formula.toLowerCase().includes(filters.materialName!.toLowerCase())
      );
    }
    if (filters.spaceGroup) {
      tasks = tasks.filter(t => 
        t.structure.spaceGroup.includes(filters.spaceGroup!) ||
        t.structure.spaceGroupNumber.toString() === filters.spaceGroup
      );
    }
    if (filters.dateFrom) {
      tasks = tasks.filter(t => t.createdAt >= filters.dateFrom!);
    }
    if (filters.dateTo) {
      tasks = tasks.filter(t => t.createdAt <= filters.dateTo!);
    }
    if (filters.status) {
      tasks = tasks.filter(t => t.status === filters.status);
    }
    if (filters.groupId) {
      tasks = tasks.filter(t => t.researchGroupId === filters.groupId);
    }
    
    return tasks;
  },

  exportThermodynamicData: (taskIds, tempRange) => {
    const { tasks } = get();
    const selectedTasks = tasks.filter(t => taskIds.includes(t.id) && t.results);
    
    let csvContent = 'TaskID,Material,Temperature(K),HeatCapacity(J/mol·K),Entropy(J/mol·K),FreeEnergy(kJ/mol),InternalEnergy(kJ/mol)\n';
    
    selectedTasks.forEach(task => {
      if (!task.results) return;
      
      let data = task.results.thermodynamicProperties;
      if (tempRange) {
        data = data.filter(d => d.temperature >= tempRange![0] && d.temperature <= tempRange![1]);
      }
      
      data.forEach(d => {
        csvContent += `${task.id},${task.structure.formula},${d.temperature},${d.heatCapacity},${d.entropy},${d.freeEnergy},${d.internalEnergy}\n`;
      });
    });
    
    return csvContent;
  },

  simulateCalculation: (taskId) => {
    console.warn('simulateCalculation is deprecated, use submitTask instead');
    set({ isCalculating: true });
    
    const task = get().getTaskById(taskId);
    if (!task) return;

    const statusSequence = [
      { status: TaskStatus.STRUCTURE_VALIDATING, progress: 15, delay: 1000, log: '正在进行结构校验...' },
      { status: TaskStatus.SUPERCELL_GENERATING, progress: 30, delay: 2000, log: '正在生成超胞结构...' },
      { status: TaskStatus.FORCE_CONSTANT_CALCULATING, progress: 50, delay: 3000, log: '正在计算力常数矩阵...' },
      { status: TaskStatus.PHONON_SOLVING, progress: 70, delay: 2000, log: '正在求解声子色散关系...' },
      { status: TaskStatus.THERMODYNAMIC_INTEGRATING, progress: 85, delay: 1500, log: '正在进行热力学积分...' },
      { status: TaskStatus.COMPLETED, progress: 100, delay: 1000, log: '计算完成！' }
    ];

    let currentDelay = 0;
    const hasImaginary = Math.random() > 0.7;
    const adjustmentCount = hasImaginary ? Math.floor(Math.random() * 3) + 1 : 0;

    statusSequence.forEach((step, idx) => {
      setTimeout(() => {
        if (!get().isCalculating) return;
        
        get().updateTaskStatus(taskId, step.status, step.progress);
        get().addCalculationLog(taskId, 'info', step.log);

        if (idx === 3 && hasImaginary && adjustmentCount > 0) {
          get().addCalculationLog(taskId, 'warn', `检测到虚频，开始第1次振幅调整...`);
          
          for (let i = 0; i < adjustmentCount; i++) {
            setTimeout(() => {
              if (!get().isCalculating) return;
              const newAmplitude = task.parameters.displacementAmplitude * (1 + (i + 1) * 0.1);
              get().adjustAmplitude(taskId, newAmplitude, -1.5 + i * 0.3);
              get().addCalculationLog(taskId, 'info', `第${i + 1}次调整：位移振幅 = ${newAmplitude.toFixed(4)} Å`);
            }, (i + 1) * 1500);
          }
        }

        if (step.status === TaskStatus.COMPLETED) {
          const existingTask = get().getTaskById(taskId);
          if (existingTask && existingTask.results) {
            get().updateTaskResults(taskId, existingTask.results);
            set({ isCalculating: false });
            
            set(state => ({
              notifications: [
                ...state.notifications,
                {
                  id: generateId(),
                  userId: state.currentUser?.id || '',
                  type: hasImaginary && adjustmentCount >= 5 ? 'error' : 'success',
                  title: hasImaginary && adjustmentCount >= 5 ? '计算存在虚频警告' : '计算任务完成',
                  message: `任务 "${existingTask.name}" 已完成。`,
                  taskId,
                  read: false,
                  createdAt: new Date(),
                },
              ],
            }));
          }
        }
      }, currentDelay);
      currentDelay += step.delay;
    });
  },

  stopCalculation: (taskId) => {
    taskService.cancelTask(taskId)
      .then(() => {
        socketService.leaveTask(taskId);
      })
      .catch((error) => {
        console.error('Stop calculation failed:', error);
      });
    
    set({ isCalculating: false });
    get().updateTaskStatus(taskId, TaskStatus.ERROR, undefined);
    get().addCalculationLog(taskId, 'error', '计算被用户终止');
  },

  deleteTask: (taskId) => {
    set({ loading: true, error: null });
    taskService.deleteTask(taskId)
      .then(() => {
        try {
          socketService.leaveTask(taskId);
        } catch (e) {
          console.error('Leave task failed:', e);
        }
        set(state => ({
          tasks: state.tasks.filter(t => t.id !== taskId),
        }));
      })
      .catch((error) => {
        console.error('Delete task failed:', error);
        set({ 
          error: error instanceof Error ? error.message : '删除任务失败',
        });
        
        set(state => ({
          tasks: state.tasks.filter(t => t.id !== taskId),
        }));
      })
      .finally(() => {
        set({ loading: false });
      });
  },
}));
