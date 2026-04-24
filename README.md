# Underwater Sensor Array Real-time Simulator

A browser-based 3D visualization tool for underwater sensor array data, built with **Three.js** and **WebSocket** real-time streaming.

## Features

- **Real-time WebSocket Streaming** — Connects to Python backend for live sensor data
- **3D Underwater Scene** — Full environment with water surface (y=0), seabed, and depth gradients
- **Sensor Array Segments** — 4 segments (L15-L18), 2 sensors per segment
- **Attitude Visualization** — Heading/Pitch/Roll shown with directional arrows
- **Smooth Rendering** — 60fps with `requestAnimationFrame`
- **Full English Interface** — All UI elements and labels in English
- **CSV Playback Support** — Load historical data for replay analysis
- **Interactive 3D View** — Mouse drag to rotate, scroll to zoom
- **Real-time Data Panel** — Depth, Heading, Pitch, Roll for all sensors

## Architecture

```
┌─────────────────┐      WebSocket       ┌─────────────────┐
│   Browser       │ ◄──────────────────► │  Python Server  │
│  (Three.js)     │    ws://localhost    │  (asyncio)      │
│                 │       :12345         │                 │
│  • 3D Scene     │                      │  • CSV Parser   │
│  • UI Controls  │                      │  • Data Stream  │
│  • WebSocket    │                      │                 │
└─────────────────┘                      └─────────────────┘
```

## Quick Start

### 1. Start Python Server

```bash
pip install websockets
python sensor_ws_server.py
```

Server output:
```
🚀 Raw Data Server ws://localhost:12345
📁 /path/to/samples.csv
✅ Ready to serve N frames
```

### 2. Open Browser Client

```bash
python -m http.server 8080
# Then open http://localhost:8080/sim.html
```

### 3. Connect & Visualize

- Browser auto-connects to `ws://localhost:12345`
- Server streams sensor frames at 20fps
- 3D scene shows sensor array in real-time

## CSV Data Format

```
Reception Time,Deployment Location,Sensor Name,Depth (m),Heading (°),Pitch (°),Roll (°)
```

### Example (8-Sensor Dataset):

```csv
Reception Time,Deployment Location,Sensor Name,Depth (m),Heading (°),Pitch (°),Roll (°)
2026-03-23 08:08:12,Low-frequency Array-L15,Y23_T23,-36.0099,134.71,24.6299,-149.22
2026-03-23 08:08:12,Low-frequency Array-L15,Y24_T24,-42.8568,131.93,33.8899,68.76
2026-03-23 08:08:12,Low-frequency Array-L16,Y25_T25,-34.0814,166.43,-15.8,-81.5999
2026-03-23 08:08:12,Low-frequency Array-L16,Y26_T26,-33.163,161.73,0.8399,-30.34
2026-03-23 08:08:12,Low-frequency Array-L17,Y27_T27,-47.5506,180.13,-41.4199,13.6999
2026-03-23 08:08:12,Low-frequency Array-L17,Y28_T28,-40.4078,171.4,-33.4199,-5.9
2026-03-23 08:08:12,Mid-frequency Array-L18,Y29_T29,-43.0609,60.5699,87.83,-120.69
2026-03-23 08:08:12,Mid-frequency Array-L18,Y30_T30,-50.3057,26.2,84.4,-90.36
```

## Dataset Statistics

### 4-Sensor Dataset (Shallow Water)

| Parameter | Value |
|-----------|-------|
| Total data rows | 200,677 |
| Total timestamps | 49,557 |
| Number of sensors | 4 |
| Data completeness | 101.2% |

**Per-Sensor Ranges (min–max):**

| Sensor | Depth (m) | Heading (°) | Pitch (°) | Roll (°) |
|--------|-----------|-------------|-----------|----------|
| Y29_T29 | [-15.31, -12.86] | [163.16, 318.88] | [-16.49, 9.78] | [48.71, 88.90] |
| Y30_T30 | [-15.51, -12.55] | [2.30, 129.90] | [-110.90, -1.10] | [-94.90, 122.35] |
| Y31_T31 | [-18.16, -14.39] | [73.74, 141.90] | [-3.90, 0.90] | [-115.90, -101.65] |
| Y32_T32 | [-15.92, -14.39] | [287.30, 340.90] | [1.59, 3.90] | [-52.70, -43.34] |

**Segment-Level Comparison (mean ± std):**

| Segment | Type | Depth (m) | Pitch (°) | Roll (°) |
|---------|------|-----------|-----------|----------|
| L18 | Mid-frequency | -13.27 ± 0.87 | -0.01 ± 3.32 | -5.79 ± 83.16 |
| L20 | Mid-frequency | -14.93 ± 0.96 | 1.13 ± 1.23 | -78.64 ± 33.09 |

### 8-Sensor Dataset (Deep Water)

| Parameter | Value |
|-----------|-------|
| Total data rows | 284,553 |
| Total timestamps | 30,479 |
| Number of sensors | 8 |
| Data completeness | 116.7% |

**Per-Sensor Ranges (min–max):**

