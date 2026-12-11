import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { X, Smartphone, Share } from 'lucide-react';

export const PwaInstallPrompt: React.FC = () => {
  const location = useLocation();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showAndroidPrompt, setShowAndroidPrompt] = useState<boolean>(false);
  const [showIosPrompt, setShowIosPrompt] = useState<boolean>(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as any).standalone);

    if (isStandalone || localStorage.getItem('pwa_install_dismissed')) {
      setShowAndroidPrompt(false);
      setShowIosPrompt(false);
      return;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);

    if (isIos && isSafari) {
      setShowIosPrompt(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      if (!localStorage.getItem('pwa_install_dismissed')) {
        setShowAndroidPrompt(true);
        setShowIosPrompt(false);
      }
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setShowAndroidPrompt(false);
  };

  const handleDismiss = () => {
    setShowAndroidPrompt(false);
    setShowIosPrompt(false);
    localStorage.setItem('pwa_install_dismissed', 'true');
  };

  if (location.pathname === '/report' || (!showAndroidPrompt && !showIosPrompt)) {
    return null;
  }

  return (
    <div className="fixed bottom-24 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-xs z-[950]">
      <div className="clay-card p-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="clay-icon-blob bg-[#BAE6FD] text-[#0284C7] flex-shrink-0">
            {showIosPrompt ? <Share className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <h4 className="font-extrabold text-xs text-[#173B57] leading-tight">
              {showIosPrompt ? 'Add to Home Screen' : 'Install Grievance App'}
            </h4>
            <p className="text-[11px] font-semibold text-[#4F7592] mt-0.5 leading-snug">
              {showIosPrompt
                ? 'Tap Share in Safari, then "Add to Home Screen"'
                : '1-tap access & offline reporting'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {showAndroidPrompt && (
            <button
              onClick={handleInstallClick}
              className="clay-button px-3 py-2 font-extrabold text-xs"
            >
              Install app
            </button>
          )}
          <button
            onClick={handleDismiss}
            aria-label="Dismiss install prompt"
            className="clay-button-secondary w-8 h-8 rounded-full flex items-center justify-center text-[#4F7592]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
