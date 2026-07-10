import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Plus, Edit2, Trash2, Calendar, Wheat } from 'lucide-react';

const CropManager = () => {
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState(null);

  // Form Fields
  const [name, setName] = useState('');
  const [variety, setVariety] = useState('');
  const [status, setStatus] = useState('Growing');
  const [plantedDate, setPlantedDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Threshold values
  const [tempMin, setTempMin] = useState(15);
  const [tempMax, setTempMax] = useState(35);
  const [humidityMin, setHumidityMin] = useState(40);
  const [humidityMax, setHumidityMax] = useState(85);
  const [soilMoistureMin, setSoilMoistureMin] = useState(30);
  const [soilMoistureMax, setSoilMoistureMax] = useState(80);
  const [phMin, setPhMin] = useState(5.5);
  const [phMax, setPhMax] = useState(7.5);

  const fetchCrops = async () => {
    try {
      const res = await api.get('/crops');
      setCrops(res.data);
    } catch (error) {
      console.error('Failed to load crops:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCrops();
  }, []);

  const openAddModal = () => {
    setEditingCrop(null);
    setName('');
    setVariety('');
    setStatus('Growing');
    setPlantedDate(new Date().toISOString().split('T')[0]);
    setTempMin(15);
    setTempMax(35);
    setHumidityMin(40);
    setHumidityMax(85);
    setSoilMoistureMin(30);
    setSoilMoistureMax(80);
    setPhMin(5.5);
    setPhMax(7.5);
    setIsModalOpen(true);
  };

  const openEditModal = (crop) => {
    setEditingCrop(crop);
    setName(crop.name);
    setVariety(crop.variety || '');
    setStatus(crop.status);
    setPlantedDate(new Date(crop.plantedDate).toISOString().split('T')[0]);
    setTempMin(crop.thresholds.tempMin);
    setTempMax(crop.thresholds.tempMax);
    setHumidityMin(crop.thresholds.humidityMin);
    setHumidityMax(crop.thresholds.humidityMax);
    setSoilMoistureMin(crop.thresholds.soilMoistureMin);
    setSoilMoistureMax(crop.thresholds.soilMoistureMax);
    setPhMin(crop.thresholds.phMin);
    setPhMax(crop.thresholds.phMax);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name,
      variety,
      status,
      plantedDate,
      thresholds: {
        tempMin: Number(tempMin),
        tempMax: Number(tempMax),
        humidityMin: Number(humidityMin),
        humidityMax: Number(humidityMax),
        soilMoistureMin: Number(soilMoistureMin),
        soilMoistureMax: Number(soilMoistureMax),
        phMin: Number(phMin),
        phMax: Number(phMax)
      }
    };

    try {
      if (editingCrop) {
        // Update
        await api.put(`/crops/${editingCrop._id}`, payload);
      } else {
        // Create
        await api.post('/crops', payload);
      }
      setIsModalOpen(false);
      fetchCrops();
    } catch (error) {
      alert(error.message || 'Action failed');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this crop config? This will wipe out all corresponding sensor and alerts logs.')) {
      try {
        await api.delete(`/crops/${id}`);
        fetchCrops();
      } catch (error) {
        alert(error.message || 'Delete failed');
      }
    }
  };

  return (
    <div className="container">
      <div className="flex-between mb-3">
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.25rem' }}>Crop Profiles</h1>
          <p style={{ color: 'var(--text-muted)' }}>Configure growth profiles and sensor threshold constraints</p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={18} />
          Configure Crop
        </button>
      </div>

      {loading ? (
        <div style={{ color: 'var(--primary)', textAlign: 'center', padding: '4rem' }}>
          Loading your crops database...
        </div>
      ) : crops.length === 0 ? (
        <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', borderRadius: '16px' }}>
          <Wheat size={48} color="var(--text-muted)" style={{ marginBottom: '1rem', opacity: 0.5 }} />
          <h3 style={{ marginBottom: '0.5rem' }}>No Crops Registered Yet</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Get started by configuring a crop and setting its environmental parameters.</p>
          <button className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} />
            Configure Your First Crop
          </button>
        </div>
      ) : (
        <div className="crop-card-grid">
          {crops.map((crop) => (
            <div key={crop._id} className="glass-panel crop-card">
              <div className="crop-card-header">
                <div>
                  <h3 style={{ fontSize: '1.25rem' }}>{crop.name}</h3>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{crop.variety || 'Standard'}</span>
                </div>
                <span className={`sensor-status ${crop.status === 'Growing' ? '' : 'warning'}`}>
                  {crop.status}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                <Calendar size={14} />
                <span>Planted: {new Date(crop.plantedDate).toLocaleDateString()}</span>
              </div>

              <div className="threshold-list">
                <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.25rem', fontWeight: 600, fontSize: '0.8rem', color: 'var(--primary)' }}>
                  SENSOR ALERTS THRESHOLDS
                </div>
                <div className="threshold-item">
                  <span className="threshold-label">Temperature:</span>
                  <span className="threshold-value">{crop.thresholds.tempMin}°C - {crop.thresholds.tempMax}°C</span>
                </div>
                <div className="threshold-item">
                  <span className="threshold-label">Humidity:</span>
                  <span className="threshold-value">{crop.thresholds.humidityMin}% - {crop.thresholds.humidityMax}%</span>
                </div>
                <div className="threshold-item">
                  <span className="threshold-label">Soil Moisture:</span>
                  <span className="threshold-value">{crop.thresholds.soilMoistureMin}% - {crop.thresholds.soilMoistureMax}%</span>
                </div>
                <div className="threshold-item">
                  <span className="threshold-label">pH Level:</span>
                  <span className="threshold-value">{crop.thresholds.phMin} pH - {crop.thresholds.phMax} pH</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button className="btn btn-secondary" style={{ flex: 1, padding: '0.5rem' }} onClick={() => openEditModal(crop)}>
                  <Edit2 size={14} />
                  Edit Rules
                </button>
                <button className="btn btn-danger" style={{ padding: '0.5rem' }} onClick={() => handleDelete(crop._id)}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ background: 'var(--bg-dark)' }}>
            <div className="modal-header">
              <h2>{editingCrop ? 'Modify Growth Configuration' : 'New Crop Profile'}</h2>
              <button className="close-btn" onClick={() => setIsModalOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Crop Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="Tomato, Rice, Cabbage"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Variety / Type</label>
                  <input
                    type="text"
                    className="form-input"
                    value={variety}
                    onChange={(e) => setVariety(e.target.value)}
                    placeholder="e.g. Red Robin"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Growth Status</label>
                  <select
                    className="form-input"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    style={{ background: 'var(--bg-dark)' }}
                  >
                    <option value="Growing">Growing</option>
                    <option value="Harvested">Harvested</option>
                    <option value="Planning">Planning</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date Planted</label>
                  <input
                    type="date"
                    className="form-input"
                    value={plantedDate}
                    onChange={(e) => setPlantedDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>
                  Environmental Safe Zones (Alert triggers outside these ranges)
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Min Temperature (°C)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-input"
                      value={tempMin}
                      onChange={(e) => setTempMin(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Temperature (°C)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-input"
                      value={tempMax}
                      onChange={(e) => setTempMax(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Min Humidity (%)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={humidityMin}
                      onChange={(e) => setHumidityMin(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Humidity (%)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={humidityMax}
                      onChange={(e) => setHumidityMax(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Min Soil Moisture (%)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={soilMoistureMin}
                      onChange={(e) => setSoilMoistureMin(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Soil Moisture (%)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={soilMoistureMax}
                      onChange={(e) => setSoilMoistureMax(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Min pH Level</label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-input"
                      value={phMin}
                      onChange={(e) => setPhMin(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max pH Level</label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-input"
                      value={phMax}
                      onChange={(e) => setPhMax(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCrop ? 'Save Changes' : 'Register Crop'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CropManager;
