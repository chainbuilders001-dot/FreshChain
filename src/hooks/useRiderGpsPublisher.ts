import { useEffect, useRef } from 'react';
import { db, rtdb } from '../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { ref, set, serverTimestamp } from 'firebase/database';

export function useRiderGpsPublisher(riderId: string | undefined, isOnline: boolean = true) {
  const lastSyncTimeRef = useRef<number>(0);
  const lastPosRef = useRef<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (!isOnline || !riderId || typeof window === 'undefined' || !navigator.geolocation) return;

    let lastLat = 0;
    let lastLng = 0;
    let lastWriteTime = 0;

    const MIN_DISTANCE_CHANGE = 0.0001; // ~10m
    const MIN_TIME_INTERVAL_MS = 5000; // 5 seconds

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, heading, speed } = pos.coords;
        const now = Date.now();

        const latMoved = Math.abs(latitude - lastLat) > MIN_DISTANCE_CHANGE;
        const lngMoved = Math.abs(longitude - lastLng) > MIN_DISTANCE_CHANGE;
        const timePassed = now - lastWriteTime > MIN_TIME_INTERVAL_MS;

        if ((latMoved || lngMoved || !lastPosRef.current) && timePassed) {
          lastLat = latitude;
          lastLng = longitude;
          lastWriteTime = now;
          lastPosRef.current = { lat: latitude, lng: longitude };

          // 1. Primary: Write to Realtime Database (RTDB) node /active_riders/{riderId}
          try {
            const riderLocationRef = ref(rtdb, `active_riders/${riderId}`);
            set(riderLocationRef, {
              lat: latitude,
              lng: longitude,
              heading: heading || 0,
              speed: speed || 0,
              updatedAt: serverTimestamp(),
              status: 'online'
            }).catch((err) => console.debug("RTDB GPS stream handled:", err));
          } catch (e) {
            console.debug("RTDB stream fallback notice:", e);
          }

          // 2. Secondary throttled fallback to Firestore (once every 45s max)
          if (now - lastSyncTimeRef.current > 45000) {
            lastSyncTimeRef.current = now;
            setDoc(doc(db, 'rider_locations', riderId), {
              latitude,
              longitude,
              updatedAt: new Date().toISOString()
            }, { merge: true }).catch((err) => {
              if (err?.code === 'resource-exhausted') {
                console.debug("Firestore quota preserved.");
              }
            });
          }
        }
      },
      (err) => console.debug("GPS Geolocation watch status:", err?.message || err),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [riderId, isOnline]);
}
