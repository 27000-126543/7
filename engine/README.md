# 声子计算引擎

晶格动力学计算平台的Python计算引擎，基于pymatgen和phonopy实现完整的声子计算流程。

## 功能特性

- 支持CIF和POSCAR格式的晶体结构文件解析
- 自动识别晶体对称性（空间群、点群、晶系等）
- 超胞构建（支持对角矩阵和完整3x3矩阵）
- 力常数计算（有限位移法，模拟VASP计算）
- 声子色散谱求解（高对称路径自动生成）
- 声子态密度计算（总DOS和投影DOS）
- 热力学性质计算（热容、熵、自由能、内能）
- 虚频检测和分析
- 完整的错误处理和日志记录

## 安装依赖

```bash
pip install -r requirements.txt
```

## 文件结构

```
engine/
├── __init__.py          # 模块初始化文件（空）
├── calculator.py        # 核心计算类 PhononCalculator
├── utils.py             # 工具函数集合
├── main.py              # 命令行入口
├── test_calculator.py   # 测试脚本
├── requirements.txt     # Python依赖列表
└── README.md            # 本文档
```

## 使用方法

### 1. 命令行使用

```bash
cd engine

# 基本使用
python main.py --task-id task-001 --structure-file Si.cif

# 指定计算参数
python main.py \
    --task-id task-001 \
    --structure-file Si.poscar \
    --amplitude 0.01 \
    --supercell-matrix "2,2,2" \
    --mesh "20,20,20" \
    --temperature-min 0 \
    --temperature-max 1000 \
    --temperature-step 10

# 使用完整3x3超胞矩阵
python main.py \
    --task-id task-001 \
    --structure-file Si.cif \
    --supercell-matrix "2,0,0;0,2,0;0,0,2"
```

### 2. Python API使用

```python
from calculator import PhononCalculator

# 初始化计算器
calculator = PhononCalculator(work_dir="./work_dir")

# 解析结构文件
with open("Si.cif", "r") as f:
    content = f.read()
structure = calculator.parse_structure(content, "cif")

# 执行完整计算
parameters = {
    'amplitude': 0.01,
    'supercell_matrix': [2, 2, 2],
    'mesh': [20, 20, 20],
    'displacement_method': 'finite',
    'temperature_min': 0,
    'temperature_max': 1000,
    'temperature_step': 10
}

result = calculator.run_full_calculation(structure, parameters)

# 输出结果
import json
print(json.dumps(result, indent=2, ensure_ascii=False))
```

### 3. 运行测试

```bash
# 运行完整的unittest测试套件
python test_calculator.py

# 运行简单测试（快速验证）
python test_calculator.py simple
```

## 命令行参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `--task-id` | string | 必填 | 任务ID |
| `--structure-file` | string | 必填 | 晶体结构文件路径 |
| `--amplitude` | float | 0.01 | 位移振幅（Å） |
| `--supercell-matrix` | string | "2,2,2" | 超胞矩阵，格式："a,b,c" 或 "a1,a2,a3;b1,b2,b3;c1,c2,c3" |
| `--mesh` | string | "20,20,20" | k点网格 |
| `--displacement-method` | string | "finite" | 位移方法：finite 或 dfpt |
| `--temperature-min` | int | 0 | 最小温度（K） |
| `--temperature-max` | int | 1000 | 最大温度（K） |
| `--temperature-step` | int | 10 | 温度步长（K） |
| `--work-dir` | string | 自动生成 | 工作目录 |

## 输出格式

计算结果以JSON格式输出到stdout，包含以下主要字段：

```json
{
  "success": true,
  "taskId": "task-001",
  "id": "result_task-001",
  "structure": {...},
  "symmetry": {...},
  "supercell": {...},
  "parameters": {...},
  "forceConstants": {...},
  "phononDispersion": {
    "highSymmetryPath": ["Γ", "X", "W", "K", "Γ", "L"],
    "qPoints": [0.0, 0.01, ...],
    "qPointLabels": [...],
    "bands": [
      {"frequency": [...], "hasImaginary": false},
      ...
    ],
    "imaginaryRegions": [...]
  },
  "densityOfStates": {
    "frequencies": [...],
    "totalDOS": [...],
    "projectedDOS": [...]
  },
  "thermodynamicProperties": [
    {
      "temperature": 0,
      "heatCapacity": 0,
      "entropy": 0,
      "freeEnergy": 0,
      "internalEnergy": 0
    },
    ...
  ],
  "imaginaryFrequencies": {
    "hasImaginary": false,
    "count": 0,
    "minImaginaryFrequency": 0.0
  },
  "calculatedAt": "2026-06-05T12:00:00.000000"
}
```

## 注意事项

1. **力常数计算**：当前实现使用模拟的力数据（简化模型），实际应用中需要调用VASP或其他第一性原理软件进行真实计算。

2. **虚频处理**：如果检测到虚频，可能需要：
   - 增大位移振幅
   - 增大超胞尺寸
   - 优化晶体结构（原子位置和晶格参数）

3. **性能考虑**：
   - 超胞越大，计算量越大
   - k点网格越密，DOS精度越高，但计算时间越长
   - 建议从较小的超胞和网格开始测试

4. **单位说明**：
   - 长度：Å（埃）
   - 频率：THz（太赫兹）
   - 温度：K（开尔文）
   - 热容/熵：J/(mol·K)
   - 自由能/内能：kJ/mol
   - 力常数：eV/Å²

## 与前端集成

计算结果的JSON格式与前端 `src/types/index.ts` 中的类型定义完全兼容：

- `PhononDispersionData` → `result.phononDispersion`
- `DOSData` → `result.densityOfStates`
- `ThermodynamicData[]` → `result.thermodynamicProperties`

前端可以通过 `python-shell` 模块调用此计算引擎：

```javascript
const { PythonShell } = require('python-shell');

const options = {
  mode: 'text',
  pythonPath: 'python3',
  scriptPath: '/path/to/engine',
  args: [
    '--task-id', taskId,
    '--structure-file', structureFile,
    '--amplitude', amplitude.toString(),
    '--supercell-matrix', supercellMatrix.join(','),
    '--mesh', mesh.join(',')
  ]
};

PythonShell.run('main.py', options, (err, results) => {
  if (err) throw err;
  const result = JSON.parse(results.join(''));
  // 处理计算结果
});
```
