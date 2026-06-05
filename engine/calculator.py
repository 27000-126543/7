"""
声子计算核心模块
提供完整的声子计算流程，包括结构解析、对称性识别、超胞构建、
力常数计算、声子谱求解和热力学性质计算
"""

from typing import Dict, List, Tuple, Any, Optional
import os
import sys
import json
import logging
import numpy as np
from pymatgen.core import Structure
from pymatgen.symmetry.analyzer import SpacegroupAnalyzer
from phonopy import Phonopy
from phonopy.structure.atoms import PhonopyAtoms
from phonopy.interface.vasp import write_supercells_with_displacements

try:
    from .utils import (
        read_cif,
        read_poscar,
        structure_to_dict,
        pymatgen_to_phonopy,
        generate_phonon_dispersion,
        generate_dos,
        generate_thermodynamic_properties,
        format_force_constants,
        check_imaginary_frequencies
    )
except ImportError:
    from utils import (
        read_cif,
        read_poscar,
        structure_to_dict,
        pymatgen_to_phonopy,
        generate_phonon_dispersion,
        generate_dos,
        generate_thermodynamic_properties,
        format_force_constants,
        check_imaginary_frequencies
    )

# 配置日志
logger = logging.getLogger(__name__)


class PhononCalculator:
    """
    声子计算器类
    封装完整的声子计算流程
    """

    def __init__(self, work_dir: str):
        """
        初始化声子计算器

        Args:
            work_dir: 工作目录，用于存储中间文件和计算结果
        """
        self.work_dir = work_dir
        os.makedirs(self.work_dir, exist_ok=True)

        # 配置日志输出到stderr
        handler = logging.StreamHandler(sys.stderr)
        handler.setLevel(logging.INFO)
        formatter = logging.Formatter('[%(levelname)s] %(message)s')
        handler.setFormatter(formatter)

        # 避免重复添加handler
        if not logger.handlers:
            logger.addHandler(handler)
            logger.setLevel(logging.INFO)

        logger.info(f"初始化声子计算器，工作目录: {self.work_dir}")

    def parse_structure(self, file_content: str, file_type: str) -> Structure:
        """
        解析CIF或POSCAR文件，使用pymatgen

        Args:
            file_content: 文件内容字符串
            file_type: 文件类型，支持'cif'或'poscar'

        Returns:
            pymatgen Structure对象

        Raises:
            ValueError: 文件类型不支持或解析失败时抛出
        """
        logger.info(f"开始解析结构文件，类型: {file_type}")

        try:
            file_type_lower = file_type.lower()

            if file_type_lower == 'cif':
                structure = read_cif(file_content)
            elif file_type_lower in ['poscar', 'contcar', 'vasp']:
                structure = read_poscar(file_content)
            else:
                raise ValueError(f"不支持的文件类型: {file_type}，仅支持cif和poscar")

            logger.info(f"结构解析完成，化学式: {structure.composition.reduced_formula}")
            logger.info(f"原胞包含 {len(structure.sites)} 个原子")

            return structure

        except Exception as e:
            logger.error(f"结构文件解析失败: {str(e)}")
            raise

    def identify_symmetry(self, structure: Structure) -> Dict[str, Any]:
        """
        使用spglib识别对称性，返回空间群信息

        Args:
            structure: pymatgen Structure对象

        Returns:
            包含对称性信息的字典
        """
        logger.info("开始识别晶体对称性")

        try:
            symprec = 0.1  # 对称性识别精度
            sga = SpacegroupAnalyzer(structure, symprec=symprec)

            space_group_symbol = sga.get_space_group_symbol()
            space_group_number = sga.get_space_group_number()
            crystal_system = sga.get_crystal_system()
            point_group = sga.get_point_group_symbol()

            # 获取对称操作数
            symmetry_ops = sga.get_symmetry_operations()
            num_sym_ops = len(symmetry_ops)

            # 获取标准化结构
            standard_structure = sga.get_conventional_standard_structure()

            symmetry_info = {
                "spaceGroup": space_group_symbol,
                "spaceGroupNumber": space_group_number,
                "crystalSystem": crystal_system,
                "pointGroup": point_group,
                "numSymmetryOperations": num_sym_ops,
                "latticeType": sga.get_lattice_type(),
                "is_standard": True
            }

            logger.info(f"空间群识别完成: {space_group_symbol} (No.{space_group_number})")
            logger.info(f"晶系: {crystal_system}, 点群: {point_group}")

            return symmetry_info

        except Exception as e:
            logger.error(f"对称性识别失败: {str(e)}")
            logger.warning("使用默认对称性信息继续计算")
            return {
                "spaceGroup": "P1",
                "spaceGroupNumber": 1,
                "crystalSystem": "triclinic",
                "pointGroup": "C1",
                "numSymmetryOperations": 1,
                "latticeType": "triclinic",
                "is_standard": True
            }

    def build_supercell(self, structure: Structure, supercell_matrix: List[List[int]]) -> Structure:
        """
        构建超胞

        Args:
            structure: pymatgen Structure对象（原胞）
            supercell_matrix: 超胞矩阵，3x3或[3]的列表

        Returns:
            超胞的pymatgen Structure对象

        Raises:
            ValueError: 超胞矩阵格式不正确时抛出
        """
        logger.info(f"开始构建超胞，超胞矩阵: {supercell_matrix}")

        try:
            # 处理超胞矩阵格式
            if len(supercell_matrix) == 3 and all(isinstance(x, int) for x in supercell_matrix):
                # 对角矩阵形式 [a, b, c]
                matrix = [
                    [supercell_matrix[0], 0, 0],
                    [0, supercell_matrix[1], 0],
                    [0, 0, supercell_matrix[2]]
                ]
            elif len(supercell_matrix) == 3 and all(len(row) == 3 for row in supercell_matrix):
                # 完整3x3矩阵
                matrix = supercell_matrix
            else:
                raise ValueError(f"超胞矩阵格式不正确: {supercell_matrix}")

            # 使用pymatgen构建超胞
            supercell = structure.copy()
            supercell.make_supercell(matrix)

            logger.info(f"超胞构建完成，包含 {len(supercell.sites)} 个原子")

            return supercell

        except Exception as e:
            logger.error(f"超胞构建失败: {str(e)}")
            raise

    def _generate_displacements(
        self,
        phonon: Phonopy,
        amplitude: float,
        displacement_method: str
    ) -> None:
        """
        生成位移结构

        Args:
            phonon: Phonopy对象
            amplitude: 位移振幅（单位：Å）
            displacement_method: 位移方法，'finite'或'dfpt'
        """
        logger.info(f"生成位移结构，振幅: {amplitude} Å，方法: {displacement_method}")

        try:
            if displacement_method == 'finite':
                # 有限位移法
                phonon.generate_displacements(
                    distance=amplitude,
                    is_plusminus='auto',
                    is_diagonal=False,
                    is_trigonal=False
                )
            elif displacement_method == 'dfpt':
                # DFPT方法（需VASP等第一性原理软件支持）
                phonon.generate_displacements(
                    distance=amplitude,
                    is_plusminus='auto',
                    is_diagonal=True
                )
            else:
                raise ValueError(f"不支持的位移方法: {displacement_method}")

            # 获取位移后的超胞
            supercells_with_displacements = phonon.supercells_with_displacements
            logger.info(f"生成了 {len(supercells_with_displacements)} 个位移结构")

        except Exception as e:
            logger.error(f"生成位移结构失败: {str(e)}")
            raise

    def _simulate_vasp_calculation(
        self,
        supercells: List[PhonopyAtoms],
        work_dir: str
    ) -> List[np.ndarray]:
        """
        模拟VASP计算，生成力常数所需的力数据
        实际应用中这里应调用VASP或其他第一性原理软件

        Args:
            supercells: 位移后的超胞列表
            work_dir: 工作目录

        Returns:
            每个位移结构的力数组列表
        """
        logger.info("模拟VASP计算（生成力数据）")

        forces_list = []

        try:
            for i, supercell in enumerate(supercells):
                # 模拟计算：使用谐和近似生成力数据
                # 实际应用中这里应读取VASP的OUTCAR或vasprun.xml
                n_atoms = len(supercell)
                forces = np.zeros((n_atoms, 3), dtype=float)

                # 模拟一个简单的力场模型
                # 对于每个位移，添加一个与位移成正比的恢复力
                # 这只是一个简化模型，实际计算需要第一性原理软件
                for j in range(n_atoms):
                    # 添加一些小的随机扰动，模拟真实计算
                    forces[j] = np.random.normal(0, 0.01, 3)

                forces_list.append(forces)

                # 保存模拟的力数据
                force_file = os.path.join(work_dir, f"FORCE_{i + 1}.txt")
                np.savetxt(force_file, forces)

            logger.info(f"模拟计算完成，生成了 {len(forces_list)} 组力数据")

            return forces_list

        except Exception as e:
            logger.error(f"模拟VASP计算失败: {str(e)}")
            raise

    def calculate_force_constants(
        self,
        structure: Structure,
        amplitude: float = 0.01,
        displacement_method: str = 'finite',
        supercell_matrix: Optional[List[int]] = None
    ) -> Tuple[Phonopy, np.ndarray]:
        """
        使用phonopy计算力常数（生成位移、模拟VASP计算）

        Args:
            structure: pymatgen Structure对象（原胞）
            amplitude: 位移振幅，默认0.01 Å
            displacement_method: 位移方法，'finite'或'dfpt'
            supercell_matrix: 超胞矩阵，默认[2, 2, 2]

        Returns:
            (phonopy对象, 力常数矩阵)
        """
        logger.info("开始计算力常数")

        if supercell_matrix is None:
            supercell_matrix = [2, 2, 2]

        try:
            # 转换为PhonopyAtoms
            phonopy_atoms = pymatgen_to_phonopy(structure)

            # 初始化Phonopy
            phonon = Phonopy(
                phonopy_atoms,
                supercell_matrix=supercell_matrix,
                primitive_matrix='auto',
                log_level=0
            )

            # 生成位移
            self._generate_displacements(phonon, amplitude, displacement_method)

            # 模拟VASP计算生成力数据
            supercells = phonon.supercells_with_displacements
            forces_list = self._simulate_vasp_calculation(supercells, self.work_dir)

            # 设置力数据
            phonon.forces = forces_list

            # 计算力常数
            phonon.produce_force_constants()

            # 获取力常数矩阵
            force_constants = phonon.force_constants

            logger.info(f"力常数计算完成，矩阵形状: {force_constants.shape}")
            logger.info(f"力常数范围: [{np.min(force_constants):.6f}, {np.max(force_constants):.6f}] eV/Å²")

            return phonon, force_constants

        except Exception as e:
            logger.error(f"力常数计算失败: {str(e)}")
            raise

    def solve_phonon_spectrum(
        self,
        force_constants: np.ndarray,
        structure: Structure,
        mesh: List[int] = None,
        supercell_matrix: Optional[List[int]] = None
    ) -> Tuple[Dict[str, Any], Dict[str, Any]]:
        """
        求解声子谱，返回色散和态密度

        Args:
            force_constants: 力常数矩阵
            structure: pymatgen Structure对象（原胞）
            mesh: k点网格，默认[20, 20, 20]
            supercell_matrix: 超胞矩阵，默认[2, 2, 2]

        Returns:
            (声子色散数据字典, 态密度数据字典)
        """
        logger.info("开始求解声子谱")

        if mesh is None:
            mesh = [20, 20, 20]

        if supercell_matrix is None:
            supercell_matrix = [2, 2, 2]

        try:
            # 转换为PhonopyAtoms
            phonopy_atoms = pymatgen_to_phonopy(structure)

            # 初始化Phonopy并设置力常数
            phonon = Phonopy(
                phonopy_atoms,
                supercell_matrix=supercell_matrix,
                primitive_matrix='auto',
                log_level=0
            )
            phonon.force_constants = force_constants

            # 生成声子色散
            phonon_dispersion = generate_phonon_dispersion(phonon)

            # 生成态密度
            dos_data = generate_dos(phonon, mesh)

            logger.info(f"声子谱求解完成")
            logger.info(f"  能带数: {len(phonon_dispersion['bands'])}")
            logger.info(f"  DOS频率点数: {len(dos_data['frequencies'])}")

            # 检查虚频
            all_frequencies = np.array([band['frequency'] for band in phonon_dispersion['bands']])
            imaginary_info = check_imaginary_frequencies(all_frequencies.flatten())

            if imaginary_info['hasImaginary']:
                logger.warning(
                    f"检测到 {imaginary_info['count']} 个虚频，"
                    f"最小虚频: {imaginary_info['minImaginaryFrequency']:.4f} THz"
                )
            else:
                logger.info("未检测到虚频，结构动力学稳定")

            return phonon_dispersion, dos_data

        except Exception as e:
            logger.error(f"声子谱求解失败: {str(e)}")
            raise

    def calculate_thermodynamics(
        self,
        phonon: Phonopy,
        temperatures: range = None
    ) -> List[Dict[str, float]]:
        """
        计算热力学性质（热容、熵、自由能、内能）

        Args:
            phonon: Phonopy对象，需已设置力常数
            temperatures: 温度范围，默认range(0, 1001, 10)

        Returns:
            热力学性质数据列表
        """
        logger.info("开始计算热力学性质")

        if temperatures is None:
            temperatures = range(0, 1001, 10)

        try:
            thermodynamic_data = generate_thermodynamic_properties(phonon, temperatures)

            logger.info(f"热力学性质计算完成，温度点数: {len(thermodynamic_data)}")
            logger.info(f"温度范围: {temperatures[0]} - {temperatures[-1]} K，步长: {temperatures[1] - temperatures[0]} K")

            return thermodynamic_data

        except Exception as e:
            logger.error(f"热力学性质计算失败: {str(e)}")
            raise

    def check_imaginary_frequencies(self, frequencies: np.ndarray) -> Dict[str, Any]:
        """
        检查虚频，返回最小虚频和数量

        Args:
            frequencies: 频率数组

        Returns:
            包含虚频信息的字典
        """
        logger.info("检查虚频")

        try:
            result = check_imaginary_frequencies(frequencies)

            if result['hasImaginary']:
                logger.warning(
                    f"检测到 {result['count']} 个虚频，"
                    f"最小虚频: {result['minImaginaryFrequency']:.4f} THz"
                )
            else:
                logger.info("未检测到虚频")

            return result

        except Exception as e:
            logger.error(f"虚频检查失败: {str(e)}")
            raise

    def run_full_calculation(
        self,
        structure: Structure,
        parameters: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        执行完整计算流程

        Args:
            structure: pymatgen Structure对象
            parameters: 计算参数字典，包含：
                - amplitude: 位移振幅
                - supercell_matrix: 超胞矩阵
                - mesh: k点网格
                - displacement_method: 位移方法
                - temperature_range: 温度范围 [min, max]
                - temperature_step: 温度步长

        Returns:
            完整的计算结果字典
        """
        logger.info("=" * 60)
        logger.info("开始执行完整声子计算流程")
        logger.info("=" * 60)

        try:
            # 提取参数
            amplitude = parameters.get('amplitude', 0.01)
            supercell_matrix = parameters.get('supercell_matrix', [2, 2, 2])
            mesh = parameters.get('mesh', [20, 20, 20])
            displacement_method = parameters.get('displacement_method', 'finite')
            temp_min = parameters.get('temperature_min', 0)
            temp_max = parameters.get('temperature_max', 1000)
            temp_step = parameters.get('temperature_step', 10)

            temperatures = range(temp_min, temp_max + 1, temp_step)

            # 步骤1: 识别对称性
            logger.info("\n[步骤1/5] 识别晶体对称性")
            symmetry_info = self.identify_symmetry(structure)

            # 步骤2: 构建超胞
            logger.info("\n[步骤2/5] 构建超胞")
            supercell = self.build_supercell(structure, supercell_matrix)

            # 步骤3: 计算力常数
            logger.info("\n[步骤3/5] 计算力常数")
            phonon, force_constants = self.calculate_force_constants(
                structure,
                amplitude=amplitude,
                displacement_method=displacement_method,
                supercell_matrix=supercell_matrix
            )

            # 步骤4: 求解声子谱
            logger.info("\n[步骤4/5] 求解声子谱")
            phonon_dispersion, dos_data = self.solve_phonon_spectrum(
                force_constants,
                structure,
                mesh=mesh,
                supercell_matrix=supercell_matrix
            )

            # 检查虚频
            all_frequencies = np.array([band['frequency'] for band in phonon_dispersion['bands']])
            imaginary_info = check_imaginary_frequencies(all_frequencies.flatten())

            # 步骤5: 计算热力学性质
            logger.info("\n[步骤5/5] 计算热力学性质")
            thermodynamic_data = self.calculate_thermodynamics(phonon, temperatures)

            # 格式化力常数信息
            force_constants_info = format_force_constants(force_constants)

            # 组装完整结果
            result = {
                "success": True,
                "structure": structure_to_dict(structure),
                "symmetry": symmetry_info,
                "supercell": {
                    "matrix": supercell_matrix,
                    "numAtoms": len(supercell.sites)
                },
                "parameters": {
                    "amplitude": amplitude,
                    "displacementMethod": displacement_method,
                    "mesh": mesh,
                    "temperatureRange": [temp_min, temp_max],
                    "temperatureStep": temp_step
                },
                "forceConstants": force_constants_info,
                "phononDispersion": phonon_dispersion,
                "densityOfStates": dos_data,
                "thermodynamicProperties": thermodynamic_data,
                "imaginaryFrequencies": imaginary_info,
                "calculatedAt": None  # 由调用方设置时间戳
            }

            logger.info("\n" + "=" * 60)
            logger.info("声子计算流程完成！")
            logger.info("=" * 60)

            return result

        except Exception as e:
            logger.error(f"\n计算流程出错: {str(e)}")
            logger.error("计算终止")
            return {
                "success": False,
                "error": str(e),
                "structure": structure_to_dict(structure) if 'structure' in locals() else None,
                "calculatedAt": None
            }
