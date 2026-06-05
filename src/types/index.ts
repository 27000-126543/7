export enum TaskStatus {
  PENDING_SUBMIT = 'pending_submit',
  STRUCTURE_VALIDATING = 'structure_validating',
  SUPERCELL_GENERATING = 'supercell_generating',
  FORCE_CONSTANT_CALCULATING = 'force_constant_calculating',
  PHONON_SOLVING = 'phonon_solving',
  THERMODYNAMIC_INTEGRATING = 'thermodynamic_integrating',
  COMPLETED = 'completed',
  ERROR = 'error'
}

export enum ApprovalStatus {
  PENDING_LEADER = 'pending_leader',
  PENDING_DIRECTOR = 'pending_director',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  ARCHIVED = 'archived'
}

export enum UserRole {
  RESEARCHER = 'researcher',
  LEADER = 'leader',
  DIRECTOR = 'director',
  CHAIR = 'chair',
  ADMIN = 'admin'
}

export interface LatticeParameters {
  a: number;
  b: number;
  c: number;
  alpha: number;
  beta: number;
  gamma: number;
}

export interface Atom {
  element: string;
  position: [number, number, number];
  label: string;
}

export interface CrystalStructure {
  id: string;
  formula: string;
  spaceGroup: string;
  spaceGroupNumber: number;
  lattice: LatticeParameters;
  atoms: Atom[];
  needsSupercell: boolean;
  supercellSize?: [number, number, number];
  cifFilePath?: string;
}

export interface CalculationParameters {
  displacementAmplitude: number;
  amplitudeRange: [number, number];
  maxAdjustments: number;
  supercellStrategy: 'auto' | 'manual';
  supercellSize: [number, number, number];
  temperatureRange: [number, number];
  temperatureStep: number;
  calculationPrecision: 'low' | 'medium' | 'high';
}

export interface AmplitudeAdjustment {
  id: string;
  taskId: string;
  attemptNumber: number;
  amplitude: number;
  minImaginaryFrequency?: number;
  createdAt: Date;
}

export interface PhononBand {
  frequency: number[];
  hasImaginary: boolean;
}

export interface ImaginaryRegion {
  start: number;
  end: number;
  minFreq: number;
}

export interface PhononDispersionData {
  highSymmetryPath: string[];
  qPoints: number[];
  qPointLabels: { position: number; label: string }[];
  bands: PhononBand[];
  imaginaryRegions: ImaginaryRegion[];
}

export interface DOSData {
  frequencies: number[];
  totalDOS: number[];
  projectedDOS: Array<{
    element: string;
    dos: number[];
  }>;
}

export interface ThermodynamicData {
  temperature: number;
  heatCapacity: number;
  entropy: number;
  freeEnergy: number;
  internalEnergy: number;
}

export interface CalculationResults {
  id: string;
  taskId: string;
  phononDispersion: PhononDispersionData;
  densityOfStates: DOSData;
  thermodynamicProperties: ThermodynamicData[];
  calculatedAt: Date;
}

export interface CalculationLog {
  id: string;
  taskId: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  timestamp: Date;
}

export interface ApprovalInfo {
  id: string;
  taskId: string;
  status: ApprovalStatus;
  leaderId?: string;
  leaderApprovedAt?: Date;
  leaderComments?: string;
  directorId?: string;
  directorApprovedAt?: Date;
  directorComments?: string;
  archived: boolean;
  archivedAt?: Date;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  researchGroupId: string;
  createdAt: Date;
}

export interface ResearchGroup {
  id: string;
  name: string;
  leaderId: string;
  consecutiveImaginaryCount: number;
  isSuspended: boolean;
  suspendedAt?: Date;
}

export interface CalculationTask {
  id: string;
  name: string;
  userId: string;
  user: User;
  researchGroupId: string;
  researchGroup: ResearchGroup;
  structure: CrystalStructure;
  parameters: CalculationParameters;
  status: TaskStatus;
  progress: number;
  imaginaryFrequencyCount: number;
  amplitudeAdjustmentCount: number;
  amplitudeAdjustmentHistory: AmplitudeAdjustment[];
  hasUnresolvedImaginaryFreq: boolean;
  results?: CalculationResults;
  approval: ApprovalInfo;
  logs: CalculationLog[];
  createdAt: Date;
  updatedAt: Date;
}

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  runningTasks: number;
  errorTasks: number;
  completionRate: number;
  avgImaginaryFrequency: number;
  avgCalculationTime: number;
  pendingApprovals: number;
}

