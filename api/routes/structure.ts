import { Router, type Request, type Response } from 'express'

const router = Router()

const parseCIF = (cifData: string) => {
  const formulaMatch = cifData.match(/_chemical_formula_sum\s+['"]?([^'"\n]+)['"]?/i)
  const spaceGroupMatch = cifData.match(/_space_group_name_H-M\s+['"]?([^'"\n]+)['"]?/i)
  const spaceGroupNumberMatch = cifData.match(/_space_group_IT_number\s+(\d+)/i)

  const cellParams: Record<string, number> = {}
  const cellLengths = ['_cell_length_a', '_cell_length_b', '_cell_length_c']
  const cellAngles = ['_cell_angle_alpha', '_cell_angle_beta', '_cell_angle_gamma']

  cellLengths.forEach(param => {
    const match = cifData.match(new RegExp(`${param}\\s+([\\d.]+)`, 'i'))
    if (match) cellParams[param.replace('_cell_length_', '')] = parseFloat(match[1])
  })

  cellAngles.forEach(param => {
    const match = cifData.match(new RegExp(`${param}\\s+([\\d.]+)`, 'i'))
    if (match) cellParams[param.replace('_cell_angle_', '')] = parseFloat(match[1])
  })

  return {
    formula: formulaMatch ? formulaMatch[1].trim() : 'Unknown',
    spaceGroup: spaceGroupMatch ? spaceGroupMatch[1].trim() : 'P1',
    spaceGroupNumber: spaceGroupNumberMatch ? parseInt(spaceGroupNumberMatch[1]) : 1,
    lattice: {
      a: cellParams.a || 5.0,
      b: cellParams.b || 5.0,
      c: cellParams.c || 5.0,
      alpha: cellParams.alpha || 90,
      beta: cellParams.beta || 90,
      gamma: cellParams.gamma || 90
    }
  }
}

const parsePOSCAR = (poscarData: string) => {
  const lines = poscarData.trim().split('\n')
  if (lines.length < 5) {
    return {
      formula: 'Unknown',
      spaceGroup: 'P1',
      spaceGroupNumber: 1,
      lattice: { a: 5.0, b: 5.0, c: 5.0, alpha: 90, beta: 90, gamma: 90 },
      atoms: []
    }
  }

  const formula = lines[0].trim() || 'Unknown'
  const scale = parseFloat(lines[1]) || 1.0

  const latticeVectors = [
    lines[2].trim().split(/\s+/).map(Number),
    lines[3].trim().split(/\s+/).map(Number),
    lines[4].trim().split(/\s+/).map(Number)
  ]

  const a = Math.sqrt(
    latticeVectors[0][0] ** 2 + latticeVectors[0][1] ** 2 + latticeVectors[0][2] ** 2
  ) * scale
  const b = Math.sqrt(
    latticeVectors[1][0] ** 2 + latticeVectors[1][1] ** 2 + latticeVectors[1][2] ** 2
  ) * scale
  const c = Math.sqrt(
    latticeVectors[2][0] ** 2 + latticeVectors[2][1] ** 2 + latticeVectors[2][2] ** 2
  ) * scale

  const dot = (v1: number[], v2: number[]) => v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]
  const alpha = Math.acos(dot(latticeVectors[1], latticeVectors[2]) / (b * c / scale / scale)) * 180 / Math.PI
  const beta = Math.acos(dot(latticeVectors[0], latticeVectors[2]) / (a * c / scale / scale)) * 180 / Math.PI
  const gamma = Math.acos(dot(latticeVectors[0], latticeVectors[1]) / (a * b / scale / scale)) * 180 / Math.PI

  const atomLineIdx = lines.slice(5).findIndex(line => /^\d/.test(line.trim())) + 5
  const elements = lines[atomLineIdx - 1].trim().split(/\s+/)
  const counts = lines[atomLineIdx].trim().split(/\s+/).map(Number)

  const atoms: Array<{ element: string; position: number[]; label: string }> = []
  const coordStartIdx = atomLineIdx + 1
  let atomIdx = 0

  elements.forEach((element, elemIdx) => {
    for (let i = 0; i < counts[elemIdx]; i++) {
      if (coordStartIdx + atomIdx < lines.length) {
        const coords = lines[coordStartIdx + atomIdx].trim().split(/\s+/).map(Number)
        atoms.push({
          element,
          position: coords.slice(0, 3),
          label: `${element}${i + 1}`
        })
      }
      atomIdx++
    }
  })

  return {
    formula,
    spaceGroup: 'P1',
    spaceGroupNumber: 1,
    lattice: { a, b, c, alpha, beta, gamma },
    atoms
  }
}

