import {
  CalculationTask,
  User,
  ResearchGroup,
  CrystalStructure,
  CalculationParameters,
  TaskStatus,
  ApprovalStatus,
  UserRole,
  PhononDispersionData,
  DOSData,
  ThermodynamicData,
  DashboardStats,
  GroupPerformance,
  Notification,
  AmplitudeAdjustment,
  CalculationLog,
  ApprovalInfo
} from '../types';

const generateId = (): string => Math.random().toString(36).substring(2, 15);

export const mockUsers: User[] = [
  {
    id: 'user-1',
    email: 'zhang.san@lab.edu',
    name: '张三',
    role: UserRole.RESEARCHER,
    researchGroupId: 'group-1',
    createdAt: new Date('2025-01-15')
  },
  {
    id: 'user-2',
    email: 'li.si@lab.edu',
    name: '李四',
    role: UserRole.RESEARCHER,
    researchGroupId: 'group-1',
    createdAt: new Date('2025-02-20')
  },
  {
    id: 'user-3',
    email: 'wang.wu@lab.edu',
    name: '王五',
    role: UserRole.LEADER,
    researchGroupId: 'group-1',
    createdAt: new Date('2024-06-10')
  },
  {
    id: 'user-4',
    email: 'zhao.liu@lab.edu',
    name: '赵六',
    role: UserRole.RESEARCHER,
    researchGroupId: 'group-2',
    createdAt: new Date('2025-03-01')
  },
  {
    id: 'user-5',
    email: 'chen.qi@lab.edu',
    name: '陈七',
    role: UserRole.LEADER,
    researchGroupId: 'group-2',
    createdAt: new Date('2024-08-15')
  },
  {
    id: 'user-6',
    email: 'director@lab.edu',
    name: '周主任',
    role: UserRole.DIRECTOR,
    researchGroupId: 'admin',
    createdAt: new Date('2023-01-01')
  },
  {
    id: 'user-7',
    email: 'chair@lab.edu',
    name: '吴学科带头人',
    role: UserRole.CHAIR,
    researchGroupId: 'admin',
    createdAt: new Date('2022-06-01')
  },
  {
    id: 'user-8',
    email: 'admin@lab.edu',
    name: '系统管理员',
    role: UserRole.ADMIN,
    researchGroupId: 'admin',
    createdAt: new Date('2022-01-01')
  }
];

export const mockGroups: ResearchGroup[] = [
  {
    id: 'group-1',
    name: '先进能源材料课题组',
    leaderId: 'user-3',
    consecutiveImaginaryCount: 0,
    isSuspended: false
  },
  {
    id: 'group-2',
    name: '半导体光电材料课题组',
    leaderId: 'user-5',
    consecutiveImaginaryCount: 2,
    isSuspended: false
  },
  {
    id: 'group-3',
    name: '超导材料课题组',
    leaderId: 'user-3',
    consecutiveImaginaryCount: 3,
    isSuspended: true,
    suspendedAt: new Date('2026-05-28')
  },
  {
    id: 'admin',
    name: '行政组',
    leaderId: 'user-6',
    consecutiveImaginaryCount: 0,
    isSuspended: false
  }
];

const generatePhononDispersion = (material: string, hasImaginary: boolean = false): PhononDispersionData => {
  const qPoints = Array.from({ length: 100 }, (_, i) => i / 99);
  const numBands = material === 'Si' ? 6 : material === 'GaN' ? 12 : 9;
  
  const highSymmetryPath = ['Γ', 'X', 'W', 'K', 'Γ', 'L'];
  const qPointLabels = [
    { position: 0, label: 'Γ' },
    { position: 0.2, label: 'X' },
    { position: 0.4, label: 'W' },
    { position: 0.6, label: 'K' },
    { position: 0.8, label: 'Γ' },
    { position: 1, label: 'L' }
  ];

  const bands = Array.from({ length: numBands }, (_, bandIdx) => {
    const baseFreq = (bandIdx + 1) * 2;
    const frequencies = qPoints.map((q, i) => {
      let freq = baseFreq + Math.sin(q * Math.PI * 4) * 3 + Math.cos(q * Math.PI * 2) * 2;
      if (hasImaginary && bandIdx === 0 && i > 30 && i < 50) {
        freq = -Math.abs(Math.sin((i - 30) / 20 * Math.PI)) * 2;
      }
      return parseFloat(freq.toFixed(3));
    });
    const hasImaginaryBand = frequencies.some(f => f < 0);
    return { frequency: frequencies, hasImaginary: hasImaginaryBand };
  });

  const imaginaryRegions = hasImaginary ? [
    { start: 0.3, end: 0.5, minFreq: -1.8 }
  ] : [];

  return {
    highSymmetryPath,
    qPoints,
    qPointLabels,
    bands,
    imaginaryRegions
  };
};

