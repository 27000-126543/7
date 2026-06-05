#!/usr/bin/env python3
"""
命令行入口模块
接收命令行参数，执行声子计算，并输出JSON结果到stdout
"""

import sys
import os
import json
import argparse
import logging
from datetime import datetime
from typing import List

# 添加当前目录到Python路径
current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, current_dir)
sys.path.insert(0, os.path.dirname(current_dir))

try:
    from engine.calculator import PhononCalculator
except ImportError:
    from calculator import PhononCalculator

# 配置日志输出到stderr
logging.basicConfig(
    stream=sys.stderr,
    level=logging.INFO,
    format='[%(levelname)s] %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
logger = logging.getLogger(__name__)


def parse_arguments() -> argparse.Namespace:
    """
    解析命令行参数

    Returns:
        解析后的命名空间对象
    """
    parser = argparse.ArgumentParser(
        description='声子计算引擎 - 晶格动力学计算工具',
        formatter_class=argparse.ArgumentDefaultsHelpFormatter
    )

    parser.add_argument(
        '--task-id',
        type=str,
        required=True,
        help='任务ID，用于标识计算任务'
    )

    parser.add_argument(
        '--structure-file',
        type=str,
        required=True,
        help='晶体结构文件路径（支持CIF或POSCAR格式）'
    )

    parser.add_argument(
        '--amplitude',
        type=float,
        default=0.01,
        help='位移振幅（单位：Å）'
    )

    parser.add_argument(
        '--supercell-matrix',
        type=str,
        default='2,2,2',
        help='超胞矩阵，格式为 "a,b,c" 或 "a1,a2,a3;b1,b2,b3;c1,c2,c3"'
    )

    parser.add_argument(
        '--mesh',
        type=str,
        default='20,20,20',
        help='k点网格，格式为 "nx,ny,nz"'
    )

    parser.add_argument(
        '--displacement-method',
        type=str,
        default='finite',
        choices=['finite', 'dfpt'],
        help='位移计算方法'
    )

    parser.add_argument(
        '--temperature-min',
        type=int,
        default=0,
        help='温度范围最小值（单位：K）'
    )

    parser.add_argument(
        '--temperature-max',
        type=int,
        default=1000,
        help='温度范围最大值（单位：K）'
    )

    parser.add_argument(
        '--temperature-step',
        type=int,
        default=10,
        help='温度步长（单位：K）'
    )

    parser.add_argument(
        '--work-dir',
        type=str,
        default=None,
        help='工作目录，默认在当前目录下创建task_{task_id}目录'
    )

    return parser.parse_args()


def parse_matrix(matrix_str: str) -> List[int] | List[List[int]]:
    """
    解析矩阵字符串

    Args:
        matrix_str: 矩阵字符串，如 "2,2,2" 或 "2,0,0;0,2,0;0,0,2"

    Returns:
        解析后的矩阵
    """
    try:
        if ';' in matrix_str:
            # 3x3矩阵格式
            rows = matrix_str.split(';')
            matrix = []
            for row in rows:
                matrix.append([int(x.strip()) for x in row.split(',')])
            if len(matrix) != 3 or any(len(row) != 3 for row in matrix):
                raise ValueError("3x3矩阵格式不正确")
            return matrix
        else:
            # 对角矩阵格式
            values = [int(x.strip()) for x in matrix_str.split(',')]
            if len(values) != 3:
                raise ValueError("对角矩阵需要3个值")
            return values
    except Exception as e:
        logger.error(f"解析矩阵字符串失败: {str(e)}")
        raise ValueError(f"矩阵格式不正确: {matrix_str}")


def parse_mesh(mesh_str: str) -> List[int]:
    """
    解析网格字符串

    Args:
        mesh_str: 网格字符串，如 "20,20,20"

    Returns:
        解析后的网格列表
    """
    try:
        values = [int(x.strip()) for x in mesh_str.split(',')]
        if len(values) != 3:
            raise ValueError("网格需要3个值")
        return values
    except Exception as e:
        logger.error(f"解析网格字符串失败: {str(e)}")
        raise ValueError(f"网格格式不正确: {mesh_str}")


def determine_file_type(file_path: str) -> str:
    """
    根据文件扩展名确定文件类型

    Args:
        file_path: 文件路径

    Returns:
        文件类型：'cif' 或 'poscar'
    """
    _, ext = os.path.splitext(file_path)
    ext_lower = ext.lower()

    if ext_lower == '.cif':
        return 'cif'
    elif ext_lower in ['.poscar', '.contcar', '.vasp', '']:
        return 'poscar'
    else:
        # 默认尝试POSCAR格式
        logger.warning(f"无法识别文件扩展名 {ext}，默认使用POSCAR格式")
        return 'poscar'


def read_structure_file(file_path: str) -> str:
    """
    读取结构文件内容

    Args:
        file_path: 文件路径

    Returns:
        文件内容字符串
    """
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        logger.info(f"成功读取结构文件: {file_path}")
        return content
    except Exception as e:
        logger.error(f"读取结构文件失败: {str(e)}")
        raise IOError(f"无法读取文件: {file_path}")


def main() -> int:
    """
    主函数

    Returns:
        退出码：0表示成功，非0表示失败
    """
    try:
        # 解析命令行参数
        args = parse_arguments()

        logger.info("=" * 60)
        logger.info(f"声子计算引擎启动")
        logger.info(f"任务ID: {args.task_id}")
        logger.info("=" * 60)

        # 确定工作目录
        if args.work_dir:
            work_dir = args.work_dir
        else:
            work_dir = os.path.join(os.getcwd(), f"task_{args.task_id}")

        # 解析矩阵和网格
        supercell_matrix = parse_matrix(args.supercell_matrix)
        mesh = parse_mesh(args.mesh)

        # 读取结构文件
        file_content = read_structure_file(args.structure_file)
        file_type = determine_file_type(args.structure_file)

        # 初始化计算器
        calculator = PhononCalculator(work_dir)

        # 解析结构
        structure = calculator.parse_structure(file_content, file_type)

        # 准备计算参数
        parameters = {
            'amplitude': args.amplitude,
            'supercell_matrix': supercell_matrix,
            'mesh': mesh,
            'displacement_method': args.displacement_method,
            'temperature_min': args.temperature_min,
            'temperature_max': args.temperature_max,
            'temperature_step': args.temperature_step
        }

        # 执行完整计算
        result = calculator.run_full_calculation(structure, parameters)

        # 添加任务ID和时间戳
        result['taskId'] = args.task_id
        result['id'] = f"result_{args.task_id}"
        result['calculatedAt'] = datetime.now().isoformat()

        # 输出JSON结果到stdout
        logger.info("计算完成，输出结果到stdout")
        json_output = json.dumps(result, ensure_ascii=False, indent=2)
        sys.stdout.write(json_output)
        sys.stdout.write('\n')
        sys.stdout.flush()

        logger.info("计算任务完成")
        return 0

    except Exception as e:
        logger.error(f"计算任务失败: {str(e)}", exc_info=True)

        # 输出错误结果
        error_result = {
            "success": False,
            "taskId": getattr(parse_arguments(), 'task_id', 'unknown') if 'parse_arguments' in locals() else 'unknown',
            "error": str(e),
            "calculatedAt": datetime.now().isoformat()
        }

        try:
            json_output = json.dumps(error_result, ensure_ascii=False, indent=2)
            sys.stdout.write(json_output)
            sys.stdout.write('\n')
            sys.stdout.flush()
        except Exception:
            pass

        return 1


if __name__ == '__main__':
    sys.exit(main())
