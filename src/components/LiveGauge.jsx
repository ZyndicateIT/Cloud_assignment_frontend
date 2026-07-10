import React from 'react';

const LiveGauge = ({ value, min, max, unit, label }) => {
  const numValue = Number(value);
  const numMin = Number(min);
  const numMax = Number(max);

  // Check state
  const isLow = numValue < numMin;
  const isHigh = numValue > numMax;
  const isCritical = isLow || isHigh;

  // Determine colors
  let strokeColor = 'var(--success)'; // Neon Green (#00ff00)
  let statusText = 'Optimal';

  if (isCritical) {
    strokeColor = 'var(--danger)'; // Red
    statusText = isLow ? 'Critically Low' : 'Critically High';
  } else if (numValue <= numMin + (numMax - numMin) * 0.15 || numValue >= numMax - (numMax - numMin) * 0.15) {
    strokeColor = 'var(--accent)'; // Yellow/Orange warning buffer
    statusText = 'Warning Zone';
  }

  // Calculate SVG gauge offset (standard 120 size circle)
  const radius = 45;
  const strokeWidth = 6;
  const circumference = 2 * Math.PI * radius;
  
  // Calculate relative fill percentage (0 to 100) based on parameter limits
  let percentage = 0;
  if (label === 'Temperature') {
    percentage = Math.min(100, Math.max(0, (numValue / 50) * 100)); // 0 to 50 scale
  } else if (label === 'pH Level' || label === 'pH') {
    percentage = Math.min(100, Math.max(0, (numValue / 14) * 100)); // 0 to 14 scale
  } else {
    // Humidity & Moisture (0 to 100)
    percentage = Math.min(100, Math.max(0, numValue));
  }

  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="gauge-wrapper">
      <svg className="gauge-svg" width="120" height="120" viewBox="0 0 120 120">
        {/* Background track circle */}
        <circle
          className="gauge-bg"
          cx="60"
          cy="60"
          r={radius}
          strokeWidth={strokeWidth}
        />
        {/* Active progress ring */}
        <circle
          className="gauge-fill"
          cx="60"
          cy="60"
          r={radius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <div className="gauge-center-text">
        <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          {numValue.toFixed(1)}
        </span>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
          {unit}
        </span>
        <span style={{ 
          fontSize: '0.65rem', 
          fontWeight: 700, 
          color: strokeColor,
          marginTop: '4px',
          letterSpacing: '0.05em',
          textTransform: 'uppercase'
        }}>
          {statusText}
        </span>
      </div>
    </div>
  );
};

export default LiveGauge;