const generateDOSData = (material: string): DOSData => {
  const frequencies = Array.from({ length: 200 }, (_, i) => i * 0.1);
  const totalDOS = frequencies.map(f => {
    const peak1 = Math.exp(-Math.pow(f - 4, 2) / 2) * 5;
    const peak2 = Math.exp(-Math.pow(f - 8, 2) / 3) * 3;
    const peak3 = Math.exp(-Math.pow(f - 12, 2) / 2) * 4;
    return parseFloat((peak1 + peak2 + peak3 + Math.random() * 0.5).toFixed(4));
  });

  const elements = material.split(/(?=[A-Z])/).filter(e => e);
  const projectedDOS = elements.map(element => ({
    element,
    dos: totalDOS.map(d => parseFloat((d * Math.random() * 0.8 + 0.2).toFixed(4)))
  }));

  return { frequencies, totalDOS, projectedDOS };
};

const generateThermodynamicData = (): ThermodynamicData[] => {
  const data: ThermodynamicData[] = [];
  for (let T = 0; T <= 1000; T += 10) {
    const heatCapacity = T < 10 
      ? 0 
      : T < 300 
        ? 3 * 8.314 * (1 - Math.exp(-T / 100))
        : 3 * 8.314 * (1 + 0.001 * Math.sin(T / 100));
    
    const entropy = T < 10 
      ? 0 
      : 3 * 8.314 * (Math.log(T / 100) + 1.5);
    
    const freeEnergy = -T * entropy / 1000 + (T < 300 ? -T * 0.01 : 0);
    const internalEnergy = freeEnergy + T * entropy / 1000;

    data.push({
      temperature: T,
      heatCapacity: parseFloat(heatCapacity.toFixed(4)),
      entropy: parseFloat(entropy.toFixed(4)),
      freeEnergy: parseFloat(freeEnergy.toFixed(4)),
      internalEnergy: parseFloat(internalEnergy.toFixed(4))
    });
  }
  return data;
};

const generateCrystalStructure = (formula: string, spaceGroup: string, spaceGroupNumber: number): CrystalStructure => {
  const latticeMap: Record<string, { a: number; b: number; c: number; alpha: number; beta: number; gamma: number }> = {
    'Si': { a: 5.431, b: 5.431, c: 5.431, alpha: 90, beta: 90, gamma: 90 },
    'C': { a: 3.567, b: 3.567, c: 3.567, alpha: 90, beta: 90, gamma: 90 },
    'GaN': { a: 3.189, b: 3.189, c: 5.185, alpha: 90, beta: 90, gamma: 120 },
    'AlN': { a: 3.112, b: 3.112, c: 4.982, alpha: 90, beta: 90, gamma: 120 },
    'ZnO': { a: 3.250, b: 3.250, c: 5.207, alpha: 90, beta: 90, gamma: 120 },
    'NaCl': { a: 5.640, b: 5.640, c: 5.640, alpha: 90, beta: 90, gamma: 90 },
    'LiF': { a: 4.020, b: 4.020, c: 4.020, alpha: 90, beta: 90, gamma: 90 },
    'MgO': { a: 4.212, b: 4.212, c: 4.212, alpha: 90, beta: 90, gamma: 90 },
    'TiO2': { a: 4.594, b: 4.594, c: 2.958, alpha: 90, beta: 90, gamma: 90 },
    'BN': { a: 2.504, b: 2.504, c: 6.661, alpha: 90, beta: 90, gamma: 120 }
  };

  const elements = formula.split(/(?=[A-Z])/).filter(e => e);
  const atoms = elements.flatMap((element, idx) => [
    { element, position: [0.25 + idx * 0.1, 0.25, 0.25] as [number, number, number], label: `${element}1` },
    { element, position: [0.75 - idx * 0.1, 0.75, 0.75] as [number, number, number], label: `${element}2` },
    { element, position: [0.25, 0.75 + idx * 0.1, 0.75] as [number, number, number], label: `${element}3` },
    { element, position: [0.75, 0.25 - idx * 0.1, 0.25] as [number, number, number], label: `${element}4` }
  ]);

  const lattice = latticeMap[formula] || { a: 5.0, b: 5.0, c: 5.0, alpha: 90, beta: 90, gamma: 90 };
  const needsSupercell = spaceGroupNumber < 100;

  return {
    id: generateId(),
    formula,
    spaceGroup,
    spaceGroupNumber,
    lattice,
    atoms,
    needsSupercell,
    supercellSize: needsSupercell ? [2, 2, 2] : undefined
  };
};

