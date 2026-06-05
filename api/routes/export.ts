import { Router, type Request, type Response } from 'express'
import { getPrisma } from '../lib/prisma.js'
import { TaskStatus } from '../../generated/prisma/enums.js'

const router = Router()

router.post('/thermodynamic', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      taskIds,
      temperatureFrom = 0,
      temperatureTo = 1000,
      temperatureStep = 10,
      format = 'json',
      includePhonon = false,
      includeStructure = false
    } = req.body

    if (!taskIds || !Array.isArray(taskIds) || taskIds.length === 0) {
      res.status(400).json({
        success: false,
        error: '请提供要导出的任务ID列表'
      })
      return
    }

    const prisma = await getPrisma()

    const tasks = await prisma.calculationTask.findMany({
      where: {
        id: {
          in: taskIds
        },
        status: TaskStatus.COMPLETED
      },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        },
        researchGroup: {
          select: {
            name: true
          }
        },
        crystalStructure: true
      }
    })

    if (tasks.length === 0) {
      res.status(404).json({
        success: false,
        error: '未找到已完成的计算任务'
      })
      return
    }

    const exportedData = tasks.map(task => {
      const results = task.results as any
      const thermoData = results?.thermodynamicProperties || []

      const filteredThermoData = thermoData.filter((item: any) => {
        const temp = item.temperature
        return temp >= temperatureFrom && temp <= temperatureTo &&
          temp % temperatureStep === 0
      })

      const taskData: any = {
        taskId: task.id,
        taskName: task.name,
        formula: task.crystalStructure.formula,
        spaceGroup: task.crystalStructure.spaceGroup,
        spaceGroupNumber: task.crystalStructure.spaceGroupNumber,
        researcher: task.user.name,
        researchGroup: task.researchGroup.name,
        createdAt: task.createdAt,
        completedAt: task.updatedAt,
        thermodynamicProperties: filteredThermoData
      }

      if (includePhonon) {
        taskData.phononDispersion = results?.phononDispersion
        taskData.densityOfStates = results?.densityOfStates
      }

      if (includeStructure) {
        taskData.structure = {
          lattice: task.crystalStructure.lattice,
          atoms: task.crystalStructure.atoms,
          needsSupercell: task.crystalStructure.needsSupercell,
          supercellMatrix: task.crystalStructure.supercellMatrix
        }
      }

      taskData.calculationParameters = {
        amplitude: task.amplitude,
        amplitudeAdjustmentCount: task.amplitudeAdjustmentCount,
        hasUnresolvedImaginaryFreq: task.hasUnresolvedImaginaryFreq,
        parameters: task.parameters
      }

      return taskData
    })

    let output: any

    if (format === 'csv') {
      const csvLines: string[] = []

      csvLines.push('task_id,task_name,formula,space_group,temperature(K),heat_capacity(J/mol·K),entropy(J/mol·K),free_energy(kJ/mol),internal_energy(kJ/mol)')

      exportedData.forEach(data => {
        data.thermodynamicProperties.forEach((item: any) => {
          csvLines.push([
            data.taskId,
            `"${data.taskName}"`,
            data.formula,
            data.spaceGroup,
            item.temperature,
            item.heatCapacity,
            item.entropy,
            item.freeEnergy,
            item.internalEnergy
          ].join(','))
        })
      })

      output = {
        format: 'csv',
        filename: `thermodynamic_data_${Date.now()}.csv`,
        content: csvLines.join('\n'),
        mimeType: 'text/csv'
      }
    } else {
      output = {
        format: 'json',
        filename: `thermodynamic_data_${Date.now()}.json`,
        content: JSON.stringify(exportedData, null, 2),
        mimeType: 'application/json'
      }
    }

    res.json({
      success: true,
      data: output
    })
  } catch (error) {
    console.error('[Export] 导出热力学数据错误:', error)
    res.status(500).json({
      success: false,
      error: '导出热力学数据失败'
    })
  }
})

