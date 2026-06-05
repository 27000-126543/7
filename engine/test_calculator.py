#!/usr/bin/env python3
"""
声子计算器测试脚本
使用Si晶体结构验证完整的计算流程
"""

import sys
import os
import tempfile
import json
import unittest
from typing import Dict, Any

# 添加当前目录到Python路径
current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, current_dir)
sys.path.insert(0, os.path.dirname(current_dir))

try:
    from engine.calculator import PhononCalculator
    from engine.utils import (
        read_cif,
        read_poscar,
        structure_to_dict,
        pymatgen_to_phonopy,
        generate_phonon_dispersion,
        generate_dos,
        generate_thermodynamic_properties,
        check_imaginary_frequencies
    )
except ImportError:
    from calculator import PhononCalculator
    from utils import (
        read_cif,
        read_poscar,
        structure_to_dict,
        pymatgen_to_phonopy,
        generate_phonon_dispersion,
        generate_dos,
        generate_thermodynamic_properties,
        check_imaginary_frequencies
    )

# Si晶体的POSCAR内容（金刚石结构）
SI_POSCAR = """Si (diamond structure)
1.0
  0.0000000000000000    2.7154750000000000    2.7154750000000000
  2.7154750000000000    0.0000000000000000    2.7154750000000000
  2.7154750000000000    2.7154750000000000    0.0000000000000000
Si
2
direct
  0.0000000000000000  0.0000000000000000  0.0000000000000000
  0.2500000000000000  0.2500000000000000  0.2500000000000000
"""

# Si晶体的CIF内容
SI_CIF = """data_Si
_symmetry_space_group_name_H-M    'F d -3 m'
_symmetry_int_tables_number         227
_cell_length_a                    5.43095
_cell_length_b                    5.43095
_cell_length_c                    5.43095
_cell_angle_alpha                 90.0
_cell_angle_beta                  90.0
_cell_angle_gamma                 90.0
_cell_volume                      160.175
loop_
_atom_site_label
_atom_site_fract_x
_atom_site_fract_y
_atom_site_fract_z
_atom_site_occupancy
Si  0.000000  0.000000  0.000000  1.0000
"""


