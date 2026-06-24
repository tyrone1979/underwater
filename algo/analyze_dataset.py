"""
Underwater Sensor Array Telemetry Dataset - Statistical Analysis
用于 Data in Brief 论文的统计分析和图表生成
支持多数据集独立分析（4-sensor / 8-sensor / 深水 / 浅水场景）
"""

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import os
import warnings
warnings.filterwarnings('ignore')

# 设置字体和图表样式
plt.rcParams['font.family'] = 'Arial'
plt.rcParams['font.size'] = 10
plt.rcParams['axes.linewidth'] = 1.0
plt.rcParams['figure.dpi'] = 300
plt.rcParams['savefig.dpi'] = 300
plt.rcParams['savefig.bbox'] = 'tight'


# ============================================================
# 1. 加载数据
# ============================================================

def load_data(filepath):
    """加载CSV数据集"""

    df = pd.read_csv(filepath)

    print(f"    Loaded {len(df):,} rows")
    print(f"    Columns: {list(df.columns)}")

    # 强制转换数值列为 float
    numeric_cols = ['Depth (m)', 'Heading (°)', 'Pitch (°)', 'Roll (°)']
    for col in numeric_cols:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors='coerce')

    # 过滤掉无效的传感器名称
    df = df[df['Sensor Name'].str.contains('^Y\d{2}_T\d{2}$', regex=True, na=False)]

    print(f"    Filtered to {len(df):,} rows (valid sensor names only)")
    print(f"    Unique sensors: {sorted(df['Sensor Name'].unique())}")

    return df


# ============================================================
# 2. 统计计算函数
# ============================================================

def compute_dataset_statistics(df):
    """计算数据集整体统计"""

    sensors = sorted(df['Sensor Name'].unique())
    timestamps = df['Reception Time'].unique()

    total_rows = len(df)
    total_timestamps = len(timestamps)
    num_sensors = len(sensors)
    expected_per_timestamp = num_sensors
    completeness = (total_rows / (total_timestamps * expected_per_timestamp)) * 100 if total_timestamps > 0 else 0

    stats = {
        'total_rows': total_rows,
        'total_timestamps': total_timestamps,
        'num_sensors': num_sensors,
        'completeness': completeness,
        'sensors': sensors
    }

    return stats


def compute_sensor_statistics(df):
    """计算每个传感器的详细统计"""

    sensors = sorted(df['Sensor Name'].unique())
    measures = ['Depth (m)', 'Heading (°)', 'Pitch (°)', 'Roll (°)']

    results = {}
    for sensor in sensors:
        sensor_df = df[df['Sensor Name'] == sensor].copy()
        sensor_stats = {}

        for measure in measures:
            if measure in sensor_df.columns:
                values = sensor_df[measure].dropna().values

                if len(values) > 0:
                    values = values.astype(float)
                    sensor_stats[measure] = {
                        'count': len(values),
                        'min': float(np.min(values)),
                        'max': float(np.max(values)),
                        'mean': float(np.mean(values)),
                        'std': float(np.std(values)),
                        'range': float(np.max(values) - np.min(values))
                    }

        if 'Deployment Location' in df.columns:
            location = sensor_df['Deployment Location'].iloc[0] if len(sensor_df) > 0 else 'Unknown'
            sensor_stats['location'] = location

        results[sensor] = sensor_stats

    return results


def compute_segment_statistics(df):
    """计算各阵段的对比统计"""

    segment_stats = {}
    locations = df['Deployment Location'].unique()

    for loc in locations:
        loc_df = df[df['Deployment Location'] == loc]
        sensors = sorted(loc_df['Sensor Name'].unique())

        if len(loc_df) > 0:
            if 'Mid-frequency' in loc:
                array_type = 'Mid-frequency'
            else:
                array_type = 'Low-frequency'

            stats = {
                'depth_mean': float(loc_df['Depth (m)'].mean()),
                'depth_std': float(loc_df['Depth (m)'].std()),
                'depth_min': float(loc_df['Depth (m)'].min()),
                'depth_max': float(loc_df['Depth (m)'].max()),
                'pitch_mean': float(loc_df['Pitch (°)'].mean()),
                'pitch_std': float(loc_df['Pitch (°)'].std()),
                'roll_mean': float(loc_df['Roll (°)'].mean()),
                'roll_std': float(loc_df['Roll (°)'].std()),
                'sensors': sensors,
                'array_type': array_type
            }

            segment_stats[loc] = stats

    return segment_stats


