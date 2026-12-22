import React from 'react';
import '../css/ProgressBarStatistics.css';

function ProgressBarStatistics({ progressPercentage, color = 'lime' }) {
  const pct = Math.max(0, Math.min(100, progressPercentage));
  return (
    <div
      className="psb"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <div className={`psb__fill psb__fill--${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default ProgressBarStatistics;