const analyzeSymmetry = (spaceGroupNumber: number) => {
  const crystalSystem = (() => {
    if (spaceGroupNumber <= 2) return 'triclinic'
    if (spaceGroupNumber <= 15) return 'monoclinic'
    if (spaceGroupNumber <= 74) return 'orthorhombic'
    if (spaceGroupNumber <= 142) return 'tetragonal'
    if (spaceGroupNumber <= 167) return 'trigonal'
    if (spaceGroupNumber <= 194) return 'hexagonal'
    return 'cubic'
  })()

  const pointGroup = (() => {
    if (spaceGroupNumber <= 2) return 'C1'
    if (spaceGroupNumber <= 5) return 'Cs'
    if (spaceGroupNumber <= 9) return 'C2'
    if (spaceGroupNumber <= 15) return 'C2h'
    if (spaceGroupNumber <= 24) return 'C2v'
    if (spaceGroupNumber <= 46) return 'D2'
    if (spaceGroupNumber <= 74) return 'D2h'
    if (spaceGroupNumber <= 88) return 'C4'
    if (spaceGroupNumber <= 122) return 'D4'
    if (spaceGroupNumber <= 142) return 'D4h'
    if (spaceGroupNumber <= 146) return 'C3'
    if (spaceGroupNumber <= 161) return 'D3'
    if (spaceGroupNumber <= 167) return 'D3d'
    if (spaceGroupNumber <= 176) return 'C6'
    if (spaceGroupNumber <= 186) return 'C6v'
    if (spaceGroupNumber <= 194) return 'D6h'
    if (spaceGroupNumber <= 206) return 'T'
    if (spaceGroupNumber <= 220) return 'Th'
    if (spaceGroupNumber <= 229) return 'O'
    if (spaceGroupNumber <= 230) return 'Oh'
    return 'Unknown'
  })()

  return {
    crystalSystem,
    pointGroup,
    spaceGroupNumber,
    isCentrosymmetric: [2, 10, 11, 12, 13, 14, 15, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 83, 84, 85, 86, 87, 88, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 147, 148, 162, 163, 164, 165, 166, 167, 175, 176, 191, 192, 193, 194, 200, 201, 202, 203, 204, 205, 206, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230].includes(spaceGroupNumber),
    hasInversionCenter: [2, 10, 11, 12, 13, 14, 15, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 83, 84, 85, 86, 87, 88, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 147, 148, 162, 163, 164, 165, 166, 167, 175, 176, 191, 192, 193, 194, 200, 201, 202, 203, 204, 205, 206, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230].includes(spaceGroupNumber),
    numberOfSymmetryOperations: (() => {
      if (spaceGroupNumber <= 2) return 1
      if (spaceGroupNumber <= 9) return 2
      if (spaceGroupNumber <= 15) return 4
      if (spaceGroupNumber <= 74) return 8
      if (spaceGroupNumber <= 142) return 16
      if (spaceGroupNumber <= 194) return 24
      return 48
    })()
  }
}

router.post('/parse', async (req: Request, res: Response): Promise<void> => {
  try {
    const { cifData, poscarData, fileName } = req.body

    if (!cifData && !poscarData) {
      res.status(400).json({
        success: false,
        error: '请提供CIF或POSCAR文件内容'
      })
      return
    }

    let parsedStructure
    let fileType = 'unknown'

    if (cifData) {
      parsedStructure = parseCIF(cifData)
      fileType = 'cif'
    } else if (poscarData) {
      parsedStructure = parsePOSCAR(poscarData)
      fileType = 'poscar'
    }

    const elements = parsedStructure.formula.split(/(?=[A-Z])/).filter(e => e)
    const defaultAtoms = elements.flatMap((element, idx) => [
      { element, position: [0.25 + idx * 0.1, 0.25, 0.25], label: `${element}1` },
      { element, position: [0.75 - idx * 0.1, 0.75, 0.75], label: `${element}2` },
      { element, position: [0.25, 0.75 + idx * 0.1, 0.75], label: `${element}3` },
      { element, position: [0.75, 0.25 - idx * 0.1, 0.25], label: `${element}4` }
    ])

    const symmetry = analyzeSymmetry(parsedStructure.spaceGroupNumber)

    const needsSupercell = parsedStructure.spaceGroupNumber < 100
    const suggestedSupercell = needsSupercell
      ? [[2, 0, 0], [0, 2, 0], [0, 0, 2]]
      : [[1, 0, 0], [0, 1, 0], [0, 0, 1]]

    const structure = {
      formula: parsedStructure.formula,
      spaceGroup: parsedStructure.spaceGroup,
      spaceGroupNumber: parsedStructure.spaceGroupNumber,
      lattice: parsedStructure.lattice,
      atoms: parsedStructure.atoms && parsedStructure.atoms.length > 0 ? parsedStructure.atoms : defaultAtoms,
      needsSupercell,
      supercellMatrix: suggestedSupercell,
      cifData,
      poscarData,
      fileName,
      fileType
    }

    res.json({
      success: true,
      data: {
        structure,
        symmetry
      }
    })
  } catch (error) {
    console.error('[Structure] 解析文件错误:', error)
    res.status(500).json({
      success: false,
      error: '文件解析失败，请检查文件格式'
    })
  }
})

