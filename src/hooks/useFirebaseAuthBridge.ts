import { useEffect, useRef } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { signInWithCustomToken, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { syncUserToFirestore } from '../services/adminSyncService';

export function useFirebaseAuthBridge() {
  const { isSignedIn, getToken, userId } = useAuth();
  const { user } = useUser();
  const syncedForUserId = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function syncFirebaseSession() {
      if (!isSignedIn || !userId) {
        if (auth.currentUser) {
          try {
            await signOut(auth);
          } catch (e) {}
        }
        syncedForUserId.current = null;
        return;
      }

      // Sync user metadata to root `users` collection upon registration / auth state change
      if (user) {
        const fullName = user.fullName || (user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : '') || 'Anonymous User';
        const email = user.primaryEmailAddress?.emailAddress || user.emailAddresses?.[0]?.emailAddress || '';
        const phoneNumber = user.primaryPhoneNumber?.phoneNumber || user.phoneNumbers?.[0]?.phoneNumber || '';
        const role = (user.publicMetadata?.role as string) || 'consumer';

        syncUserToFirestore(user.id, {
          fullName,
          email,
          role,
          phoneNumber,
          status: 'active',
          createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
        });
      }

      // Already signed into Firebase as this same user — nothing to do for auth bridge.
      if (syncedForUserId.current === userId && auth.currentUser?.uid === userId) {
        return;
      }

      try {
        if (window.self !== window.top) {
          console.log('Iframe sandbox environment detected. Preemptively setting resilient fallback mode.');
          (window as any).__firebase_resilient_fallback = true;
          window.dispatchEvent(new CustomEvent('firebase-auth-fallback'));
        }

        const clerkToken = await getToken();
        if (!clerkToken) return;

        const res = await fetch('/api/auth/firebase-token', {
          method: 'POST',
          headers: { Authorization: `Bearer ${clerkToken}` },
        });

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          console.warn('Firebase token mint failed:', body.error || res.statusText);
          return;
        }

        const { token } = await res.json();
        if (cancelled) return;

        if (token && token.startsWith('mock-')) {
          console.warn('Simulated custom token received. Skipping native Firebase sign-in to prevent mock mismatch: ', token);
          syncedForUserId.current = userId;
          return;
        }

        await signInWithCustomToken(auth, token);
        syncedForUserId.current = userId;
      } catch (err: any) {
        console.warn('Firebase auth bridge network warning (common in sandbox/iframe/offline environments). Falling back to resilient mode: ', err?.message || err);
        (window as any).__firebase_resilient_fallback = true;
        window.dispatchEvent(new CustomEvent('firebase-auth-fallback'));
        syncedForUserId.current = userId;
      }
    }

    syncFirebaseSession();
    return () => {
      cancelled = true;
    };
  }, [isSignedIn, userId, getToken]);
}
