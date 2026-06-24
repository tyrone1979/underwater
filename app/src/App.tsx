import { Routes, Route, Navigate } from 'react-router';
import Simulation from '@/pages/Simulation';
import Dashboard from '@/pages/Dashboard';
import './App.css';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/simulation" replace />} />
      <Route path="/simulation" element={<Simulation />} />
      <Route path="/dashboard" element={<Dashboard />} />
    </Routes>
  );
}