router.post('/analyze-symmetry', async (req: Request, res: Response): Promise<void> => {
  try {
    const { spaceGroupNumber, spaceGroup } = req.body

    if (spaceGroupNumber === undefined && !spaceGroup) {
      res.status(400).json({
        success: false,
        error: '请提供空间群号或空间群名称'
      })
      return
    }

    let sgNumber = spaceGroupNumber

    if (!sgNumber && spaceGroup) {
      const spaceGroupMap: Record<string, number> = {
        'P1': 1,
        'P-1': 2,
        'P2': 3,
        'P21': 4,
        'C2': 5,
        'Pm': 6,
        'Pc': 7,
        'Cm': 8,
        'Cc': 9,
        'P2/m': 10,
        'P21/m': 11,
        'C2/m': 12,
        'P2/c': 13,
        'P21/c': 14,
        'C2/c': 15,
        'Fm-3m': 225,
        'Fd-3m': 227,
        'P63mc': 186,
        'P63/mmc': 194,
        'P42/mnm': 136
      }
      sgNumber = spaceGroupMap[spaceGroup] || 1
    }

    const symmetry = analyzeSymmetry(sgNumber)

    res.json({
      success: true,
      data: symmetry
    })
  } catch (error) {
    console.error('[Structure] 对称性分析错误:', error)
    res.status(500).json({
      success: false,
      error: '对称性分析失败'
    })
  }
})

router.post('/suggest-supercell', async (req: Request, res: Response): Promise<void> => {
  try {
    const { spaceGroupNumber, lattice, minAtoms = 20, maxAtoms = 200 } = req.body

    if (!lattice) {
      res.status(400).json({
        success: false,
        error: '请提供晶格参数'
      })
      return
    }

    const sgNumber = spaceGroupNumber || 1

    const baseSize = sgNumber < 50 ? 2 : sgNumber < 150 ? 2 : 1

    const volume = lattice.a * lattice.b * lattice.c *
      Math.sqrt(1 - Math.cos(lattice.alpha * Math.PI / 180) ** 2 -
        Math.cos(lattice.beta * Math.PI / 180) ** 2 -
        Math.cos(lattice.gamma * Math.PI / 180) ** 2 +
        2 * Math.cos(lattice.alpha * Math.PI / 180) *
        Math.cos(lattice.beta * Math.PI / 180) *
        Math.cos(lattice.gamma * Math.PI / 180))

    const atomDensity = 0.1
    const estimatedAtoms = volume * atomDensity

    let scaleX = baseSize, scaleY = baseSize, scaleZ = baseSize
    let totalAtoms = estimatedAtoms * scaleX * scaleY * scaleZ

    while (totalAtoms < minAtoms && Math.max(scaleX, scaleY, scaleZ) < 4) {
      if (lattice.a <= lattice.b && lattice.a <= lattice.c) scaleX++
      else if (lattice.b <= lattice.c) scaleY++
      else scaleZ++
      totalAtoms = estimatedAtoms * scaleX * scaleY * scaleZ
    }

    while (totalAtoms > maxAtoms && Math.min(scaleX, scaleY, scaleZ) > 1) {
      if (lattice.a >= lattice.b && lattice.a >= lattice.c) scaleX = Math.max(1, scaleX - 1)
      else if (lattice.b >= lattice.c) scaleY = Math.max(1, scaleY - 1)
      else scaleZ = Math.max(1, scaleZ - 1)
      totalAtoms = estimatedAtoms * scaleX * scaleY * scaleZ
    }

    const supercellMatrix = [
      [scaleX, 0, 0],
      [0, scaleY, 0],
      [0, 0, scaleZ]
    ]

    res.json({
      success: true,
      data: {
        supercellMatrix,
        supercellSize: [scaleX, scaleY, scaleZ],
        estimatedAtoms: Math.round(totalAtoms),
        originalVolume: volume,
        supercellVolume: volume * scaleX * scaleY * scaleZ,
        reason: sgNumber < 100
          ? '低对称性空间群，建议使用2x2x2超胞以获得准确的力常数'
          : '高对称性空间群，可使用原胞计算以节省计算资源'
      }
    })
  } catch (error) {
    console.error('[Structure] 超胞建议错误:', error)
    res.status(500).json({
      success: false,
      error: '超胞建议计算失败'
    })
  }
})

export default router