const generateLogs = (taskId: string, hasImaginary: boolean, adjustmentCount: number): CalculationLog[] => {
  const logs: CalculationLog[] = [
    { id: generateId(), taskId, level: 'info', message: '任务创建成功，等待提交', timestamp: new Date(Date.now() - 3600000 * 5) },
    { id: generateId(), taskId, level: 'info', message: '开始解析晶体结构文件', timestamp: new Date(Date.now() - 3600000 * 4.5) },
    { id: generateId(), taskId, level: 'info', message: '晶体结构解析完成，空间群识别成功', timestamp: new Date(Date.now() - 3600000 * 4) },
  ];

  for (let i = 0; i <= adjustmentCount; i++) {
    logs.push({ id: generateId(), taskId, level: 'info', message: `第${i + 1}次计算：位移振幅 = ${0.01 + i * 0.005} Å`, timestamp: new Date(Date.now() - 3600000 * (3 - i * 0.5)) });
    logs.push({ id: generateId(), taskId, level: 'info', message: '开始力常数计算...', timestamp: new Date(Date.now() - 3600000 * (2.8 - i * 0.5)) });
    logs.push({ id: generateId(), taskId, level: 'info', message: '力常数计算完成', timestamp: new Date(Date.now() - 3600000 * (2.0 - i * 0.5)) });
    logs.push({ id: generateId(), taskId, level: 'info', message: '开始声子谱求解...', timestamp: new Date(Date.now() - 3600000 * (1.8 - i * 0.5)) });
    
    if (i < adjustmentCount) {
      logs.push({ id: generateId(), taskId, level: 'warn', message: '检测到虚频，最小虚频 = -1.8 THz', timestamp: new Date(Date.now() - 3600000 * (1.2 - i * 0.5)) });
      logs.push({ id: generateId(), taskId, level: 'info', message: `自动调整位移振幅，准备第${i + 2}次计算`, timestamp: new Date(Date.now() - 3600000 * (1.0 - i * 0.5)) });
    }
  }

  if (hasImaginary && adjustmentCount >= 5) {
    logs.push({ id: generateId(), taskId, level: 'error', message: '已达最大调整次数，仍存在不可消除虚频', timestamp: new Date(Date.now() - 3600000 * 0.3) });
  } else if (!hasImaginary) {
    logs.push({ id: generateId(), taskId, level: 'info', message: '声子谱求解完成，无虚频检测', timestamp: new Date(Date.now() - 3600000 * 0.8) });
  }

  logs.push({ id: generateId(), taskId, level: 'info', message: '开始热力学积分计算...', timestamp: new Date(Date.now() - 3600000 * 0.6) });
  logs.push({ id: generateId(), taskId, level: 'info', message: '计算完成，结果已生成', timestamp: new Date(Date.now() - 3600000 * 0.1) });

  return logs.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
};

const generateAdjustments = (taskId: string, count: number): AmplitudeAdjustment[] => {
  return Array.from({ length: count }, (_, i) => ({
    id: generateId(),
    taskId,
    attemptNumber: i + 1,
    amplitude: 0.01 + i * 0.005,
    minImaginaryFrequency: i < count ? -1.8 + i * 0.3 : undefined,
    createdAt: new Date(Date.now() - 3600000 * (2 - i * 0.5))
  }));
};

export const mockCurrentUser: User = mockUsers[0];