class TestPhononCalculator(unittest.TestCase):
    """
    声子计算器测试类
    """

    @classmethod
    def setUpClass(cls):
        """
        测试类初始化
        """
        print("\n" + "=" * 60)
        print("开始运行声子计算器测试")
        print("=" * 60)

        # 创建临时工作目录
        cls.temp_dir = tempfile.mkdtemp(prefix="phonon_test_")
        print(f"临时工作目录: {cls.temp_dir}")

        # 初始化计算器
        cls.calculator = PhononCalculator(cls.temp_dir)

    @classmethod
    def tearDownClass(cls):
        """
        测试类清理
        """
        print("\n" + "=" * 60)
        print("测试完成")
        print("=" * 60)

    def test_1_parse_poscar(self):
        """
        测试1: 解析POSCAR文件
        """
        print("\n[测试1] 解析POSCAR文件...")

        try:
            structure = self.calculator.parse_structure(SI_POSCAR, 'poscar')

            self.assertEqual(structure.composition.reduced_formula, 'Si')
            self.assertEqual(len(structure.sites), 2)

            # 检查晶格参数
            lattice = structure.lattice
            self.assertAlmostEqual(lattice.a, 5.43095, places=3)
            self.assertAlmostEqual(lattice.b, 5.43095, places=3)
            self.assertAlmostEqual(lattice.c, 5.43095, places=3)

            print("  ✓ POSCAR解析成功")
            print(f"    化学式: {structure.composition.reduced_formula}")
            print(f"    原子数: {len(structure.sites)}")
            print(f"    晶格参数: a={lattice.a:.3f}, b={lattice.b:.3f}, c={lattice.c:.3f}")

        except Exception as e:
            self.fail(f"POSCAR解析失败: {str(e)}")

    def test_2_parse_cif(self):
        """
        测试2: 解析CIF文件
        """
        print("\n[测试2] 解析CIF文件...")

        try:
            structure = self.calculator.parse_structure(SI_CIF, 'cif')

            self.assertEqual(structure.composition.reduced_formula, 'Si')

            print("  ✓ CIF解析成功")
            print(f"    化学式: {structure.composition.reduced_formula}")
            print(f"    原子数: {len(structure.sites)}")

        except Exception as e:
            self.fail(f"CIF解析失败: {str(e)}")

    def test_3_identify_symmetry(self):
        """
        测试3: 识别对称性
        """
        print("\n[测试3] 识别晶体对称性...")

        try:
            structure = self.calculator.parse_structure(SI_POSCAR, 'poscar')
            symmetry_info = self.calculator.identify_symmetry(structure)

            self.assertEqual(symmetry_info['spaceGroupNumber'], 227)
            self.assertIn('Fd-3m', symmetry_info['spaceGroup'])
            self.assertEqual(symmetry_info['crystalSystem'], 'cubic')

            print("  ✓ 对称性识别成功")
            print(f"    空间群: {symmetry_info['spaceGroup']} (No.{symmetry_info['spaceGroupNumber']})")
            print(f"    晶系: {symmetry_info['crystalSystem']}")
            print(f"    点群: {symmetry_info['pointGroup']}")

        except Exception as e:
            self.fail(f"对称性识别失败: {str(e)}")

    def test_4_build_supercell(self):
        """
        测试4: 构建超胞
        """
        print("\n[测试4] 构建超胞...")

        try:
            structure = self.calculator.parse_structure(SI_POSCAR, 'poscar')
            supercell_matrix = [2, 2, 2]
            supercell = self.calculator.build_supercell(structure, supercell_matrix)

            # 2x2x2超胞应该有 2 * 8 = 16个原子（原胞2个原子）
            self.assertEqual(len(supercell.sites), 16)

            print("  ✓ 超胞构建成功")
            print(f"    超胞矩阵: {supercell_matrix}")
            print(f"    超胞原子数: {len(supercell.sites)}")

        except Exception as e:
            self.fail(f"超胞构建失败: {str(e)}")

    def test_5_calculate_force_constants(self):
        """
        测试5: 计算力常数
        """
        print("\n[测试5] 计算力常数...")

        try:
            structure = self.calculator.parse_structure(SI_POSCAR, 'poscar')
            supercell_matrix = [2, 2, 2]

            phonon, force_constants = self.calculator.calculate_force_constants(
                structure,
                amplitude=0.01,
                displacement_method='finite',
                supercell_matrix=supercell_matrix
            )

            self.assertIsNotNone(force_constants)
            self.assertEqual(len(force_constants.shape), 4)

            print("  ✓ 力常数计算成功")
            print(f"    力常数矩阵形状: {force_constants.shape}")
            print(f"    力常数范围: [{force_constants.min():.6f}, {force_constants.max():.6f}] eV/Å²")

        except Exception as e:
            self.fail(f"力常数计算失败: {str(e)}")

    def test_6_solve_phonon_spectrum(self):
        """
        测试6: 求解声子谱
        """
        print("\n[测试6] 求解声子谱...")

        try:
            structure = self.calculator.parse_structure(SI_POSCAR, 'poscar')
            supercell_matrix = [2, 2, 2]
            mesh = [10, 10, 10]

            phonon, force_constants = self.calculator.calculate_force_constants(
                structure,
                amplitude=0.01,
                supercell_matrix=supercell_matrix
            )

            phonon_dispersion, dos_data = self.calculator.solve_phonon_spectrum(
                force_constants,
                structure,
                mesh=mesh,
                supercell_matrix=supercell_matrix
            )

            # 验证色散数据结构
            self.assertIn('bands', phonon_dispersion)
            self.assertIn('qPoints', phonon_dispersion)
            self.assertIn('highSymmetryPath', phonon_dispersion)

            # Si原胞2个原子，应该有6个声子带
            self.assertEqual(len(phonon_dispersion['bands']), 6)

            # 验证DOS数据结构
            self.assertIn('frequencies', dos_data)
            self.assertIn('totalDOS', dos_data)
            self.assertIn('projectedDOS', dos_data)

            print("  ✓ 声子谱求解成功")
            print(f"    能带数: {len(phonon_dispersion['bands'])}")
            print(f"    q点数: {len(phonon_dispersion['qPoints'])}")
            print(f"    DOS频率点数: {len(dos_data['frequencies'])}")

            # 检查虚频
            import numpy as np
            all_freqs = []
            for band in phonon_dispersion['bands']:
                all_freqs.extend(band['frequency'])
            imaginary_info = check_imaginary_frequencies(np.array(all_freqs))

            if imaginary_info['hasImaginary']:
                print(f"    ⚠ 检测到 {imaginary_info['count']} 个虚频")
            else:
                print("    ✓ 无虚频检测")

        except Exception as e:
            self.fail(f"声子谱求解失败: {str(e)}")

    def test_7_calculate_thermodynamics(self):
        """
        测试7: 计算热力学性质
        """
        print("\n[测试7] 计算热力学性质...")

        try:
            structure = self.calculator.parse_structure(SI_POSCAR, 'poscar')
            supercell_matrix = [2, 2, 2]

            phonon, force_constants = self.calculator.calculate_force_constants(
                structure,
                amplitude=0.01,
                supercell_matrix=supercell_matrix
            )

            temperatures = range(0, 301, 10)
            thermo_data = self.calculator.calculate_thermodynamics(phonon, temperatures)

            self.assertEqual(len(thermo_data), 31)  # 0, 10, 20, ..., 300

            # 验证数据结构
            for data in thermo_data:
                self.assertIn('temperature', data)
                self.assertIn('heatCapacity', data)
                self.assertIn('entropy', data)
                self.assertIn('freeEnergy', data)
                self.assertIn('internalEnergy', data)

            # 检查高温极限（Dulong-Petit定律）
            # 3R ≈ 24.94 J/(mol·K) per atom
            high_temp_cv = thermo_data[-1]['heatCapacity']
            expected_cv = 3 * 8.314 * len(structure.sites)

            print("  ✓ 热力学性质计算成功")
            print(f"    温度点数: {len(thermo_data)}")
            print(f"    温度范围: {temperatures[0]} - {temperatures[-1]} K")
            print(f"    300K时热容: {thermo_data[30]['heatCapacity']:.4f} J/(mol·K)")
            print(f"    300K时熵: {thermo_data[30]['entropy']:.4f} J/(mol·K)")
            print(f"    高温极限预期: {expected_cv:.4f} J/(mol·K)")

        except Exception as e:
            self.fail(f"热力学性质计算失败: {str(e)}")

    def test_8_run_full_calculation(self):
        """
        测试8: 执行完整计算流程
        """
        print("\n[测试8] 执行完整计算流程...")

        try:
            structure = self.calculator.parse_structure(SI_POSCAR, 'poscar')

            parameters = {
                'amplitude': 0.01,
                'supercell_matrix': [2, 2, 2],
                'mesh': [10, 10, 10],
                'displacement_method': 'finite',
                'temperature_min': 0,
                'temperature_max': 500,
                'temperature_step': 50
            }

            result = self.calculator.run_full_calculation(structure, parameters)

            self.assertTrue(result['success'])
            self.assertIn('structure', result)
            self.assertIn('symmetry', result)
            self.assertIn('supercell', result)
            self.assertIn('phononDispersion', result)
            self.assertIn('densityOfStates', result)
            self.assertIn('thermodynamicProperties', result)
            self.assertIn('imaginaryFrequencies', result)

            print("  ✓ 完整计算流程成功")
            print(f"    化学式: {result['structure']['formula']}")
            print(f"    空间群: {result['symmetry']['spaceGroup']}")
            print(f"    超胞原子数: {result['supercell']['numAtoms']}")
            print(f"    虚频检测: {'有' if result['imaginaryFrequencies']['hasImaginary'] else '无'}")

            # 输出JSON格式验证
            json_str = json.dumps(result, ensure_ascii=False, indent=2)
            print(f"    JSON输出格式验证通过")

        except Exception as e:
            self.fail(f"完整计算流程失败: {str(e)}")

    def test_9_structure_to_dict(self):
        """
        测试9: 结构转换为字典
        """
        print("\n[测试9] 结构转换为字典...")

        try:
            structure = self.calculator.parse_structure(SI_POSCAR, 'poscar')
            struct_dict = structure_to_dict(structure)

            self.assertEqual(struct_dict['formula'], 'Si')
            self.assertIn('lattice', struct_dict)
            self.assertIn('atoms', struct_dict)
            self.assertEqual(len(struct_dict['atoms']), 2)

            print("  ✓ 结构转换成功")
            print(f"    化学式: {struct_dict['formula']}")
            print(f"    原子数: {len(struct_dict['atoms'])}")

        except Exception as e:
            self.fail(f"结构转换失败: {str(e)}")

    def test_10_error_handling(self):
        """
        测试10: 错误处理
        """
        print("\n[测试10] 错误处理...")

        # 测试无效的文件类型
        try:
            self.calculator.parse_structure(SI_POSCAR, 'invalid_type')
            self.fail("应该抛出ValueError")
        except ValueError as e:
            print("  ✓ 无效文件类型检测成功")

        # 测试无效的超胞矩阵
        try:
            structure = self.calculator.parse_structure(SI_POSCAR, 'poscar')
            self.calculator.build_supercell(structure, [1, 2])  # 缺少一个维度
            self.fail("应该抛出ValueError")
        except ValueError as e:
            print("  ✓ 无效超胞矩阵检测成功")

        print("  ✓ 所有错误处理测试通过")


