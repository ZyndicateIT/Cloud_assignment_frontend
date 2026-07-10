import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Cpu, Send, CheckCircle, HelpCircle } from 'lucide-react';

const Simulator = () => {
  const [crops, setCrops] = useState([]);
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [temperature, setTemperature] = useState(25);
  const [humidity, setHumidity] = useState(60);
  const [soilMoisture, setSoilMoisture] = useState(50);
  const [ph, setPh] = useState(6.5);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [responseLog, setResponseLog] = useState(null);

  useEffect(() => {
    const fetchCrops = async () => {
      try {
        const res = await api.get('/crops');
        setCrops(res.data);
        if (res.data.length > 0) {
          setSelectedCrop(res.data[0]);
        }
      } catch (error) {
        console.error('Failed to load crops for simulation:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchCrops();
  }, []);

  // Update slider values to default inside normal ranges on crop change
  useEffect(() => {
    if (!selectedCrop) return;
    const t = selectedCrop.thresholds;
    setTemperature(Math.round((t.tempMin + t.tempMax) / 2));
    setHumidity(Math.round((t.humidityMin + t.humidityMax) / 2));
    setSoilMoisture(Math.round((t.soilMoistureMin + t.soilMoistureMax) / 2));
    setPh(Number(((t.phMin + t.phMax) / 2).toFixed(1)));
  }, [selectedCrop]);

  const handleSendPayload = async () => {
    if (!selectedCrop) return;
    setSending(true);
    setResponseLog(null);

    const payload = {
      cropId: selectedCrop._id,
      temperature: Number(temperature),
      humidity: Number(humidity),
      soilMoisture: Number(soilMoisture),
      ph: Number(ph)
    };

    try {
      const res = await api.post('/sensors/data', payload);
      setResponseLog({
        success: true,
        data: res
      });
    } catch (error) {
      setResponseLog({
        success: false,
        message: error.message || 'Payload dispatch failed'
      });
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <div className="container" style={{ textAlign: 'center', color: 'var(--primary)', padding: '4rem' }}>Initializing simulator...</div>;
  }

  if (crops.length === 0) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem' }}>
        <h2 className="mb-2">No Configured Crops Found</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>You need to configure at least one crop before simulating sensor payloads.</p>
        <a href="/crops" className="btn btn-primary">Setup Crop Profile</a>
      </div>
    );
  }

  const thresholds = selectedCrop.thresholds;

  return (
    <div className="container" style={{ maxWidth: '800px' }}>
      <div className="mb-3">
        <h1 style={{ fontSize: '2rem', marginBottom: '0.25rem' }}>IoT Sensor Simulator</h1>
        <p style={{ color: 'var(--text-muted)' }}>Simulate real-time physical telemetry outputs sent by field sensor microcontrollers</p>
      </div>

      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
          <Cpu size={24} color="var(--primary)" />
          <h2 style={{ fontSize: '1.25rem' }}>Telemetry Dispatch Control</h2>
        </div>

        <div className="form-group">
          <label className="form-label">Simulate For Crop Profile</label>
          <select 
            className="form-input" 
            value={selectedCrop._id} 
            onChange={(e) => setSelectedCrop(crops.find(c => c._id === e.target.value))}
            style={{ background: 'var(--bg-dark)' }}
          >
            {crops.map(c => (
              <option key={c._id} value={c._id}>{c.name} ({c.variety || 'Standard'})</option>
            ))}
          </select>
        </div>

        <div style={{ marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '1.5rem' }}>
            <HelpCircle size={14} />
            <span>Hint: Adjust sliders below normal limits (shown next to labels) to test threshold breaches and WebSocket push alerts.</span>
          </div>

          {/* Temperature Slider */}
          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <div className="flex-between">
              <span className="form-label" style={{ marginBottom: 0 }}>Temperature: <strong style={{ color: 'var(--text-primary)' }}>{temperature}°C</strong></span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Safe Range: {thresholds.tempMin}°C - {thresholds.tempMax}°C</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max="50" 
              className="slider-input" 
              value={temperature} 
              onChange={(e) => setTemperature(e.target.value)} 
            />
          </div>

          {/* Humidity Slider */}
          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <div className="flex-between">
              <span className="form-label" style={{ marginBottom: 0 }}>Air Humidity: <strong style={{ color: 'var(--text-primary)' }}>{humidity}%</strong></span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Safe Range: {thresholds.humidityMin}% - {thresholds.humidityMax}%</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max="100" 
              className="slider-input" 
              value={humidity} 
              onChange={(e) => setHumidity(e.target.value)} 
            />
          </div>

          {/* Soil Moisture Slider */}
          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <div className="flex-between">
              <span className="form-label" style={{ marginBottom: 0 }}>Soil Moisture: <strong style={{ color: 'var(--text-primary)' }}>{soilMoisture}%</strong></span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Safe Range: {thresholds.soilMoistureMin}% - {thresholds.soilMoistureMax}%</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max="100" 
              className="slider-input" 
              value={soilMoisture} 
              onChange={(e) => setSoilMoisture(e.target.value)} 
            />
          </div>

          {/* pH Slider */}
          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <div className="flex-between">
              <span className="form-label" style={{ marginBottom: 0 }}>Soil pH Level: <strong style={{ color: 'var(--text-primary)' }}>{ph} pH</strong></span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Safe Range: {thresholds.phMin} pH - {thresholds.phMax} pH</span>
            </div>
            <input 
              type="range" 
              min="0.0" 
              max="14.0" 
              step="0.1" 
              className="slider-input" 
              value={ph} 
              onChange={(e) => setPh(e.target.value)} 
            />
          </div>
        </div>

        <button 
          className="btn btn-primary" 
          onClick={handleSendPayload} 
          disabled={sending}
          style={{ width: '100%', marginTop: '1rem' }}
        >
          <Send size={16} />
          {sending ? 'Transmitting IoT data...' : 'Transmit Telemetry Payload'}
        </button>
      </div>

      {/* Response Logging */}
      {responseLog && (
        <div className="glass-panel" style={{ padding: '1.5rem', borderColor: responseLog.success ? 'var(--primary)' : 'var(--danger)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: responseLog.success ? 'var(--primary)' : 'var(--danger)', fontWeight: 700, marginBottom: '1rem' }}>
            <CheckCircle size={18} />
            <span>TRANSMISSION RESPONSE LOG</span>
          </div>

          {responseLog.success ? (
            <div style={{ fontSize: '0.9rem' }}>
              <p style={{ color: 'var(--primary)', fontWeight: 600, marginBottom: '0.5rem' }}>Successfully written to telemetry database.</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', color: 'var(--text-muted)', background: 'rgba(40,40,40,0.03)', padding: '1rem', borderRadius: '8px' }}>
                <div>Alerts Triggered: <span style={{ color: responseLog.data.alertsTriggeredCount > 0 ? 'var(--danger)' : 'var(--primary)', fontWeight: 700 }}>{responseLog.data.alertsTriggeredCount}</span></div>
                <div>Alerts Resolved: <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{responseLog.data.alertsResolvedCount}</span></div>
                <div style={{ gridColumn: 'span 2', marginTop: '0.5rem', borderTop: '1px solid rgba(40,40,40,0.08)', paddingTop: '0.5rem' }}>
                  Raw DB Record: <code style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>ID: {responseLog.data.data._id}</code>
                </div>
              </div>
            </div>
          ) : (
            <p style={{ color: 'var(--danger)', fontSize: '0.9rem' }}>{responseLog.message}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default Simulator;
