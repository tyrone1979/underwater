#!/usr/bin/env python3
"""
sensor_ws_server.py
纯数据转发服务器：读取CSV，按原始格式发送给前端
"""

import asyncio
import websockets
import json
import csv
import os
from collections import OrderedDict

CSV_PATH = r"samples.csv"
WS_PORT = 12345
SEND_INTERVAL = 0.05  # 20fps


def read_csv_frames(csv_path):
    """读取CSV，返回原始数据帧列表"""
    if not os.path.exists(csv_path):
        print(f"❌ CSV file not found: {csv_path}")
        return None  # 返回None表示失败

    frames_map = OrderedDict()

    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            time = row['Reception Time']

            if time not in frames_map:
                frames_map[time] = []

            # 保留原始字段，不添加/修改任何字段
            frames_map[time].append({
                'Reception Time': time,
                'Deployment Location': row['Deployment Location'],
                'Sensor Name': row['Sensor Name'].strip(),
                'Depth (m)': float(row['Depth (m)']),
                'Heading (°)': float(row['Heading (°)']),
                'Pitch (°)': float(row['Pitch (°)']),
                'Roll (°)': float(row['Roll (°)'])
            })

    # 按时间排序
    frames = []
    for time in sorted(frames_map.keys()):
        frames.append({
            'time': time,
            'sensors': frames_map[time]
        })

    return frames


async def stream_data(websocket, csv_frames):
    """逐帧发送原始CSV数据"""
    frame_idx = 0
    total = len(csv_frames)

    while True:
        frame = csv_frames[frame_idx % total]
        frame_idx += 1

        try:
            await websocket.send(json.dumps(frame))
            if frame_idx % 30 == 0:
                print(f"📤 Frame {frame_idx}/{total} | {frame['time']} | {len(frame['sensors'])} sensors")
        except websockets.exceptions.ConnectionClosed:
            print("❌ Connection closed by client")
            break
        except Exception as e:
            print(f"❌ Send error: {e}")
            break

        await asyncio.sleep(SEND_INTERVAL)


async def handle_client(websocket):
    print(f"✅ Client connected: {websocket.remote_address}")

    csv_frames = read_csv_frames(CSV_PATH)

    if csv_frames is None or len(csv_frames) == 0:
        print("❌ No data available, closing connection")
        await websocket.close(1011, "No CSV data available")
        return

    print(f"📊 Loaded {len(csv_frames)} frames from CSV")
    print(f"📁 Source: {os.path.abspath(CSV_PATH)}")

    try:
        await stream_data(websocket, csv_frames)
    except Exception as e:
        print(f"❌ Handler error: {e}")

    print(f"❌ Client disconnected")


async def main():
    print(f"🚀 Raw Data Server ws://localhost:{WS_PORT}")
    print(f"📁 CSV: {os.path.abspath(CSV_PATH)}")

    # 预检查CSV
    frames = read_csv_frames(CSV_PATH)
    if frames is None:
        print("❌ Server cannot start without CSV data")
        print(f"Please place your CSV file at: {os.path.abspath(CSV_PATH)}")
        return

    print(f"✅ Ready to serve {len(frames)} frames")

    async with websockets.serve(handle_client, "localhost", WS_PORT):
        await asyncio.Future()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n👋 Server shutdown")