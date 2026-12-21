export type UserRole = 'FARMER' | 'CONSUMER' | 'RIDER' | 'ADMIN';

export interface FarmerVerificationState {
  userId: string;
  idVerified: boolean;
  farmLocationVerified: boolean;
  verifiedAt: string; // ISO Timestamp e.g. "2026-07-22T00:00:00Z"
  nextVerificationDue: string; // ISO Timestamp (verifiedAt + 180 days)
  status: 'ACTIVE' | 'DUE_SOON' | 'EXPIRED';
}

export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  walletBalance: number;
  location?: {
    lat: number;
    lng: number;
    address: string;
  };
  createdAt: number;
  verifiedAt?: string;
  nextVerificationDue?: string;
  verificationStatus?: FarmerVerificationState;
}

export interface Product {
  id: string;
  farmerId: string;
  farmerName: string;
  name: string;
  description: string;
  price: number;
  unit: string; // kg, bunch, bag
  category: string;
  image: string;
  stock: number;
  freshnessScore: number; // AI generated
  traceabilityHash: string; // Blockchain simulation
  harvestDate: number;
  location: string;
  isRescue?: boolean; // Rescue food marketplace
}

export interface Order {
  id: string;
  consumerId: string;
  farmerId: string;
  productId: string;
  quantity: number;
  totalPrice: number;
  status: 'PENDING' | 'PREPARING' | 'IN_TRANSIT' | 'DELIVERED';
  riderId?: string;
  createdAt: number;
  deliveryLocation: string;
}

export interface CropReport {
  id: string;
  farmerId: string;
  imageUrl: string;
  diagnosis: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  recommendations: string[];
  createdAt: number;
}

export type CropType = 'Cassava' | 'Tomatoes' | 'Yam' | string;

export interface CropListing {
  id: string;
  cropType: CropType;
  weightKg: number;
  totalPrice: number;
  freshnessCountdownHours: number;
  isOfflineSync: boolean;
  farmerId?: string;
  farmerName?: string;
  category?: string;
  region?: string;
  timestamp?: number;
}

export interface EscrowOrder {
  orderId: string;
  listingId: string;
  buyerId: string;
  farmerId: string;
  paymentState: 'held_in_escrow' | 'released_to_farmer' | 'refunded';
  monnifyRef: string;
  isPreOrder: boolean;
  totalAmount?: number;
  createdAt?: number;
}

export interface RoutePoint {
  lat: number;
  lng: number;
  address?: string;
}

export interface DeliveryTrip {
  tripId: string;
  orderId: string;
  riderId: string;
  riderStatus: 'en_route' | 'delivered' | 'failed_reassigned';
  optimizedRoutePoints: RoutePoint[];
}

