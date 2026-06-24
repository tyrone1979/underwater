import { useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Table } from 'lucide-react';
import type { SensorStats } from '@/hooks/useDashboardData';

type SortKey = keyof SensorStats;
type SortDir = 'asc' | 'desc';

interface DataTableProps {
  data: SensorStats[];
}

export default function DataTable({ data }: DataTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('sensor');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sorted = [...data].sort((a, b) => {
    const va = a[sortKey];
    const vb = b[sortKey];
    if (typeof va === 'number' && typeof vb === 'number') {
      return sortDir === 'asc' ? va - vb : vb - va;
    }
    const sa = String(va);
    const sb = String(vb);
    return sortDir === 'asc' ? sa.localeCompare(sb) : sb.localeCompare(sa);
  });

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown size={10} style={{ color: 'rgba(184, 230, 245, 0.2)' }} />;
    return sortDir === 'asc' ? (
      <ArrowUp size={10} style={{ color: '#8ecdd5' }} />
    ) : (
      <ArrowDown size={10} style={{ color: '#8ecdd5' }} />
    );
  };

  const columns: { key: SortKey; label: string; fmt?: (v: number) => string }[] = [
    { key: 'sensor', label: 'Sensor' },
    { key: 'segment', label: 'Seg' },
    { key: 'avgDepth', label: 'Avg Depth', fmt: (v) => `${v.toFixed(1)}m` },
    { key: 'minDepth', label: 'Min', fmt: (v) => `${v.toFixed(1)}m` },
    { key: 'maxDepth', label: 'Max', fmt: (v) => `${v.toFixed(1)}m` },
    { key: 'stdDepth', label: 'Std Dev', fmt: (v) => `${v.toFixed(2)}m` },
    { key: 'avgHeading', label: 'Avg H', fmt: (v) => `${v.toFixed(1)}°` },
    { key: 'avgPitch', label: 'Avg P', fmt: (v) => `${v.toFixed(1)}°` },
    { key: 'avgRoll', label: 'Avg R', fmt: (v) => `${v.toFixed(1)}°` },
    { key: 'headingRange', label: 'H Range', fmt: (v) => `${v.toFixed(1)}°` },
    { key: 'pitchRange', label: 'P Range', fmt: (v) => `${v.toFixed(1)}°` },
    { key: 'rollRange', label: 'R Range', fmt: (v) => `${v.toFixed(1)}°` },
  ];

  return (
    <div
      className="rounded-lg p-4"
      style={{
        background: 'rgba(3, 15, 26, 0.8)',
        border: '1px solid rgba(184, 230, 245, 0.08)',
      }}
    >
      <div className="flex items-center gap-2 mb-4">
        <Table size={16} style={{ color: '#ff4da6' }} />
        <h3 className="text-sm font-bold tracking-wider uppercase" style={{ color: '#b8e6f5' }}>
          Sensor Statistics
        </h3>
        <span className="text-xs font-mono ml-auto" style={{ color: 'rgba(184, 230, 245, 0.4)' }}>
          {data.length} sensors
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(184, 230, 245, 0.08)' }}>
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className="text-left px-2 py-2 cursor-pointer select-none whitespace-nowrap"
                >
                  <div className="flex items-center gap-1">
                    <span
                      className="text-xs font-medium tracking-wider uppercase"
                      style={{ color: 'rgba(184, 230, 245, 0.5)' }}
                    >
                      {col.label}
                    </span>
                    <SortIcon col={col.key} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr
                key={row.sensor}
                className="transition-colors duration-150 hover:bg-white/5"
                style={{ borderBottom: '1px solid rgba(184, 230, 245, 0.03)' }}
              >
                <td className="px-2 py-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ background: row.color }} />
                    <span className="text-xs font-mono font-medium" style={{ color: '#fff' }}>
                      {row.sensor}
                    </span>
                  </div>
                </td>
                <td className="px-2 py-2">
                  <span className="text-xs font-bold" style={{ color: row.color }}>
                    {row.segment}
                  </span>
                </td>
                {columns.slice(2).map((col) => {
                  const val = row[col.key] as number;
                  return (
                    <td key={col.key} className="px-2 py-2">
                      <span className="text-xs font-mono" style={{ color: '#b8e6f5' }}>
                        {col.fmt ? col.fmt(val) : String(val)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
