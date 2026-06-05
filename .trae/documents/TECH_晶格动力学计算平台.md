## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层 (Frontend)"
        A["React SPA<br/>(Vite构建)"]
        B["3D可视化组件<br/>(Three.js + @react-three/fiber)"]
        C["图表组件<br/>(ECharts)"]
        D["状态管理<br/>(Zustand)"]
        E["UI组件库<br/>(Ant Design 自定义主题)"]
    end

    subgraph "接口层 (API Gateway)"
        F["RESTful API"]
        G["WebSocket<br/>(实时计算进度)"]
        H["文件服务<br/>(CIF/POSCAR上传下载)"]
    end

    subgraph "业务服务层 (Backend Services)"
        I["任务管理服务<br/>(状态机引擎)"]
        J["计算引擎服务<br/>(声子/热力学模拟)"]
        K["审批工作流服务"]
        L["通知服务<br/>(站内信/邮件)"]
        M["统计报表服务"]
        N["用户权限服务"]
    end

    subgraph "数据层 (Data)"
        O["PostgreSQL<br/>(业务数据)"]
        P["Redis<br/>(缓存/任务队列)"]
        Q["文件存储<br/>(结构文件/计算结果)"]
        R["时序数据库<br/>(计算过程指标)"]
    end

    subgraph "外部服务 (External)"
        S["材料数据库<br/>(归档推送)"]
        T["邮件服务"]
        U["计算集群<br/>(可选HPC接入)"]
    end

    A --> F
    A --> G
    A --> H
    B --> A
    C --> A
    D --> A
    E --> A
    F --> I
    F --> J
    F --> K
    F --> L
    F --> M
    F --> N
    G --> I
    H --> Q
    I --> O
    I --> P
    J --> O
    J --> P
    J --> Q
    J --> R
    K --> O
    L --> T
    M --> O
    M --> C
    N --> O
    I --> S
    J --> U
```

## 2. 技术描述

### 2.1 前端技术栈
- **框架**: React@18.2.0 + TypeScript@5.3.0
- **构建工具**: Vite@5.0.0
- **样式方案**: TailwindCSS@3.4.0 + CSS变量主题系统
- **状态管理**: Zustand@4.4.0（轻量级状态管理，避免Redux复杂度）
- **路由**: React Router@6.20.0
- **UI组件库**: Ant Design@5.12.0（深度自定义深色主题）
- **图表可视化**: ECharts@5.4.3（声子色散曲线、态密度、热力学曲线、雷达图）
- **3D可视化**: Three.js@0.160.0 + @react-three/fiber@8.15.0 + @react-three/drei@9.92.0
- **文件处理**: 自研CIF/POSCAR解析器
- **HTTP客户端**: Axios@1.6.0 + 请求/响应拦截器
- **WebSocket**: Socket.io-client@4.6.0（实时计算进度推送）
- **动画**: Framer Motion@10.16.0（页面过渡、微交互）

### 2.2 后端技术栈（可选Node.js模拟层）
- **框架**: Express@4.18.0 + TypeScript
- **任务队列**: Bull@4.12.0 + Redis
- **状态机**: xstate@5.0.0（复杂任务状态流转）
- **认证**: JWT + bcrypt

### 2.3 数据库选型
- **关系型数据库**: PostgreSQL@16.0（存储用户、任务、审批、结果数据）
- **缓存/消息队列**: Redis@7.2（任务队列、实时数据缓存、会话管理）
- **文件存储**: 本地文件系统 + 自研对象存储抽象层

### 2.4 Mock数据说明
由于本项目前端先行开发，计算引擎部分将采用高质量Mock数据模拟：
- 预置20+真实材料计算结果样例（硅、金刚石、氮化镓等）
- 模拟计算过程延时与实时日志输出
- 模拟虚频检测与自动调整流程
- 模拟审批流程与通知推送

## 3. 路由定义
| 路由路径 | 页面名称 | 权限要求 | 说明 |
|----------|----------|----------|------|
| /login | 登录页 | 公开 | 用户登录、密码重置 |
| /dashboard | 性能看板 | 登录用户 | 统计概览、雷达图、日度报告 |
| /tasks/submit | 任务提交 | 研究员/组长 | 上传结构、参数配置、提交任务 |
| /tasks/list | 任务列表 | 登录用户 | 所有任务列表、状态追踪、实时监控 |
| /tasks/:id | 任务详情 | 任务创建者/审批人 | 结果查看、图表展示、数据导出 |
| /approval/pending | 待我审批 | 组长/主任 | 待审批任务列表 |
| /approval/history | 审批历史 | 审批人 | 历史审批记录 |
| /data/export | 数据导出 | 登录用户 | 历史数据检索、批量扫描、报告导出 |
| /admin/users | 用户管理 | 系统管理员 | 用户管理、角色分配、课题组配置 |
| /admin/monitor | 系统监控 | 系统管理员 | 任务队列、资源监控、日志审计 |

## 4. API 定义

### 4.1 类型定义
```typescript
// 任务状态枚举
enum TaskStatus {
  PENDING_SUBMIT = 'pending_submit',
  STRUCTURE_VALIDATING = 'structure_validating',
  SUPERCELL_GENERATING = 'supercell_generating',
  FORCE_CONSTANT_CALCULATING = 'force_constant_calculating',
  PHONON_SOLVING = 'phonon_solving',
  THERMODYNAMIC_INTEGRATING = 'thermodynamic_integrating',
  COMPLETED = 'completed',
  ERROR = 'error'
}

