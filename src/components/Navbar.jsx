import React, { useContext, useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { Sprout, LayoutDashboard, FolderKanban, Bell, Tv, LogOut } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [activeAlertCount, setActiveAlertCount] = useState(0);

  const fetchActiveAlerts = async () => {
    try {
      const res = await api.get('/sensors/alerts');
      const active = res.data.filter(alert => alert.status === 'Active');
      setActiveAlertCount(active.length);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    }
  };

  useEffect(() => {
    if (!user) return;

    fetchActiveAlerts();

    const socket = getSocket();
    if (socket) {
      const handleNewAlert = () => {
        setActiveAlertCount(prev => prev + 1);
      };

      const handleAlertsResolved = (payload) => {
        // Decrement by count of resolved alerts, clamp at 0
        setActiveAlertCount(prev => Math.max(0, prev - payload.resolvedIds.length));
      };

      socket.on('new-alert', handleNewAlert);
      socket.on('alerts-resolved', handleAlertsResolved);

      return () => {
        socket.off('new-alert', handleNewAlert);
        socket.off('alerts-resolved', handleAlertsResolved);
      };
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav className="navbar">
      <Link to="/" className="nav-logo">
        <Sprout size={24} color="#10b981" />
        <span>Agri<span className="gradient-text">Monitor</span></span>
      </Link>

      <ul className="nav-links">
        <li>
          <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
            <LayoutDashboard size={18} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            Dashboard
          </Link>
        </li>
        <li>
          <Link to="/crops" className={`nav-link ${location.pathname === '/crops' ? 'active' : ''}`}>
            <FolderKanban size={18} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            Crops
          </Link>
        </li>
        <li>
          <Link to="/alerts" className={`nav-link ${location.pathname === '/alerts' ? 'active' : ''}`}>
            <Bell size={18} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            Alerts
            {activeAlertCount > 0 && <span className="alerts-badge">{activeAlertCount}</span>}
          </Link>
        </li>
        <li>
          <Link to="/simulator" className={`nav-link ${location.pathname === '/simulator' ? 'active' : ''}`}>
            <Tv size={18} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            IoT Simulator
          </Link>
        </li>
        <li style={{ marginLeft: '1rem' }}>
          <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
            <LogOut size={14} />
            Logout
          </button>
        </li>
      </ul>
    </nav>
  );
};

export default Navbar;