const materials = [
  { formula: 'Si', spaceGroup: 'Fd-3m', spaceGroupNumber: 227, hasImaginary: false, adjustmentCount: 0 },
  { formula: 'C', spaceGroup: 'Fd-3m', spaceGroupNumber: 227, hasImaginary: false, adjustmentCount: 0 },
  { formula: 'GaN', spaceGroup: 'P63mc', spaceGroupNumber: 186, hasImaginary: false, adjustmentCount: 1 },
  { formula: 'AlN', spaceGroup: 'P63mc', spaceGroupNumber: 186, hasImaginary: false, adjustmentCount: 0 },
  { formula: 'ZnO', spaceGroup: 'P63mc', spaceGroupNumber: 186, hasImaginary: true, adjustmentCount: 3 },
  { formula: 'NaCl', spaceGroup: 'Fm-3m', spaceGroupNumber: 225, hasImaginary: false, adjustmentCount: 0 },
  { formula: 'LiF', spaceGroup: 'Fm-3m', spaceGroupNumber: 225, hasImaginary: false, adjustmentCount: 0 },
  { formula: 'MgO', spaceGroup: 'Fm-3m', spaceGroupNumber: 225, hasImaginary: false, adjustmentCount: 2 },
  { formula: 'TiO2', spaceGroup: 'P42/mnm', spaceGroupNumber: 136, hasImaginary: true, adjustmentCount: 5 },
  { formula: 'BN', spaceGroup: 'P63/mmc', spaceGroupNumber: 194, hasImaginary: false, adjustmentCount: 0 }
];

const statuses: TaskStatus[] = [
  TaskStatus.COMPLETED,
  TaskStatus.COMPLETED,
  TaskStatus.COMPLETED,
  TaskStatus.FORCE_CONSTANT_CALCULATING,
  TaskStatus.PHONON_SOLVING,
  TaskStatus.STRUCTURE_VALIDATING,
  TaskStatus.THERMODYNAMIC_INTEGRATING,
  TaskStatus.SUPERCELL_GENERATING,
  TaskStatus.COMPLETED,
  TaskStatus.ERROR
];

export const mockTasks: CalculationTask[] = materials.map((mat, idx) => {
  const taskId = `task-${idx + 1}`;
  const user = mockUsers[idx % 6];
  const group = mockGroups.find(g => g.id === user.researchGroupId) || mockGroups[0];
  const structure = generateCrystalStructure(mat.formula, mat.spaceGroup, mat.spaceGroupNumber);
  const status = statuses[idx];
  const isCompleted = status === TaskStatus.COMPLETED || status === TaskStatus.ERROR;
  const hasUnresolvedImaginary = mat.hasImaginary && mat.adjustmentCount >= 5;
  
  const params: CalculationParameters = {
    displacementAmplitude: 0.01 + mat.adjustmentCount * 0.005,
    amplitudeRange: [0.005, 0.03],
    maxAdjustments: 5,
    supercellStrategy: 'auto',
    supercellSize: structure.needsSupercell ? [2, 2, 2] : [1, 1, 1],
    temperatureRange: [0, 1000],
    temperatureStep: 10,
    calculationPrecision: idx % 3 === 0 ? 'high' : idx % 3 === 1 ? 'medium' : 'low'
  };

  const adjustments = generateAdjustments(taskId, mat.adjustmentCount);
  const logs = generateLogs(taskId, mat.hasImaginary, mat.adjustmentCount);

  let approvalStatus: ApprovalStatus;
  if (status !== TaskStatus.COMPLETED) {
    approvalStatus = ApprovalStatus.PENDING_LEADER;
  } else if (idx < 3) {
    approvalStatus = ApprovalStatus.ARCHIVED;
  } else if (idx < 5) {
    approvalStatus = ApprovalStatus.APPROVED;
  } else if (idx < 7) {
    approvalStatus = ApprovalStatus.PENDING_DIRECTOR;
  } else {
    approvalStatus = ApprovalStatus.PENDING_LEADER;
  }

  const approval: ApprovalInfo = {
    id: generateId(),
    taskId,
    status: approvalStatus,
    leaderId: approvalStatus !== ApprovalStatus.PENDING_LEADER ? group.leaderId : undefined,
    leaderApprovedAt: approvalStatus !== ApprovalStatus.PENDING_LEADER ? new Date(Date.now() - 86400000) : undefined,
    leaderComments: approvalStatus !== ApprovalStatus.PENDING_LEADER ? '虚频已消除，计算结果可靠' : undefined,
    directorId: approvalStatus === ApprovalStatus.APPROVED || approvalStatus === ApprovalStatus.ARCHIVED ? 'user-6' : undefined,
    directorApprovedAt: approvalStatus === ApprovalStatus.APPROVED || approvalStatus === ApprovalStatus.ARCHIVED ? new Date(Date.now() - 43200000) : undefined,
    directorComments: approvalStatus === ApprovalStatus.ARCHIVED ? '同意归档至材料数据库' : undefined,
    archived: approvalStatus === ApprovalStatus.ARCHIVED,
    archivedAt: approvalStatus === ApprovalStatus.ARCHIVED ? new Date(Date.now() - 3600000) : undefined
  };

  return {
    id: taskId,
    name: `${mat.formula} 晶格动力学计算`,
    userId: user.id,
    user,
    researchGroupId: group.id,
    researchGroup: group,
    structure,
    parameters: params,
    status,
    progress: isCompleted ? 100 : (idx % 7 + 1) * 15,
    imaginaryFrequencyCount: mat.hasImaginary ? 1 : 0,
    amplitudeAdjustmentCount: mat.adjustmentCount,
    amplitudeAdjustmentHistory: adjustments,
    hasUnresolvedImaginaryFreq: hasUnresolvedImaginary,
    results: isCompleted ? {
      id: generateId(),
      taskId,
      phononDispersion: generatePhononDispersion(mat.formula, mat.hasImaginary),
      densityOfStates: generateDOSData(mat.formula),
      thermodynamicProperties: generateThermodynamicData(),
      calculatedAt: new Date(Date.now() - 3600000)
    } : undefined,
    approval,
    logs,
    createdAt: new Date(Date.now() - 86400000 * (idx + 1)),
    updatedAt: new Date(Date.now() - 3600000 * idx)
  };
});

