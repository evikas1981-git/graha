import React, { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mq = window.matchMedia?.("(display-mode: standalone)")?.matches ?? false;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mq || iosStandalone;
}

function isIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIos && isSafari;
}

export const InstallButton: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState<boolean>(() => isRunningStandalone());
  const [showIosTip, setShowIosTip] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setStandalone(isRunningStandalone());
    setIos(isIosSafari());

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setDeferredPrompt(null);
      setStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  if (standalone) return null;
  if (!deferredPrompt && !ios) return null;

  const handleClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    if (ios) {
      setShowIosTip((prev) => !prev);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleClick}
        className="px-2.5 py-1 rounded-lg bg-[#1f1a14] border border-[#30281f] hover:border-[#a83c2b] text-xs text-[#efe6d8] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        title="Install Graha as a standalone app"
      >
        <Download className="w-3.5 h-3.5 text-[#c89b52]" />
        <span className="hidden sm:inline">Install</span>
      </button>

      {showIosTip && (
        <div className="absolute right-0 mt-2 w-64 z-30 rounded-lg bg-[#1f1a14] border border-[#4a3e31] shadow-xl p-2.5 text-[11px] text-[#efe6d8] flex items-start justify-between gap-2">
          <span>Tap Share → Add to Home Screen to install.</span>
          <button
            type="button"
            onClick={() => setShowIosTip(false)}
            aria-label="Close install tip"
            className="text-[#9c9180] hover:text-[#efe6d8] shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
