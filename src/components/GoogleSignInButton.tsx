'use client';

import { useEffect, useRef, useState } from 'react';
import * as auth from '@/lib/auth';
import type { Guest } from '@/lib/auth';

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
const SRC = 'https://accounts.google.com/gsi/client';

let scriptLoad: Promise<void> | null = null;
/** Loads Google Identity Services once per page (async), shared by every button. */
function loadGsi(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptLoad) {
    scriptLoad = new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SRC;
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => {
        scriptLoad = null;
        s.remove();
        reject(new Error('Google sign-in could not load.'));
      };
      document.head.appendChild(s);
    });
  }
  return scriptLoad;
}

// GSI is initialised once; the callback forwards to whichever button is mounted.
let initialized = false;
let handler: ((credential: string) => void) | null = null;

let warned = false;

/**
 * "Continue with Google" (Google Identity Services, popup mode). Sends the ID
 * token to POST /api/auth/google via lib/auth, which stores the session exactly
 * like the email login. Renders nothing when NEXT_PUBLIC_GOOGLE_CLIENT_ID is unset.
 */
export function GoogleSignInButton({ onSignedIn, onBusyChange, className = '' }: {
  onSignedIn: (g: Guest) => void;
  onBusyChange?: (busy: boolean) => void;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [failed, setFailed] = useState(false);
  // Latest props for the GSI callback without re-rendering the button.
  const props = useRef({ onSignedIn, onBusyChange });
  props.current = { onSignedIn, onBusyChange };

  useEffect(() => {
    if (!CLIENT_ID) {
      if (!warned) console.warn('NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set: hiding the Google sign-in button.');
      warned = true;
      return;
    }
    let alive = true;

    const mine = async (credential: string) => {
      setBusy(true);
      setError('');
      props.current.onBusyChange?.(true);
      try {
        const g = await auth.googleSignIn(credential);
        if (alive) props.current.onSignedIn(g);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : 'Google sign-in failed. Please try again.');
      } finally {
        if (alive) setBusy(false);
        props.current.onBusyChange?.(false);
      }
    };
    handler = mine;

    loadGsi()
      .then(() => {
        const el = box.current;
        const id = window.google?.accounts.id;
        if (!alive || !el || !id) return;
        if (!initialized) {
          id.initialize({ client_id: CLIENT_ID, callback: (r) => handler?.(r.credential), ux_mode: 'popup' });
          initialized = true;
        }
        // GSI accepts 200–400px; fit the container.
        const width = Math.round(Math.min(400, Math.max(200, el.parentElement?.clientWidth || el.clientWidth || 320)));
        id.renderButton(el, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', width });
      })
      .catch(() => alive && setFailed(true));

    return () => {
      alive = false;
      if (handler === mine) handler = null;
    };
  }, []);

  if (!CLIENT_ID) return null;

  return (
    <div className={className}>
      <div className="relative">
        <div ref={box} aria-hidden={busy || undefined} className={`flex min-h-11 justify-center ${busy ? 'pointer-events-none opacity-40' : ''}`} />
        {busy && (
          <p role="status" className="absolute inset-0 grid place-items-center text-sm font-semibold text-navy">
            Signing in with Google…
          </p>
        )}
      </div>
      {(error || failed) && (
        <p role="alert" className="mt-3 border-l-4 border-coral-ink bg-coral-soft px-4 py-3 text-sm font-semibold text-coral-deep">
          {error || 'Google sign-in could not load. Check your connection or use your email below.'}
        </p>
      )}
    </div>
  );
}