export interface GroupPerformance {
  groupId: string;
  groupName: string;
  completionRate: number;
  avgImaginaryRate: number;
  avgDuration: number;
  totalTasks: number;
  successRate: number;
}

export interface RadarChartData {
  indicator: string;
  max: number;
  groups: Array<{
    name: string;
    value: number;
  }>;
}

export interface DailyReport {
  date: string;
  stats: DashboardStats;
  groupPerformances: GroupPerformance[];
  topPerformers: User[];
}

export interface Notification {
  id: string;
  userId: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  taskId?: string;
  read: boolean;
  createdAt: Date;
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  [TaskStatus.PENDING_SUBMIT]: '待提交',
  [TaskStatus.STRUCTURE_VALIDATING]: '结构校验',
  [TaskStatus.SUPERCELL_GENERATING]: '超胞生成',
  [TaskStatus.FORCE_CONSTANT_CALCULATING]: '力常数计算',
  [TaskStatus.PHONON_SOLVING]: '声子谱求解',
  [TaskStatus.THERMODYNAMIC_INTEGRATING]: '热力学积分',
  [TaskStatus.COMPLETED]: '已完成',
  [TaskStatus.ERROR]: '异常'
};

export const TASK_STATUS_COLORS: Record<TaskStatus, string> = {
  [TaskStatus.PENDING_SUBMIT]: '#94A3B8',
  [TaskStatus.STRUCTURE_VALIDATING]: '#3B82F6',
  [TaskStatus.SUPERCELL_GENERATING]: '#8B5CF6',
  [TaskStatus.FORCE_CONSTANT_CALCULATING]: '#06B6D4',
  [TaskStatus.PHONON_SOLVING]: '#10B981',
  [TaskStatus.THERMODYNAMIC_INTEGRATING]: '#F59E0B',
  [TaskStatus.COMPLETED]: '#22C55E',
  [TaskStatus.ERROR]: '#EF4444'
};

export const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  [ApprovalStatus.PENDING_LEADER]: '待组长审核',
  [ApprovalStatus.PENDING_DIRECTOR]: '待主任审核',
  [ApprovalStatus.APPROVED]: '审核通过',
  [ApprovalStatus.REJECTED]: '已驳回',
  [ApprovalStatus.ARCHIVED]: '已归档'
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.RESEARCHER]: '研究员',
  [UserRole.LEADER]: '课题组长',
  [UserRole.DIRECTOR]: '实验室主任',
  [UserRole.CHAIR]: '学科带头人',
  [UserRole.ADMIN]: '系统管理员'
};

export const ELEMENT_COLORS: Record<string, string> = {
  'Si': '#E8725B',
  'C': '#909090',
  'N': '#3050F8',
  'O': '#FF0D0D',
  'Ga': '#C28F8F',
  'Al': '#BFA6A6',
  'B': '#FFB5B5',
  'P': '#FF8000',
  'As': '#BD80E3',
  'In': '#A67573',
  'Cd': '#FFD98F',
  'Te': '#D47A8A',
  'Zn': '#7D80B0',
  'S': '#FFFF30',
  'Se': '#FFA100',
  'Li': '#CC80FF',
  'Na': '#AB5CF2',
  'K': '#8F40D4',
  'Mg': '#8AFF00',
  'Ca': '#3DFF00',
  'Fe': '#E06633',
  'Cu': '#C88033',
  'Ag': '#C0C0C0',
  'Au': '#FFD123',
  'Pt': '#D0D0E0',
  'Pd': '#006985',
  'Ti': '#BFC2C7',
  'Zr': '#E8E8E8',
  'Hf': '#9CB6D4',
  'V': '#A6A6AB',
  'Nb': '#73C2C9',
  'Ta': '#4E82B5',
  'Cr': '#8A99C7',
  'Mo': '#54B5B5',
  'W': '#C6C6D6',
  'Mn': '#9C7AC7',
  'Re': '#707070',
  'Ru': '#248F8F',
  'Os': '#266666',
  'Rh': '#0A7D8C',
  'Ir': '#175487',
  'Ni': '#50D050',
  'Co': '#F090A0',
  'H': '#FFFFFF',
  'He': '#D9FFFF',
  'Ne': '#B3E3F5',
  'Ar': '#80D1E3',
  'Kr': '#5CB8D1',
  'Xe': '#429EB0',
  'default': '#808080'
};
