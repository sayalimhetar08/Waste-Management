import React, { useRef } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion';

interface ClayCardProps {
  children: React.ReactNode;
  className?: string;
  index?: number;
  interactive?: boolean;
  tilt?: boolean;
  bouncyPress?: boolean;
  onClick?: () => void;
}

/**
 * Reusable 3D claymorphism card with staggered pop-in, hover lift (-4px),
 * and subtle desktop cursor tilt (max 8deg), respecting prefers-reduced-motion.
 */
export const ClayCard: React.FC<ClayCardProps> = ({
  children,
  className = '',
  index = 0,
  interactive = false,
  tilt = false,
  bouncyPress = false,
  onClick,
}) => {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { stiffness: 260, damping: 22 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [8, -8]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-8, 8]), springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !tilt) return;
    if (typeof window !== 'undefined' && !window.matchMedia('(pointer: fine)').matches) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const delay = Math.min(index * 0.06, 0.36);

  return (
    <motion.div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial={prefersReduced ? false : { opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.36,
        delay,
        type: 'spring',
        stiffness: 280,
        damping: 22,
      }}
      whileHover={
        !prefersReduced && interactive
          ? {
              y: -4,
              boxShadow:
                'inset -5px -5px 10px rgba(14,165,233,0.14), inset 5px 5px 10px #FFFFFF, 0 16px 28px rgba(14,165,233,0.26)',
            }
          : undefined
      }
      whileTap={
        !prefersReduced && (interactive || bouncyPress)
          ? bouncyPress
            ? { scale: [0.95, 1.02, 1], transition: { duration: 0.28 } }
            : { scale: 0.98 }
          : undefined
      }
      style={
        !prefersReduced && tilt
          ? { rotateX, rotateY, transformPerspective: 800 }
          : undefined
      }
      className={`clay-card ${interactive ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </motion.div>
  );
};