def run_simple_test():
    """
    运行简单测试（不使用unittest框架）
    """
    print("\n" + "=" * 60)
    print("运行简单测试（Si晶体声子计算）")
    print("=" * 60)

    temp_dir = tempfile.mkdtemp(prefix="phonon_simple_test_")
    print(f"工作目录: {temp_dir}")

    try:
        calculator = PhononCalculator(temp_dir)

        # 解析结构
        print("\n1. 解析晶体结构...")
        structure = calculator.parse_structure(SI_POSCAR, 'poscar')
        print(f"   ✓ 结构解析完成: {structure.composition.reduced_formula}")

        # 识别对称性
        print("\n2. 识别对称性...")
        symmetry = calculator.identify_symmetry(structure)
        print(f"   ✓ 空间群: {symmetry['spaceGroup']} (No.{symmetry['spaceGroupNumber']})")

        # 构建超胞
        print("\n3. 构建超胞...")
        supercell = calculator.build_supercell(structure, [2, 2, 2])
        print(f"   ✓ 超胞构建完成: {len(supercell.sites)} 个原子")

        # 计算力常数
        print("\n4. 计算力常数...")
        phonon, force_constants = calculator.calculate_force_constants(
            structure,
            amplitude=0.01,
            supercell_matrix=[2, 2, 2]
        )
        print(f"   ✓ 力常数计算完成: 形状 {force_constants.shape}")

        # 求解声子谱
        print("\n5. 求解声子谱...")
        dispersion, dos = calculator.solve_phonon_spectrum(
            force_constants,
            structure,
            mesh=[10, 10, 10],
            supercell_matrix=[2, 2, 2]
        )
        print(f"   ✓ 声子谱求解完成: {len(dispersion['bands'])} 个能带")

        # 计算热力学性质
        print("\n6. 计算热力学性质...")
        thermo = calculator.calculate_thermodynamics(phonon, range(0, 301, 10))
        print(f"   ✓ 热力学性质计算完成: {len(thermo)} 个温度点")

        # 检查虚频
        print("\n7. 检查虚频...")
        all_freqs = []
        for band in dispersion['bands']:
            all_freqs.extend(band['frequency'])
        import numpy as np
        imaginary_info = calculator.check_imaginary_frequencies(np.array(all_freqs))
        if imaginary_info['hasImaginary']:
            print(f"   ⚠ 检测到 {imaginary_info['count']} 个虚频")
        else:
            print("   ✓ 无虚频，结构动力学稳定")

        print("\n" + "=" * 60)
        print("简单测试完成！")
        print("=" * 60)

        return True

    except Exception as e:
        print(f"\n✗ 测试失败: {str(e)}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == '__main__':
    # 检查命令行参数
    if len(sys.argv) > 1 and sys.argv[1] == 'simple':
        # 运行简单测试
        success = run_simple_test()
        sys.exit(0 if success else 1)
    else:
        # 运行完整的unittest测试
        unittest.main(verbosity=2)
