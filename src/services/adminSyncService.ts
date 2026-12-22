import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  collection, 
  doc, 
  getDoc,
  setDoc, 
  updateDoc, 
  addDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  limit, 
  serverTimestamp 
} from 'firebase/firestore';

/**
 * FreshChain Real-Time Admin Synchronization Service
 * Enables bidirectional real-time communication between FreshChain apps
 * and the FreshChain Admin Platform.
 */

export interface AdminUserRecord {
  uid: string;
  email: string;
  role: 'FARMER' | 'CONSUMER' | 'RIDER' | 'AGENT' | 'ADMIN';
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'FLAGGED' | 'PENDING_VERIFICATION';
  verificationStatus?: 'VERIFIED' | 'PENDING' | 'REJECTED';
  adminWarnings?: string[];
  lastActive: string;
}

export interface AdminProductRecord {
  id: string;
  farmerId: string;
  name: string;
  category: string;
  price: number;
  qty: number;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  status?: string;
  rejectionReason?: string;
  region: string;
  createdAt: string;
}

export interface AdminOrderRecord {
  id: string;
  consumerId: string;
  farmerId: string;
  riderId?: string;
  status: 'PENDING' | 'CONFIRMED' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED' | 'DISPUTED';
  totalPrice: number;
  items: Array<{ name: string; price: number; qty: number }>;
  dispute?: {
    reason: string;
    evidencePhotoUrl?: string;
    status: 'OPEN' | 'RESOLVED' | 'REJECTED';
    resolution?: string;
    createdAt: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AdminNotificationRecord {
  id: string;
  userId?: string;
  roleTarget?: 'FARMER' | 'CONSUMER' | 'RIDER' | 'ALL';
  title: string;
  message: string;
  type: 'market' | 'delivery' | 'escrow' | 'warning' | 'broadcast' | 'price_drop';
  priceDropData?: {
    productName: string;
    originalPrice: number;
    discountPrice: number;
    discountPct: string;
  };
  read: boolean;
  timestamp: string;
}

export interface AdminWithdrawalRequest {
  id: string;
  farmerId: string;
  farmerName: string;
  amount: number;
  bankName: string;
  accountNumber: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface UserRegistrationSyncData {
  uid?: string;
  userId?: string;
  fullName?: string;
  email?: string;
  role?: 'farmer' | 'consumer' | 'rider' | 'admin' | string;
  phoneNumber?: string;
  phone?: string;
  status?: string;
  createdAt?: string;
  [key: string]: any;
}

/**
 * Synchronizes user registration, profile creation, and auth state to the root `users` Firestore collection.
 * Uses user's ID as the document key: `doc(db, 'users', userId)`
 * Saves essential admin management fields (`fullName`, `email`, `role`, `phoneNumber`, `status`, `createdAt`)
 * with `{ merge: true }` so existing fields are preserved.
 */
export async function syncUserToFirestore(uid: string, data: UserRegistrationSyncData = {}) {
  if (!uid) return;
  try {
    const userRef = doc(db, 'users', uid);
    
    // Check existing record to avoid overwriting existing role/details with default empty values
    const docSnap = await getDoc(userRef);
    const existingData = docSnap.exists() ? docSnap.data() : {};

    const payload: Record<string, any> = {
      fullName: data.fullName || existingData.fullName || '',
      email: data.email || existingData.email || '',
      role: data.role || existingData.role || 'consumer',
      phoneNumber: data.phoneNumber || data.phone || existingData.phoneNumber || existingData.phone || '',
      status: existingData.status || data.status || 'active',
      createdAt: existingData.createdAt || data.createdAt || new Date().toISOString(),
    };

    // Pass along additional metadata fields if provided
    Object.keys(data).forEach((key) => {
      if (data[key] !== undefined && !['uid', 'userId', 'phone'].includes(key)) {
        payload[key] = data[key];
      }
    });

    await setDoc(userRef, payload, { merge: true });
  } catch (error) {
    console.warn('[UserSync] Error syncing user to root "users" collection:', error);
  }
}

class AdminSyncService {
  /**
   * Listen to real-time status updates for a specific user account from Admin
   */
  subscribeToUserAdminStatus(userId: string, callback: (user: Partial<AdminUserRecord> | null) => void) {
    if (!userId) return () => {};
    const userRef = doc(db, 'users', userId);
    return onSnapshot(
      userRef,
      (snapshot) => {
        if (snapshot.exists()) {
          callback(snapshot.data() as AdminUserRecord);
        } else {
          callback(null);
        }
      },
      (error) => {
        console.warn('[AdminSync] User snapshot listener fallback:', error.message);
      }
    );
  }

  /**
   * Listen to real-time product approval/rejection updates from Admin
   */
  subscribeToFarmerProductsAdminStatus(farmerId: string, callback: (products: AdminProductRecord[]) => void) {
    if (!farmerId) return () => {};
    try {
      const q = query(collection(db, 'listings'), where('farmerId', '==', farmerId));
      return onSnapshot(
        q,
        (snapshot) => {
          const products = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as AdminProductRecord[];
          callback(products);
        },
        (error) => {
          console.warn('[AdminSync] Products snapshot listener fallback:', error.message);
        }
      );
    } catch (err) {
      console.warn('[AdminSync] Products query setup error:', err);
      return () => {};
    }
  }

  /**
   * Listen to real-time order status updates & disputes from Admin
   */
  subscribeToOrderAdminUpdates(orderId: string, callback: (order: Partial<AdminOrderRecord> | null) => void) {
    if (!orderId) return () => {};
    const orderRef = doc(db, 'orders', orderId);
    return onSnapshot(
      orderRef,
      (snapshot) => {
        if (snapshot.exists()) {
          callback(snapshot.data() as AdminOrderRecord);
        } else {
          callback(null);
        }
      },
      (error) => {
        console.warn('[AdminSync] Order snapshot listener fallback:', error.message);
      }
    );
  }

  /**
   * Sync a new or updated product to Admin pending approvals queue
   */
  async syncProductToAdminQueue(product: Partial<AdminProductRecord>) {
    try {
      const prodId = product.id || `prod_${Date.now()}`;
      const payload: AdminProductRecord = {
        id: prodId,
        farmerId: product.farmerId || 'unknown_farmer',
        name: product.name || 'Produce Item',
        category: product.category || 'Fresh Vegetables',
        price: product.price || 0,
        qty: product.qty || 1,
        approvalStatus: product.approvalStatus || 'PENDING',
        status: 'pending',
        region: product.region || 'Lagos',
        createdAt: product.createdAt || new Date().toISOString()
      };
      await setDoc(doc(db, 'listings', prodId), payload, { merge: true });
      return prodId;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'listings');
    }
  }

  /**
   * File a dispute for an order to communicate with Admin Operations
   */
  async fileOrderDisputeWithAdmin(orderId: string, reason: string, evidencePhotoUrl?: string) {
    try {
      const disputePayload = {
        reason,
        evidencePhotoUrl: evidencePhotoUrl || '',
        status: 'OPEN',
        createdAt: new Date().toISOString()
      };

      await updateDoc(doc(db, 'orders', orderId), {
        status: 'DISPUTED',
        dispute: disputePayload,
        updatedAt: new Date().toISOString()
      });

      // Also record in central disputes collection for Admin Dispute Matrix
      await addDoc(collection(db, 'disputes'), {
        orderId,
        reason,
        evidencePhotoUrl: evidencePhotoUrl || '',
        status: 'OPEN',
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
    }
  }

  /**
   * Push a Price Drop Alert directly to Notification Center
   */
  async pushPriceDropNotification(
    userId: string | undefined,
    item: {
      name: string;
      originalPrice: number;
      dealPrice: number;
      discount: string;
      farmer: string;
    }
  ) {
    const notification: AdminNotificationRecord = {
      id: `price_drop_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      userId: userId || 'all_consumers',
      roleTarget: 'CONSUMER',
      title: `Price Drop Alert: ${item.name}`,
      message: `Great news! ${item.name} from ${item.farmer} dropped ${item.discount}! Now ₦${item.dealPrice.toLocaleString()} (was ₦${item.originalPrice.toLocaleString()}).`,
      type: 'price_drop',
      priceDropData: {
        productName: item.name,
        originalPrice: item.originalPrice,
        discountPrice: item.dealPrice,
        discountPct: item.discount
      },
      read: false,
      timestamp: 'Just now'
    };

    try {
      await addDoc(collection(db, 'notifications'), notification);
    } catch (err) {
      console.warn('[AdminSync] Could not save notification to Firestore:', err);
    }

    return notification;
  }

  /**
   * Listen to live broadcast notifications sent from Admin Panel to users
   */
  subscribeToAdminBroadcasts(roleTarget: string, callback: (notifications: AdminNotificationRecord[]) => void) {
    try {
      const q = query(
        collection(db, 'notifications'),
        orderBy('timestamp', 'desc'),
        limit(20)
      );
      return onSnapshot(
        q,
        (snapshot) => {
          const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AdminNotificationRecord[];
          callback(list);
        },
        (error) => {
          console.warn('[AdminSync] Broadcast snapshot listener fallback:', error.message);
        }
      );
    } catch (err) {
      console.warn('[AdminSync] Broadcast query error:', err);
      return () => {};
    }
  }

  /**
   * Publish live rider telemetry to Admin Logistics Tracking Map
   */
  async updateLiveRiderTelemetry(orderId: string, riderId: string, lat: number, lng: number, speed = 0, heading = 0) {
    try {
      const telemetryRef = doc(db, 'active_deliveries', orderId);
      await setDoc(
        telemetryRef,
        {
          orderId,
          riderId,
          coordinates: { lat, lng },
          metrics: { speed, heading },
          lastUpdated: new Date().toISOString()
        },
        { merge: true }
      );
    } catch (error) {
      console.warn('[AdminSync] Rider telemetry publish warning:', error);
    }
  }
}

export const adminSyncService = new AdminSyncService();
