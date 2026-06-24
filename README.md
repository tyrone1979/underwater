# Underwater Sensor Array Telemetry — Visualization & Analysis

A research project accompanying a *Data in Brief* dataset article on **time-series telemetry from an underwater acoustic sensor array**. This repository provides the **browser-based visualization tool** and **Python analysis scripts**. The CSV datasets and paper figures are hosted on **Figshare** (not in this repo).

## Data Repository (Figshare)

| Item | Value |
|------|-------|
| Repository | [figshare](https://figshare.com) |
| DOI | [10.6084/m9.figshare.32776920](https://doi.org/10.6084/m9.figshare.32776920) |
| Direct URL | https://doi.org/10.6084/m9.figshare.32776920 |

**Downloaded files include:**

| File | Description |
|------|-------------|
| `underwater_sensor_array_8.csv` | 8-sensor configuration (L1–L4; Y23_T23–Y30_T30) |
| `underwater_sensor_array_4.csv` | 4-sensor configuration (L4, L6; Y29_T29–Y32_T32) |

After download, place the CSV files as needed:

- **Web app:** copy one file to `app/public/samples.csv`
- **Python analysis:** place both files in a local `data/` directory (not tracked by git)

## Visualization Tool

| Item | Link |
|------|------|
| **Live demo** | https://7ra2ac7erf5lu.ok.kimi.link |
| **Source code** | https://github.com/tyrone1979/underwater (`app/`) |

Open the live demo in a modern browser to explore the 3D simulation and data dashboard without local setup. For development or custom datasets, clone the repository and run the app locally (see Quick Start).

## Project Structure

```
underwater/
├── app/                    # Web application (React + TypeScript + Vite)
│   ├── public/             # Place samples.csv here after download
│   └── src/
│       ├── pages/          # Simulation & Dashboard
│       ├── components/     # 3D scene, charts, UI
│       └── hooks/          # CSV parsing, simulation engine
├── algo/                   # Python analysis scripts
│   ├── analyze_dataset.py
│   └── dynamic_anlysis.py
├── data/                   # Local only — download from Figshare (gitignored)
├── public/                 # Local only — paper figures (gitignored)
├── requirement.txt
└── README.md
```

## Features

### Web Application (`app/`)

- **3D Simulation** — Underwater environment with sensor array, attitude arrows, and playback controls
- **Data Dashboard** — Depth trends, attitude charts, correlation matrix, radar chart, heatmap, and data table
- **CSV Playback** — Loads telemetry from `app/public/samples.csv` (no backend server required)
- **Interactive 3D View** — Mouse drag to rotate, scroll to zoom

### Python Analysis (`algo/`)

| Script | Purpose |
|--------|---------|
| `analyze_dataset.py` | Descriptive statistics, segment comparison, trajectory & distribution plots |
| `dynamic_anlysis.py` | Frequency-domain analysis (PSD, spectrograms, coherence, wavelet, etc.) |

## Quick Start

### 1. Download data

Download the CSV files from Figshare: https://doi.org/10.6084/m9.figshare.32776920

### 2. Web application

Requires **Node.js 20+**.

```bash
cd app
npm install
# Copy downloaded CSV to app/public/samples.csv
npm run dev
```

Open the URL shown in the terminal (typically `http://localhost:5173`).

| Route | Page |
|-------|------|
| `/simulation` | 3D underwater sensor array visualization |
| `/dashboard` | Statistical analytics dashboard |

Build for production:

```bash
cd app
npm run build
npm run preview
```

### 3. Python analysis

```bash
pip install -r requirement.txt
mkdir data
# Copy underwater_sensor_array_4.csv and underwater_sensor_array_8.csv into data/
cd data
python ../algo/analyze_dataset.py
cd ../algo
python dynamic_anlysis.py
```

## CSV Data Format

```
Reception Time,Deployment Location,Sensor Name,Depth (m),Heading (°),Pitch (°),Roll (°)
```

### Example (8-sensor file)

```csv
Reception Time,Deployment Location,Sensor Name,Depth (m),Heading (°),Pitch (°),Roll (°)
8:08:12,Low-frequency Array-L1,Y23_T23,-36.0099,134.71,24.6299,-149.22
8:08:12,Low-frequency Array-L1,Y24_T24,-42.8568,131.93,33.8899,68.76
8:08:12,Low-frequency Array-L2,Y25_T25,-34.0814,166.43,-15.8,-81.5999
8:08:12,Low-frequency Array-L2,Y26_T26,-33.163,161.73,0.8399,-30.34
8:08:12,Low-frequency Array-L3,Y27_T27,-47.5506,180.13,-41.4199,13.6999
8:08:12,Low-frequency Array-L3,Y28_T28,-40.4078,171.4,-33.4199,-5.9
8:08:12,Mid-frequency Array-L4,Y29_T29,-43.0609,60.5699,87.83,-120.69
8:08:12,Mid-frequency Array-L4,Y30_T30,-50.3057,26.2,84.4,-90.36
```

## Dataset Summary

### `underwater_sensor_array_8.csv` (deep water, 8 sensors)

| Parameter | Value |
|-----------|-------|
| Total records | 284,553 |
| Timestamps | 30,479 (~8.5 h) |
| Positions | L1, L2, L3 (low-frequency), L4 (mid-frequency) |
| Layout | 4 equally spaced positions, 2 co-located sensors each |

### `underwater_sensor_array_4.csv` (shallow water, 4 sensors)

| Parameter | Value |
|-----------|-------|
| Total records | 200,677 |
| Timestamps | 49,557 (~13.8 h) |
| Positions | L4, L6 (mid-frequency) |
| Layout | 2 positions, 2 co-located sensors each |

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS, shadcn/ui |
| 3D | Three.js, React Three Fiber, Drei |
| Charts | Recharts |
| Analysis | Python 3, NumPy, Pandas, SciPy, Matplotlib, PyWavelets |

## Troubleshooting

### Web app shows "Loading Sensor Data..." indefinitely

- Download CSV from Figshare and save as `app/public/samples.csv`
- Check browser console (F12) for fetch or parse errors

### Python analysis fails with "File not found"

- Ensure CSV files are in a local `data/` directory
- Run `analyze_dataset.py` from `data/`; run `dynamic_anlysis.py` from `algo/`

## Citation

If you use the datasets, please cite the Figshare record:

> DOI: [10.6084/m9.figshare.32776920](https://doi.org/10.6084/m9.figshare.32776920)

## License

MIT License — Provided as-is for research and educational purposes.
