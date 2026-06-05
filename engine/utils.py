"""
工具函数模块
提供晶体结构读取、数据格式转换等辅助功能
"""

from typing import Dict, List, Tuple, Any, Optional
import numpy as np
from pymatgen.core import Structure, Lattice
from pymatgen.io.cif import CifParser
from phonopy import Phonopy
from phonopy.structure.atoms import PhonopyAtoms
import logging

# 配置日志
logger = logging.getLogger(__name__)


def read_cif(content: str) -> Structure:
    """
    读取CIF文件内容并转换为pymatgen Structure对象

    Args:
        content: CIF文件内容字符串

    Returns:
        pymatgen Structure对象

    Raises:
        ValueError: CIF解析失败时抛出
    """
    try:
        parser = CifParser.from_string(content)
        structures = parser.get_structures()
        if not structures:
            raise ValueError("CIF文件中未找到有效的晶体结构")
        return structures[0]
    except Exception as e:
        logger.error(f"CIF文件解析失败: {str(e)}")
        raise ValueError(f"CIF文件解析失败: {str(e)}") from e


def read_poscar(content: str) -> Structure:
    """
    读取POSCAR文件内容并转换为pymatgen Structure对象

    Args:
        content: POSCAR文件内容字符串

    Returns:
        pymatgen Structure对象

    Raises:
        ValueError: POSCAR解析失败时抛出
    """
    try:
        lines = [line.strip() for line in content.split('\n') if line.strip()]
        
        if len(lines) < 7:
            raise ValueError("POSCAR文件格式错误：行数不足")
        
        comment = lines[0]
        scale_factor = float(lines[1])
        
        lattice_vectors = []
        for i in range(2, 5):
            parts = list(map(float, lines[i].split()))
            if len(parts) == 1:
                vec = [0.0, 0.0, 0.0]
                vec[i - 2] = parts[0]
                lattice_vectors.append([x * scale_factor for x in vec])
            elif len(parts) == 3:
                lattice_vectors.append([x * scale_factor for x in parts])
            else:
                raise ValueError(f"POSCAR晶格向量格式错误：第{i+1}行")
        
        lattice = Lattice(lattice_vectors)
        
        idx = 5
        if not lines[idx].split()[0].replace('.', '', 1).isdigit():
            species_line = lines[idx].split()
            counts_line = list(map(int, lines[idx + 1].split()))
            idx += 2
        else:
            raise ValueError("POSCAR格式错误：缺少元素符号行")
        
        if len(species_line) != len(counts_line):
            raise ValueError("POSCAR元素种类和数量不匹配")
        
        species = []
        for sym, count in zip(species_line, counts_line):
            species.extend([sym] * count)
        
        total_atoms = sum(counts_line)
        
        if len(lines) < idx + total_atoms:
            raise ValueError("POSCAR原子坐标行数不足")
        
        coord_type = lines[idx].lower()
        is_direct = coord_type in ['direct', 'd']
        idx += 1
        
        coords = []
        for i in range(idx, idx + total_atoms):
            parts = list(map(float, lines[i].split()))
            if len(parts) < 3:
                raise ValueError(f"POSCAR原子坐标格式错误：第{i+1}行")
            coords.append(parts[:3])
        
        structure = Structure(
            lattice=lattice,
            species=species,
            coords=coords,
            coords_are_cartesian=not is_direct
        )
        
        return structure
    except Exception as e:
        logger.error(f"POSCAR文件解析失败: {str(e)}")
        raise ValueError(f"POSCAR文件解析失败: {str(e)}") from e


def structure_to_dict(structure: Structure) -> Dict[str, Any]:
    """
    将pymatgen Structure对象转换为字典格式，与前端CrystalStructure类型对齐

    Args:
        structure: pymatgen Structure对象

    Returns:
        包含晶体结构信息的字典
    """
    lattice = structure.lattice
    atoms = []

    for idx, site in enumerate(structure.sites):
        element = site.specie.symbol
        atoms.append({
            "element": element,
            "position": [float(x) for x in site.frac_coords],
            "label": f"{element}{idx + 1}"
        })

    return {
        "formula": structure.composition.reduced_formula,
        "lattice": {
            "a": float(lattice.a),
            "b": float(lattice.b),
            "c": float(lattice.c),
            "alpha": float(lattice.alpha),
            "beta": float(lattice.beta),
            "gamma": float(lattice.gamma)
        },
        "atoms": atoms,
        "numSites": len(structure.sites)
    }