# ============================================================
# 3. 生成论文表格
# ============================================================

def generate_tables(stats, sensor_stats, segment_stats, label=""):
    """生成所有表格"""

    tables = []
    prefix = f"[{label}] " if label else ""

    # Table 2: Dataset statistics
    table2 = f"**Table 2.** {prefix}Dataset statistics summary.\n"
    table2 += "| Parameter | Value |\n"
    table2 += "|-----------|-------|\n"
    table2 += f"| Total data rows | {stats['total_rows']:,} |\n"
    table2 += f"| Total timestamps | {stats['total_timestamps']:,} |\n"
    table2 += f"| Number of sensors | {stats['num_sensors']} |\n"
    table2 += f"| Data completeness | {stats['completeness']:.1f}% |\n"
    tables.append((f"Table 2 - {prefix}Dataset statistics", table2))    # Table 3: Per-sensor ranges
    table3 = f"**Table 3.** {prefix}Per-sensor measurement ranges (min–max)."
    table3 += "| Sensor | Depth (m) | Heading (°) | Pitch (°) | Roll (°) |\n"
    table3 += "|--------|-----------|-------------|-----------|----------|\n"

    for sensor in sorted(sensor_stats.keys()):
        s = sensor_stats[sensor]
        depth = s.get('Depth (m)', {})
        heading = s.get('Heading (°)', {})
        pitch = s.get('Pitch (°)', {})
        roll = s.get('Roll (°)', {})

        depth_str = f"[{depth.get('min', 0):.2f}, {depth.get('max', 0):.2f}]" if depth else "N/A"
        heading_str = f"[{heading.get('min', 0):.2f}, {heading.get('max', 0):.2f}]" if heading else "N/A"
        pitch_str = f"[{pitch.get('min', 0):.2f}, {pitch.get('max', 0):.2f}]" if pitch else "N/A"
        roll_str = f"[{roll.get('min', 0):.2f}, {roll.get('max', 0):.2f}]" if roll else "N/A"

        table3 += f"| {sensor} | {depth_str} | {heading_str} | {pitch_str} | {roll_str} |\n"

    tables.append((f"Table 3 - {prefix}Per-sensor ranges", table3))

    # Table 4: Segment comparison
    table4 = f"**Table 4.** {prefix}Segment-level comparison (mean ± std)."
    table4 += "| Segment | Type | Depth (m) | Pitch (°) | Roll (°) |\n"
    table4 += "|---------|------|-----------|-----------|----------|\n"

    for segment in sorted(segment_stats.keys()):
        s = segment_stats[segment]
        short_name = segment.replace('Low-frequency Array-', '').replace('Mid-frequency Array-', '')
        table4 += f"| {short_name} | {s['array_type']} | "
        table4 += f"{s['depth_mean']:.2f} ± {s['depth_std']:.2f} | "
        table4 += f"{s['pitch_mean']:.2f} ± {s['pitch_std']:.2f} | "
        table4 += f"{s['roll_mean']:.2f} ± {s['roll_std']:.2f} |\n"

    tables.append((f"Table 4 - {prefix}Segment comparison", table4))

    return tables


# ============================================================
# 4. 可视化函数
# ============================================================

def generate_color_palette(sensors):
    """为传感器生成颜色"""
    import matplotlib.cm as cm
    colors = {}
    for i, sensor in enumerate(sorted(sensors)):
        colors[sensor] = cm.tab10(i % 10) if i < 10 else cm.tab20((i-10) % 20)
    return colors


