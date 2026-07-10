import React, { useState, useEffect, useContext } from 'react';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { AuthContext } from '../context/AuthContext';
import LiveGauge from '../components/LiveGauge';
import { Thermometer, Droplets, Shovel, Info, Compass, AlertTriangle } from 'lucide-react';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [crops, setCrops] = useState([]);
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [currentReadings, setCurrentReadings] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeAlerts, setActiveAlerts] = useState([]);

  // Fetch initial crop list
  useEffect(() => {
    const initDashboard = async () => {
      try {
        const cropRes = await api.get('/crops');
        setCrops(cropRes.data);
        if (cropRes.data.length > 0) {
          setSelectedCrop(cropRes.data[0]);
        }
      } catch (error) {
        console.error('Error initializing dashboard:', error);
      } finally {
        setLoading(false);
      }
    };
    initDashboard();
  }, []);

  // Fetch live alerts and historical records for selected crop
  useEffect(() => {
    if (!selectedCrop) return;

    const fetchCropData = async () => {
      try {
        // Fetch last readings history
        const histRes = await api.get(`/sensors/history/${selectedCrop._id}`);
        setHistory(histRes.data);
        if (histRes.data.length > 0) {
          setCurrentReadings(histRes.data[histRes.data.length - 1]);
        } else {
          // Defaults if no readings are recorded yet
          setCurrentReadings({
            temperature: (selectedCrop.thresholds.tempMin + selectedCrop.thresholds.tempMax) / 2,
            humidity: (selectedCrop.thresholds.humidityMin + selectedCrop.thresholds.humidityMax) / 2,
            soilMoisture: (selectedCrop.thresholds.soilMoistureMin + selectedCrop.thresholds.soilMoistureMax) / 2,
            ph: (selectedCrop.thresholds.phMin + selectedCrop.thresholds.phMax) / 2
          });
        }

        // Fetch general alerts to show active warnings for this crop
        const alertsRes = await api.get('/sensors/alerts');
        const active = alertsRes.data.filter(
          alert => alert.crop && alert.crop._id === selectedCrop._id && alert.status === 'Active'
        );
        setActiveAlerts(active);
      } catch (error) {
        console.error('Error fetching crop telemetry:', error);
      }
    };

    fetchCropData();

    // Setup Socket.io Listeners for Real-time streaming
    const socket = getSocket();
    if (socket) {
      const handleSensorUpdate = (payload) => {
        if (payload.cropId === selectedCrop._id) {
          // Update live metrics cards
          setCurrentReadings(payload.reading);
          
          // Append reading to historical list
          setHistory(prev => {
            const updated = [...prev, payload.reading];
            if (updated.length > 30) updated.shift(); // keep max 30 in list
            return updated;
          });
        }
      };

      const handleNewAlert = (alert) => {
        if (alert.crop === selectedCrop._id) {
          setActiveAlerts(prev => {
            // Avoid duplicates
            if (prev.some(a => a._id === alert._id)) return prev;
            return [alert, ...prev];
          });
        }
      };

      const handleAlertsResolved = (payload) => {
        if (payload.cropId === selectedCrop._id) {
          setActiveAlerts(prev => prev.filter(a => !payload.resolvedIds.includes(a._id)));
        }
      };

      socket.on('sensor-update', handleSensorUpdate);
      socket.on('new-alert', handleNewAlert);
      socket.on('alerts-resolved', handleAlertsResolved);

      return () => {
        socket.off('sensor-update', handleSensorUpdate);
        socket.off('new-alert', handleNewAlert);
        socket.off('alerts-resolved', handleAlertsResolved);
      };
    }
  }, [selectedCrop]);

  const handleCropChange = (e) => {
    const cropId = e.target.value;
    const selected = crops.find(c => c._id === cropId);
    setSelectedCrop(selected);
  };

  if (loading) {
    return <div className="container" style={{ textAlign: 'center', color: 'var(--primary)', padding: '4rem' }}>Loading live monitors...</div>;
  }

  if (crops.length === 0) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem' }}>
        <h2 className="mb-2">No Active Crops</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Please setup a crop profile first to see dashboard readouts.</p>
        <a href="/crops" className="btn btn-primary">Go to Crop Config</a>
      </div>
    );
  }

  const thresholds = selectedCrop.thresholds;

  return (
    <div className="container">
      {/* Header Info */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Live Farm Monitor
          </span>
          <h2 style={{ fontSize: '1.8rem', marginTop: '0.25rem' }}>{user.farmName || 'My Agri Farm'} Dashboard</h2>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Compass size={14} /> {user.location || 'Unknown Location'}</span>
            <span>•</span>
            <span>Variety: {selectedCrop.variety || 'Standard'}</span>
          </div>
        </div>

        <div>
          <label className="form-label" style={{ marginBottom: '0.25rem' }}>Selected Crop</label>
          <select 
            value={selectedCrop._id} 
            onChange={handleCropChange} 
            className="form-input" 
            style={{ minWidth: '200px', background: 'var(--bg-dark)' }}
          >
            {crops.map(c => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Critical Alerts Banner */}
      {activeAlerts.length > 0 && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid var(--danger)',
          borderRadius: '12px',
          padding: '1rem 1.5rem',
          marginBottom: '2rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--danger)', fontWeight: 700 }}>
            <AlertTriangle size={18} />
            <span>CRITICAL BREACH WARNINGS ({activeAlerts.length})</span>
          </div>
          <ul style={{ paddingLeft: '1.5rem', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
            {activeAlerts.map(alert => (
              <li key={alert._id} style={{ margin: '4px 0' }}>{alert.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Live Gauges Grid */}
      {currentReadings && (
        <div className="dashboard-grid">
          <div className="glass-panel sensor-card">
            <div className="sensor-header">
              <span>TEMPERATURE</span>
              <Thermometer size={20} color="#3b82f6" />
            </div>
            <LiveGauge 
              value={currentReadings.temperature} 
              min={thresholds.tempMin} 
              max={thresholds.tempMax} 
              unit="°C" 
              label="Temperature"
            />
            <div className="sensor-value-container" style={{ justifyContent: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <span>Bounds: {thresholds.tempMin}°C - {thresholds.tempMax}°C</span>
            </div>
          </div>

          <div className="glass-panel sensor-card">
            <div className="sensor-header">
              <span>AIR HUMIDITY</span>
              <Droplets size={20} color="#10b981" />
            </div>
            <LiveGauge 
              value={currentReadings.humidity} 
              min={thresholds.humidityMin} 
              max={thresholds.humidityMax} 
              unit="%" 
              label="Humidity"
            />
            <div className="sensor-value-container" style={{ justifyContent: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <span>Bounds: {thresholds.humidityMin}% - {thresholds.humidityMax}%</span>
            </div>
          </div>

          <div className="glass-panel sensor-card">
            <div className="sensor-header">
              <span>SOIL MOISTURE</span>
              <Shovel size={20} color="#f59e0b" />
            </div>
            <LiveGauge 
              value={currentReadings.soilMoisture} 
              min={thresholds.soilMoistureMin} 
              max={thresholds.soilMoistureMax} 
              unit="%" 
              label="Soil Moisture"
            />
            <div className="sensor-value-container" style={{ justifyContent: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <span>Bounds: {thresholds.soilMoistureMin}% - {thresholds.soilMoistureMax}%</span>
            </div>
          </div>

          <div className="glass-panel sensor-card">
            <div className="sensor-header">
              <span>SOIL pH LEVEL</span>
              <Info size={20} color="#a855f7" />
            </div>
            <LiveGauge 
              value={currentReadings.ph} 
              min={thresholds.phMin} 
              max={thresholds.phMax} 
              unit="pH" 
              label="pH Level"
            />
            <div className="sensor-value-container" style={{ justifyContent: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <span>Bounds: {thresholds.phMin} pH - {thresholds.phMax} pH</span>
            </div>
          </div>
        </div>
      )}

      {/* Historical logs table */}
      <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: '16px' }}>
        <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Telemetry History Logs</h3>
        {history.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No data log records. Use the IoT Simulator page to feed payload readings.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Timestamp</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Temp (°C)</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Humidity (%)</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>Moisture (%)</th>
                  <th style={{ padding: '0.75rem 0.5rem' }}>pH Level</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0).reverse().map((item, index) => {
                  const isTempAlert = item.temperature < thresholds.tempMin || item.temperature > thresholds.tempMax;
                  const isHumAlert = item.humidity < thresholds.humidityMin || item.humidity > thresholds.humidityMax;
                  const isMoistAlert = item.soilMoisture < thresholds.soilMoistureMin || item.soilMoisture > thresholds.soilMoistureMax;
                  const isPhAlert = item.ph < thresholds.phMin || item.ph > thresholds.phMax;

                  return (
                    <tr key={index} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)' }}>
                        {new Date(item.timestamp).toLocaleString()}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', color: isTempAlert ? 'var(--danger)' : 'inherit', fontWeight: isTempAlert ? 700 : 'normal' }}>
                        {item.temperature.toFixed(1)}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', color: isHumAlert ? 'var(--danger)' : 'inherit', fontWeight: isHumAlert ? 700 : 'normal' }}>
                        {item.humidity.toFixed(1)}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', color: isMoistAlert ? 'var(--danger)' : 'inherit', fontWeight: isMoistAlert ? 700 : 'normal' }}>
                        {item.soilMoisture.toFixed(1)}
                      </td>
                      <td style={{ padding: '0.75rem 0.5rem', color: isPhAlert ? 'var(--danger)' : 'inherit', fontWeight: isPhAlert ? 700 : 'normal' }}>
                        {item.ph.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
