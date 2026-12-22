import Dexie, { type Table } from 'dexie';

export interface CropScanRecord {
  id?: number;
  cropType: string;
  imageBlob?: Blob | string;
  notes?: string;
  timestamp: string;
  syncStatus: 'pending' | 'synced' | 'failed';
}

export interface WeatherLogRecord {
  id?: number;
  location: string;
  data: Record<string, any>;
  timestamp: string;
}

export class FreshChainDatabase extends Dexie {
  cropScans!: Table<CropScanRecord, number>;
  weatherLogs!: Table<WeatherLogRecord, number>;

  constructor() {
    super('FreshChainOfflineDB');
    this.version(1).stores({
      cropScans: '++id, cropType, imageBlob, timestamp, syncStatus',
      weatherLogs: '++id, location, data, timestamp'
    });
  }
}

export const db = new FreshChainDatabase();

export async function saveCropScanOffline({
  cropType,
  imageBlob,
  notes
}: {
  cropType: string;
  imageBlob?: Blob | string;
  notes?: string;
}) {
  return await db.cropScans.add({
    cropType,
    imageBlob,
    notes,
    timestamp: new Date().toISOString(),
    syncStatus: 'pending'
  });
}
