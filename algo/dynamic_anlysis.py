"""
Underwater Acoustic Array - Frequency Domain Dynamic Analysis
水下声学阵列动力学特性的频域分析
"""

import pandas as pd
import numpy as np
from scipy import signal, fft
from scipy.signal import coherence, spectrogram, welch, hilbert
from scipy.fft import fft, fftfreq, rfft, rfftfreq
import matplotlib.pyplot as plt
import warnings

warnings.filterwarnings('ignore')

# ============================================================
# 全局设置
# ============================================================
plt.rcParams['font.family'] = 'Arial'
plt.rcParams['font.size'] = 10
plt.rcParams['axes.linewidth'] = 1.2
plt.rcParams['figure.dpi'] = 150

# 阵段颜色映射
SEGMENT_COLORS = {
    'L15': '#ff6b6b', 'L16': '#4ecdc4', 'L17': '#45b7d1',
    'L18': '#f9ca24', 'L20': '#a29bfe'
}

SENSOR_TO_SEGMENT = {
    'Y23_T23': 'L15', 'Y24_T24': 'L15',
    'Y25_T25': 'L16', 'Y26_T26': 'L16',
    'Y27_T27': 'L17', 'Y28_T28': 'L17',
    'Y29_T29': 'L18', 'Y30_T30': 'L18',
    'Y31_T31': 'L20', 'Y32_T32': 'L20'
}

SEGMENT_TYPE = {
    'L15': 'Low-frequency', 'L16': 'Low-frequency', 'L17': 'Low-frequency',
    'L18': 'Mid-frequency', 'L20': 'Mid-frequency'
}

# 传感器在图例中的组顺序
SEGMENT_ORDER = ['L15', 'L16', 'L17', 'L18', 'L20']


# ============================================================
# 1. 数据加载与预处理
# ============================================================

def load_and_preprocess(filepath):
    """加载并预处理数据"""

    df = pd.read_csv(filepath)

    # 转换数值列
    numeric_cols = ['Depth (m)', 'Heading (°)', 'Pitch (°)', 'Roll (°)']
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors='coerce')

    # 过滤有效传感器
    df = df[df['Sensor Name'].str.match(r'^Y\d{2}_T\d{2}$', na=False)]

    # 添加阵段信息
    df['Segment'] = df['Sensor Name'].map(SENSOR_TO_SEGMENT)
    df['Segment_Type'] = df['Segment'].map(SEGMENT_TYPE)

    # 线性插值填补缺失（每个传感器单独处理）
    sensors = sorted(df['Sensor Name'].unique())
    dfs_interp = []

    for sensor in sensors:
        s_df = df[df['Sensor Name'] == sensor].copy()
        s_df = s_df.sort_values(df.columns[0])
        s_df = s_df.reset_index(drop=True)

        for col in numeric_cols:
            s_df[col] = s_df[col].interpolate(method='linear', limit_direction='both')

        dfs_interp.append(s_df)

    df_clean = pd.concat(dfs_interp, ignore_index=True)

    print(f"Data loaded: {len(df_clean)} rows, {len(sensors)} sensors")
    print(f"Signals interpolated to fill missing values (original completeness: ~66%)")

    return df_clean


# ============================================================
# 2. 提取传感器信号
# ============================================================

def extract_sensor_signal(df, sensor_name, measure='Depth (m)'):
    """提取单个传感器的连续信号"""
    s_df = df[df['Sensor Name'] == sensor_name].sort_values(df.columns[0])
    return s_df[measure].values


def extract_segment_signal(df, segment_name, measure='Depth (m)'):
    """提取阵段的平均信号（两个传感器的均值）"""
    sensors_in_segment = [s for s, seg in SENSOR_TO_SEGMENT.items() if seg == segment_name]

    signals = []
    for sensor in sensors_in_segment:
        sig = extract_sensor_signal(df, sensor, measure)
        signals.append(sig)

    # 取最短长度对齐
    min_len = min(len(s) for s in signals)
    aligned = np.array([s[:min_len] for s in signals])

    return np.mean(aligned, axis=0)


