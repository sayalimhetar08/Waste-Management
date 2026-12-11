import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Camera, ClipboardList, BarChart3, User } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

export const BottomNav: React.FC = () => {
  const prefersReduced = useReducedMotion();
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/complaints', label: 'Complaints', icon: ClipboardList },
    { to: '/report', label: 'Register', icon: Camera },
    { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
    { to: '/login', label: 'Profile', icon: User },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[900] pointer-events-none bg-gradient-to-t from-[#EAF6FF] via-[#EAF6FF]/85 to-transparent pt-2 pb-3 px-3">
      <nav className="max-w-[366px] mx-auto pointer-events-auto clay-card rounded-[28px] px-2 py-1.5">
        <div className="flex items-center justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-label={item.label}
                onClick={
                  item.to === '/report'
                    ? (e) => {
                        e.preventDefault();
                        navigate('/report', { state: { registerReset: Date.now() } });
                      }
                    : undefined
                }
                className="flex flex-col items-center justify-center min-h-[48px] min-w-[56px] px-1 py-1 rounded-2xl focus:outline-none cursor-pointer"
              >
                {({ isActive }) => (
                  <motion.div
                    whileTap={prefersReduced ? undefined : { scale: 0.9 }}
                    className="flex flex-col items-center justify-center"
                  >
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ${
                        isActive
                          ? 'bg-[#38BDF8] text-white shadow-clay-button -translate-y-1.5 scale-110'
                          : 'text-[#4F7592] hover:text-[#173B57]'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.5 : 2} />
                    </div>
                    <span
                      className={`text-[10px] mt-0.5 transition-colors ${
                        isActive ? 'font-extrabold text-[#0369A1]' : 'font-semibold text-[#4F7592]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </motion.div>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
