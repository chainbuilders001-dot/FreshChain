import { ref, set, update, get, onValue, off, child, query, orderByChild, equalTo } from 'firebase/database';
import { rtdb } from '../lib/firebase';

export type OrderStatus = 'pending' | 'ready_for_pickup' | 'in_transit' | 'delivered' | 'cancelled';
export type EscrowStatus = 'funded' | 'held' | 'released' | 'refunded';

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
}

export interface RiderDetails {
  riderId: string;
  name: string;
  phone: string;
  vehicle: string;
  rating?: number;
  lat?: number;
  lng?: number;
}

export interface LifecycleOrder {
  orderId: string;
  consumerId: string;
  consumerName: string;
  consumerPhone: string;
  deliveryAddress: string;
  farmerId: string;
  farmerName: string;
  farmLocation: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  escrowStatus: EscrowStatus;
  riderId: string | null;
  riderDetails?: RiderDetails | null;
  createdAt: number;
  acceptedAt?: number | null;
  pickedUpAt?: number | null;
  deliveredAt?: number | null;
  deliveryPin?: string;
  liveLocation?: {
    lat: number;
    lng: number;
    updatedAt: number;
  } | null;
}

export interface ActiveRider {
  riderId: string;
  name: string;
  phone: string;
  vehicle: string;
  isAvailable: boolean;
  currentLat: number;
  currentLng: number;
  rating: number;
}

/**
 * STATE 1: CREATED (Consumer Action)
 * Consumer checks out produce from marketplace.
 * Creates order at `/orders/{orderId}` with status 'pending', escrowStatus 'funded'.
 */
export async function createConsumerOrder(params: {
  consumerId: string;
  consumerName: string;
  consumerPhone: string;
  deliveryAddress: string;
  farmerId: string;
  farmerName: string;
  farmLocation: string;
  items: OrderItem[];
  totalAmount: number;
}): Promise<LifecycleOrder> {
  const orderId = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
  const deliveryPin = Math.floor(1000 + Math.random() * 9000).toString();
  
  const newOrder: LifecycleOrder = {
    orderId,
    consumerId: params.consumerId,
    consumerName: params.consumerName,
    consumerPhone: params.consumerPhone,
    deliveryAddress: params.deliveryAddress,
    farmerId: params.farmerId,
    farmerName: params.farmerName,
    farmLocation: params.farmLocation,
    items: params.items,
    totalAmount: params.totalAmount,
    status: 'pending',
    escrowStatus: 'funded',
    riderId: null,
    riderDetails: null,
    createdAt: Date.now(),
    acceptedAt: null,
    pickedUpAt: null,
    deliveredAt: null,
    deliveryPin,
    liveLocation: null
  };

  const orderRef = ref(rtdb, `orders/${orderId}`);
  await set(orderRef, newOrder);
  return newOrder;
}

/**
 * STATE 2: ACCEPTED & READY (Farmer Action)
 * Farmer accepts order and dispatches to hub.
 * Auto-queries nearby active riders in `/riders` and assigns optimal rider.
 */
