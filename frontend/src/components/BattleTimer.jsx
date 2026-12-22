import React, { useEffect, useState, useRef } from 'react';
import '../css/BattleTimer.css';

const BattleTimer = ({ totalTime, onTimeUp }) => {
  const [timeElapsed, setTimeElapsed] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeElapsed(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, []);

  useEffect(() => {
    if (timeElapsed > totalTime) {
      clearInterval(timerRef.current);
      // call onTimeUp after render
      onTimeUp?.();
    }
  }, [timeElapsed, totalTime, onTimeUp]);

  const timeRemaining = Math.max(0, totalTime - timeElapsed);
  const progressPercentage = Math.min(100, (timeElapsed / totalTime) * 100);
  const urgent = timeRemaining <= 10;

  return (
    <div className={`bt ${urgent ? 'urgent' : ''}`} role="timer" aria-label={`${timeRemaining} seconds left`}>
      <span className="bt__num">{timeRemaining}s</span>
      <div className="bt__track">
        <div className="bt__fill" style={{ width: `${100 - progressPercentage}%` }} />
      </div>
    </div>
  );
};

export default BattleTimer;
