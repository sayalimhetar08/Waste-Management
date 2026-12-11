import React, { useState } from 'react';
import { Smartphone, Monitor } from 'lucide-react';

interface MobileFrameProps {
  children: React.ReactNode;
}

export const MobileFrame: React.FC<MobileFrameProps> = ({ children }) => {
  const [forceMobileWidth, setForceMobileWidth] = useState(true);

  return (
    <div className="min-h-screen bg-[#EAF6FF] flex flex-col items-center justify-start sm:py-4">
      {/* Viewport switch pill on larger screens for easy testing */}
      <div className="hidden sm:flex items-center gap-2 mb-3 px-3 py-1.5 clay-card rounded-full text-xs font-bold text-[#4F7592]">
        <span>Preview Mode:</span>
        <button
          onClick={() => setForceMobileWidth(true)}
          className={`flex items-center gap-1 px-3 py-1 rounded-full transition-all ${
            forceMobileWidth
              ? 'clay-button text-white'
              : 'hover:text-[#173B57]'
          }`}
          title="390px mobile viewport"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Mobile (390px)</span>
        </button>
        <button
          onClick={() => setForceMobileWidth(false)}
          className={`flex items-center gap-1 px-3 py-1 rounded-full transition-all ${
            !forceMobileWidth
              ? 'clay-button text-white'
              : 'hover:text-[#173B57]'
          }`}
          title="Responsive tablet/desktop width"
        >
          <Monitor className="w-3.5 h-3.5" />
          <span>Responsive</span>
        </button>
      </div>

      {/* Main app viewport container */}
      <div
        className={`w-full bg-[#EAF6FF] min-h-screen sm:min-h-[844px] flex flex-col relative transition-all duration-300 ${
          forceMobileWidth
            ? 'sm:max-w-[390px] sm:rounded-[34px] sm:shadow-[0_24px_50px_rgba(3,105,161,0.22),inset_0_0_0_6px_rgba(255,255,255,0.7)] sm:overflow-hidden'
            : 'sm:max-w-xl sm:rounded-[32px] sm:shadow-clay-card sm:overflow-hidden'
        }`}
      >
        {children}
      </div>
    </div>
  );
};
