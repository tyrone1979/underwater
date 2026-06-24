"""Generate Fig. 2: Data acquisition system architecture (no in-figure caption)."""

from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"

plt.rcParams["font.family"] = "Arial"
plt.rcParams["font.size"] = 10
plt.rcParams["figure.dpi"] = 300
plt.rcParams["savefig.dpi"] = 300
plt.rcParams["savefig.bbox"] = "tight"

# Palette
BOX_FILL = "#eef4f8"
BOX_EDGE = "#2c5f7a"
SUBSEA_FILL = "#d9eaf3"
SURFACE_FILL = "#f7f0e6"
CSV_FILL = "#e8f6ec"
ARROW = "#444444"
WATER = "#d4eef8"
SEABED = "#5a4a32"


def draw_box(ax, x, y, w, h, text, facecolor=BOX_FILL, fontsize=9, subtext=None):
    box = FancyBboxPatch(
        (x, y),
        w,
        h,
        boxstyle="round,pad=0.02,rounding_size=0.08",
        facecolor=facecolor,
        edgecolor=BOX_EDGE,
        linewidth=1.4,
        zorder=3,
    )
    ax.add_patch(box)
    if subtext:
        ax.text(
            x + w / 2,
            y + h * 0.62,
            text,
            ha="center",
            va="center",
            fontsize=fontsize,
            fontweight="bold",
            color="#1f3d4d",
            zorder=4,
        )
        ax.text(
            x + w / 2,
            y + h * 0.30,
            subtext,
            ha="center",
            va="center",
            fontsize=fontsize - 1.5,
            color="#4a6272",
            zorder=4,
        )
    else:
        ax.text(
            x + w / 2,
            y + h / 2,
            text,
            ha="center",
            va="center",
            fontsize=fontsize,
            fontweight="bold",
            color="#1f3d4d",
            zorder=4,
        )


def draw_arrow(ax, x1, y1, x2, y2, label=None, label_offset=(0, 0.12)):
    ax.add_patch(
        FancyArrowPatch(
            (x1, y1),
            (x2, y2),
            arrowstyle="-|>",
            mutation_scale=12,
            linewidth=1.5,
            color=ARROW,
            zorder=2,
        )
    )
    if label:
        ax.text(
            (x1 + x2) / 2 + label_offset[0],
            (y1 + y2) / 2 + label_offset[1],
            label,
            ha="center",
            va="bottom",
            fontsize=7.5,
            color="#555",
            zorder=4,
        )


fig, ax = plt.subplots(figsize=(11, 4.8))
ax.set_xlim(0, 14)
ax.set_ylim(0, 5)
ax.axis("off")

# Background zones
ax.add_patch(plt.Rectangle((0.2, 0.35), 4.0, 2.35, facecolor=WATER, edgecolor="none", zorder=0))
ax.add_patch(plt.Rectangle((0.2, 0.35), 4.0, 0.45, facecolor="#b8dff0", edgecolor="none", zorder=0))
ax.text(2.2, 2.55, "Underwater", ha="center", va="center", fontsize=8, color="#2c5f7a", style="italic")
ax.text(2.2, 0.58, "Seabed", ha="center", va="bottom", fontsize=7, color=SEABED)

ax.add_patch(plt.Rectangle((8.8, 2.0), 4.9, 2.2, facecolor=SURFACE_FILL, edgecolor="#d8c8a8", linewidth=0.8, zorder=0))
ax.text(11.25, 3.95, "Surface", ha="center", va="center", fontsize=8, color="#7a5b2e", style="italic")

# Stage boxes
boxes = [
    (0.55, 1.05, 1.55, 1.05, "1. Underwater\nsensor units", "Depth, heading,\npitch, roll", SUBSEA_FILL),
    (2.45, 1.05, 1.45, 1.05, "2. Subsea\nmultiplexer", "TDM combine", SUBSEA_FILL),
    (4.55, 1.20, 1.35, 0.75, "3. Cable\ntelemetry", None, SUBSEA_FILL),
    (9.05, 2.45, 1.55, 1.00, "4. Surface\nreceiver", "Demux +\ntimestamp", SURFACE_FILL),
    (11.05, 2.45, 1.55, 1.00, "5. Logging\nsoftware", "CSV writer", SURFACE_FILL),
    (12.95, 2.55, 0.85, 0.80, "CSV\nfiles", None, CSV_FILL),
]

for x, y, w, h, title, sub, fill in boxes:
    draw_box(ax, x, y, w, h, title, facecolor=fill, subtext=sub)

# Small sensor icons under stage 1
for i, sid in enumerate(["Y23", "Y24", "...", "Y30"]):
    ax.text(0.95 + i * 0.35, 0.72, sid, ha="center", va="center", fontsize=6.2, color="#333")

# Arrows - underwater chain
draw_arrow(ax, 2.10, 1.58, 2.45, 1.58, "readings")
draw_arrow(ax, 3.90, 1.58, 4.55, 1.58, "multiplexed")
draw_arrow(ax, 5.90, 1.58, 7.10, 2.95, "cable link", label_offset=(0.35, 0.0))

# Surface chain
draw_arrow(ax, 10.60, 2.95, 11.05, 2.95, "records")
draw_arrow(ax, 12.60, 2.95, 12.95, 2.95, "export")

# Output file labels
ax.text(13.38, 2.15, "array_8.csv", ha="center", va="top", fontsize=6.5, color="#2d6a3f", rotation=90)
ax.text(13.38, 1.35, "array_4.csv", ha="center", va="top", fontsize=6.5, color="#2d6a3f", rotation=90)

# Cable visual
ax.plot([5.95, 8.9], [1.58, 2.75], color="#555", linewidth=2.0, linestyle="-", zorder=1)
ax.plot([5.95, 8.9], [1.52, 2.69], color="#888", linewidth=0.8, linestyle="-", zorder=1)

plt.savefig(PUBLIC / "fig_2_data_acquisition_system.tiff", format="tiff", facecolor="white")
plt.savefig(PUBLIC / "fig_2_data_acquisition_system.png", format="png", facecolor="white")
print(f"Saved: {PUBLIC / 'fig_2_data_acquisition_system.tiff'}")
print(f"Saved: {PUBLIC / 'fig_2_data_acquisition_system.png'}")
plt.close()
