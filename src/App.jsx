import { useState } from 'react';
import { Outlet, Route, Routes } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';
import Dashboard from './pages/Dashboard';
import Assignments from './pages/Assignments';
import Calendar from './pages/Calendar';
import AddAssignment from './pages/AddAssignment';
import Resources from './pages/Resources';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';
import './App.css';

function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-container">
      <button className="mobile-menu-button" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={sidebarOpen}>
        {sidebarOpen ? '✕' : '☰'}
      </button>
      {sidebarOpen && <button className="sidebar-overlay" onClick={closeSidebar} aria-label="Close navigation menu" />}
      <Sidebar isOpen={sidebarOpen} onNavigate={closeSidebar} />
      <div className="page-container"><Outlet /></div>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/assignments" element={<Assignments />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/add-assignment" element={<AddAssignment />} />
          <Route path="/resources" element={<Resources />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