router.post('/report', async (req: Request, res: Response): Promise<void> => {
  try {
    const { taskIds, reportType = 'summary', includeCharts = true } = req.body

    if (!taskIds || !Array.isArray(taskIds) || taskIds.length === 0) {
      res.status(400).json({
        success: false,
        error: '请提供要生成报告的任务ID列表'
      })
      return
    }

    const prisma = await getPrisma()

    const tasks = await prisma.calculationTask.findMany({
      where: {
        id: {
          in: taskIds
        },
        status: TaskStatus.COMPLETED
      },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        },
        researchGroup: {
          select: {
            name: true,
            leader: {
              select: {
                name: true
              }
            }
          }
        },
        crystalStructure: true,
        approval: {
          include: {
            leader: {
              select: {
                name: true
              }
            },
            director: {
              select: {
                name: true
              }
            }
          }
        }
      }
    })

    if (tasks.length === 0) {
      res.status(404).json({
        success: false,
        error: '未找到已完成的计算任务'
      })
      return
    }

    const now = new Date()
    const reportDate = now.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })

    const reportSections: any[] = []

    reportSections.push({
      type: 'header',
      content: {
        title: '晶格动力学计算报告',
        reportDate,
        reportType,
        generatedBy: '晶格动力学计算平台',
        taskCount: tasks.length
      }
    })

    const summaryStats = {
      totalTasks: tasks.length,
      totalResearchers: new Set(tasks.map(t => t.userId)).size,
      totalGroups: new Set(tasks.map(t => t.researchGroupId)).size,
      avgCompletionTime: 0,
      tasksWithImaginary: 0,
      totalAdjustments: 0
    }

    tasks.forEach(task => {
      if (task.hasUnresolvedImaginaryFreq) summaryStats.tasksWithImaginary++
      summaryStats.totalAdjustments += task.amplitudeAdjustmentCount
    })

    reportSections.push({
      type: 'summary',
      content: summaryStats
    })

    const taskSummaries = tasks.map(task => {
      const results = task.results as any
      const thermoData = results?.thermodynamicProperties || []
      const roomTempData = thermoData.find((t: any) => t.temperature === 300)

      return {
        taskId: task.id,
        taskName: task.name,
        formula: task.crystalStructure.formula,
        spaceGroup: `${task.crystalStructure.spaceGroup} (${task.crystalStructure.spaceGroupNumber})`,
        researcher: task.user.name,
        researchGroup: task.researchGroup.name,
        groupLeader: task.researchGroup.leader?.name,
        createdAt: task.createdAt,
        completedAt: task.updatedAt,
        hasImaginaryFreq: task.hasUnresolvedImaginaryFreq,
        imaginaryFreqCount: task.imaginaryFrequencyCount,
        minImaginaryFreq: task.minImaginaryFreq,
        amplitude: task.amplitude,
        amplitudeAdjustments: task.amplitudeAdjustmentCount,
        roomTempProperties: roomTempData ? {
          heatCapacity: roomTempData.heatCapacity,
          entropy: roomTempData.entropy,
          freeEnergy: roomTempData.freeEnergy,
          internalEnergy: roomTempData.internalEnergy
        } : null,
        approvalStatus: task.approval?.status,
        approvedBy: task.approval?.director?.name || task.approval?.leader?.name
      }
    })

    reportSections.push({
      type: 'tasks',
      content: taskSummaries
    })

    if (includeCharts) {
      const formulaDistribution: Record<string, number> = {}
      const groupDistribution: Record<string, number> = {}

      tasks.forEach(task => {
        formulaDistribution[task.crystalStructure.formula] =
          (formulaDistribution[task.crystalStructure.formula] || 0) + 1
        groupDistribution[task.researchGroup.name] =
          (groupDistribution[task.researchGroup.name] || 0) + 1
      })

      reportSections.push({
        type: 'charts',
        content: {
          formulaDistribution: Object.entries(formulaDistribution).map(([name, count]) => ({ name, count })),
          groupDistribution: Object.entries(groupDistribution).map(([name, count]) => ({ name, count })),
          imaginaryFreqStats: {
            total: summaryStats.tasksWithImaginary,
            percentage: ((summaryStats.tasksWithImaginary / summaryStats.totalTasks) * 100).toFixed(1)
          }
        }
      })
    }

    if (reportType === 'detailed') {
      tasks.forEach(task => {
        const results = task.results as any

        reportSections.push({
          type: 'detailed',
          content: {
            taskId: task.id,
            taskName: task.name,
            structure: {
              formula: task.crystalStructure.formula,
              spaceGroup: task.crystalStructure.spaceGroup,
              spaceGroupNumber: task.crystalStructure.spaceGroupNumber,
              lattice: task.crystalStructure.lattice,
              needsSupercell: task.crystalStructure.needsSupercell
            },
            calculationParams: {
              amplitude: task.amplitude,
              amplitudeAdjustmentCount: task.amplitudeAdjustmentCount,
              amplitudeAdjustmentHistory: task.amplitudeAdjustmentHistory,
              parameters: task.parameters
            },
            qualityMetrics: {
              hasUnresolvedImaginaryFreq: task.hasUnresolvedImaginaryFreq,
              imaginaryFrequencyCount: task.imaginaryFrequencyCount,
              minImaginaryFreq: task.minImaginaryFreq
            },
            results: {
              thermodynamicProperties: results?.thermodynamicProperties?.filter((t: any) => t.temperature % 50 === 0) || []
            },
            approval: task.approval ? {
              status: task.approval.status,
              leaderComments: task.approval.leaderComments,
              directorComments: task.approval.directorComments,
              leaderApprovedAt: task.approval.leaderApprovedAt,
              directorApprovedAt: task.approval.directorApprovedAt
            } : null
          }
        })
      })
    }

    reportSections.push({
      type: 'footer',
      content: {
        generatedAt: now.toISOString(),
        platform: '晶格动力学计算平台',
        disclaimer: '本报告由系统自动生成，数据仅供参考。'
      }
    })

    const report = {
      reportId: `report_${Date.now()}`,
      reportDate,
      reportType,
      sections: reportSections
    }

    const markdownContent = generateMarkdownReport(report)

    res.json({
      success: true,
      data: {
        report,
        markdown: markdownContent,
        filename: `calculation_report_${Date.now()}.md`,
        jsonContent: JSON.stringify(report, null, 2),
        jsonFilename: `calculation_report_${Date.now()}.json`
      }
    })
  } catch (error) {
    console.error('[Export] 生成报告错误:', error)
    res.status(500).json({
      success: false,
      error: '生成报告失败'
    })
  }
})

