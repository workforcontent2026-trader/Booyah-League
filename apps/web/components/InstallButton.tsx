'use client';

import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface Window {
    __installPrompt?: BeforeInstallPromptEvent | null;
  }
}

export function InstallButton() {
  const [canInstall, setCanInstall] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const nav = navigator as unknown as { standalone?: boolean };
    const isInstalled = window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
    if (isInstalled) {
      setInstalled(true);
      return;
    }

    // Stop the browser from showing its automatic banner. Keep the event for the button below.
    function onBeforeInstall(event: Event) {
      event.preventDefault();
      window.__installPrompt = event as BeforeInstallPromptEvent;
      setCanInstall(true);
    }
    function onInstalled() {
      window.__installPrompt = null;
      setInstalled(true);
      setCanInstall(false);
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    if (window.__installPrompt) setCanInstall(true);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function install() {
    const prompt = window.__installPrompt;
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice;
    window.__installPrompt = null;
    setCanInstall(false);
  }

  if (installed) {
    return (
      <section className="glass p-6">
        <h2 className="font-display text-sm font-bold uppercase tracking-wider">App installed</h2>
        <p className="mt-1 text-sm text-muted">BOOYAH LEAGUE is on this device. Open it from your home screen.</p>
      </section>
    );
  }

  return (
    <section className="glass space-y-4 p-6">
      <div>
        <h2 className="font-display text-sm font-bold uppercase tracking-wider">Install the app</h2>
        <p className="mt-1 text-sm text-muted">Add BOOYAH LEAGUE to your home screen for quick access.</p>
      </div>
      {canInstall ? (
        <button className="btn-primary" onClick={install} type="button">Install app</button>
      ) : (
        <p className="text-sm text-muted">
          Android Chrome: tap the menu (⋮) and choose <b>Install app</b>. iPhone Safari: tap <b>Share</b> and choose <b>Add to Home Screen</b>.
        </p>
      )}
    </section>
  );
}