export const mockDashboardStats: DashboardStats = {
  totalTasks: 156,
  completedTasks: 128,
  runningTasks: 18,
  errorTasks: 10,
  completionRate: 82.1,
  avgImaginaryFrequency: 15.3,
  avgCalculationTime: 125.5,
  pendingApprovals: 15
};

export const mockGroupPerformances: GroupPerformance[] = [
  {
    groupId: 'group-1',
    groupName: '先进能源材料课题组',
    completionRate: 88.5,
    avgImaginaryRate: 12.3,
    avgDuration: 110.2,
    totalTasks: 65,
    successRate: 95.2
  },
  {
    groupId: 'group-2',
    groupName: '半导体光电材料课题组',
    completionRate: 78.2,
    avgImaginaryRate: 18.5,
    avgDuration: 135.8,
    totalTasks: 52,
    successRate: 88.6
  },
  {
    groupId: 'group-3',
    groupName: '超导材料课题组',
    completionRate: 65.0,
    avgImaginaryRate: 35.2,
    avgDuration: 165.3,
    totalTasks: 39,
    successRate: 72.1
  }
];

export const mockNotifications: Notification[] = [
  {
    id: generateId(),
    userId: 'user-1',
    type: 'success',
    title: '计算任务完成',
    message: '您的任务 "Si 晶格动力学计算" 已成功完成，请查看结果。',
    taskId: 'task-1',
    read: false,
    createdAt: new Date(Date.now() - 1800000)
  },
  {
    id: generateId(),
    userId: 'user-3',
    type: 'warning',
    title: '待审批任务提醒',
    message: '您有3个任务待审批，请及时处理。',
    read: false,
    createdAt: new Date(Date.now() - 3600000)
  },
  {
    id: generateId(),
    userId: 'user-5',
    type: 'error',
    title: '虚频检测警告',
    message: '任务 "TiO2 晶格动力学计算" 检测到不可消除虚频，已达最大调整次数。',
    taskId: 'task-9',
    read: false,
    createdAt: new Date(Date.now() - 7200000)
  },
  {
    id: generateId(),
    userId: 'user-7',
    type: 'error',
    title: '课题组异常预警',
    message: '超导材料课题组连续3次计算出现不可消除虚频，已自动暂停新任务。',
    read: true,
    createdAt: new Date(Date.now() - 86400000)
  },
  {
    id: generateId(),
    userId: 'user-6',
    type: 'info',
    title: '每日统计报告已生成',
    message: '2026-06-04 性能统计报告已生成，请查看性能看板。',
    read: true,
    createdAt: new Date(Date.now() - 172800000)
  }
];

export const mockDefaultParameters: CalculationParameters = {
  displacementAmplitude: 0.01,
  amplitudeRange: [0.005, 0.03],
  maxAdjustments: 5,
  supercellStrategy: 'auto',
  supercellSize: [1, 1, 1],
  temperatureRange: [0, 1000],
  temperatureStep: 10,
  calculationPrecision: 'medium'
};
