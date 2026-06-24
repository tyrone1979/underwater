"""Generate Fig. 1: 8-sensor array schematic (4 equally spaced positions)."""

from pathlib import Path

import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyBboxPatch, Circle, FancyArrowPatch, Rectangle
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"

plt.rcParams["font.family"] = "Arial"
plt.rcParams["font.size"] = 10
plt.rcParams["figure.dpi"] = 300
plt.rcParams["savefig.dpi"] = 300
plt.rcParams["savefig.bbox"] = "tight"

# Colors
WATER = "#d4eef8"
DEEP_WATER = "#8ec8e8"
SEABED = "#5a4a32"
LOW_FREQ = "#2e86ab"
MID_FREQ = "#c0392b"
CABLE = "#444444"
SENSOR = "#1a5276"
SENSOR_PAIR = "#e67e22"

fig, ax = plt.subplots(figsize=(10, 6))
ax.set_xlim(-1, 11)
ax.set_ylim(-5.2, 1.8)
ax.set_aspect("equal")
ax.axis("off")

# Water column
ax.add_patch(Rectangle((-1, -5), 12, 5.8, facecolor=WATER, edgecolor="none", zorder=0))
ax.add_patch(Rectangle((-1, -5), 12, 1.5, facecolor=DEEP_WATER, edgecolor="none", alpha=0.35, zorder=0))

# Seabed
ax.plot([-1, 11], [-5, -5], color=SEABED, linewidth=3, zorder=2)
ax.fill_between([-1, 11], -5.5, -5, color="#3d3428", zorder=1)

# Surface
ax.axhline(0, color="#4a90c2", linewidth=2, zorder=3)
ax.text(5.5, 0.25, "Water surface", ha="center", va="bottom", fontsize=9, color="#2c5f7a")

# Ship / surface unit
ship_x, ship_y = 1.2, 0.15
ax.add_patch(FancyBboxPatch((ship_x, ship_y), 1.4, 0.55, boxstyle="round,pad=0.02",
                            facecolor="#555", edgecolor="#333", linewidth=1, zorder=5))
ax.text(ship_x + 0.7, ship_y + 0.28, "Surface\nlogging", ha="center", va="center",
        fontsize=7, color="white", zorder=6)

# Four equally spaced positions along horizontal array line at ~100 m depth
array_y = -4.2
positions_x = np.array([2.0, 4.5, 7.0, 9.5])
labels = ["L1\n(Low-freq.)", "L2\n(Low-freq.)", "L3\n(Low-freq.)", "L4\n(Mid-freq.)"]
sensor_pairs = [
    ("Y23", "Y24"),
    ("Y25", "Y26"),
    ("Y27", "Y28"),
    ("Y29", "Y30"),
]
colors = [LOW_FREQ, LOW_FREQ, LOW_FREQ, MID_FREQ]

# Main array cable / frame
ax.plot([positions_x[0] - 0.3, positions_x[-1] + 0.3], [array_y, array_y],
        color=CABLE, linewidth=2.5, solid_capstyle="round", zorder=3)

# Equal spacing markers
for i in range(len(positions_x) - 1):
    mid = (positions_x[i] + positions_x[i + 1]) / 2
    ax.annotate("", xy=(positions_x[i + 1] - 0.15, array_y + 0.55),
                xytext=(positions_x[i] + 0.15, array_y + 0.55),
                arrowprops=dict(arrowstyle="<->", color="#555", lw=1.2))
    ax.text(mid, array_y + 0.72, "equal spacing", ha="center", va="bottom", fontsize=7, color="#555")

# Deployment cable from surface
ax.plot([ship_x + 0.7, positions_x[0]], [ship_y, array_y + 0.35],
        color=CABLE, linewidth=1.5, linestyle="--", zorder=2)

# Positions with co-located sensor pairs
for x, label, (s1, s2), col in zip(positions_x, labels, sensor_pairs, colors):
    # position bracket
    ax.plot([x, x], [array_y - 0.25, array_y + 0.25], color=col, linewidth=2, zorder=4)

    # two co-located sensors (slight offset for visibility)
    for dx, sid in [(-0.12, s1), (0.12, s2)]:
        ax.add_patch(Circle((x + dx, array_y), 0.18, facecolor=SENSOR_PAIR, edgecolor=col,
                            linewidth=1.5, zorder=5))
        ax.text(x + dx, array_y - 0.55, sid, ha="center", va="top", fontsize=7, color="#333")

    ax.text(x, array_y + 0.95, label, ha="center", va="bottom", fontsize=8, color=col, fontweight="bold")

# Depth annotation
ax.annotate("", xy=(0.5, array_y), xytext=(0.5, 0),
            arrowprops=dict(arrowstyle="<->", color="#333", lw=1.3))
ax.text(0.15, (array_y + 0) / 2, "~100 m", ha="right", va="center", fontsize=9, rotation=90)

out_tiff = PUBLIC / "fig_1_array_configuration.tiff"
out_png = PUBLIC / "fig_1_array_configuration.png"
plt.savefig(out_tiff, format="tiff", facecolor="white")
plt.savefig(out_png, format="png", facecolor="white")
print(f"Saved: {out_tiff}")
print(f"Saved: {out_png}")
plt.close()
