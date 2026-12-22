import { db } from '../../lib/firebase';
import { doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

export interface StorageProduct {
  id: string | number;
  name: string;
  farmer: string;
  state: string;
  price: number;
  qty: number;
  unit: string;
  freshness: number;
  rating: number;
  reviews: number;
  emoji: string;
  category: string;
  health: string;
  status: string;
  description?: string;
  imageUrl?: string;
  farmerId?: string;
}

export interface StorageOrder {
  id: string;
  customerName: string;
  address: string;
  items: Array<{
    id: string | number;
    name: string;
    price: number;
    qty: number;
    unit: string;
    farmer: string;
    emoji: string;
  }>;
  total: number;
  deliveryFee: number;
  grandTotal: number;
  status: 'PENDING' | 'ACCEPTED' | 'IN_TRANSIT' | 'DELIVERED';
  riderName?: string;
  riderPhone?: string;
  createdAt: string;
  consumerId?: string;
  farmerId?: string;
  riderId?: string;
}

const DEFAULT_PRODUCTS: StorageProduct[] = [];

const DEFAULT_ORDERS: StorageOrder[] = [];

export function getProducts(): StorageProduct[] {
  if (typeof window === 'undefined') return DEFAULT_PRODUCTS;
  const data = localStorage.getItem('freshchain_products');
  if (!data) {
    localStorage.setItem('freshchain_products', JSON.stringify(DEFAULT_PRODUCTS));
    return DEFAULT_PRODUCTS;
  }
  return JSON.parse(data);
}

export function saveProducts(products: StorageProduct[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('freshchain_products', JSON.stringify(products));
}

export function saveProduct(product: Omit<StorageProduct, 'rating' | 'reviews'>): StorageProduct {
  const products = getProducts();
  const newProduct: StorageProduct = {
    ...product,
    id: product.id || `p_${Date.now()}`,
    rating: 5.0,
    reviews: 0,
    health: product.health || 'Provides essential nutrients and promotes community wellness.'
  };
  products.unshift(newProduct);
  saveProducts(products);

  // Sync to Firestore asynchronously for Farmer Listing System
  const docRef = doc(db, 'listings', String(newProduct.id));
  const rawImage = newProduct.imageUrl || '';
  const isHeavyImage = typeof rawImage === 'string' && (rawImage.startsWith('data:') || rawImage.length > 1000);
  const firestoreImageUrl = isHeavyImage ? '' : rawImage;
  
  setDoc(docRef, {
    crop_type: newProduct.name,
    category: newProduct.category || 'Vegetables',
    farmer_name: newProduct.farmer,
    region: newProduct.state,
    price_per_kg: newProduct.price,
    weight: newProduct.qty,
    unit: newProduct.unit,
    freshness: newProduct.freshness,
    emoji: newProduct.emoji,
    status: 'pending',
    description: newProduct.description || '',
    imageUrl: firestoreImageUrl,
    createdAt: new Date().toISOString(),
    farmerId: newProduct.farmerId || ''
  }).catch(err => console.warn("Firestore saveProduct sync warning (offline):", err));

  return newProduct;
}

export function deleteProduct(id: string | number) {
  const products = getProducts();
  const filtered = products.filter(p => p.id !== id);
  saveProducts(filtered);

  // Sync deletion with Firestore so changes reflect in real-time on all clients
  const docRef = doc(db, 'listings', String(id));
  deleteDoc(docRef).catch(err => console.warn("Firestore deleteProduct sync warning:", err));
}

export function getOrders(): StorageOrder[] {
  if (typeof window === 'undefined') return DEFAULT_ORDERS;
  const data = localStorage.getItem('freshchain_orders');
  if (!data) {
    localStorage.setItem('freshchain_orders', JSON.stringify(DEFAULT_ORDERS));
    return DEFAULT_ORDERS;
  }
  return JSON.parse(data);
}

export function saveOrders(orders: StorageOrder[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('freshchain_orders', JSON.stringify(orders));
}

export function createOrder(order: Omit<StorageOrder, 'id' | 'createdAt' | 'status'>): StorageOrder {
  const orders = getOrders();
  const newId = `#${Math.floor(4000 + Math.random() * 1000)}`;
  const newOrder: StorageOrder = {
    ...order,
    id: newId,
    status: 'PENDING',
    createdAt: new Date().toISOString()
  };
  orders.unshift(newOrder);
  saveOrders(orders);

  // Sync to Firestore asynchronously for Consumer Ordering System
  const docRef = doc(db, 'orders', newId);
  setDoc(docRef, {
    ...newOrder,
    updatedAt: new Date().toISOString()
  }).catch(err => console.warn("Firestore createOrder sync warning (offline):", err));

  return newOrder;
}

export function updateOrderStatus(id: string, status: StorageOrder['status'], riderName?: string, riderPhone?: string, riderId?: string) {
  const orders = getOrders();
  const updated = orders.map(o => {
    if (o.id === id) {
      return {
        ...o,
        status,
        riderName: riderName || o.riderName,
        riderPhone: riderPhone || o.riderPhone,
        riderId: riderId || o.riderId
      };
    }
    return o;
  });
  saveOrders(updated);

  // Sync status update to Firestore asynchronously for Logistics & Rider Dispatch Tracking
  const docRef = doc(db, 'orders', id);
  const matched = updated.find(o => o.id === id);
  
  const updatePayload: any = {
    status,
    riderName: riderName || '',
    riderPhone: riderPhone || '',
    updatedAt: new Date().toISOString()
  };
  if (riderId) {
    updatePayload.riderId = riderId;
  }

  updateDoc(docRef, updatePayload).catch(() => {
    // If the doc doesn't exist, set complete order to Firestore
    if (matched) {
      setDoc(docRef, {
        ...matched,
        updatedAt: new Date().toISOString()
      }).catch(err => console.warn("Firestore updateOrderStatus fallback sync warning (offline):", err));
    }
  });
}
