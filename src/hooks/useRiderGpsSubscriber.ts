import { useState, useEffect } from 'react';
import { db, rtdb } from '../lib/firebase';
import { doc, onSnapshot as onFirestoreSnapshot } from 'firebase/firestore';
import { ref, onValue, off } from 'firebase/database';

export interface RiderLocationState {
  lat: number;
  lng: number;
  heading?: number;
  speed?: number;
  updatedAt?: string | number;
}

export function useRiderGpsSubscriber(riderId: string | undefined): RiderLocationState | null {
  const [location, setLocation] = useState<RiderLocationState | null>(null);

  useEffect(() => {
    if (!riderId) return;

    // 1. Listen to Realtime Database
    let unsubRtdb: (() => void) | null = null;
    try {
      const riderLocationRef = ref(rtdb, `active_riders/${riderId}`);
      onValue(riderLocationRef, (snapshot) => {
        const data = snapshot.val();
        if (data && data.lat && data.lng) {
          setLocation({
            lat: data.lat,
            lng: data.lng,
            heading: data.heading,
            speed: data.speed,
            updatedAt: data.updatedAt
          });
        }
      });
      unsubRtdb = () => off(riderLocationRef);
    } catch (e) {
      console.debug("RTDB subscriber fallback notice:", e);
    }

    // 2. Fallback listener to Firestore
    const unsubFirestore = onFirestoreSnapshot(doc(db, 'rider_locations', riderId), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.latitude && data.longitude) {
          setLocation((current) => {
            if (current) return current; // Prefer RTDB if available
            return {
              lat: data.latitude,
              lng: data.longitude,
              updatedAt: data.updatedAt
            };
          });
        }
      }
    }, (err) => {
      console.debug("Firestore rider location fallback subscriber:", err?.message || err);
    });

    return () => {
      if (unsubRtdb) unsubRtdb();
      unsubFirestore();
    };
  }, [riderId]);

  return location;
}