const generateMarkdownReport = (report: any): string => {
  let md = ''

  const header = report.sections.find((s: any) => s.type === 'header')
  if (header) {
    md += `# ${header.content.title}\n\n`
    md += `**报告日期**: ${header.content.reportDate}\n`
    md += `**报告类型**: ${header.content.reportType === 'summary' ? '摘要报告' : '详细报告'}\n`
    md += `**任务数量**: ${header.content.taskCount}\n\n`
    md += `---\n\n`
  }

  const summary = report.sections.find((s: any) => s.type === 'summary')
  if (summary) {
    md += `## 统计摘要\n\n`
    md += `| 指标 | 数值 |\n`
    md += `|------|------|\n`
    md += `| 总任务数 | ${summary.content.totalTasks} |\n`
    md += `| 涉及研究人员 | ${summary.content.totalResearchers} |\n`
    md += `| 涉及课题组 | ${summary.content.totalGroups} |\n`
    md += `| 存在虚频任务 | ${summary.content.tasksWithImaginary} |\n`
    md += `| 总振幅调整次数 | ${summary.content.totalAdjustments} |\n\n`
  }

  const tasks = report.sections.find((s: any) => s.type === 'tasks')
  if (tasks) {
    md += `## 任务列表\n\n`
    md += `| 任务名称 | 材料 | 空间群 | 研究人员 | 课题组 | 虚频 | 300K热容 |\n`
    md += `|----------|------|--------|----------|--------|------|----------|\n`
    tasks.content.forEach((task: any) => {
      md += `| ${task.taskName} | ${task.formula} | ${task.spaceGroup} | ${task.researcher} | ${task.researchGroup} | ${task.hasImaginaryFreq ? '是' : '否'} | ${task.roomTempProperties?.heatCapacity?.toFixed(4) || '-'} |\n`
    })
    md += `\n`
  }

  const charts = report.sections.find((s: any) => s.type === 'charts')
  if (charts) {
    md += `## 数据统计\n\n`
    md += `### 材料分布\n\n`
    charts.content.formulaDistribution.forEach((item: any) => {
      const maxCount = Math.max(...charts.content.formulaDistribution.map((i: any) => i.count))
      const bar = '█'.repeat(Math.min(Math.round((item.count / maxCount) * 20), 20))
      md += `- ${item.name}: ${bar} ${item.count}\n`
    })
    md += `\n`
    md += `### 课题组分布\n\n`
    charts.content.groupDistribution.forEach((item: any) => {
      const maxCount = Math.max(...charts.content.groupDistribution.map((i: any) => i.count))
      const bar = '█'.repeat(Math.min(Math.round((item.count / maxCount) * 20), 20))
      md += `- ${item.name}: ${bar} ${item.count}\n`
    })
    md += `\n`
  }

  const detailed = report.sections.filter((s: any) => s.type === 'detailed')
  if (detailed.length > 0) {
    md += `## 详细信息\n\n`
    detailed.forEach((section: any) => {
      const d = section.content
      md += `### ${d.taskName}\n\n`
      md += `**材料**: ${d.structure.formula}\n\n`
      md += `**空间群**: ${d.structure.spaceGroup} (${d.structure.spaceGroupNumber})\n\n`
      md += `**晶格参数**: a=${d.structure.lattice.a.toFixed(3)}Å, b=${d.structure.lattice.b.toFixed(3)}Å, c=${d.structure.lattice.c.toFixed(3)}Å\n\n`
      md += `**计算参数**:\n`
      md += `- 位移振幅: ${d.calculationParams.amplitude}\n`
      md += `- 振幅调整次数: ${d.calculationParams.amplitudeAdjustmentCount}\n\n`
      md += `**计算质量**:\n`
      md += `- 存在未解决虚频: ${d.qualityMetrics.hasUnresolvedImaginaryFreq ? '是' : '否'}\n`
      if (d.qualityMetrics.imaginaryFrequencyCount > 0) {
        md += `- 虚频数量: ${d.qualityMetrics.imaginaryFrequencyCount}\n`
        md += `- 最小虚频: ${d.qualityMetrics.minImaginaryFreq} cm⁻¹\n`
      }
      md += `\n`
      if (d.results.thermodynamicProperties.length > 0) {
        md += `**热力学性质(部分)**:\n\n`
        md += `| 温度(K) | 热容(J/mol·K) | 熵(J/mol·K) | 自由能(kJ/mol) |\n`
        md += `|---------|---------------|-------------|----------------|\n`
        d.results.thermodynamicProperties.forEach((item: any) => {
          md += `| ${item.temperature} | ${item.heatCapacity.toFixed(4)} | ${item.entropy.toFixed(4)} | ${item.freeEnergy.toFixed(4)} |\n`
        })
      }
      md += `\n---\n\n`
    })
  }

  const footer = report.sections.find((s: any) => s.type === 'footer')
  if (footer) {
    md += `---\n\n`
    md += `*本报告由晶格动力学计算平台自动生成于 ${footer.content.generatedAt}*\n`
    md += `*${footer.content.disclaimer}*\n`
  }

  return md
}

export default router