| Sensor | Depth (m) | Heading (°) | Pitch (°) | Roll (°) |
|--------|-----------|-------------|-----------|----------|
| Y23_T23 | [-37.35, -14.90] | [133.91, 267.28] | [-3.60, 35.92] | [-156.98, -10.56] |
| Y24_T24 | [-43.98, -14.18] | [129.64, 298.37] | [-2.39, 51.49] | [-32.35, 89.41] |
| Y25_T25 | [-34.29, -17.24] | [130.12, 257.27] | [-16.96, 6.44] | [-178.48, 170.49] |
| Y26_T26 | [-33.47, -17.35] | [126.95, 252.51] | [-7.21, 8.90] | [-36.33, 172.25] |
| Y27_T27 | [-47.55, -12.04] | [132.77, 281.70] | [-59.70, 5.52] | [-177.71, 179.48] |
| Y28_T28 | [-40.51, -14.18] | [125.75, 272.32] | [-40.20, 4.19] | [-68.32, 168.85] |
| Y29_T29 | [-43.67, -13.06] | [0.10, 359.99] | [-4.44, 89.98] | [-179.93, 179.87] |
| Y30_T30 | [-50.92, -12.65] | [0.10, 359.99] | [-2.50, 90.00] | [-179.96, 179.96] |

**Segment-Level Comparison (mean ± std):**

| Segment | Type | Depth (m) | Pitch (°) | Roll (°) |
|---------|------|-----------|-----------|----------|
| L15 | Low-frequency | -36.76 ± 7.91 | 30.39 ± 8.12 | -30.77 ± 94.33 |
| L16 | Low-frequency | -29.45 ± 4.34 | -3.34 ± 7.81 | -13.37 ± 50.67 |
| L17 | Low-frequency | -38.73 ± 9.24 | -40.82 ± 14.26 | 24.77 ± 22.38 |
| L18 | Mid-frequency | -43.61 ± 10.20 | 79.87 ± 23.34 | -23.49 ± 91.47 |

## Sensor Array Layout

| Sensor | Array | Edge | Depth Range (m) |
|--------|-------|------|-----------------|
| Y23_T23 | L15 | A (Vertical) | -37.35 ~ -14.90 |
| Y24_T24 | L15 | A (Vertical) | -43.98 ~ -14.18 |
| Y25_T25 | L16 | A (Vertical) | -34.29 ~ -17.24 |
| Y26_T26 | L16 | A (Vertical) | -33.47 ~ -17.35 |
| Y27_T27 | L17 | A (Vertical) | -47.55 ~ -12.04 |
| Y28_T28 | L17 | A (Vertical) | -40.51 ~ -14.18 |
| Y29_T29 | L18 | B (Horizontal) | -43.67 ~ -13.06 |
| Y30_T30 | L18 | B (Horizontal) | -50.92 ~ -12.65 |

## 3D Scene Elements

| Element | Description |
|---------|-------------|
| **Water Surface** | y=0, semi-transparent with animated waves |
| **Seabed** | y=-100, dark green-brown terrain |
| **Grid** | Reference grid at y=-99.9 |
| **Flow Particles** | 2000 particles simulating underwater currents |
| **Bubbles** | 500 rising bubbles for atmosphere |
| **Sensor Spheres** | Colored spheres per segment |
| **Direction Arrows** | Arrows showing Heading/Pitch |
| **Segment Lines** | Colored lines connecting same-location sensors |
| **Anchor Lines** | Vertical lines to seabed |
| **Ship** | Surface vessel at array origin |
| **Cable** | Dynamic cable connecting ship to sensors |

## Interface Controls

### Top Bar
- **Status Dot** — Green (active) / Gray (idle)
- **Time Display** — Current data timestamp
- **Frame Counter** — Current frame count
- **Speed Control** — Playback speed 0.1x ~ 10x
- **Edge Length** — Adjustable cable length for A/B edges

### Right Panel
- **Segment Headers** — Grouped by Deployment Location
- **Sensor Cards** — Name, depth bar, attitude (H/P/R)
- **Depth Visualization** — Bar shows relative depth

### 3D Navigation
- **Left Drag** — Rotate camera
- **Scroll** — Zoom in/out
- **Right Drag** — Pan view

## File Structure

```
sim.html                      # Main 3D visualization client
sim.mjs / sim.js              # Three.js module (scene, animation, WebSocket)
sim.css                       # UI styles
sensor_ws_server.py           # Python WebSocket server (raw data forwarding)
samples.csv                   # Sensor data file
analyze_dataset.py            # Statistical analysis & figure generation
statistics_tables.md          # Generated statistical tables
README.md                     # This documentation
```

## WebSocket Protocol

- **Endpoint**: `ws://localhost:12345`
- **Format**: JSON with `time` and `sensors` array
- **Frame Rate**: 20fps (50ms interval)
- **Auto-reconnect**: 5-second retry on disconnect

### Frame Schema
```json
{
  "time": "08:08:12",
  "sensors": [
    {
      "Reception Time": "08:08:12",
      "Deployment Location": "Low-frequency Array-L15",
      "Sensor Name": "Y23_T23",
      "Depth (m)": -36.01,
      "Heading (°)": 134.71,
      "Pitch (°)": 24.63,
      "Roll (°)": -149.22
    }
  ]
}
```

## Browser Compatibility

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 90+ | ✅ Recommended |
| Firefox | 88+ | ✅ Supported |
| Edge | 90+ | ✅ Supported |
| Safari | 14+ | ⚠️ May need WebSocket polyfill |

## Troubleshooting

### "Waiting for connection..." shown
- Check Python server is running: `python sensor_ws_server.py`
- Verify port 12345 is not blocked
- Try refreshing browser page

### Sensors not visible
- Check Console (F12) for WebSocket errors
- Verify `samples.csv` exists in server directory
- Ensure sensor names match expected format: `Y23_T23` through `Y32_T32`

### 3D scene is blank / black
- Use `python -m http.server 8080` instead of `file://` protocol
- Check Three.js CDN loads: `https://unpkg.com/three@0.160.0`

## License

MIT License — Provided as-is for research and educational purposes.
