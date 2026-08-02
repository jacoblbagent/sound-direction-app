import React from 'react';

interface DirectionIndicatorProps {
  angle: number;
  energy: number;
  isStereo: boolean;
}

const DirectionIndicator: React.FC<DirectionIndicatorProps> = ({ angle, energy, isStereo }) => {
  const size = 220;
  const center = size / 2;
  const radius = 80;

  // Convert angle to radians (0° = top/front, clockwise)
  const radians = ((angle - 90) * Math.PI) / 180;

  // Tip of the indicator needle
  const needleX = center + Math.cos(radians) * radius * (0.3 + energy * 0.7);
  const needleY = center + Math.sin(radians) * radius * (0.3 + energy * 0.7);

  // Base of the needle (opposite direction, shorter)
  const baseX = center - Math.cos(radians) * radius * 0.2;
  const baseY = center - Math.sin(radians) * radius * 0.2;

  // Label position
  const labelR = radius + 30;
  const labels = [
    { text: 'Front', angle: 0 },
    { text: 'Right', angle: 90 },
    { text: 'Back', angle: 180 },
    { text: 'Left', angle: 270 },
  ];

  const directionLabel = () => {
    const a = ((angle % 360) + 360) % 360;
    if (a < 30 || a >= 330) return 'Front';
    if (a < 60) return 'Front-Right';
    if (a < 120) return 'Right';
    if (a < 150) return 'Back-Right';
    if (a < 210) return 'Back';
    if (a < 240) return 'Back-Left';
    if (a < 300) return 'Left';
    return 'Front-Left';
  };

  // Energy rings
  const rings = [0.2, 0.4, 0.6, 0.8, 1.0];

  return (
    <div className="direction-indicator">
      <h2 className="indicator-title">Sound Direction</h2>

      <div className="direction-visual">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Background circle */}
          <circle
            cx={center}
            cy={center}
            r={radius + 5}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={1}
          />

          {/* Energy rings */}
          {rings.map((r, i) => (
            <circle
              key={i}
              cx={center}
              cy={center}
              r={radius * r}
              fill="none"
              stroke={`rgba(255,255,255,${0.04 + r * 0.03})`}
              strokeWidth={0.5}
              strokeDasharray={r < 1 ? '3 4' : 'none'}
            />
          ))}

          {/* Crosshairs */}
          <line
            x1={center - radius}
            y1={center}
            x2={center + radius}
            y2={center}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={0.5}
          />
          <line
            x1={center}
            y1={center - radius}
            x2={center}
            y2={center + radius}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={0.5}
          />

          {/* Direction labels */}
          {labels.map(({ text, angle: labelAngle }) => {
            const rad = ((labelAngle - 90) * Math.PI) / 180;
            const x = center + Math.cos(rad) * labelR;
            const y = center + Math.sin(rad) * labelR;
            return (
              <text
                key={text}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="rgba(255,255,255,0.3)"
                fontSize={10}
                fontFamily="'Inter', sans-serif"
              >
                {text}
              </text>
            );
          })}

          {/* Outer glow ring */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={`rgba(79, 172, 254, ${Math.max(0.05, energy * 0.3)})`}
            strokeWidth={1.5}
            opacity={0.5 + energy * 0.5}
          />

          {/* Direction needle */}
          {energy > 0.02 && (
            <>
              {/* Needle shadow */}
              <line
                x1={baseX}
                y1={baseY}
                x2={
                  center +
                  Math.cos(radians) * radius * 0.95
                }
                y2={
                  center +
                  Math.sin(radians) * radius * 0.95
                }
                stroke="rgba(79, 172, 254, 0.15)"
                strokeWidth={4}
                strokeLinecap="round"
              />
              {/* Needle */}
              <line
                x1={baseX}
                y1={baseY}
                x2={needleX}
                y2={needleY}
                stroke={`rgba(79, 172, 254, ${0.4 + energy * 0.6})`}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              {/* Needle dot */}
              <circle
                cx={needleX}
                cy={needleY}
                r={4 + energy * 3}
                fill={`rgba(79, 172, 254, ${0.5 + energy * 0.5})`}
                opacity={0.8}
              />
              {/* Center dot */}
              <circle cx={center} cy={center} r={3} fill="rgba(255,255,255,0.4)" />
            </>
          )}

          {/* Inactive state */}
          {energy <= 0.02 && (
            <circle cx={center} cy={center} r={4} fill="rgba(255,255,255,0.15)" />
          )}
        </svg>

        {/* Live direction label */}
        <div className="direction-label" style={{ opacity: energy > 0.02 ? 1 : 0.3 }}>
          {directionLabel()}
          <span className="direction-angle">{Math.round(angle)}°</span>
        </div>
      </div>

      {/* Energy bar */}
      <div className="energy-bar-container">
        <div className="energy-bar-label">Energy</div>
        <div className="energy-bar-track">
          <div
            className="energy-bar-fill"
            style={{ width: `${energy * 100}%` }}
          />
        </div>
      </div>

      <div className="direction-meta">
        <span className={`badge ${isStereo ? 'badge-stereo' : 'badge-mono'}`}>
          {isStereo ? 'Stereo' : 'Mono'}
        </span>
        {!isStereo && (
          <span className="hint">Mono mic — direction estimated from frequency</span>
        )}
      </div>
    </div>
  );
};

export default DirectionIndicator;