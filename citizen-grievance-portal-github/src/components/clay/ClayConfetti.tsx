import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const CONFETTI_PIECES = [
  { x: -110, y: -40, color: '#FDE68A', size: 12, delay: 0.05 },
  { x: -75, y: -70, color: '#86EFAC', size: 10, delay: 0.1 },
  { x: -35, y: -85, color: '#38BDF8', size: 13, delay: 0.12 },
  { x: 35, y: -85, color: '#C7D2FE', size: 11, delay: 0.08 },
  { x: 75, y: -65, color: '#FECACA', size: 12, delay: 0.14 },
  { x: 110, y: -35, color: '#DDD6FE', size: 10, delay: 0.06 },
  { x: -90, y: 20, color: '#BAE6FD', size: 9, delay: 0.16 },
  { x: 92, y: 18, color: '#FCD34D', size: 11, delay: 0.18 },
];

export const ClayConfetti: React.FC = () => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return null;

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      {CONFETTI_PIECES.map((piece, idx) => (
        <motion.span
          key={idx}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.3, rotate: 0 }}
          animate={{
            opacity: [0, 1, 1, 0],
            x: piece.x,
            y: [0, piece.y, piece.y + 45],
            scale: [0.4, 1.1, 0.9],
            rotate: idx % 2 === 0 ? 140 : -140,
          }}
          transition={{
            duration: 1.8,
            delay: piece.delay,
            ease: 'easeOut',
          }}
          className="absolute rounded-full"
          style={{
            width: piece.size,
            height: piece.size,
            backgroundColor: piece.color,
            boxShadow:
              'inset -2px -2px 4px rgba(0,0,0,0.12), inset 2px 2px 4px rgba(255,255,255,0.75)',
          }}
        />
      ))}
    </div>
  );
};