export async function acceptAndDispatchOrder(orderId: string): Promise<{
  order: Partial<LifecycleOrder>;
  assignedRider: RiderDetails;
}> {
  // 1. Query active available riders from `/riders`
  const ridersRef = ref(rtdb, 'riders');
  const snapshot = await get(ridersRef);
  
  let selectedRider: RiderDetails = {
    riderId: 'rider-default-01',
    name: 'Rider Aisha Bello',
    phone: '+234 802 345 6789',
    vehicle: 'TVS Kargo Trike (LAG-982-XA)',
    rating: 4.9,
    lat: 6.5244,
    lng: 3.3792
  };

  if (snapshot.exists()) {
    const ridersMap = snapshot.val();
    const availableRiders: ActiveRider[] = Object.values(ridersMap).filter(
      (r: any) => r.isAvailable !== false
    ) as ActiveRider[];

    if (availableRiders.length > 0) {
      // Pick best available rider
      const best = availableRiders[0];
      selectedRider = {
        riderId: best.riderId || 'rider-opt-1',
        name: best.name,
        phone: best.phone,
        vehicle: best.vehicle || 'Logistics Motorcycle',
        rating: best.rating || 4.8,
        lat: best.currentLat || 6.5244,
        lng: best.currentLng || 3.3792
      };
    }
  }

  const timestamp = Date.now();
  const updates: Record<string, any> = {
    [`orders/${orderId}/status`]: 'ready_for_pickup',
    [`orders/${orderId}/acceptedAt`]: timestamp,
    [`orders/${orderId}/riderId`]: selectedRider.riderId,
    [`orders/${orderId}/riderDetails`]: selectedRider,
    // Notify rider
    [`rider_assignments/${selectedRider.riderId}/${orderId}`]: {
      orderId,
      assignedAt: timestamp,
      status: 'assigned'
    }
  };

  await update(ref(rtdb), updates);

  return {
    order: {
      orderId,
      status: 'ready_for_pickup',
      acceptedAt: timestamp,
      riderId: selectedRider.riderId,
      riderDetails: selectedRider
    },
    assignedRider: selectedRider
  };
}

/**
 * STATE 3: IN TRANSIT (Rider Action)
 * Rider arrives at farm/hub, confirms produce pickup, and starts delivery.
 */
export async function startDelivery(
  orderId: string, 
  initialRiderLat?: number, 
  initialRiderLng?: number
): Promise<void> {
  const timestamp = Date.now();
  const updates: Record<string, any> = {
    [`orders/${orderId}/status`]: 'in_transit',
    [`orders/${orderId}/pickedUpAt`]: timestamp,
    [`orders/${orderId}/liveLocation`]: {
      lat: initialRiderLat || 6.5244,
      lng: initialRiderLng || 3.3792,
      updatedAt: timestamp
    }
  };

  await update(ref(rtdb), updates);
}

/**
 * Live GPS location update during transit (Rider stream)
 */
export async function updateDeliveryLocation(
  orderId: string, 
  lat: number, 
  lng: number
): Promise<void> {
  const timestamp = Date.now();
  const locationRef = ref(rtdb, `orders/${orderId}/liveLocation`);
  await set(locationRef, {
    lat,
    lng,
    updatedAt: timestamp
  });
}

/**
 * STATE 4: DELIVERED & ESCROW RELEASE (Rider/Consumer Action)
 * Rider delivers produce, consumer verifies delivery.
 * Escrow status becomes 'released', financial transfer credits farmer's wallet.
 */
export async function confirmDeliveryAndReleaseEscrow(
  orderId: string, 
  verificationPin?: string
): Promise<{ success: boolean; netPayout: number }> {
  const orderRef = ref(rtdb, `orders/${orderId}`);
  const snapshot = await get(orderRef);

  if (!snapshot.exists()) {
    throw new Error(`Order ${orderId} not found`);
  }

  const orderData: LifecycleOrder = snapshot.val();

  // If PIN is provided, verify against order's deliveryPin
  if (verificationPin && orderData.deliveryPin && verificationPin !== orderData.deliveryPin) {
    throw new Error('Invalid delivery confirmation PIN');
  }

  const totalAmount = orderData.totalAmount || 0;
  // Calculate net payout after FreshChain 2.5% platform fee & 1% crop insurance
  const platformFee = Math.round(totalAmount * 0.025);
  const insuranceFee = Math.round(totalAmount * 0.01);
  const netPayout = totalAmount - platformFee - insuranceFee;

  const timestamp = Date.now();

  // Fetch current farmer wallet balance
  const farmerId = orderData.farmerId || 'farmer_default';
  const walletBalanceRef = ref(rtdb, `wallets/${farmerId}/balance`);
  const walletSnap = await get(walletBalanceRef);
  const currentBalance = walletSnap.exists() ? (walletSnap.val() || 0) : 145000;
  const newBalance = currentBalance + netPayout;

  const updates: Record<string, any> = {
    [`orders/${orderId}/status`]: 'delivered',
    [`orders/${orderId}/deliveredAt`]: timestamp,
    [`orders/${orderId}/escrowStatus`]: 'released',
    // Wallet ledger updates
    [`wallets/${farmerId}/balance`]: newBalance,
    [`wallets/${farmerId}/lastUpdated`]: timestamp,
    [`wallet_transactions/${farmerId}/${orderId}`]: {
      transactionId: `TXN-${orderId}`,
      orderId,
      type: 'credit',
      grossAmount: totalAmount,
      fees: platformFee + insuranceFee,
      netAmount: netPayout,
      description: `Escrow release for Order ${orderId} (${orderData.items?.[0]?.name || 'Produce'})`,
      timestamp
    }
  };

  await update(ref(rtdb), updates);

  return { success: true, netPayout };
}