def pymatgen_to_phonopy(structure: Structure) -> PhonopyAtoms:
    """
    将pymatgen Structure对象转换为PhonopyAtoms对象

    Args:
        structure: pymatgen Structure对象

    Returns:
        PhonopyAtoms对象
    """
    return PhonopyAtoms(
        symbols=[site.specie.symbol for site in structure.sites],
        cell=structure.lattice.matrix,
        scaled_positions=[site.frac_coords for site in structure.sites],
        masses=[site.specie.atomic_mass for site in structure.sites]
    )


def phonopy_to_pymatgen(phonopy_atoms: PhonopyAtoms) -> Structure:
    """
    将PhonopyAtoms对象转换为pymatgen Structure对象

    Args:
        phonopy_atoms: PhonopyAtoms对象

    Returns:
        pymatgen Structure对象
    """
    return Structure(
        lattice=phonopy_atoms.cell,
        species=phonopy_atoms.symbols,
        coords=phonopy_atoms.scaled_positions,
        coords_are_cartesian=False
    )


def generate_phonon_dispersion(
    phonon: Phonopy,
    q_path: Optional[List[Tuple[float, float, float]]] = None,
    q_labels: Optional[List[str]] = None
) -> Dict[str, Any]:
    """
    生成声子色散数据，与前端PhononDispersionData类型对齐

    Args:
        phonon: Phonopy对象，需已计算力常数
        q_path: q点路径，默认为None（自动生成高对称路径）
        q_labels: q点标签，与q_path对应

    Returns:
        包含声子色散数据的字典
    """
    try:
        if q_path is None:
            # 自动生成高对称路径（以立方晶系为例：Γ-X-W-K-Γ-L）
            high_symmetry_points = [
                (0.0, 0.0, 0.0),      # Γ
                (0.5, 0.0, 0.5),      # X
                (0.5, 0.25, 0.75),    # W
                (0.375, 0.375, 0.75), # K
                (0.0, 0.0, 0.0),      # Γ
                (0.5, 0.5, 0.5)       # L
            ]
            q_labels = ['Γ', 'X', 'W', 'K', 'Γ', 'L']
        else:
            high_symmetry_points = q_path
            if not q_labels:
                q_labels = [f'Q{i}' for i in range(len(q_path))]

        # 手动生成q点路径上的采样点（Phonopy v4.x需要手动生成）
        n_total_points = 100
        n_segments = len(high_symmetry_points) - 1
        points_per_segment = n_total_points // n_segments
        
        q_points_full = []
        path_connections = []
        
        for i in range(n_segments):
            start = np.array(high_symmetry_points[i])
            end = np.array(high_symmetry_points[i + 1])
            
            segment_q = []
            for j in range(points_per_segment):
                t = j / points_per_segment
                point = start + t * (end - start)
                segment_q.append(point.tolist())
            
            if i == n_segments - 1:
                segment_q.append(end.tolist())
            
            q_points_full.append(segment_q)
            path_connections.append(False if i in [3] else True)  # K-Γ之间断开

        phonon.run_mesh([1, 1, 1], with_eigenvectors=False)
        phonon.run_band_structure(
            q_points_full,
            path_connections=path_connections,
            labels=q_labels,
            with_eigenvectors=False
        )

        band_structure = phonon.get_band_structure_dict()
        frequencies_list = band_structure['frequencies']  # list of arrays
        q_points_list = band_structure['qpoints']  # list of arrays
        
        # 合并所有段的频率和q点
        frequencies = np.concatenate(frequencies_list, axis=0)
        q_points_linear = np.concatenate(q_points_list, axis=0)

        # 计算q点的线性坐标（用于绘图）
        distances = [0.0]
        for i in range(1, len(q_points_linear)):
            dq = q_points_linear[i] - q_points_linear[i - 1]
            distances.append(distances[-1] + np.linalg.norm(dq))

        # 归一化到[0, 1]范围
        max_dist = distances[-1] if distances[-1] > 0 else 1.0
        normalized_q = [d / max_dist for d in distances]

        # 构建bands数据
        n_bands = frequencies.shape[1]
        bands = []
        for band_idx in range(n_bands):
            band_freqs = [float(f) for f in frequencies[:, band_idx]]
            has_imaginary = any(f < 0 for f in band_freqs)
            bands.append({
                "frequency": band_freqs,
                "hasImaginary": has_imaginary
            })

        # 计算高对称点在归一化坐标中的位置
        q_point_labels = []
        segment_lengths = []
        for i in range(len(high_symmetry_points) - 1):
            dq = np.array(high_symmetry_points[i + 1]) - np.array(high_symmetry_points[i])
            segment_lengths.append(np.linalg.norm(dq))

        total_length = sum(segment_lengths)
        cum_length = 0.0
        for i, label in enumerate(q_labels):
            if i == 0:
                pos = 0.0
            else:
                cum_length += segment_lengths[i - 1]
                pos = cum_length / total_length if total_length > 0 else 0.0
            q_point_labels.append({
                "position": float(pos),
                "label": label
            })

        # 识别虚频区域
        imaginary_regions = []
        min_imaginary = 0.0
        for band_idx in range(n_bands):
            band_freqs = frequencies[:, band_idx]
            in_imaginary = False
            region_start = 0

            for i, freq in enumerate(band_freqs):
                if freq < 0 and not in_imaginary:
                    in_imaginary = True
                    region_start = i
                    if freq < min_imaginary:
                        min_imaginary = float(freq)
                elif freq >= 0 and in_imaginary:
                    in_imaginary = False
                    imaginary_regions.append({
                        "start": normalized_q[region_start],
                        "end": normalized_q[i - 1],
                        "minFreq": float(min(band_freqs[region_start:i]))
                    })

            if in_imaginary:
                imaginary_regions.append({
                    "start": normalized_q[region_start],
                    "end": normalized_q[-1],
                    "minFreq": float(min(band_freqs[region_start:]))
                })

        # 去重合并虚频区域
        merged_regions = []
        if imaginary_regions:
            # 按起始位置排序
            imaginary_regions.sort(key=lambda x: x['start'])
            current = imaginary_regions[0]
            for region in imaginary_regions[1:]:
                if region['start'] <= current['end']:
                    # 合并重叠区域
                    current['end'] = max(current['end'], region['end'])
                    current['minFreq'] = min(current['minFreq'], region['minFreq'])
                else:
                    merged_regions.append(current)
                    current = region
            merged_regions.append(current)

        return {
            "highSymmetryPath": q_labels,
            "qPoints": normalized_q,
            "qPointLabels": q_point_labels,
            "bands": bands,
            "imaginaryRegions": merged_regions
        }

    except Exception as e:
        logger.error(f"生成声子色散数据失败: {str(e)}")
        raise RuntimeError(f"生成声子色散数据失败: {str(e)}") from e


