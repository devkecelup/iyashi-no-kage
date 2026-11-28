import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

// Cloudflare Turnstile — widget anti-bot.
// Site key dibaca dari env `VITE_TURNSTILE_SITE_KEY` (aman, memang publik).
// Kalau site key kosong → widget tidak dirender (mode dev / belum dikonfigurasi).
//
// Pakai:
//   <Turnstile siteKey={siteKey} onVerify={setToken} resetSignal={resetSignal} />
//   ref.reset() untuk memaksa widget minta token baru (mis. setelah gagal kirim).

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise = null;

function loadScript() {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${SCRIPT_SRC}"]`);
      if (existing) {
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', reject);
        return;
      }
      const el = document.createElement('script');
      el.src = SCRIPT_SRC;
      el.async = true;
      el.defer = true;
      el.onload = () => resolve();
      el.onerror = reject;
      document.head.appendChild(el);
    });
  }
  return scriptPromise;
}

const Turnstile = forwardRef(function Turnstile(
  { siteKey, onVerify, resetSignal = 0, theme = 'light', className = '' },
  ref,
) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const onVerifyRef = useRef(onVerify);
  onVerifyRef.current = onVerify;

  useImperativeHandle(ref, () => ({
    reset() {
      if (widgetIdRef.current != null && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
        onVerifyRef.current?.('');
      }
    },
  }));

  useEffect(() => {
    if (!siteKey) return undefined;
    let cancelled = false;

    loadScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        if (widgetIdRef.current != null) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = null;
        }
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme,
          callback: (token) => onVerifyRef.current?.(token),
          'expired-callback': () => onVerifyRef.current?.(''),
          'error-callback': () => onVerifyRef.current?.(''),
        });
      })
      .catch(() => {
        /* script gagal dimuat — biarkan kosong, submit tetap bisa dicoba */
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current != null && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, theme]);

  // Reset widget saat induk meminta (mis. setelah submit gagal).
  useEffect(() => {
    if (resetSignal > 0 && widgetIdRef.current != null && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
      onVerifyRef.current?.('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  if (!siteKey) return null;
  return <div ref={containerRef} className={`turnstile-widget ${className}`.trim()} />;
});

export default Turnstile;