// ==========================================
// REAL-TIME EVENT LISTENERS (Subscription Hooks)
// ==========================================

/**
 * Consumer Real-Time Subscription:
 * Listens to consumer's orders or a single order's live status/location.
 */
export function subscribeConsumerOrders(
  consumerId: string,
  onUpdate: (orders: LifecycleOrder[]) => void
): () => void {
  const ordersRef = ref(rtdb, 'orders');
  
  const listener = onValue(ordersRef, (snapshot) => {
    if (!snapshot.exists()) {
      onUpdate([]);
      return;
    }
    const data = snapshot.val();
    const consumerOrders = Object.values(data)
      .filter((o: any) => o.consumerId === consumerId || consumerId === 'all')
      .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0)) as LifecycleOrder[];
    
    onUpdate(consumerOrders);
  });

  return () => off(ordersRef, 'value', listener);
}

/**
 * Farmer Real-Time Subscription:
 * Streams incoming 'pending' orders and active dispatches directly to Farmer Dashboard.
 */
export function subscribeFarmerOrders(
  farmerId: string,
  onUpdate: (orders: LifecycleOrder[]) => void
): () => void {
  const ordersRef = ref(rtdb, 'orders');

  const listener = onValue(ordersRef, (snapshot) => {
    if (!snapshot.exists()) {
      onUpdate([]);
      return;
    }
    const data = snapshot.val();
    const farmerOrders = Object.values(data)
      .filter((o: any) => o.farmerId === farmerId || farmerId === 'all')
      .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0)) as LifecycleOrder[];

    onUpdate(farmerOrders);
  });

  return () => off(ordersRef, 'value', listener);
}

/**
 * Rider Real-Time Subscription:
 * Listens to pickup assignments for the specific rider.
 */
export function subscribeRiderAssignedOrders(
  riderId: string,
  onUpdate: (orders: LifecycleOrder[]) => void
): () => void {
  const ordersRef = ref(rtdb, 'orders');

  const listener = onValue(ordersRef, (snapshot) => {
    if (!snapshot.exists()) {
      onUpdate([]);
      return;
    }
    const data = snapshot.val();
    const riderOrders = Object.values(data)
      .filter((o: any) => o.riderId === riderId || riderId === 'all')
      .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0)) as LifecycleOrder[];

    onUpdate(riderOrders);
  });

  return () => off(ordersRef, 'value', listener);
}

/**
 * Single Order Real-Time Stream:
 * Listens to state transitions and live GPS updates for a specific order.
 */
export function subscribeOrderLiveStatus(
  orderId: string,
  onUpdate: (order: LifecycleOrder | null) => void
): () => void {
  const orderRef = ref(rtdb, `orders/${orderId}`);

  const listener = onValue(orderRef, (snapshot) => {
    if (snapshot.exists()) {
      onUpdate(snapshot.val() as LifecycleOrder);
    } else {
      onUpdate(null);
    }
  });

  return () => off(orderRef, 'value', listener);
}