# ============================================================
# 3. 功率谱密度分析 (Power Spectral Density - PSD)
# ============================================================

def compute_psd(signal, fs=1.0, method='welch'):
    """
    计算功率谱密度
    fs: 采样频率 (Hz)
    method: 'welch' 或 'periodogram'
    """
    n = len(signal)

    if method == 'welch':
        # Welch 方法（平均多段周期图，更平滑）
        nperseg = min(4096, n // 4)
        frequencies, psd = welch(signal, fs=fs, nperseg=nperseg,
                                 window='hann', scaling='density')
    else:
        # 直接周期图
        frequencies = rfftfreq(n, d=1 / fs)
        fft_vals = rfft(signal - np.mean(signal))
        psd = np.abs(fft_vals) ** 2 / (n * fs)

    return frequencies, psd


def plot_multisensor_psd(df, measure='Depth (m)', save_path=None):
    """
    Fig. 1: 多传感器功率谱密度对比
    展示不同传感器对同一物理量的频率响应差异
    """

    fig, axes = plt.subplots(2, 1, figsize=(12, 10))

    sensors = sorted(df['Sensor Name'].unique())
    fs = 1.0  # 1 Hz 采样

    # ---- 子图1: 功率谱密度 (线性坐标) ----
    ax1 = axes[0]
    for sensor in sensors:
        signal = extract_sensor_signal(df, sensor, measure)
        signal = signal - np.mean(signal)  # 去直流

        freq, psd = compute_psd(signal, fs, method='welch')

        segment = SENSOR_TO_SEGMENT[sensor]
        color = SEGMENT_COLORS[segment]

        ax1.semilogy(freq, psd, label=sensor, color=color,
                     linewidth=1.0, alpha=0.8)

    ax1.set_xlabel('Frequency (Hz)')
    ax1.set_ylabel('Power Spectral Density (dB/Hz)')
    ax1.set_title(f'(a) {measure} Power Spectral Density - All Sensors')
    ax1.legend(bbox_to_anchor=(1.02, 1), loc='upper left', fontsize=8, frameon=False)
    ax1.grid(True, alpha=0.3)
    ax1.set_xlim([0, 0.5])  # 奈奎斯特频率 = 0.5 Hz

    # ---- 子图2: 按阵段分组的平均 PSD ----
    ax2 = axes[1]

    for segment in SEGMENT_ORDER:
        segment_signal = extract_segment_signal(df, segment, measure)
        segment_signal = segment_signal - np.mean(segment_signal)

        freq, psd = compute_psd(segment_signal, fs, method='welch')

        color = SEGMENT_COLORS[segment]
        seg_type = SEGMENT_TYPE[segment]

        ax2.semilogy(freq, psd, label=f'{segment} ({seg_type})',
                     color=color, linewidth=1.5)

    ax2.set_xlabel('Frequency (Hz)')
    ax2.set_ylabel('Power Spectral Density (dB/Hz)')
    ax2.set_title(f'(b) {measure} Average PSD by Segment')
    ax2.legend(loc='upper right', fontsize=9, frameon=False)
    ax2.grid(True, alpha=0.3)
    ax2.set_xlim([0, 0.5])

    plt.tight_layout()

    if save_path:
        plt.savefig(save_path, dpi=300, format='tiff', pil_kwargs={'compression': 'tiff_lzw'})
        print(f"  Saved: {save_path}")
    plt.show()


# ============================================================
# 4. 频谱图 (Spectrogram) - 时频分析
# ============================================================

def plot_spectrograms(df, measure='Depth (m)', save_path=None):
    """
    Fig. 2: 代表性传感器的频谱图
    展示频率成分随时间的变化
    """

    sensors = sorted(df['Sensor Name'].unique())

    # 选择代表性传感器（每个阵段选一个，取有足够数据量的）
    representative_sensors = []
    for segment in SEGMENT_ORDER:
        seg_sensors = [s for s in sensors if SENSOR_TO_SEGMENT[s] == segment]
        # 选数据量最大的传感器
        if seg_sensors:
            best_sensor = max(seg_sensors,
                              key=lambda s: len(extract_sensor_signal(df, s, measure)))
            representative_sensors.append(best_sensor)

    print(f"    Representative sensors: {representative_sensors}")

    n_sensors = len(representative_sensors)
    fig, axes = plt.subplots(n_sensors, 1, figsize=(14, 2.5 * n_sensors), sharex=True)

    if n_sensors == 1:
        axes = [axes]

    fs = 1.0

    for ax, sensor in zip(axes, representative_sensors):
        signal = extract_sensor_signal(df, sensor, measure)
        signal = signal - np.mean(signal)

        # 检查信号长度，自适应调整参数
        n = len(signal)

        if n < 64:
            print(f"    Warning: {sensor} has only {n} points, skipping spectrogram")
            ax.text(0.5, 0.5, f'{sensor}: Insufficient data ({n} points)',
                    transform=ax.transAxes, ha='center', va='center', fontsize=12)
            ax.set_ylabel(f'{sensor}\nFreq (Hz)')
            continue

        # 自适应选择 nperseg
        nperseg = min(1024, n // 4, 512)
        nperseg = max(nperseg, 16)  # 最小值

        noverlap = nperseg // 2

        segment = SENSOR_TO_SEGMENT[sensor]
        color = SEGMENT_COLORS[segment]

        # 计算频谱图
        try:
            f, t_spec, Sxx = spectrogram(signal, fs=fs, nperseg=nperseg,
                                         noverlap=noverlap, window='hann')
        except Exception as e:
            print(f"    Error computing spectrogram for {sensor}: {e}")
            ax.text(0.5, 0.5, f'{sensor}: Spectrogram error',
                    transform=ax.transAxes, ha='center', va='center', fontsize=12)
            ax.set_ylabel(f'{sensor}\nFreq (Hz)')
            continue

        # 转换为 dB
        Sxx_db = 10 * np.log10(Sxx + 1e-12)

        # 绘制
        pcm = ax.pcolormesh(t_spec / 3600, f, Sxx_db,
                            shading='gouraud', cmap='inferno',
                            vmin=np.percentile(Sxx_db, 10),
                            vmax=np.percentile(Sxx_db, 95))

        ax.set_ylabel(f'{sensor}\nFreq (Hz)')
        ax.set_ylim([0, 0.5])

        # 添加颜色标注
        ax.text(0.02, 0.9, f'{sensor} ({segment}) - {n} points',
                transform=ax.transAxes, fontsize=10, fontweight='bold',
                color='white', bbox=dict(boxstyle='round', facecolor=color, alpha=0.8))

    axes[-1].set_xlabel('Time (hours)')

    # 共享颜色条
    cbar_ax = fig.add_axes([0.92, 0.15, 0.02, 0.7])
    cbar = fig.colorbar(pcm, cax=cbar_ax)
    cbar.set_label('Power/Frequency (dB/Hz)')

    fig.suptitle(f'Fig. 2. {measure} Spectrograms - Frequency Content Over Time',
                 fontsize=14, fontweight='bold')

    plt.tight_layout(rect=[0, 0, 0.91, 0.96])

    if save_path:
        plt.savefig(save_path, dpi=300, format='tiff', pil_kwargs={'compression': 'tiff_lzw'})
        print(f"  Saved: {save_path}")
    plt.show()


# ============================================================
# 5. 相干性分析 (Coherence Analysis)
# ============================================================

def plot_coherence_matrix(df, measure='Depth (m)', save_path=None):
    """
    Fig. 3: 传感器间相干性矩阵
    量化传感器信号在频域的线性相关性
    """

    sensors = sorted(df['Sensor Name'].unique())
    n_sensors = len(sensors)
    fs = 1.0

    # 先检查所有传感器的信号长度
    signal_lengths = {}
    min_len = float('inf')

    for sensor in sensors:
        sig = extract_sensor_signal(df, sensor, measure)
        sig = sig - np.mean(sig)
        signal_lengths[sensor] = len(sig)
        min_len = min(min_len, len(sig))

    print(f"    Minimum signal length: {min_len} points")

    # 自适应 nperseg
    nperseg = min(1024, min_len // 4, 512)
    nperseg = max(nperseg, 32)

    # 计算传感器对之间的平均相干性
    coherence_matrix = np.zeros((n_sensors, n_sensors))

    for i, s1 in enumerate(sensors):
        sig1 = extract_sensor_signal(df, s1, measure)
        sig1 = sig1 - np.mean(sig1)
        sig1 = sig1[:min_len]

        for j, s2 in enumerate(sensors):
            if i == j:
                coherence_matrix[i, j] = 1.0
                continue

            sig2 = extract_sensor_signal(df, s2, measure)
            sig2 = sig2 - np.mean(sig2)
            sig2 = sig2[:min_len]

            # 计算相干性
            try:
                f_coh, coh = coherence(sig1, sig2, fs=fs, nperseg=nperseg)

                # 取低频段 (0.01-0.1 Hz) 的平均相干性
                freq_band = (0.01, 0.1)
                band_idx = (f_coh >= freq_band[0]) & (f_coh <= freq_band[1])

                if np.sum(band_idx) > 0:
                    coherence_matrix[i, j] = np.mean(coh[band_idx])
                else:
                    coherence_matrix[i, j] = 0
            except Exception as e:
                print(f"    Coherence error for {s1}-{s2}: {e}")
                coherence_matrix[i, j] = 0

    # ---- 绘制 ----
    fig, axes = plt.subplots(1, 2, figsize=(16, 6))

    # 子图1: 相干性热力图
    ax1 = axes[0]
    im = ax1.imshow(coherence_matrix, cmap='YlOrRd', vmin=0, vmax=1, aspect='auto')

    ax1.set_xticks(range(n_sensors))
    ax1.set_yticks(range(n_sensors))
    ax1.set_xticklabels(sensors, rotation=90)
    ax1.set_yticklabels(sensors)
    ax1.set_title('(a) Coherence Matrix (LF band: 0.01-0.1 Hz)')

    # 添加数值标注
    for i in range(n_sensors):
        for j in range(n_sensors):
            if i != j:
                val = coherence_matrix[i, j]
                text_color = "white" if val > 0.5 else "black"
                ax1.text(j, i, f'{val:.2f}',
                         ha="center", va="center", color=text_color, fontsize=8)

    plt.colorbar(im, ax=ax1, label='Magnitude-Squared Coherence')

    # 子图2: 按阵段分组的平均相干性
    ax2 = axes[1]

    segment_coherence = {}
    for seg in SEGMENT_ORDER:
        seg_sensors = [s for s in sensors if SENSOR_TO_SEGMENT.get(s) == seg]
        if len(seg_sensors) > 0:
            coh_values = []
            for s in seg_sensors:
                idx = sensors.index(s)
                coh_values.extend([coherence_matrix[idx, j]
                                   for j in range(n_sensors) if idx != j])

            segment_coherence[seg] = np.mean(coh_values) if coh_values else 0

    bars = ax2.bar(segment_coherence.keys(), segment_coherence.values(),
                   color=[SEGMENT_COLORS[s] for s in segment_coherence.keys()],
                   edgecolor='black', linewidth=1.0)

    ax2.set_ylabel('Mean Coherence with Other Sensors')
    ax2.set_title('(b) Average Inter-Sensor Coherence by Segment')
    ax2.set_ylim([0, 1])
    ax2.grid(True, alpha=0.3, axis='y')

    for bar, (seg, val) in zip(bars, segment_coherence.items()):
        ax2.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.02,
                 f'{val:.3f}', ha='center', fontsize=10, fontweight='bold')

    plt.tight_layout()

    if save_path:
        plt.savefig(save_path, dpi=300, format='tiff', pil_kwargs={'compression': 'tiff_lzw'})
        print(f"  Saved: {save_path}")
    plt.show()

# ============================================================
# 6. 小波变换分析 (Wavelet Transform)
# ============================================================

def plot_wavelet_analysis(df, measure='Depth (m)', sensor='Y23_T23', save_path=None):
    """
    Fig. 4: 小波时频分析
    展示不同时间尺度下的频率特性
    """

    try:
        import pywt
    except ImportError:
        print("PyWavelets (pywt) is not installed. Install with: pip install PyWavelets")
        return

    signal = extract_sensor_signal(df, sensor, measure)
    signal = signal - np.mean(signal)

    n = len(signal)
    print(f"    Signal length for {sensor}: {n} points")

    if n < 128:
        print(f"    Warning: Signal too short ({n} points), wavelet analysis requires at least 128 points")
        return

    # 自适应降采样
    target_len = 5000  # 目标长度
    if n > target_len:
        ds_factor = n // target_len
        signal_ds = signal[::ds_factor]
        time_factor = ds_factor
    else:
        ds_factor = 1
        signal_ds = signal
        time_factor = 1

    n_ds = len(signal_ds)
    time_hours = np.arange(n_ds) * time_factor / 3600

    # 自适应尺度范围
    max_scale = min(256, n_ds // 4)
    scales = np.arange(1, max_scale)

    # 连续小波变换 (CWT)
    wavelet = 'mexh'  # Mexican hat wavelet (real)

    try:
        coefficients, frequencies = pywt.cwt(signal_ds, scales, wavelet,
                                             sampling_period=1.0 / 1.0)
    except Exception as e:
        print(f"    Wavelet transform error: {e}")
        return

    power = np.abs(coefficients) ** 2

    # ---- 绘制 ----
    fig, axes = plt.subplots(2, 1, figsize=(14, 8),
                             gridspec_kw={'height_ratios': [3, 1]})

    # 子图1: 小波功率谱
    ax1 = axes[0]

    # 避免极端值
    vmin = np.percentile(power, 5)
    vmax = np.percentile(power, 95)

    levels = np.linspace(vmin, vmax, 50)
    cf = ax1.contourf(time_hours, frequencies, power, levels=levels,
                      cmap='viridis', extend='both')

    ax1.set_ylabel('Frequency (Hz)')
    ax1.set_title(f'(a) Wavelet Power Spectrum - {sensor} ({measure})', fontweight='bold')
    ax1.set_yscale('log')

    plt.colorbar(cf, ax=ax1, label='Wavelet Power')

    # 子图2: 原始信号
    ax2 = axes[1]

    segment = SENSOR_TO_SEGMENT[sensor]
    color = SEGMENT_COLORS[segment]

    ax2.plot(time_hours, signal_ds, color=color, linewidth=0.6)
    ax2.fill_between(time_hours, signal_ds, 0, alpha=0.1, color=color)

    ax2.set_xlabel('Time (hours)')
    ax2.set_ylabel(measure)
    ax2.set_title(f'(b) Original Signal - {sensor} ({n:,} points, factor x{ds_factor})',
                  fontweight='bold')
    ax2.grid(True, alpha=0.3)

    plt.tight_layout()

    if save_path:
        plt.savefig(save_path, dpi=300, format='tiff', pil_kwargs={'compression': 'tiff_lzw'})
        print(f"  Saved: {save_path}")
    plt.show()


# ============================================================
# 7. 主导频率分析 (Dominant Frequency Analysis)
# ============================================================

def dominant_frequency_analysis(df, measure='Depth (m)', save_path=None):
    """
    Fig. 5: 各传感器主导频率对比
    识别每个传感器最主要的振动模式
    """

    sensors = sorted(df['Sensor Name'].unique())
    fs = 1.0

    results = []

    fig, axes = plt.subplots(2, 1, figsize=(14, 10))

    # ---- 子图1: 主导频率条形图 ----
    ax1 = axes[0]

    dominant_freqs = []
    dominant_powers = []
    sensor_labels = []
    colors = []

    for sensor in sensors:
        signal = extract_sensor_signal(df, sensor, measure)
        signal = signal - np.mean(signal)

        # PSD计算
        freq, psd = compute_psd(signal, fs, method='welch')

        # 找到主导频率（排除直流分量）
        valid_idx = freq > 0.001  # 排除接近DC的部分
        freq_valid = freq[valid_idx]
        psd_valid = psd[valid_idx]

        dom_idx = np.argmax(psd_valid)
        dom_freq = freq_valid[dom_idx]
        dom_power = psd_valid[dom_idx]

        dominant_freqs.append(dom_freq)
        dominant_powers.append(dom_power)
        sensor_labels.append(sensor)

        segment = SENSOR_TO_SEGMENT[sensor]
        colors.append(SEGMENT_COLORS[segment])

        # 记录结果
        results.append({
            'Sensor': sensor,
            'Segment': segment,
            'Type': SEGMENT_TYPE[segment],
            'Dominant_Freq_Hz': dom_freq,
            'Dominant_Period_s': 1 / dom_freq if dom_freq > 0 else np.inf,
            'Dominant_Power': dom_power
        })

    # 绘制条形图
    x_pos = np.arange(len(sensors))
    bars = ax1.bar(x_pos, dominant_freqs, color=colors, edgecolor='black', linewidth=1.0)

    ax1.set_xticks(x_pos)
    ax1.set_xticklabels(sensor_labels, rotation=45)
    ax1.set_ylabel('Dominant Frequency (Hz)')
    ax1.set_title(f'(a) Dominant Frequency of {measure} - All Sensors', fontweight='bold')
    ax1.grid(True, alpha=0.3, axis='y')

    # 添加数值标签
    for bar, freq in zip(bars, dominant_freqs):
        ax1.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.0005,
                 f'{freq:.4f} Hz', ha='center', fontsize=9)

    # ---- 子图2: 按阵段分组的主导频率 ----
    ax2 = axes[1]

    # 为每个阵段绘制箱线图
    segment_freqs = {}
    for sensor in sensors:
        seg = SENSOR_TO_SEGMENT[sensor]
        if seg not in segment_freqs:
            segment_freqs[seg] = []

        sig = extract_sensor_signal(df, sensor, measure)
        sig = sig - np.mean(sig)

        freq, psd = compute_psd(sig, fs, method='welch')
        valid_idx = freq > 0.001
        dom_f = freq[valid_idx][np.argmax(psd[valid_idx])]

        segment_freqs[seg].append(dom_f)

    # 绘制箱线图
    positions = np.arange(len(SEGMENT_ORDER))
    box_data = [segment_freqs.get(seg, [0]) for seg in SEGMENT_ORDER]
    box_colors = [SEGMENT_COLORS[seg] for seg in SEGMENT_ORDER]

    bp = ax2.boxplot(box_data, positions=positions, widths=0.5, patch_artist=True)

    for patch, color in zip(bp['boxes'], box_colors):
        patch.set_facecolor(color)
        patch.set_alpha(0.7)

    ax2.set_xticks(positions)
    ax2.set_xticklabels([f'{seg}\n({SEGMENT_TYPE[seg]})' for seg in SEGMENT_ORDER])
    ax2.set_ylabel('Dominant Frequency (Hz)')
    ax2.set_title(f'(b) {measure} Dominant Frequency Distribution by Segment', fontweight='bold')
    ax2.grid(True, alpha=0.3, axis='y')

    plt.tight_layout()

    if save_path:
        plt.savefig(save_path, dpi=300, format='tiff', pil_kwargs={'compression': 'tiff_lzw'})
        print(f"  Saved: {save_path}")
    plt.show()

    # 输出结果表
    results_df = pd.DataFrame(results)
    print("\n=== Dominant Frequency Analysis Results ===")
    print(results_df.to_string(index=False))

    return results_df


# ============================================================
# 8. 姿态参数频域分析
# ============================================================

def plot_orientation_frequency_analysis(df, save_path=None):
    """
    Fig. 6: 姿态参数（Pitch, Roll）的频域特征对比
    """

    sensors = sorted(df['Sensor Name'].unique())
    fs = 1.0

    fig, axes = plt.subplots(1, 3, figsize=(18, 5))

    measures = ['Depth (m)', 'Pitch (°)', 'Roll (°)']
    titles = ['(a) Depth PSD', '(b) Pitch PSD', '(c) Roll PSD']

    for ax, measure, title in zip(axes, measures, titles):
        for sensor in sensors:
            signal = extract_sensor_signal(df, sensor, measure)
            signal = signal - np.mean(signal)

            freq, psd = compute_psd(signal, fs, method='welch')

            segment = SENSOR_TO_SEGMENT[sensor]
            color = SEGMENT_COLORS[segment]

            ax.semilogy(freq, psd, color=color, linewidth=0.8, alpha=0.6)

        # 添加阵段平均线
        for segment in SEGMENT_ORDER:
            seg_signal = extract_segment_signal(df, segment, measure)
            seg_signal = seg_signal - np.mean(seg_signal)

            freq, psd = compute_psd(seg_signal, fs, method='welch')
            color = SEGMENT_COLORS[segment]

            ax.semilogy(freq, psd, color=color, linewidth=2.0, alpha=1.0,
                        label=segment)

        ax.set_xlabel('Frequency (Hz)')
        ax.set_ylabel('Power Spectral Density')
        ax.set_title(title, fontweight='bold')
        ax.set_xlim([0, 0.5])
        ax.grid(True, alpha=0.3)
        ax.legend(fontsize=7, frameon=False, loc='upper right')

    plt.tight_layout()

    if save_path:
        plt.savefig(save_path, dpi=300, format='tiff', pil_kwargs={'compression': 'tiff_lzw'})
        print(f"  Saved: {save_path}")
    plt.show()


# ============================================================
# 9. 主程序
# ============================================================

def main():
    """主程序入口"""

    csv_file = "../data/underwater_sensor_array_8.csv"

    print("=" * 70)
    print("Underwater Acoustic Array - Frequency Domain Dynamic Analysis")
    print("=" * 70)

    # 加载数据
    print("\n[1] Loading and preprocessing data...")
    df = load_and_preprocess(csv_file)

    # 检查各传感器数据量
    print("\n[1.5] Checking sensor data lengths...")
    for sensor in sorted(df['Sensor Name'].unique()):
        sig = extract_sensor_signal(df, sensor, 'Depth (m)')
        print(f"    {sensor}: {len(sig):,} points")

    # 1. 功率谱密度分析
    print("\n[2] Computing Power Spectral Density...")
    plot_multisensor_psd(df, 'Depth (m)', 'fig_1_power_spectral_density.tiff')

    # 2. 频谱图分析（修复版本）
    print("\n[3] Computing Spectrograms...")
    plot_spectrograms(df, 'Depth (m)', 'fig_2_spectrograms.tiff')

    # 3. 相干性分析（修复版本）
    print("\n[4] Computing Coherence Matrix...")
    plot_coherence_matrix(df, 'Depth (m)', 'fig_3_coherence_analysis.tiff')

    # 4. 小波分析（修复版本）
    print("\n[5] Computing Wavelet Transform...")
    try:
        plot_wavelet_analysis(df, 'Depth (m)', 'Y23_T23', 'fig_4_wavelet_analysis.tiff')
    except Exception as e:
        print(f"    Wavelet analysis skipped: {e}")

    # 5. 主导频率分析
    print("\n[6] Computing Dominant Frequencies...")
    results = dominant_frequency_analysis(df, 'Depth (m)', 'fig_5_dominant_frequencies.tiff')

    # 6. 姿态频域对比
    print("\n[7] Computing Orientation Frequency Analysis...")
    plot_orientation_frequency_analysis(df, 'fig_6_orientation_frequency.tiff')

    print("\n" + "=" * 70)
    print("Analysis complete!")
    print("=" * 70)


if __name__ == "__main__":
    main()