import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

export const SplashScreen: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(true);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), prefersReduced ? 400 : 1150);
    return () => clearTimeout(timer);
  }, [prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          onClick={() => setVisible(false)}
          className="fixed inset-0 z-[1200] bg-[#EAF6FF] flex flex-col items-center justify-center p-6 cursor-pointer select-none"
        >
          {/* Top Tricolor Strip */}
          <div className="fixed top-0 left-0 right-0 h-1.5 flex">
            <div className="flex-1 bg-[#FF9933]" />
            <div className="flex-1 bg-[#FFFFFF]" />
            <div className="flex-1 bg-[#138808]" />
          </div>

          <motion.div
            initial={prefersReduced ? false : { scale: 0.5, y: 24, opacity: 0 }}
            animate={{ scale: [0.5, 1.08, 0.96, 1], y: 0, opacity: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="w-28 h-28 rounded-[28px] bg-white flex items-center justify-center shadow-clay-card mb-5 p-2 overflow-hidden"
          >
            <img
              src="/logo.jpg"
              alt="CivicLens AI Civic Reporting Logo"
              className="w-full h-full object-contain rounded-[20px]"
            />
          </motion.div>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.4 }}
            className="text-center space-y-1.5"
          >
            <h1 className="text-xl font-extrabold text-[#173B57]">
              Municipal Citizen Services
            </h1>
            <p className="text-xs font-semibold text-[#4F7592]">
              Clean neighbourhoods, transparent civic care
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