def plot_depth_trajectories(df, save_path='fig_3_depth_trajectories.tiff', label=""):
    """生成深度变化图 — Depth 0在top，负数向下"""

    fig, ax = plt.subplots(figsize=(12, 6))

    sensors = sorted(df['Sensor Name'].unique())
    colors = generate_color_palette(sensors)

    sample_step = max(1, len(df) // 5000)

    for sensor in sensors:
        sensor_df = df[df['Sensor Name'] == sensor].reset_index(drop=True)
        color = colors[sensor]

        indices = sensor_df.index[::sample_step]
        depth_values = sensor_df['Depth (m)'].iloc[::sample_step].values

        ax.plot(indices, depth_values,
                label=sensor, color=color, linewidth=1.0, alpha=0.8)

    ax.set_xlabel('Sample Index (sequential)')
    ax.set_ylabel('Depth (m)')

    # 动态计算：根据数据范围，确保 0 在上方，数据最小值在下方
    data_min = df['Depth (m)'].min()
    data_max = df['Depth (m)'].max()
    margin = abs(data_max - data_min) * 0.1 if data_max != data_min else 5
    # top 必须 > 0（或数据最大值），确保 0 在上方显示
    top = max(0, data_max) + margin
    bottom = data_min - margin
    ax.set_ylim(bottom=bottom, top=top)

    ax.grid(True, alpha=0.3)

    if label:
        ax.text(0.5, 1.02, f'({label})', transform=ax.transAxes,
                ha='center', fontsize=11, fontweight='bold')

    ax.legend(bbox_to_anchor=(1.02, 1), loc='upper left', fontsize=7, frameon=False)

    plt.tight_layout()
    plt.savefig(save_path, dpi=300, format='tiff', pil_kwargs={'compression': 'tiff_lzw'})
    plt.close()

    print(f"  Saved: {save_path}")


def plot_segment_depth(df, save_path='fig_6_segment_depth.tiff', label=""):
    """生成各阵段深度箱线图"""

    fig, ax = plt.subplots(figsize=(10, 6))

    locations = sorted(df['Deployment Location'].unique())
    loc_short = [l.replace('Low-frequency Array-', 'L').replace('Mid-frequency Array-', 'M') for l in locations]

    depth_data = [df[df['Deployment Location'] == l]['Depth (m)'].dropna().values for l in locations]

    bp = ax.boxplot(depth_data, labels=loc_short, patch_artist=True, showfliers=False)
    colors = ['#ff3333', '#ffaa00', '#33ff66', '#3388ff']
    for patch, color in zip(bp['boxes'], colors[:len(locations)]):
        patch.set_facecolor(color)
        patch.set_alpha(0.7)

    ax.set_ylabel('Depth (m)')

    # 动态计算 y 轴范围
    data_min = df['Depth (m)'].min()
    data_max = df['Depth (m)'].max()
    margin = abs(data_max - data_min) * 0.1 if data_max != data_min else 5
    top = max(0, data_max) + margin
    bottom = data_min - margin
    ax.set_ylim(bottom=bottom, top=top)

    ax.grid(True, alpha=0.3, axis='y')

    if label:
        ax.text(0.5, 1.02, f'({label})', transform=ax.transAxes,
                ha='center', fontsize=11, fontweight='bold')

    plt.tight_layout()
    plt.savefig(save_path, dpi=300, format='tiff', pil_kwargs={'compression': 'tiff_lzw'})
    plt.close()

    print(f"  Saved: {save_path}")


def plot_orientation_boxplots(df, save_path='fig_4_orientation_boxplots.tiff', label=""):
    """生成姿态分布箱线图"""

    fig, axes = plt.subplots(1, 3, figsize=(14, 6))

    sensors = sorted(df['Sensor Name'].unique())
    colors = generate_color_palette(sensors)

    sample_df = df.iloc[::500].copy()

    heading_data = []
    pitch_data = []
    roll_data = []

    for s in sensors:
        s_df = sample_df[sample_df['Sensor Name'] == s]
        heading_data.append(s_df['Heading (°)'].dropna().values)
        pitch_data.append(s_df['Pitch (°)'].dropna().values)
        roll_data.append(s_df['Roll (°)'].dropna().values)

    color_list = [colors[s] for s in sensors]

    # Heading
    bp1 = axes[0].boxplot(heading_data, labels=sensors, patch_artist=True)
    for patch, color in zip(bp1['boxes'], color_list):
        patch.set_facecolor(color)
        patch.set_alpha(0.7)
    axes[0].set_ylabel('Heading (°)')
    axes[0].tick_params(axis='x', rotation=90, labelsize=8)
    axes[0].grid(True, alpha=0.3, axis='y')
    if label:
        axes[0].text(0.5, 1.02, f'({label}) Heading', transform=axes[0].transAxes,
                     ha='center', fontsize=10, fontweight='bold')

    # Pitch
    bp2 = axes[1].boxplot(pitch_data, labels=sensors, patch_artist=True)
    for patch, color in zip(bp2['boxes'], color_list):
        patch.set_facecolor(color)
        patch.set_alpha(0.7)
    axes[1].set_ylabel('Pitch (°)')
    axes[1].tick_params(axis='x', rotation=90, labelsize=8)
    axes[1].grid(True, alpha=0.3, axis='y')
    if label:
        axes[1].text(0.5, 1.02, f'({label}) Pitch', transform=axes[1].transAxes,
                     ha='center', fontsize=10, fontweight='bold')

    # Roll
    bp3 = axes[2].boxplot(roll_data, labels=sensors, patch_artist=True)
    for patch, color in zip(bp3['boxes'], color_list):
        patch.set_facecolor(color)
        patch.set_alpha(0.7)
    axes[2].set_ylabel('Roll (°)')
    axes[2].tick_params(axis='x', rotation=90, labelsize=8)
    axes[2].grid(True, alpha=0.3, axis='y')
    if label:
        axes[2].text(0.5, 1.02, f'({label}) Roll', transform=axes[2].transAxes,
                     ha='center', fontsize=10, fontweight='bold')

    plt.tight_layout()
    plt.savefig(save_path, dpi=300, format='tiff', pil_kwargs={'compression': 'tiff_lzw'})
    plt.close()

    print(f"  Saved: {save_path}")


def plot_depth_histogram(df, save_path='fig_5_depth_histogram.tiff', label=""):
    """生成深度分布直方图"""

    fig, ax = plt.subplots(figsize=(10, 5))

    ax.hist(df['Depth (m)'], bins=50, color='steelblue', alpha=0.7, edgecolor='white')
    ax.set_xlabel('Depth (m)')
    ax.set_ylabel('Frequency')
    ax.grid(True, alpha=0.3)

    if label:
        ax.text(0.5, 1.02, f'({label}) Depth distribution', transform=ax.transAxes,
                ha='center', fontsize=11, fontweight='bold')

    plt.tight_layout()
    plt.savefig(save_path, dpi=300, format='tiff', pil_kwargs={'compression': 'tiff_lzw'})
    plt.close()

    print(f"  Saved: {save_path}")


def plot_segment_depth(df, save_path='fig_6_segment_depth.tiff', label=""):
    """生成各阵段深度箱线图"""

    fig, ax = plt.subplots(figsize=(10, 6))

    locations = sorted(df['Deployment Location'].unique())
    loc_short = [l.replace('Low-frequency Array-', 'L').replace('Mid-frequency Array-', 'M') for l in locations]

    depth_data = [df[df['Deployment Location'] == l]['Depth (m)'].dropna().values for l in locations]

    bp = ax.boxplot(depth_data, labels=loc_short, patch_artist=True, showfliers=False)
    colors = ['#ff3333', '#ffaa00', '#33ff66', '#3388ff']
    for patch, color in zip(bp['boxes'], colors[:len(locations)]):
        patch.set_facecolor(color)
        patch.set_alpha(0.7)

    ax.set_ylabel('Depth (m)')
    ax.set_ylim(ax.get_ylim()[::-1])  # 0在top
    ax.grid(True, alpha=0.3, axis='y')

    if label:
        ax.text(0.5, 1.02, f'({label}) Depth by segment', transform=ax.transAxes,
                ha='center', fontsize=11, fontweight='bold')

    plt.tight_layout()
    plt.savefig(save_path, dpi=300, format='tiff', pil_kwargs={'compression': 'tiff_lzw'})
    plt.close()

    print(f"  Saved: {save_path}")


# ============================================================
# 5. 主程序
# ============================================================

def analyze_single_dataset(filepath, label):
    """分析单个数据集"""

    print(f"\n{'='*60}")
    print(f"Analyzing Dataset: {filepath} ({label})")
    print(f"{'='*60}")

    if not os.path.exists(filepath):
        print(f"\nError: File '{filepath}' not found!")
        return None

    print(f"\n[1] Loading data...")
    df = load_data(filepath)

    print(f"\n[2] Computing statistics...")
    stats = compute_dataset_statistics(df)
    sensor_stats = compute_sensor_statistics(df)
    segment_stats = compute_segment_statistics(df)

    print(f"    Total rows: {stats['total_rows']:,}")
    print(f"    Total timestamps: {stats['total_timestamps']:,}")
    print(f"    Number of sensors: {stats['num_sensors']}")
    print(f"    Data completeness: {stats['completeness']:.1f}%")

    print(f"\n[3] Generating tables...")
    tables = generate_tables(stats, sensor_stats, segment_stats, label)

    print(f"\n[4] Generating figures...")
    suffix = f"_{label.lower().replace(' ', '_')}"
    plot_depth_trajectories(df, f"fig_3_depth_trajectories{suffix}.tiff", label)
    plot_orientation_boxplots(df, f"fig_4_orientation_boxplots{suffix}.tiff", label)
    plot_depth_histogram(df, f"fig_5_depth_histogram{suffix}.tiff", label)
    plot_segment_depth(df, f"fig_6_segment_depth{suffix}.tiff", label)

    return {
        'df': df,
        'stats': stats,
        'sensor_stats': sensor_stats,
        'segment_stats': segment_stats,
        'tables': tables
    }


def main():
    """主程序入口"""

    csv_files = {
        "underwater_sensor_array_4.csv": "4-Sensor",
        "underwater_sensor_array_8.csv": "8-Sensor"
    }

    print("=" * 70)
    print("Underwater Sensor Array Telemetry Dataset - Independent Analysis")
    print("=" * 70)

    all_results = {}
    all_tables = []

    for csv_file, label in csv_files.items():
        result = analyze_single_dataset(csv_file, label)
        if result:
            all_results[label] = result
            all_tables.extend(result['tables'])

    # 写入 Markdown 文件
    print(f"\n{'='*60}")
    print("Writing statistics_tables.md...")
    print(f"{'='*60}")

    with open("statistics_tables.md", "w", encoding="utf-8") as f:
        f.write("# Statistical Tables for Data in Brief Submission\n\n")
        for title, content in all_tables:
            f.write(f"## {title}\n\n{content}\n\n")

    print("    Saved: statistics_tables.md")

    # 打印所有表格
    print(f"\n{'='*60}")
    print("All Tables")
    print(f"{'='*60}")
    for title, content in all_tables:
        print(f"\n### {title}")
        print(content)

    print(f"\n{'='*70}")
    print("Analysis complete!")
    print(f"{'='*70}")
    print("\nGenerated files:")
    for label in csv_files.values():
        suffix = label.lower().replace(' ', '_')
        print(f"  - fig_3_depth_trajectories_{suffix}.tiff")
        print(f"  - fig_4_orientation_boxplots_{suffix}.tiff")
        print(f"  - fig_5_depth_histogram_{suffix}.tiff")
        print(f"  - fig_6_segment_depth_{suffix}.tiff")
    print("  - statistics_tables.md")
    print(f"{'='*70}")


if __name__ == "__main__":
    main()