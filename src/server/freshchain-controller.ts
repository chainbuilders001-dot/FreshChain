import { CropListing, EscrowOrder, DeliveryTrip, RoutePoint } from "../types/index";

/**
 * ==========================================
 * STEP 1: THE FARMER LAYER
 * ==========================================
 */

/**
 * Dynamic Pricing Engine placeholder.
 * Processes crop details to calculate a fair, automated suggestion before mutation.
 */
export async function calculateDynamicPrice(
  cropType: string,
  weightKg: number,
  isOfflineSync: boolean
): Promise<number> {
  // Base rates in Nigerian Naira (NGN)
  let baseRatePerKg = 350; // default for Tomatoes
  const lowerCrop = cropType.toLowerCase();

  if (lowerCrop.includes("yam")) {
    baseRatePerKg = 1200;
  } else if (lowerCrop.includes("cassava")) {
    baseRatePerKg = 280;
  } else if (lowerCrop.includes("banana")) {
    baseRatePerKg = 180;
  } else if (lowerCrop.includes("spinach")) {
    baseRatePerKg = 250;
  }

  // Adjust for offline listings to incentivize rural mobile accessibility
  const syncModifier = isOfflineSync ? 0.95 : 1.0;
  const rawTotal = baseRatePerKg * weightKg * syncModifier;

  return Math.round(rawTotal);
}

/**
 * Freshness Prediction Score countdown calculation function.
 * Determines product shelf-life in hours before mutation.
 */
export async function calculateFreshnessCountdown(cropType: string): Promise<number> {
  const lowerCrop = cropType.toLowerCase();
  
  if (lowerCrop.includes("tomatoes") || lowerCrop.includes("pepper")) {
    return 72; // 3 days for perishable fruits/veg
  } else if (lowerCrop.includes("spinach") || lowerCrop.includes("leaf") || lowerCrop.includes("veg")) {
    return 48; // 2 days for leafy greens
  } else if (lowerCrop.includes("yam")) {
    return 720; // 30 days for tubers
  } else if (lowerCrop.includes("cassava")) {
    return 120; // 5 days for raw cassava
  }
  
  return 168; // 7 days default
}

/**
 * Creates and catalogs a new farmer produce listing, running it through the 
 * pricing/freshness calculators and saving directly into Firestore.
 */
export async function createCropListingController(
  adminDb: any,
  input: {
    cropType: string;
    weightKg: number;
    isOfflineSync: boolean;
    farmerId: string;
    farmerName?: string;
    category?: string;
    region?: string;
  }
): Promise<CropListing> {
  const listingId = `list_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  
  // Calculate dynamic pricing and freshness prediction countdown before saving
  const calculatedTotalPrice = await calculateDynamicPrice(input.cropType, input.weightKg, input.isOfflineSync);
  const freshnessHours = await calculateFreshnessCountdown(input.cropType);

  const cropListing: CropListing = {
    id: listingId,
    cropType: input.cropType,
    weightKg: input.weightKg,
    totalPrice: calculatedTotalPrice,
    freshnessCountdownHours: freshnessHours,
    isOfflineSync: input.isOfflineSync,
    farmerId: input.farmerId,
    farmerName: input.farmerName || "Certified Farmer",
    category: input.category || "Vegetables",
    region: input.region || "Ogun State",
    timestamp: Date.now()
  };

  // Asynchronously mutate directly into the Firestore 'listings' collection
  await adminDb.collection("listings").doc(listingId).set(cropListing);
  
  return cropListing;
}


/**
 * ==========================================
 * STEP 2: THE SECURE PAYMENT LAYER
 * ==========================================
 */

/**
 * Enforces the Escrow Rule:
 * When a consumer orders produce, the transactional lock is initialized with paymentState: 'held_in_escrow'.
 * Funds are securely held and blocked from entering the farmer's balance immediately.
 */
export async function createEscrowOrderController(
  adminDb: any,
  input: {
    listingId: string;
    buyerId: string;
    farmerId: string;
    monnifyRef: string;
    isPreOrder: boolean;
    totalAmount: number;
  }
): Promise<EscrowOrder> {
  const orderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

  const escrowOrder: EscrowOrder = {
    orderId,
    listingId: input.listingId,
    buyerId: input.buyerId,
    farmerId: input.farmerId,
    paymentState: 'held_in_escrow', // FUNDS HELD IN SECURE LOCK STATE
    monnifyRef: input.monnifyRef,
    isPreOrder: input.isPreOrder,
    totalAmount: input.totalAmount,
    createdAt: Date.now()
  };

  // Block balance release and write escrow order state
  await adminDb.collection("escrow_orders").doc(orderId).set(escrowOrder);

  // Synchronously update / set main order record with payment state locked
  await adminDb.collection("orders").doc(orderId).set({
    id: orderId,
    consumerId: input.buyerId,
    farmerId: input.farmerId,
    productId: input.listingId,
    totalPrice: input.totalAmount,
    status: 'PENDING',
    paymentStatus: 'HELD_IN_ESCROW',
    isPreOrder: input.isPreOrder,
    createdAt: Date.now()
  });

  return escrowOrder;
}


/**
 * ==========================================
 * STEP 3: THE LOGISTICS & SETTLEMENT LAYER
 * ==========================================
 */

/**
 * Dispatches a delivery trip, initializing optimized route simulation endpoints.
 */
export async function createDeliveryTripController(
  adminDb: any,
  input: {
    orderId: string;
    riderId: string;
    optimizedRoutePoints: RoutePoint[];
  }
): Promise<DeliveryTrip> {
  const tripId = `trip_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

  const deliveryTrip: DeliveryTrip = {
    tripId,
    orderId: input.orderId,
    riderId: input.riderId,
    riderStatus: 'en_route',
    optimizedRoutePoints: input.optimizedRoutePoints
  };

  await adminDb.collection("delivery_trips").doc(tripId).set(deliveryTrip);

  // Update order status to in-transit
  await adminDb.collection("orders").doc(input.orderId).update({
    status: 'IN_TRANSIT'
  });

  return deliveryTrip;
}

