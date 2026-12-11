'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const SAFETY_TIMEOUT_MS = 20000;

export function GlobalPending() {
  const [busy, setBusy] = useState(false);
  const disabledButtons = useRef<HTMLButtonElement[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();

  function restoreButtons() {
    for (const b of disabledButtons.current) {
      b.disabled = false;
      if (b.dataset.label) b.textContent = b.dataset.label;
    }
    disabledButtons.current = [];
    if (timer.current) clearTimeout(timer.current);
    setBusy(false);
  }

  // A navigation finished, so the new page is in place.
  useEffect(() => {
    disabledButtons.current = [];
    setBusy(false);
  }, [pathname]);

  useEffect(() => {
    function start() {
      setBusy(true);
      if (timer.current) clearTimeout(timer.current);
      // If nothing comes back, re-enable the buttons so the user is never stuck.
      timer.current = setTimeout(restoreButtons, SAFETY_TIMEOUT_MS);
    }

    function onSubmit(event: Event) {
      const form = event.target as HTMLFormElement | null;
      if (!form || form.tagName !== 'FORM') return;
      start();
      form.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
        if (button.type !== 'submit' || button.disabled) return;
        button.dataset.label = button.textContent ?? '';
        button.textContent = 'Please wait…';
        button.disabled = true;
        disabledButtons.current.push(button);
      });
    }

    function onClick(event: MouseEvent) {
      const target = event.target as HTMLElement | null;
      const link = target?.closest('a');
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.href === window.location.href) return;
      start();
    }

    function onPageShow() {
      restoreButtons();
    }

    document.addEventListener('submit', onSubmit, true);
    document.addEventListener('click', onClick, true);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('submit', onSubmit, true);
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('pageshow', onPageShow);
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      aria-hidden={!busy}
      role="status"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[60] h-1 overflow-hidden transition-opacity duration-200 ${
        busy ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="h-full w-1/3 animate-[pending_1s_ease-in-out_infinite] bg-brand-orange shadow-glow" />
    </div>
  );
}