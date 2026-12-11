import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LogIn, User } from 'lucide-react';
import { authService, UserProfile } from '../services/authService';

export const Header: React.FC = () => {
  const [user, setUser] = useState<UserProfile>(authService.getUser());

  useEffect(() => {
    return authService.subscribe(setUser);
  }, []);

  return (
    <header className="sticky top-0 z-[900] w-full bg-[#EAF6FF]/90 backdrop-blur-md pb-1.5">
      {/* Indian Tricolor Top Strip */}
      <div className="w-full h-1.5 flex flex-row">
        <div className="flex-1 bg-[#FF9933]" title="Saffron" />
        <div className="flex-1 bg-[#FFFFFF]" title="White" />
        <div className="flex-1 bg-[#138808]" title="Green" />
      </div>

      {/* Clay Header Pill */}
      <div className="px-3 pt-2.5">
        <div className="clay-card px-3.5 py-2.5 flex items-center justify-between max-w-lg mx-auto gap-2 rounded-[22px]">
          <Link
            to="/"
            className="flex items-center gap-2.5 group focus:outline-none rounded-xl min-w-0"
          >
            {/* Clay Logo Mark */}
            <div className="w-10 h-10 rounded-[14px] bg-white p-0.5 flex items-center justify-center shadow-clay-blob flex-shrink-0 overflow-hidden group-hover:scale-105 transition-transform">
              <img
                src="/logo-mark.png"
                alt="CivicLens Logo"
                className="w-full h-full object-contain rounded-[11px]"
              />
            </div>

            <div className="flex flex-col text-left min-w-0">
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#4F7592] leading-none truncate">
                Civic Redressal Portal
              </span>
              <span className="text-sm sm:text-[15px] font-extrabold text-[#173B57] leading-tight truncate mt-0.5">
                Municipal Citizen Services
              </span>
            </div>
          </Link>

          {/* Clay Login / Profile Pill */}
          <Link
            to="/login"
            className="clay-badge flex items-center gap-1.5 bg-[#EAF6FF] hover:bg-[#BAE6FD]/60 px-3 py-2 rounded-full text-xs font-extrabold text-[#0369A1] flex-shrink-0 transition-transform active:scale-95"
          >
            {user.isSignedIn ? (
              <>
                <User className="w-3.5 h-3.5 text-[#0369A1]" />
                <span className="max-w-[72px] truncate">{user.name.split(' ')[0]}</span>
              </>
            ) : (
              <>
                <LogIn className="w-3.5 h-3.5 text-[#0369A1]" />
                <span>Login</span>
              </>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
};
