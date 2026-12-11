import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface ClayEmptyStateProps {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}

/**
 * Cute 3D clay illustration (happy clean dustbin with sparkles) for empty states.
 */
export const ClayEmptyState: React.FC<ClayEmptyStateProps> = ({
  title,
  subtitle,
  action,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <div className="clay-card p-6 text-center space-y-3">
      <motion.div
        animate={prefersReduced ? undefined : { y: [0, -5, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="w-24 h-24 mx-auto flex items-center justify-center"
      >
        <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-md" aria-hidden="true">
          <defs>
            <radialGradient id="binBaseGrad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="65%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </radialGradient>
            <radialGradient id="binLidGrad" cx="35%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="60%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0369A1" />
            </radialGradient>
          </defs>

          {/* Soft Ground Shadow */}
          <ellipse cx="60" cy="106" rx="34" ry="7" fill="rgba(14,165,233,0.18)" />

          {/* Sparkles */}
          <circle cx="22" cy="40" r="4" fill="#FDE68A" />
          <circle cx="98" cy="34" r="5" fill="#86EFAC" />
          <circle cx="96" cy="78" r="3.5" fill="#C7D2FE" />

          {/* Puffy Dustbin Body */}
          <rect
            x="32"
            y="42"
            width="56"
            height="58"
            rx="18"
            fill="url(#binBaseGrad)"
          />
          {/* Inner glossy clay highlight */}
          <rect
            x="38"
            y="48"
            width="10"
            height="42"
            rx="5"
            fill="rgba(255,255,255,0.45)"
          />

          {/* Puffy Dustbin Lid */}
          <rect
            x="26"
            y="30"
            width="68"
            height="16"
            rx="8"
            fill="url(#binLidGrad)"
          />
          {/* Lid Handle */}
          <rect
            x="48"
            y="22"
            width="24"
            height="10"
            rx="5"
            fill="#0369A1"
          />

          {/* Happy Cute Face */}
          <circle cx="49" cy="68" r="3.8" fill="#173B57" />
          <circle cx="71" cy="68" r="3.8" fill="#173B57" />
          <circle cx="48" cy="66.8" r="1.2" fill="#FFFFFF" />
          <circle cx="70" cy="66.8" r="1.2" fill="#FFFFFF" />
          {/* Rosy Clay Cheeks */}
          <ellipse cx="42" cy="74" rx="4.5" ry="2.5" fill="#FECACA" opacity="0.85" />
          <ellipse cx="78" cy="74" rx="4.5" ry="2.5" fill="#FECACA" opacity="0.85" />
          {/* Smile */}
          <path
            d="M53 75 Q60 82 67 75"
            fill="none"
            stroke="#173B57"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </motion.div>

      <div className="space-y-1">
        <h3 className="font-extrabold text-sm text-[#173B57]">{title}</h3>
        <p className="text-xs text-[#4F7592] max-w-xs mx-auto leading-relaxed">
          {subtitle}
        </p>
      </div>

      {action && <div className="pt-1">{action}</div>}
    </div>
  );
};
