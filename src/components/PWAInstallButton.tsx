import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="w-full flex items-center justify-center gap-2 hub-primary-btn px-4 py-2.5 text-sm whitespace-nowrap"
      >
        <Download className="h-4 w-4" />
        Install HUB app
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full flex items-center justify-center gap-2 rounded-xl glass-control px-4 py-2.5 text-sm font-medium text-slate-100 whitespace-nowrap"
        >
          <Download className="h-4 w-4 text-sky-300" />
          Install on iPhone or iPad
        </button>
        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install hub guide"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#03050d]/70 backdrop-blur-md p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="glass-panel-strong w-full max-w-sm rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">Install hub.</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="h-9 w-9 rounded-full flex items-center justify-center text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                1. Tap the <strong className="text-white">Share</strong> icon in Safari.
                <br />
                2. Choose <strong className="text-white">Add to Home Screen</strong> to install HUB as a standalone app.
              </p>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
