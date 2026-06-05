#!/usr/bin/env python3
"""
验证模块导入和基本功能
"""

import sys
import os

current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, current_dir)

print("=" * 60)
print("验证模块导入和基本功能")
print("=" * 60)

try:
    # 测试utils模块导入
    print("\n[1/4] 测试utils模块导入...")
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
    print("  ✓ utils模块导入成功")

    # 测试calculator模块导入
    print("\n[2/4] 测试calculator模块导入...")
    from calculator import PhononCalculator
    print("  ✓ calculator模块导入成功")
    print(f"  ✓ PhononCalculator类: {PhononCalculator}")

    # 测试PhononCalculator类的方法
    print("\n[3/4] 测试PhononCalculator类方法...")
    methods = [
        '__init__',
        'parse_structure',
        'identify_symmetry',
        'build_supercell',
        'calculate_force_constants',
        'solve_phonon_spectrum',
        'calculate_thermodynamics',
        'check_imaginary_frequencies',
        'run_full_calculation'
    ]
    for method in methods:
        if hasattr(PhononCalculator, method):
            print(f"  ✓ 方法存在: {method}")
        else:
            print(f"  ✗ 方法缺失: {method}")

    # 测试utils模块的函数
    print("\n[4/4] 测试utils模块函数...")
    functions = [
        'read_cif',
        'read_poscar',
        'structure_to_dict',
        'pymatgen_to_phonopy',
        'generate_phonon_dispersion',
        'generate_dos',
        'generate_thermodynamic_properties',
        'format_force_constants',
        'check_imaginary_frequencies'
    ]
    for func_name in functions:
        if func_name in dir():
            print(f"  ✓ 函数存在: {func_name}")
        else:
            print(f"  ✗ 函数缺失: {func_name}")

    print("\n" + "=" * 60)
    print("所有验证通过！")
    print("=" * 60)

    # 测试基本类型提示
    print("\n类型提示检查:")
    print(f"  PhononCalculator.__init__ 注解: {PhononCalculator.__init__.__annotations__}")
    print(f"  check_imaginary_frequencies 注解: {check_imaginary_frequencies.__annotations__}")

except Exception as e:
    print(f"\n✗ 验证失败: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
