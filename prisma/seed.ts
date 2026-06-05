import 'dotenv/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../generated/prisma/client.js';
import { UserRole, TaskStatus, ApprovalStatus } from '../generated/prisma/enums.js';

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || 'file:./dev.db'
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('开始清除现有数据...');
  
  // 关闭外键约束以便删除
  await prisma.$executeRaw`PRAGMA foreign_keys = OFF`;
  
  await prisma.materialDatabase.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.approval.deleteMany();
  await prisma.calculationTask.deleteMany();
  await prisma.crystalStructure.deleteMany();
  await prisma.user.deleteMany();
  await prisma.researchGroup.deleteMany();
  
  await prisma.$executeRaw`PRAGMA foreign_keys = ON`;

  console.log('开始创建用户...');
  
  const passwordHash = '$2b$10$testpasswordhashforseeddata1234567890';
  
  const user1 = await prisma.user.create({
    data: {
      email: 'zhang.wei@materials.ac.cn',
      name: '张伟',
      passwordHash,
      role: UserRole.RESEARCHER,
    }
  });

  const user2 = await prisma.user.create({
    data: {
      email: 'li.si@lab.edu',
      name: '李四',
      passwordHash,
      role: UserRole.RESEARCHER,
    }
  });

  const user3 = await prisma.user.create({
    data: {
      email: 'wang.wu@lab.edu',
      name: '王五',
      passwordHash,
      role: UserRole.LEADER,
    }
  });

  const user4 = await prisma.user.create({
    data: {
      email: 'zhao.liu@lab.edu',
      name: '赵六',
      passwordHash,
      role: UserRole.RESEARCHER,
    }
  });

  const user5 = await prisma.user.create({
    data: {
      email: 'chen.qi@lab.edu',
      name: '陈七',
      passwordHash,
      role: UserRole.LEADER,
    }
  });

  const user6 = await prisma.user.create({
    data: {
      email: 'director@lab.edu',
      name: '周主任',
      passwordHash,
      role: UserRole.DIRECTOR,
    }
  });

  const user7 = await prisma.user.create({
    data: {
      email: 'chair@lab.edu',
      name: '吴学科带头人',
      passwordHash,
      role: UserRole.CHAIR,
    }
  });

  const user8 = await prisma.user.create({
    data: {
      email: 'admin@lab.edu',
      name: '系统管理员',
      passwordHash,
      role: UserRole.ADMIN,
    }
  });

  console.log('用户创建完成，共 8 个用户');

  console.log('开始创建课题组...');

  const group1 = await prisma.researchGroup.create({
    data: {
      name: '先进能源材料课题组',
      leaderId: user3.id,
      isSuspended: false,
      consecutiveImaginaryCount: 0,
    }
  });

  const group2 = await prisma.researchGroup.create({
    data: {
      name: '半导体光电材料课题组',
      leaderId: user5.id,
      isSuspended: false,
      consecutiveImaginaryCount: 2,
    }
  });

  const group3 = await prisma.researchGroup.create({
    data: {
      name: '超导材料课题组',
      leaderId: user3.id,
      isSuspended: true,
      consecutiveImaginaryCount: 3,
    }
  });

  const group4 = await prisma.researchGroup.create({
    data: {
      name: '行政组',
      leaderId: user6.id,
      isSuspended: false,
      consecutiveImaginaryCount: 0,
    }
  });

  console.log('课题组创建完成，共 4 个课题组');

  console.log('更新用户的课题组关联...');

  await prisma.user.update({ where: { id: user1.id }, data: { researchGroupId: group1.id } });
  await prisma.user.update({ where: { id: user2.id }, data: { researchGroupId: group1.id } });
  await prisma.user.update({ where: { id: user3.id }, data: { researchGroupId: group1.id } });
  await prisma.user.update({ where: { id: user4.id }, data: { researchGroupId: group2.id } });
  await prisma.user.update({ where: { id: user5.id }, data: { researchGroupId: group2.id } });
  await prisma.user.update({ where: { id: user6.id }, data: { researchGroupId: group4.id } });
  await prisma.user.update({ where: { id: user7.id }, data: { researchGroupId: group4.id } });
  await prisma.user.update({ where: { id: user8.id }, data: { researchGroupId: group4.id } });

  console.log('开始创建晶体结构...');

  const latticeMap: Record<string, any> = {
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

  const generateAtoms = (formula: string) => {
    const elements = formula.split(/(?=[A-Z])/).filter(e => e);
    return elements.flatMap((element, idx) => [
      { element, position: [0.25 + idx * 0.1, 0.25, 0.25], label: `${element}1` },
      { element, position: [0.75 - idx * 0.1, 0.75, 0.75], label: `${element}2` },
      { element, position: [0.25, 0.75 + idx * 0.1, 0.75], label: `${element}3` },
      { element, position: [0.75, 0.25 - idx * 0.1, 0.25], label: `${element}4` }
    ]);
  };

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

  const users = [user1, user2, user3, user4, user5, user1, user2, user3, user4, user5];
  const groups = [group1, group1, group1, group2, group2, group1, group1, group1, group2, group2];

  console.log('开始创建计算任务及相关数据...');

  for (let idx = 0; idx < materials.length; idx++) {
    const mat = materials[idx];
    const user = users[idx];
    const group = groups[idx];
    const status = statuses[idx];
    const isCompleted = status === TaskStatus.COMPLETED || status === TaskStatus.ERROR;
    const hasUnresolvedImaginary = mat.hasImaginary && mat.adjustmentCount >= 5;

    const lattice = latticeMap[mat.formula] || { a: 5.0, b: 5.0, c: 5.0, alpha: 90, beta: 90, gamma: 90 };
    const atoms = generateAtoms(mat.formula);
    const needsSupercell = mat.spaceGroupNumber < 100;

    const crystalStructure = await prisma.crystalStructure.create({
      data: {
        formula: mat.formula,
        spaceGroup: mat.spaceGroup,
        spaceGroupNumber: mat.spaceGroupNumber,
        lattice: lattice,
        atoms: atoms,
        needsSupercell,
        supercellMatrix: needsSupercell ? [[2, 0, 0], [0, 2, 0], [0, 0, 2]] : null,
        cifData: `data_${mat.formula}\n_chemical_formula_sum '${mat.formula}'\n_space_group_name_H-M '${mat.spaceGroup}'`,
        poscarData: `${mat.formula}\n1.0\n ${lattice.a} 0.0 0.0\n 0.0 ${lattice.b} 0.0\n 0.0 0.0 ${lattice.c}\n`
      }
    });

    const amplitudeAdjustmentHistory = Array.from({ length: mat.adjustmentCount }, (_, i) => ({
      id: `adj-${idx}-${i}`,
      attemptNumber: i + 1,
      amplitude: 0.01 + i * 0.005,
      minImaginaryFrequency: i < mat.adjustmentCount - 1 ? -1.8 + i * 0.3 : null,
      createdAt: new Date(Date.now() - 3600000 * (2 - i * 0.5)).toISOString()
    }));

    const params = {
      displacementAmplitude: 0.01 + mat.adjustmentCount * 0.005,
      amplitudeRange: [0.005, 0.03],
      maxAdjustments: 5,
      supercellStrategy: 'auto',
      supercellSize: needsSupercell ? [2, 2, 2] : [1, 1, 1],
      temperatureRange: [0, 1000],
      temperatureStep: 10,
      calculationPrecision: idx % 3 === 0 ? 'high' : idx % 3 === 1 ? 'medium' : 'low'
    };

    const qPoints = Array.from({ length: 100 }, (_, i) => i / 99);
    const numBands = mat.formula === 'Si' ? 6 : mat.formula === 'GaN' ? 12 : 9;
    const bands = Array.from({ length: numBands }, (_, bandIdx) => {
      const baseFreq = (bandIdx + 1) * 2;
      const frequencies = qPoints.map((q, i) => {
        let freq = baseFreq + Math.sin(q * Math.PI * 4) * 3 + Math.cos(q * Math.PI * 2) * 2;
        if (mat.hasImaginary && bandIdx === 0 && i > 30 && i < 50) {
          freq = -Math.abs(Math.sin((i - 30) / 20 * Math.PI)) * 2;
        }
        return parseFloat(freq.toFixed(3));
      });
      const hasImaginaryBand = frequencies.some((f: number) => f < 0);
      return { frequency: frequencies, hasImaginary: hasImaginaryBand };
    });

    const results = isCompleted ? {
      id: `result-${idx}`,
      taskId: `task-${idx + 1}`,
      phononDispersion: {
        highSymmetryPath: ['Γ', 'X', 'W', 'K', 'Γ', 'L'],
        qPoints,
        qPointLabels: [
          { position: 0, label: 'Γ' },
          { position: 0.2, label: 'X' },
          { position: 0.4, label: 'W' },
          { position: 0.6, label: 'K' },
          { position: 0.8, label: 'Γ' },
          { position: 1, label: 'L' }
        ],
        bands,
        imaginaryRegions: mat.hasImaginary ? [{ start: 0.3, end: 0.5, minFreq: -1.8 }] : []
      },
      densityOfStates: {
        frequencies: Array.from({ length: 200 }, (_, i) => i * 0.1),
        totalDOS: Array.from({ length: 200 }, (_, i) => {
          const f = i * 0.1;
          const peak1 = Math.exp(-Math.pow(f - 4, 2) / 2) * 5;
          const peak2 = Math.exp(-Math.pow(f - 8, 2) / 3) * 3;
          const peak3 = Math.exp(-Math.pow(f - 12, 2) / 2) * 4;
          return parseFloat((peak1 + peak2 + peak3 + Math.random() * 0.5).toFixed(4));
        }),
        projectedDOS: mat.formula.split(/(?=[A-Z])/).filter(e => e).map((element: string) => ({
          element,
          dos: Array.from({ length: 200 }, () => parseFloat((Math.random() * 5).toFixed(4)))
        }))
      },
      thermodynamicProperties: Array.from({ length: 101 }, (_, i) => {
        const T = i * 10;
        return {
          temperature: T,
          heatCapacity: parseFloat((T < 10 ? 0 : 3 * 8.314 * (1 - Math.exp(-T / 100))).toFixed(4)),
          entropy: parseFloat((T < 10 ? 0 : 3 * 8.314 * (Math.log(T / 100) + 1.5)).toFixed(4)),
          freeEnergy: parseFloat((-T * (T < 10 ? 0 : 3 * 8.314 * (Math.log(T / 100) + 1.5)) / 1000).toFixed(4)),
          internalEnergy: parseFloat((T * (T < 10 ? 0 : 3 * 8.314 * (Math.log(T / 100) + 1.5)) / 1000).toFixed(4))
        };
      }),
      calculatedAt: new Date(Date.now() - 3600000).toISOString()
    } : null;

    const logs = [
      { id: `log-${idx}-1`, level: 'info', message: '任务创建成功，等待提交', timestamp: new Date(Date.now() - 3600000 * 5).toISOString() },
      { id: `log-${idx}-2`, level: 'info', message: '开始解析晶体结构文件', timestamp: new Date(Date.now() - 3600000 * 4.5).toISOString() },
      { id: `log-${idx}-3`, level: 'info', message: '晶体结构解析完成，空间群识别成功', timestamp: new Date(Date.now() - 3600000 * 4).toISOString() },
      { id: `log-${idx}-4`, level: 'info', message: '计算完成，结果已生成', timestamp: new Date(Date.now() - 3600000 * 0.1).toISOString() }
    ];

    const task = await prisma.calculationTask.create({
      data: {
        name: `${mat.formula} 晶格动力学计算`,
        userId: user.id,
        researchGroupId: group.id,
        crystalStructureId: crystalStructure.id,
        status,
        progress: isCompleted ? 100 : (idx % 7 + 1) * 15,
        amplitude: 0.01 + mat.adjustmentCount * 0.005,
        amplitudeAdjustmentCount: mat.adjustmentCount,
        amplitudeAdjustmentHistory,
        imaginaryFrequencyCount: mat.hasImaginary ? 1 : 0,
        minImaginaryFreq: mat.hasImaginary ? -1.8 : null,
        hasUnresolvedImaginaryFreq: hasUnresolvedImaginary,
        parameters: params,
        results,
        logs,
      }
    });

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

    const approval = await prisma.approval.create({
      data: {
        taskId: task.id,
        status: approvalStatus,
        leaderId: approvalStatus !== ApprovalStatus.PENDING_LEADER ? group.leaderId : null,
        leaderApprovedAt: approvalStatus !== ApprovalStatus.PENDING_LEADER ? new Date(Date.now() - 86400000) : null,
        leaderComments: approvalStatus !== ApprovalStatus.PENDING_LEADER ? '虚频已消除，计算结果可靠' : null,
        directorId: approvalStatus === ApprovalStatus.APPROVED || approvalStatus === ApprovalStatus.ARCHIVED ? user6.id : null,
        directorApprovedAt: approvalStatus === ApprovalStatus.APPROVED || approvalStatus === ApprovalStatus.ARCHIVED ? new Date(Date.now() - 43200000) : null,
        directorComments: approvalStatus === ApprovalStatus.ARCHIVED ? '同意归档至材料数据库' : null,
        archived: approvalStatus === ApprovalStatus.ARCHIVED,
        archivedAt: approvalStatus === ApprovalStatus.ARCHIVED ? new Date(Date.now() - 3600000) : null,
      }
    });

    if (approvalStatus === ApprovalStatus.ARCHIVED) {
      await prisma.materialDatabase.create({
        data: {
          taskId: task.id,
          formula: mat.formula,
          spaceGroup: mat.spaceGroup,
          structureData: {
            lattice,
            atoms,
            spaceGroup: mat.spaceGroup,
            spaceGroupNumber: mat.spaceGroupNumber
          },
          phononData: results?.phononDispersion || {},
          thermodynamicData: results?.thermodynamicProperties || [],
          approvalId: approval.id,
          archivedBy: user6.id,
        }
      });
    }

    console.log(`任务 ${idx + 1}: ${mat.formula} 创建完成`);
  }

  console.log('开始创建通知...');

  await prisma.notification.createMany({
    data: [
      {
        userId: user1.id,
        type: 'success',
        title: '计算任务完成',
        message: '您的任务 "Si 晶格动力学计算" 已成功完成，请查看结果。',
        isRead: false,
      },
      {
        userId: user3.id,
        type: 'warning',
        title: '待审批任务提醒',
        message: '您有3个任务待审批，请及时处理。',
        isRead: false,
      },
      {
        userId: user5.id,
        type: 'error',
        title: '虚频检测警告',
        message: '任务 "TiO2 晶格动力学计算" 检测到不可消除虚频，已达最大调整次数。',
        isRead: false,
      },
      {
        userId: user7.id,
        type: 'error',
        title: '课题组异常预警',
        message: '超导材料课题组连续3次计算出现不可消除虚频，已自动暂停新任务。',
        isRead: true,
      },
      {
        userId: user6.id,
        type: 'info',
        title: '每日统计报告已生成',
        message: '2026-06-04 性能统计报告已生成，请查看性能看板。',
        isRead: true,
      }
    ]
  });

  console.log('所有数据初始化完成！');
  console.log(`
  统计信息:
  - 用户: 8 个
  - 课题组: 4 个
  - 晶体结构: 10 个
  - 计算任务: 10 个
  - 审批记录: 10 个
  - 材料数据库: 3 条
  - 通知: 5 条
  `);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
