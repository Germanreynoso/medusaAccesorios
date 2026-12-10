import React from 'react';
import { Pause, Play } from 'lucide-react';
import { setMotionPaused, useMotion } from '../lib/motion';
import './MotionToggle.css';

// Control visible para detener todo lo que se mueve solo (brillos, cintas, carrusel).
const MotionToggle = () => {
  const { paused } = useMotion();

  return (
    <button type="button" className="motion-toggle" onClick={() => setMotionPaused(!paused)}>
      {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
      <span>{paused ? 'Activar animaciones' : 'Pausar animaciones'}</span>
    </button>
  );
};

export default MotionToggle;
