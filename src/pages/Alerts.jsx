import React, { useState, useEffect, useContext } from 'react';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { AuthContext } from '../context/AuthContext';
import { AlertCircle, CheckCircle, BellOff } from 'lucide-react';

const Alerts = () => {
  const { user } = useContext(AuthContext);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      const res = await api.get('/sensors/alerts');
      setAlerts(res.data);
    } catch (error) {
      console.error('Failed to load alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();

    const socket = getSocket();
    if (socket) {
      const handleNewAlert = (alert) => {
        // Prepend new alert to the list
        setAlerts(prev => [alert, ...prev]);
      };

      const handleAlertsResolved = (payload) => {
        setAlerts(prev => 
          prev.map(alert => {
            if (payload.resolvedIds.includes(alert._id)) {
              return { ...alert, status: 'Resolved' };
            }
            return alert;
          })
        );
      };

      socket.on('new-alert', handleNewAlert);
      socket.on('alerts-resolved', handleAlertsResolved);

      return () => {
        socket.off('new-alert', handleNewAlert);
        socket.off('alerts-resolved', handleAlertsResolved);
      };
    }
  }, []);

  const handleResolve = async (id) => {
    try {
      const res = await api.put(`/sensors/alerts/${id}/resolve`);
      setAlerts(prev => 
        prev.map(alert => alert._id === id ? { ...alert, status: 'Resolved' } : alert)
      );
    } catch (error) {
      alert(error.message || 'Action failed');
    }
  };

  return (
    <div className="container">
      <div className="mb-3">
        <h1 style={{ fontSize: '2rem', marginBottom: '0.25rem' }}>Alerts Center</h1>
        <p style={{ color: 'var(--text-muted)' }}>Historical logs and active threshold breaches from IoT devices</p>
      </div>

      {loading ? (
        <div style={{ color: 'var(--primary)', textAlign: 'center', padding: '4rem' }}>
          Querying alerts database...
        </div>
      ) : alerts.length === 0 ? (
        <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', borderRadius: '16px' }}>
          <BellOff size={48} color="var(--text-muted)" style={{ marginBottom: '1rem', opacity: 0.5 }} />
          <h3>All Systems Operational</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>No threshold breaches recorded. Your crops are within optimal growth conditions.</p>
        </div>
      ) : (
        <div>
          {alerts.map((alert) => (
            <div 
              key={alert._id} 
              className={`glass-panel alert-item ${alert.status === 'Resolved' ? 'resolved' : ''}`}
            >
              <div className="alert-icon">
                {alert.status === 'Active' ? (
                  <AlertCircle size={20} />
                ) : (
                  <CheckCircle size={20} />
                )}
              </div>
              <div className="alert-content">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  <h4 className="alert-title" style={{ color: alert.status === 'Active' ? 'var(--danger)' : 'var(--primary)' }}>
                    {alert.crop ? alert.crop.name : 'Unknown Crop'} • {alert.parameter.toUpperCase()}
                  </h4>
                  <span className={`sensor-status ${alert.status === 'Active' ? 'danger' : ''}`} style={{ fontSize: '0.75rem', padding: '0.15rem 0.5rem' }}>
                    {alert.status}
                  </span>
                </div>
                <p style={{ fontSize: '0.95rem', marginBottom: '0.5rem' }}>{alert.message}</p>
                
                <div className="alert-meta">
                  <span>Recorded: {new Date(alert.timestamp).toLocaleString()}</span>
                  <span>Threshold Range: {alert.thresholdMin} - {alert.thresholdMax}</span>
                  <span>Violating Value: {alert.value}</span>
                </div>
              </div>

              {alert.status === 'Active' && (
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', flexShrink: 0 }}
                  onClick={() => handleResolve(alert._id)}
                >
                  Mark Resolved
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Alerts;