def generate_dos(
    phonon: Phonopy,
    mesh: List[int]
) -> Dict[str, Any]:
    """
    生成态密度数据，与前端DOSData类型对齐

    Args:
        phonon: Phonopy对象，需已计算力常数
        mesh: k点网格，如[20, 20, 20]

    Returns:
        包含态密度数据的字典
    """
    try:
        # 计算总态密度和投影态密度
        phonon.run_mesh(mesh, with_eigenvectors=True, is_mesh_symmetry=False)
        phonon.run_total_dos()
        try:
            phonon.run_projected_dos()
        except Exception as e:
            logger.warning(f"投影态密度计算失败，将只返回总态密度: {str(e)}")

        total_dos_data = phonon.get_total_dos_dict()
        projected_dos_data = phonon.get_projected_dos_dict()

        frequencies = [float(f) for f in total_dos_data['frequency_points']]
        total_dos = [float(d) for d in total_dos_data['total_dos']]

        # 生成投影态密度
        projected_dos = []
        if 'projected_dos' in projected_dos_data:
            proj_dos = projected_dos_data['projected_dos']  # shape: (n_freq, n_atoms) or (n_freq, n_atoms, 3)
            # 获取原子类型
            symbols = list(phonon.unitcell.symbols)
            unique_elements = list(dict.fromkeys(symbols))  # 保持顺序的去重

            for element in unique_elements:
                # 收集该元素的所有原子索引
                atom_indices = [i for i, sym in enumerate(symbols) if sym == element]
                # 求和得到该元素的投影态密度（兼容不同形状）
                if proj_dos.ndim == 3:
                    element_dos = np.sum(proj_dos[:, atom_indices, :], axis=(1, 2))
                elif proj_dos.ndim == 2:
                    element_dos = np.sum(proj_dos[:, atom_indices], axis=1)
                else:
                    element_dos = np.sum(proj_dos[:, atom_indices], axis=1)
                projected_dos.append({
                    "element": element,
                    "dos": [float(d) for d in element_dos]
                })

        return {
            "frequencies": frequencies,
            "totalDOS": total_dos,
            "projectedDOS": projected_dos
        }

    except Exception as e:
        logger.error(f"生成态密度数据失败: {str(e)}")
        raise RuntimeError(f"生成态密度数据失败: {str(e)}") from e


