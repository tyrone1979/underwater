import { Link, useLocation } from 'react-router';
import { Box, BarChart3 } from 'lucide-react';

export default function Navigation() {
  const location = useLocation();
  const isSim = location.pathname === '/' || location.pathname === '/simulation';
  const isDash = location.pathname === '/dashboard';

  return (
    <div
      className="fixed top-14 left-4 z-50 flex flex-col gap-2"
    >
      <Link
        to="/simulation"
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200"
        style={{
          background: isSim ? 'rgba(142, 205, 213, 0.15)' : 'rgba(3, 15, 26, 0.8)',
          border: isSim ? '1px solid rgba(142, 205, 213, 0.3)' : '1px solid rgba(184, 230, 245, 0.06)',
          color: isSim ? '#8ecdd5' : 'rgba(184, 230, 245, 0.5)',
          backdropFilter: 'blur(12px)',
        }}
        title="3D Simulation"
      >
        <Box size={14} />
        <span className="hidden lg:inline">Simulation</span>
      </Link>

      <Link
        to="/dashboard"
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200"
        style={{
          background: isDash ? 'rgba(255, 77, 166, 0.15)' : 'rgba(3, 15, 26, 0.8)',
          border: isDash ? '1px solid rgba(255, 77, 166, 0.3)' : '1px solid rgba(184, 230, 245, 0.06)',
          color: isDash ? '#ff4da6' : 'rgba(184, 230, 245, 0.5)',
          backdropFilter: 'blur(12px)',
        }}
        title="Data Dashboard"
      >
        <BarChart3 size={14} />
        <span className="hidden lg:inline">Dashboard</span>
      </Link>
    </div>
  );
}
