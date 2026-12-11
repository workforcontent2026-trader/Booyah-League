'use client';

import { useEffect, useState } from 'react';
import { removePushSubscription, savePushSubscription } from '@/lib/push/actions';

type State = 'checking' | 'unsupported' | 'off' | 'on' | 'blocked';

function keyBytes(base64url: string): Uint8Array {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function PushToggle() {
  const [state, setState] = useState<State>('checking');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        if (!cancelled) setState('unsupported');
        return;
      }
      if (Notification.permission === 'denied') {
        if (!cancelled) setState('blocked');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (!cancelled) setState(sub ? 'on' : 'off');
    }
    check().catch(() => {
      if (!cancelled) setState('unsupported');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function enable() {
    const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!key) {
      setNote('Notifications are not configured yet. Please try again later.');
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'blocked' : 'off');
        setNote('Permission was not granted, so notifications stay off.');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) });
      const json = sub.toJSON();
      const result = await savePushSubscription(json.endpoint ?? '', json.keys?.p256dh ?? '', json.keys?.auth ?? '');
      if (!result.ok) {
        await sub.unsubscribe();
        setState('off');
        setNote(result.error ?? 'Could not save this device.');
        return;
      }
      setState('on');
      setNote('Notifications are on for this device.');
    } catch {
      setNote('Could not turn on notifications on this device.');
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setNote('');
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setState('off');
      setNote('Notifications are off for this device.');
    } catch {
      setNote('Could not turn off notifications. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="glass space-y-4 p-6">
      <div>
        <h2 className="font-display text-sm font-bold uppercase tracking-wider">Phone notifications</h2>
        <p className="mt-1 text-sm text-muted">
          Get alerts for room details, results, registration updates, and announcements, even when the site is closed.
        </p>
      </div>
      {state === 'checking' && <p className="text-sm text-muted">Checking this device…</p>}
      {state === 'unsupported' && (
        <p className="text-sm text-muted">
          This browser can&apos;t receive notifications. On iPhone, add BOOYAH LEAGUE to your Home Screen from the Share menu, then open it from there.
        </p>
      )}
      {state === 'blocked' && (
        <p className="text-sm text-status-live">
          Notifications are blocked for this site. Allow them in your browser or phone settings, then reload this page.
        </p>
      )}
      {state === 'off' && (
        <button className="btn-primary" disabled={busy} onClick={enable} type="button">
          {busy ? 'Please wait…' : 'Turn on notifications'}
        </button>
      )}
      {state === 'on' && (
        <button className="btn-secondary" disabled={busy} onClick={disable} type="button">
          {busy ? 'Please wait…' : 'Turn off on this device'}
        </button>
      )}
      {note && <p role="status" className="text-sm text-muted">{note}</p>}
    </section>
  );
}