// 审批状态
enum ApprovalStatus {
  PENDING_LEADER = 'pending_leader',
  PENDING_DIRECTOR = 'pending_director',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  ARCHIVED = 'archived'
}

// 晶体结构
interface CrystalStructure {
  id: string;
  formula: string;
  spaceGroup: string;
  spaceGroupNumber: number;
  lattice: {
    a: number;
    b: number;
    c: number;
    alpha: number;
    beta: number;
    gamma: number;
  };
  atoms: Array<{
    element: string;
    position: [number, number, number];
    label: string;
  }>;
  needsSupercell: boolean;
  supercellSize?: [number, number, number];
}

// 计算任务
interface CalculationTask {
  id: string;
  name: string;
  userId: string;
  user: User;
  researchGroupId: string;
  structure: CrystalStructure;
  parameters: CalculationParameters;
  status: TaskStatus;
  progress: number;
  imaginaryFrequencyCount: number;
  amplitudeAdjustmentCount: number;
  amplitudeAdjustmentHistory: Array<{
    attempt: number;
    amplitude: number;
    imaginaryFreq: number;
    timestamp: Date;
  }>;
  hasUnresolvedImaginaryFreq: boolean;
  results?: CalculationResults;
  approval: ApprovalInfo;
  logs: Array<{
    timestamp: Date;
    level: 'info' | 'warn' | 'error';
    message: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

// 计算参数
interface CalculationParameters {
  displacementAmplitude: number;
  amplitudeRange: [number, number];
  maxAdjustments: number;
  supercellStrategy: 'auto' | 'manual';
  supercellSize: [number, number, number];
  temperatureRange: [number, number];
  temperatureStep: number;
  calculationPrecision: 'low' | 'medium' | 'high';
}

// 计算结果
interface CalculationResults {
  phononDispersion: PhononDispersionData;
  densityOfStates: DOSData;
  thermodynamicProperties: ThermodynamicData[];
  freeEnergyData: FreeEnergyPoint[];
}

// 声子色散数据
interface PhononDispersionData {
  highSymmetryPath: string[];
  qPoints: number[];
  qPointLabels: { position: number; label: string }[];
  bands: Array<{
    frequency: number[];
    hasImaginary: boolean;
  }>;
  imaginaryRegions: Array<{ start: number; end: number; minFreq: number }>;
}

// 态密度数据
interface DOSData {
  frequencies: number[];
  totalDOS: number[];
  projectedDOS: Array<{
    element: string;
    dos: number[];
  }>;
}

// 热力学数据点
interface ThermodynamicData {
  temperature: number;
  heatCapacity: number;
  entropy: number;
  freeEnergy: number;
  internalEnergy: number;
}
```

### 4.2 API接口列表
| 接口 | 方法 | 说明 |
|------|------|------|
| /api/auth/login | POST | 用户登录 |
| /api/tasks | GET | 获取任务列表（支持筛选、分页） |
| /api/tasks | POST | 创建计算任务 |
| /api/tasks/:id | GET | 获取任务详情 |
| /api/tasks/:id | DELETE | 删除任务 |
| /api/tasks/:id/submit | POST | 提交任务进入计算队列 |
| /api/tasks/:id/logs | GET | 获取实时计算日志（WebSocket推送） |
| /api/tasks/:id/results | GET | 获取计算结果数据 |
| /api/structure/parse | POST | 解析上传的CIF/POSCAR文件 |
| /api/structure/analyze-symmetry | POST | 分析晶体对称性，判断是否需要超胞 |
| /api/approval/pending | GET | 获取待审批任务列表 |
| /api/approval/:id/approve | POST | 审批通过（需指定审批层级） |
| /api/approval/:id/reject | POST | 驳回审批 |
| /api/approval/:id/archive | POST | 推送至材料数据库归档 |
| /api/statistics/dashboard | GET | 获取性能看板统计数据 |
| /api/statistics/radar | GET | 获取雷达图对比数据 |
| /api/statistics/daily-report | GET | 生成/获取日度报告 |
| /api/data/search | GET | 历史数据多条件检索 |
| /api/data/batch-scan | POST | 按温度范围批量扫描导出数据 |
| /api/data/export-report | POST | 生成并导出总结报告 |
| /api/admin/users | GET/POST | 用户管理 |
| /api/admin/groups | GET/POST | 课题组管理 |
| /api/admin/monitor/queue | GET | 任务队列状态 |

## 5. 服务器架构图

```mermaid
graph TD
    A["客户端请求"] --> B["Nginx 反向代理"]
    B --> C["API 服务集群"]
    C --> D["任务管理服务"]
    C --> E["计算引擎服务"]
    C --> F["审批工作流服务"]
    C --> G["通知服务"]
    C --> H["统计报表服务"]
    
    D --> I["任务状态机<br/>(XState)"]
    D --> J["任务队列<br/>(Bull + Redis)"]
    J --> K["工作进程池"]
    
    E --> L["晶体结构解析器"]
    E --> M["对称性分析器"]
    E --> N["声子计算引擎<br/>(Mock/真实计算)"]
    E --> O["虚频检测与自动调整模块"]
    E --> P["热力学积分器"]
    
    F --> Q["审批状态机"]
    F --> R["异常预警模块<br/>(连续3次虚频检测)"]
    
    G --> S["邮件通知"]
    G --> T["站内信通知"]
    
    H --> U["雷达图生成器"]
    H --> V["日度报告生成器"]
    
    I --> W[(PostgreSQL)]
    L --> W
    Q --> W
    N --> X[(文件存储)]
    N --> Y[(InfluxDB 时序数据)]
    J --> Z[(Redis)]
```

## 6. 数据模型

### 6.1 ER图
```mermaid
erDiagram
    USERS ||--o{ TASKS : "创建"
    USERS ||--o{ APPROVALS : "审批"
    RESEARCH_GROUPS ||--o{ USERS : "包含"
    RESEARCH_GROUPS ||--o{ TASKS : "关联"
    TASKS ||--|| CRYSTAL_STRUCTURES : "包含"
    TASKS ||--|| CALCULATION_PARAMETERS : "配置"
    TASKS ||--o| CALCULATION_RESULTS : "产生"
    TASKS ||--|| APPROVALS : "关联"
    TASKS ||--o{ CALCULATION_LOGS : "生成"
    TASKS ||--o{ AMPLITUDE_ADJUSTMENTS : "记录"
    CALCULATION_RESULTS ||--|| PHONON_DISPERSIONS : "包含"
    CALCULATION_RESULTS ||--|| DOS_DATA : "包含"
    CALCULATION_RESULTS ||--o{ THERMODYNAMIC_POINTS : "包含"
    
    USERS {
        uuid id PK
        string email
        string name
        string role
        uuid research_group_id FK
        string password_hash
        datetime created_at
    }
    
    RESEARCH_GROUPS {
        uuid id PK
        string name
        uuid leader_id FK
        int consecutive_imaginary_count
        boolean is_suspended
        datetime suspended_at
    }
    
    TASKS {
        uuid id PK
        string name
        uuid user_id FK
        uuid research_group_id FK
        string status
        decimal progress
        int imaginary_frequency_count
        int amplitude_adjustment_count
        boolean has_unresolved_imaginary_freq
        datetime created_at
        datetime updated_at
    }
    
    CRYSTAL_STRUCTURES {
        uuid id PK
        uuid task_id FK
        string formula
        string space_group
        int space_group_number
        json lattice_parameters
        json atoms
        boolean needs_supercell
        json supercell_size
        string cif_file_path
    }
    
    CALCULATION_PARAMETERS {
        uuid id PK
        uuid task_id FK
        decimal displacement_amplitude
        json amplitude_range
        int max_adjustments
        string supercell_strategy
        json supercell_size
        json temperature_range
        decimal temperature_step
        string calculation_precision
    }
    
    AMPLITUDE_ADJUSTMENTS {
        uuid id PK
        uuid task_id FK
        int attempt_number
        decimal amplitude
        decimal min_imaginary_frequency
        datetime created_at
    }
    
    CALCULATION_RESULTS {
        uuid id PK
        uuid task_id FK
        json phonon_dispersion
        json dos_data
        json thermodynamic_data
        datetime calculated_at
    }
    
    APPROVALS {
        uuid id PK
        uuid task_id FK
        string status
        uuid leader_id FK
        datetime leader_approved_at
        string leader_comments
        uuid director_id FK
        datetime director_approved_at
        string director_comments
        boolean archived
        datetime archived_at
    }
    
    CALCULATION_LOGS {
        uuid id PK
        uuid task_id FK
        string level
        string message
        datetime timestamp
    }
```

### 6.2 DDL语句
```sql
-- 课题组表
CREATE TABLE research_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    leader_id UUID REFERENCES users(id),
    consecutive_imaginary_count INTEGER DEFAULT 0,
    is_suspended BOOLEAN DEFAULT false,
    suspended_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 用户表
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('researcher', 'leader', 'director', 'chair', 'admin')),
    research_group_id UUID REFERENCES research_groups(id),
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 任务表
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    user_id UUID REFERENCES users(id) NOT NULL,
    research_group_id UUID REFERENCES research_groups(id) NOT NULL,
    status VARCHAR(30) NOT NULL,
    progress DECIMAL(5,2) DEFAULT 0,
    imaginary_frequency_count INTEGER DEFAULT 0,
    amplitude_adjustment_count INTEGER DEFAULT 0,
    has_unresolved_imaginary_freq BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 晶体结构表
CREATE TABLE crystal_structures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
    formula VARCHAR(100) NOT NULL,
    space_group VARCHAR(20) NOT NULL,
    space_group_number INTEGER NOT NULL,
    lattice_parameters JSONB NOT NULL,
    atoms JSONB NOT NULL,
    needs_supercell BOOLEAN DEFAULT false,
    supercell_size JSONB,
    cif_file_path VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 计算参数表
CREATE TABLE calculation_parameters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
    displacement_amplitude DECIMAL(8,4) NOT NULL,
    amplitude_range JSONB NOT NULL,
    max_adjustments INTEGER DEFAULT 5,
    supercell_strategy VARCHAR(10) NOT NULL,
    supercell_size JSONB NOT NULL,
    temperature_range JSONB NOT NULL,
    temperature_step DECIMAL(8,2) NOT NULL,
    calculation_precision VARCHAR(10) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 振幅调整历史表
CREATE TABLE amplitude_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
    attempt_number INTEGER NOT NULL,
    amplitude DECIMAL(8,4) NOT NULL,
    min_imaginary_frequency DECIMAL(10,4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 计算结果表
CREATE TABLE calculation_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
    phonon_dispersion JSONB NOT NULL,
    dos_data JSONB NOT NULL,
    thermodynamic_data JSONB NOT NULL,
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 审批表
CREATE TABLE approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
    status VARCHAR(20) NOT NULL,
    leader_id UUID REFERENCES users(id),
    leader_approved_at TIMESTAMP,
    leader_comments TEXT,
    director_id UUID REFERENCES users(id),
    director_approved_at TIMESTAMP,
    director_comments TEXT,
    archived BOOLEAN DEFAULT false,
    archived_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 计算日志表
CREATE TABLE calculation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
    level VARCHAR(10) NOT NULL,
    message TEXT NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_group_id ON tasks(research_group_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_created_at ON tasks(created_at);
CREATE INDEX idx_approvals_status ON approvals(status);
CREATE INDEX idx_logs_task_id ON calculation_logs(task_id);
```