/**
 * Secure atomic Firestore Transaction that executes the final verification loop:
 * 1. Check Delivery Status: Verify that riderStatus === 'delivered'. Block settlement if destination verification is unconfirmed.
 * 2. Log Immutable Ledger: Insert a tracking record into a traceability_ledger collection mapping the order ID, timestamp, and farm origin.
 * 3. Release Payout: Flip paymentState to 'released_to_farmer' and atomically increment the farmer’s withdrawableBalance inside a separate wallets collection.
 */
export async function confirmDeliveryAndSettle(
  adminDb: any,
  tripId: string,
  farmOrigin: string
): Promise<{ success: boolean; message: string; ledgerRecord: any }> {
  const tripRef = adminDb.collection("delivery_trips").doc(tripId);

  const result = await adminDb.runTransaction(async (transaction: any) => {
    // 1. Check Delivery Status
    const tripSnap = await transaction.get(tripRef);
    if (!tripSnap.exists) {
      throw new Error(`Delivery trip ${tripId} not found.`);
    }

    const tripData = tripSnap.data() as DeliveryTrip;
    if (tripData.riderStatus !== "delivered") {
      throw new Error(`Transaction Settlement Blocked: delivery is still ${tripData.riderStatus}. Release rejected.`);
    }

    const orderId = tripData.orderId;
    const escrowOrderRef = adminDb.collection("escrow_orders").doc(orderId);
    const escrowSnap = await transaction.get(escrowOrderRef);

    if (!escrowSnap.exists) {
      throw new Error(`Escrow details for order reference ${orderId} do not exist.`);
    }

    const escrowData = escrowSnap.data() as EscrowOrder;
    if (escrowData.paymentState === "released_to_farmer") {
      throw new Error("Settle Aborted: Payout funds have already been released for this transaction.");
    }

    const farmerId = escrowData.farmerId;
    const totalAmount = escrowData.totalAmount || 0;

    // Calculate commission and farmer's net earnings
    const commissionFee = Number((totalAmount * 0.05).toFixed(2)); // 5% fee
    const farmerNetPayout = Number((totalAmount - commissionFee).toFixed(2));

    // 2. Log Immutable Ledger
    const ledgerId = `trace_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const ledgerRef = adminDb.collection("traceability_ledger").doc(ledgerId);
    
    const ledgerRecord = {
      id: ledgerId,
      orderId,
      timestamp: Date.now(),
      farmOrigin: farmOrigin || "Ogun State Smallholder Farm",
      payoutAmount: farmerNetPayout,
      commissionCollected: commissionFee,
      riderId: tripData.riderId,
      verificationStatus: "VERIFIED_DELIVERED",
      blockchainSimHash: "0x" + Math.random().toString(16).substring(2, 42).padEnd(40, "0")
    };
    
    transaction.set(ledgerRef, ledgerRecord);

    // 3. Release Payout
    // Flip paymentState to 'released_to_farmer'
    transaction.update(escrowOrderRef, { paymentState: "released_to_farmer" });

    // Atomically increment the farmer’s withdrawableBalance inside wallets collection
    const walletRef = adminDb.collection("wallets").doc(farmerId);
    const walletSnap = await transaction.get(walletRef);

    if (!walletSnap.exists) {
      transaction.set(walletRef, {
        farmerId,
        withdrawableBalance: farmerNetPayout,
        lastUpdated: Date.now()
      });
    } else {
      const currentWallet = walletSnap.data();
      const newBalance = Number(((currentWallet.withdrawableBalance || 0) + farmerNetPayout).toFixed(2));
      transaction.update(walletRef, {
        withdrawableBalance: newBalance,
        lastUpdated: Date.now()
      });
    }

    // Update global order record
    const orderRef = adminDb.collection("orders").doc(orderId);
    transaction.update(orderRef, {
      status: "DELIVERED",
      paymentStatus: "RELEASED_TO_FARMER"
    });

    return {
      success: true,
      message: "Delivery verification completed. Escrow payout released to farmer digital wallet.",
      ledgerRecord
    };
  });

  return result;
}