def format_force_constants(force_constants: np.ndarray) -> Dict[str, Any]:
    """
    格式化力常数矩阵

    Args:
        force_constants: 力常数矩阵，shape: (n_supercell_atoms, n_primitive_atoms, 3, 3)

    Returns:
        格式化的力常数字典
    """
    try:
        shape = force_constants.shape
        return {
            "shape": list(shape),
            "maxValue": float(np.max(np.abs(force_constants))),
            "minValue": float(np.min(force_constants)),
            "meanValue": float(np.mean(force_constants)),
            "units": "eV/Å²"
        }
    except Exception as e:
        logger.error(f"格式化力常数失败: {str(e)}")
        raise RuntimeError(f"格式化力常数失败: {str(e)}") from e


def generate_thermodynamic_properties(
    phonon: Phonopy,
    temperatures: range
) -> List[Dict[str, float]]:
    """
    生成热力学性质数据，与前端ThermodynamicData类型对齐

    Args:
        phonon: Phonopy对象，需已计算力常数
        temperatures: 温度范围

    Returns:
        包含热力学性质的列表
    """
    try:
        temp_list = list(temperatures)
        # 使用gamma-centered mesh避免对称性警告
        phonon.run_mesh([20, 20, 20], with_eigenvectors=False, is_mesh_symmetry=False)
        phonon.run_thermal_properties(t_min=temp_list[0], t_max=temp_list[-1], t_step=temp_list[1] - temp_list[0])

        thermal_data = phonon.get_thermal_properties_dict()

        # 检查是否有嵌套结构
        if 'thermal_properties' in thermal_data:
            tp = thermal_data['thermal_properties']
        else:
            tp = thermal_data

        temps = tp['temperatures']
        free_energy = tp['free_energy']
        entropy = tp['entropy']
        heat_capacity = tp['heat_capacity']

        results = []
        for i, temp in enumerate(temps):
            T = float(temp)
            F = float(free_energy[i])  # J/mol
            S = float(entropy[i])       # J/(mol·K)
            Cv = float(heat_capacity[i])  # J/(mol·K)
            U = F + T * S  # 内能 U = F + TS, J/mol
            
            results.append({
                "temperature": T,
                "heatCapacity": Cv,
                "entropy": S,
                "freeEnergy": F / 1000.0,  # J/mol -> kJ/mol
                "internalEnergy": U / 1000.0  # J/mol -> kJ/mol
            })

        return results

    except Exception as e:
        logger.error(f"生成热力学性质数据失败: {str(e)}")
        raise RuntimeError(f"生成热力学性质数据失败: {str(e)}") from e


def check_imaginary_frequencies(frequencies: np.ndarray) -> Dict[str, Any]:
    """
    检查虚频

    Args:
        frequencies: 频率数组

    Returns:
        包含虚频信息的字典
    """
    imaginary_freqs = frequencies[frequencies < 0]

    if len(imaginary_freqs) > 0:
        min_imaginary = float(np.min(imaginary_freqs))
        count = int(len(imaginary_freqs))
    else:
        min_imaginary = 0.0
        count = 0

    return {
        "hasImaginary": count > 0,
        "count": count,
        "minImaginaryFrequency": min_imaginary
    }
