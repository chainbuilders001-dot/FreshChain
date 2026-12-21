import { useEffect, useState, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, CropScanRecord } from '../lib/db';

function dataURLtoBlob(dataurl: string): Blob | null {
  try {
    const arr = dataurl.split(',');
    if (arr.length < 2) return null;
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const bstr = atob(arr[arr.length - 1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  } catch (err) {
    console.warn('[Offline Sync Engine] Could not convert data URL to Blob:', err);
    return null;
  }
}

export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedTime, setLastSyncedTime] = useState<string | null>(null);

  // Real-time query for pending unsynced crop scans
  const pendingScans = useLiveQuery(
    () => db.cropScans.where('syncStatus').equals('pending').toArray(),
    []
  ) as CropScanRecord[] | undefined;

  const syncPendingScans = useCallback(async () => {
    if (!navigator.onLine) {
      console.log('[Offline Sync Engine] Currently offline - skipping background auto-sync.');
      return;
    }

    const unSynced = await db.cropScans.where('syncStatus').equals('pending').toArray();
    if (!unSynced || unSynced.length === 0) {
      return;
    }

    setIsSyncing(true);
    console.log(`[Offline Sync Engine] Initiating auto-sync for ${unSynced.length} pending crop scan(s)...`);

    for (const scan of unSynced) {
      try {
        let syncedSuccessfully = false;

        try {
          const formData = new FormData();
          formData.append('cropType', scan.cropType || 'Unknown Crop');
          formData.append('timestamp', scan.timestamp || new Date().toISOString());
          if (scan.notes) {
            formData.append('notes', scan.notes);
          }

          if (scan.imageBlob) {
            if (scan.imageBlob instanceof Blob) {
              formData.append('image', scan.imageBlob, `crop_${scan.id || Date.now()}.jpg`);
            } else if (typeof scan.imageBlob === 'string' && scan.imageBlob.startsWith('data:')) {
              const blob = dataURLtoBlob(scan.imageBlob);
              if (blob) {
                formData.append('image', blob, `crop_${scan.id || Date.now()}.jpg`);
              }
            }
          }

          const response = await fetch('/api/v1/crop-health/scan', {
            method: 'POST',
            body: formData
          });

          if (response.ok) {
            syncedSuccessfully = true;
          } else {
            console.warn(`[Offline Sync Engine] Server returned ${response.status} for scan #${scan.id}, trying JSON fallback...`);
          }
        } catch (formDataErr) {
          console.warn(`[Offline Sync Engine] Multipart sync notice for scan #${scan.id}, attempting JSON fallback:`, formDataErr);
        }

        // Fallback JSON attempt if FormData failed
        if (!syncedSuccessfully) {
          try {
            const jsonResponse = await fetch('/api/v1/crop-health/scan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                cropType: scan.cropType || 'Unknown Crop',
                timestamp: scan.timestamp || new Date().toISOString(),
                notes: scan.notes || ''
              })
            });
            if (jsonResponse.ok) {
              syncedSuccessfully = true;
            }
          } catch (jsonErr) {
            console.error(`[Offline Sync Engine] JSON fallback sync failed for scan #${scan.id}:`, jsonErr);
          }
        }

        if (syncedSuccessfully) {
          if (scan.id !== undefined) {
            await db.cropScans.update(scan.id, { syncStatus: 'synced' });
            console.log(`[Offline Sync Engine] Successfully synced crop scan #${scan.id}`);
          }
        } else {
          if (scan.id !== undefined) {
            await db.cropScans.update(scan.id, { syncStatus: 'failed' });
            console.warn(`[Offline Sync Engine] Marked scan #${scan.id} as failed to prevent retry loop.`);
          }
        }
      } catch (err) {
        console.error(`[Offline Sync Engine] Unexpected error syncing scan #${scan.id}:`, err);
        if (scan.id !== undefined) {
          await db.cropScans.update(scan.id, { syncStatus: 'failed' });
        }
      }
    }

    setIsSyncing(false);
    setLastSyncedTime(new Date().toLocaleTimeString());
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncPendingScans();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check on mount if online and there are pending items
    if (navigator.onLine) {
      syncPendingScans();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncPendingScans]);

  return {
    isOnline,
    isSyncing,
    pendingCount: pendingScans?.length || 0,
    pendingScans: pendingScans || [],
    syncPendingScans,
    lastSyncedTime
  };
}

export default useOfflineSync;
