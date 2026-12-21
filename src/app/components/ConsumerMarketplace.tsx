import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getProducts, getOrders, createOrder, StorageProduct, StorageOrder } from '../utils/storage';
import {
  ShoppingBag, MapPin, Star, Heart, Bell, User, Search, X, Filter,
  Plus, Minus, ChevronRight, Package, Truck, Check, Leaf, Clock, Zap, Moon, Sun,
  Camera, AlertTriangle, LogOut, RefreshCw, ShieldCheck, Thermometer, CheckCircle, MessageCircle,
  Store, ShoppingCart, Receipt, PackageCheck
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { AnimatedBell, AnimatedX, AnimatedLoader, AnimateIcon } from './ui/AnimateIcon';
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogPopup,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from './ui/alert-dialog';
import { useAuth, useUser } from '@clerk/clerk-react';
import { doc, onSnapshot, setDoc, collection, query, where } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../../lib/firebase';
import { usePlatformUpload } from '../../hooks/usePlatformUpload';
import { MonnifyCheckout } from '../../components/MonnifyCheckout';
import { NotificationDrawer } from '../../components/NotificationDrawer';
import { WeeklyFreshBox } from '../../components/WeeklyFreshBox';
import { B2BInstitutionalContractsPortal } from './B2BInstitutionalContractsPortal';
import { TraceabilityQRModal } from '../../components/TraceabilityQRModal';
import { MarketplaceGridSkeleton } from '../../components/skeletons/MarketplaceGridSkeleton';
import { adminSyncService } from '../../services/adminSyncService';
import nigeriaStates from '../utils/nigeria-states.json';

type CartItem = { id: number | string; name: string; price: number; qty: number; unit: string; farmer: string; freshness: number; emoji: string; imageUrl?: string };

const allProducts = [
  { id: 1, name: 'Fresh Tomatoes', farmer: 'Abuji Musa', state: 'Ogun', price: 350, unit: 'kg', freshness: 95, rating: 4.8, reviews: 214, emoji: '🍅', category: 'Vegetables', health: 'Rich in Vitamin C & lycopene. Supports heart health.' },
  { id: 2, name: 'Organic Spinach', farmer: 'Amina Ibrahim', state: 'Lagos', price: 250, unit: 'kg', freshness: 88, rating: 4.9, reviews: 156, emoji: '🥬', category: 'Vegetables', health: 'High in iron, folate & Vitamin K. Great for blood health.' },
  { id: 3, name: 'Sweet Bananas', farmer: 'John Eze', state: 'Enugu', price: 180, unit: 'kg', freshness: 92, rating: 4.7, reviews: 98, emoji: '🍌', category: 'Fruits', health: 'Excellent source of potassium. Natural energy booster.' },
  { id: 4, name: 'Watermelon', farmer: 'Fatima Hassan', state: 'Kano', price: 1200, unit: 'piece', freshness: 97, rating: 5.0, reviews: 45, emoji: '🍉', category: 'Fruits', health: '92% water content. Excellent for hydration & skin.' },
  { id: 5, name: 'Carrots', farmer: 'Chioma Okafor', state: 'Anambra', price: 320, unit: 'kg', freshness: 90, rating: 4.6, reviews: 78, emoji: '🥕', category: 'Vegetables', health: 'High in beta-carotene. Supports eye health & immunity.' },
  { id: 6, name: 'Bell Peppers', farmer: 'Yusuf Ahmed', state: 'Kaduna', price: 400, unit: 'kg', freshness: 93, rating: 4.8, reviews: 122, emoji: '🫑', category: 'Vegetables', health: 'Vitamin C content higher than oranges. Anti-inflammatory.' },
  { id: 7, name: 'Cassava Tubers', farmer: 'Blessing Nwosu', state: 'Imo', price: 280, unit: 'kg', freshness: 96, rating: 4.5, reviews: 67, emoji: '🌿', category: 'Tubers', health: 'Good source of carbohydrates and resistant starch.' },
  { id: 8, name: 'Sweet Potatoes', farmer: 'Musa Tanko', state: 'Benue', price: 350, unit: 'kg', freshness: 94, rating: 4.7, reviews: 89, emoji: '🍠', category: 'Tubers', health: 'Rich in beta-carotene and vitamin A. Diabetic-friendly.' },
  { id: 9, name: 'Fresh Garlic', farmer: 'Grace Obi', state: 'Plateau', price: 1800, unit: 'kg', freshness: 98, rating: 4.9, reviews: 201, emoji: '🧄', category: 'Spices', health: 'Powerful immune booster. Natural antibiotic properties.' },
];

const rescueDeals = [
  { id: 101, name: 'Ripe Bananas', original: 180, discounted: 108, discount: '40%', qty: '50kg left', emoji: '🍌', expires: '2 days', distance: 4.5, lga: 'Ikeja' },
  { id: 102, name: 'Lettuce Bunch', original: 200, discounted: 140, discount: '30%', qty: '30kg left', emoji: '🥬', expires: '1 day', distance: 12.2, lga: 'Surulere' },
  { id: 103, name: 'Cherry Tomatoes', original: 420, discounted: 252, discount: '40%', qty: '20kg left', emoji: '🍅', expires: '3 days', distance: 18.5, lga: 'Ikorodu' },
];

const subscriptionBoxes = [
  { name: 'Family Fresh Box', price: 7500, frequency: 'Weekly', items: '8-10 items, 5kg+', desc: 'Mixed vegetables and fruits curated for a family of 4', tag: 'Most Popular' },
  { name: 'Health & Wellness Box', price: 9000, frequency: 'Weekly', items: '6-8 items, organic', desc: 'Certified organic produce tailored to your health goals', tag: 'Organic' },
  { name: "Chef's Picks Box", price: 12000, frequency: 'Bi-Weekly', items: '10-12 premium items', desc: 'Premium ingredients selected by partnered chefs', tag: 'Premium' },
];

export function ConsumerMarketplace() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark } = useTheme();
  const { signOut } = useAuth();
  const { user, isLoaded, isSignedIn } = useUser();
  const [profile, setProfile] = useState<any>(null);
  const [authChecking, setAuthChecking] = useState(true);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      navigate('/login');
      return;
    }

    let unsubSnapshot: (() => void) | null = null;

    const runResilientFallback = () => {
      if (!unsubSnapshot) {
        const profileRef = doc(db, "profiles", user.id);
        unsubSnapshot = onSnapshot(profileRef, (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (data && data.onboarded) {
              if (data.role !== 'consumer') {
                navigate(`/${data.role}`);
              } else {
                const localAvatar = localStorage.getItem(`user_avatar_${user?.id}`) || localStorage.getItem('freshchain_user_avatar');
                if (localAvatar && !data.avatarUrl) {
                  data.avatarUrl = localAvatar;
                }
                setProfile(data);
                setAuthChecking(false);
              }
            } else {
              navigate('/onboarding');
            }
          } else {
            navigate('/onboarding');
          }
        }, (err) => {
          console.error("Auth guard snapshot error:", err);
          setAuthChecking(false);
          handleFirestoreError(err, OperationType.GET, `profiles/${user.id}`);
        });
      }
    };

    const handleFallbackEvent = () => {
      console.log("ConsumerMarketplace: resilient auth fallback triggered via event");
      runResilientFallback();
    };

    window.addEventListener('firebase-auth-fallback', handleFallbackEvent);

    if ((window as any).__firebase_resilient_fallback) {
      console.log("ConsumerMarketplace: resilient auth fallback active on mount");
      runResilientFallback();
    }

    const unsubAuth = auth.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser && firebaseUser.uid === user.id) {
        runResilientFallback();
      } else {
        if ((window as any).__firebase_resilient_fallback) {
          return;
        }
        if (unsubSnapshot) {
          unsubSnapshot();
          unsubSnapshot = null;
        }
      }
    });

    return () => {
      unsubAuth();
      if (unsubSnapshot) (unsubSnapshot as () => void)();
      window.removeEventListener('firebase-auth-fallback', handleFallbackEvent);
    };
  }, [isLoaded, isSignedIn, user, navigate]);

  useEffect(() => {
    const handleAvatarUpdated = (e: any) => {
      if (e.detail?.avatarUrl) {
        setProfile((prev: any) => ({ ...prev, avatarUrl: e.detail.avatarUrl }));
      }
    };
    window.addEventListener('freshchain-avatar-updated', handleAvatarUpdated);
    return () => window.removeEventListener('freshchain-avatar-updated', handleAvatarUpdated);
  }, []);

  const initials = (profile?.fullName || user?.fullName || "User")
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  // --- UPLOAD PIPELINE HOOKS ---
  const { uploadFile } = usePlatformUpload();
  const [isUploadingQR, setIsUploadingQR] = useState(false);
  const [isUploadingDispute, setIsUploadingDispute] = useState(false);
  const [uploadedQrUrl, setUploadedQrUrl] = useState<string | null>(null);
  const [uploadedDisputeUrl, setUploadedDisputeUrl] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [orderTracking, setOrderTracking] = useState(false);
  const [viewProduct, setViewProduct] = useState<StorageProduct | null>(null);

  // Storage integration states declared early for safe handler references
  const [products, setProducts] = useState<StorageProduct[]>([]);
  const [currentTrackedOrder, setCurrentTrackedOrder] = useState<StorageOrder | null>(null);
  const [riderGps, setRiderGps] = useState<{ lat: number; lng: number } | null>(null);

  // Optimistic Saved Products (Favorites) state
  const [savedProductIds, setSavedProductIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('freshchain_saved_products');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [optimisticSavedToast, setOptimisticSavedToast] = useState<string | null>(null);

  const toggleSaveProduct = (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    setSavedProductIds(prev => {
      const isSaved = prev.includes(productId);
      const next = isSaved ? prev.filter(id => id !== productId) : [...prev, productId];
      try {
        localStorage.setItem('freshchain_saved_products', JSON.stringify(next));
      } catch (err) {
        console.error("Failed storing saved product state:", err);
      }
      setOptimisticSavedToast(isSaved ? "Removed from Saved Items" : "❤️ Optimistic Update: Product Saved Instantly!");
      setTimeout(() => setOptimisticSavedToast(null), 3000);
      return next;
    });
  };

  // --- QR TRACEABILITY SCANNER STATES ---
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [qrPreview, setQrPreview] = useState<string | null>(null);
  const [qrScanning, setQrScanning] = useState(false);
  const [qrResult, setQrResult] = useState<{
    fullName: string;
    docNumber: string;
    extractedDetails: string;
    confidence: number;
    status: string;
  } | null>(null);

  // --- CONSUMER DISPUTE STATES ---
  const [disputeModalOpen, setDisputeModalOpen] = useState(false);
  const [disputeItem, setDisputeItem] = useState<{ id: string | number; name: string } | null>(null);
  const [disputeFile, setDisputeFile] = useState<File | null>(null);
  const [disputePreview, setDisputePreview] = useState<string | null>(null);
  const [disputeSubmitting, setDisputeSubmitting] = useState(false);
  const [disputeResult, setDisputeResult] = useState<any>(null);

  // --- NODE 5 & NODE 7 GEOGRAPHIC STATE INTEGRATION ---
  const [consumerState, setConsumerState] = useState('Lagos');
  const [consumerLga, setConsumerLga] = useState('Ikeja');
  const [rescueRadius, setRescueRadius] = useState(15); // Operating radius filter (in KM)

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutState, setCheckoutState] = useState('Lagos');
  const [checkoutLga, setCheckoutLga] = useState('Ikeja');
  const [checkoutAddress, setCheckoutAddress] = useState('12 Joel Ogunnaike St, Ikeja GRA');
  const [deliveryFee, setDeliveryFee] = useState(500);
  const [paymentPendingOrder, setPaymentPendingOrder] = useState<any>(null);
  const [showPaymentCheckout, setShowPaymentCheckout] = useState(false);

  // --- PRICE ALERT NOTIFICATION SYSTEM ---
  // --- SUBROUTE TAB SYNCHRONIZATION ---
  useEffect(() => {
    if (location.pathname === '/consumer/cart') {
      setCartOpen(true);
      setOrderTracking(false);
    } else if (location.pathname === '/consumer/orders') {
      setOrderTracking(true);
      setCartOpen(false);
    } else if (location.pathname === '/consumer/explore') {
      setCartOpen(false);
      setOrderTracking(false);
    } else if (location.pathname === '/consumer' || location.pathname === '/consumer/') {
      setCartOpen(false);
      setOrderTracking(false);
    }
  }, [location.pathname]);
  // --- AGRICULTURAL CROP HELPER FUNCTIONS ---
  const getCropImageUrl = (cropName: string): string => {
    const lower = (cropName || '').toLowerCase();
    if (lower.includes('tomato')) return 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('spinach') || lower.includes('ugu') || lower.includes('greens') || lower.includes('vegetable') || lower.includes('lettuce')) return 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('banana') || lower.includes('plantain')) return 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('watermelon')) return 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('carrot')) return 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('pepper') || lower.includes('habanero') || lower.includes('tatashe')) return 'https://images.unsplash.com/photo-1563565312-833bc9a415f3?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('cassava') || lower.includes('yam') || lower.includes('tuber')) return 'https://images.unsplash.com/photo-1590779033100-9f60a05a013d?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('potato') || lower.includes('potatoes')) return 'https://images.unsplash.com/photo-1596003906949-67221c37965c?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('garlic')) return 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ecf?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('onion')) return 'https://images.unsplash.com/photo-1508747703725-719777637510?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('ginger')) return 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('maize') || lower.includes('corn')) return 'https://images.unsplash.com/photo-1551754655-cd27e38d20f6?w=400&auto=format&fit=crop&q=80';
    if (lower.includes('rice')) return 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&auto=format&fit=crop&q=80';
    return 'https://images.unsplash.com/photo-1610348725531-843dff563e2c?w=400&auto=format&fit=crop&q=80';
  };

  const getSmartFoodLabels = (cropName: string) => {
    const lower = (cropName || '').toLowerCase();
    let nutritionalProfile = 'Rich in dietary fiber, essential vitamins, and potassium.';
    let allergyParameters = 'Hypoallergenic. Safe for general consumption.';
    let optimalStorage = 'Store in a cool, dry place. Best consumed fresh within 3-5 days.';
    
    if (lower.includes('tomato')) {
      nutritionalProfile = 'Lycopene (powerful antioxidant), Vitamin C (40% DV), Vitamin K, Folate.';
      allergyParameters = 'Nightshade allergy warning. Contains natural histamines.';
      optimalStorage = 'Store at room temperature (15-20°C). Do not refrigerate as it damages flavor.';
    } else if (lower.includes('spinach') || lower.includes('ugu')) {
      nutritionalProfile = 'Iron (high bioavailability), Calcium, Vitamin K (safe clotting), Folate.';
      allergyParameters = 'High in oxalates (individuals with kidney stone risks should consume moderately).';
      optimalStorage = 'Refrigerate in dry containers or breathable bags (3-5°C). Wash thoroughly before eating.';
    } else if (lower.includes('banana')) {
      nutritionalProfile = 'High Potassium (heart health), Vitamin B6, Dietary Fiber (prebiotic), Manganese.';
      allergyParameters = 'Latex-fruit cross-reactivity warning. Extremely rare otherwise.';
      optimalStorage = 'Keep hung at room temperature. Green tips slow down natural ripening.';
    } else if (lower.includes('watermelon')) {
      nutritionalProfile = 'Citrulline (vascular relaxation), 92% Water Hydration, Lycopene, Vitamin A.';
      allergyParameters = 'Hypoallergenic. Zero known common allergens.';
      optimalStorage = 'Keep whole melon cool. Once sliced, cover tightly and refrigerate below 4°C.';
    } else if (lower.includes('carrot')) {
      nutritionalProfile = 'Beta-carotene (Vitamin A precursor for eyes), Lutein, Soluble Fiber, Potassium.';
      allergyParameters = 'Hypoallergenic. Extremely safe.';
      optimalStorage = 'Remove green tops to prevent moisture loss. Store in high-humidity vegetable crisper.';
    } else if (lower.includes('pepper')) {
      nutritionalProfile = 'Capsaicin (metabolic boost), Vitamin C (double orange content), Vitamin B6.';
      allergyParameters = 'Nightshade family warning. Capsaicin can irritate sensitive mucous membranes.';
      optimalStorage = 'Store in paper or plastic bags in dry cool cabinets or vegetable drawer.';
    } else if (lower.includes('cassava') || lower.includes('yam')) {
      nutritionalProfile = 'Complex carbohydrates, high-energy Resistant Starch, Vitamin C, Thiamine.';
      allergyParameters = 'Gluten-free, grain-free. Safe for Celiac patients.';
      optimalStorage = 'Store unpeeled in cool, dark, well-ventilated space. Do not store in wet areas.';
    } else if (lower.includes('potato')) {
      nutritionalProfile = 'Vitamin C, Potassium (higher than banana), Complex Carbs, Vitamin B6.';
      allergyParameters = 'Nightshade family. Green skin indicates solanine; peel green parts before use.';
      optimalStorage = 'Store in dark, cool, dry space away from onions (which accelerate sprouting).';
    } else if (lower.includes('garlic')) {
      nutritionalProfile = 'Allicin (anti-microbial), Selenium, Manganese, Vitamin B6.';
      allergyParameters = 'FODMAP alert. May cause digestive discomfort for IBS patients.';
      optimalStorage = 'Store dry in breathable mesh bags. Avoid plastic bags or refrigeration.';
    } else if (lower.includes('onion')) {
      nutritionalProfile = 'Quercetin (anti-inflammatory), Chromium (insulin response), Vitamin C.';
      allergyParameters = 'FODMAP warning. Safe when cooked; raw can irritate digestive lining.';
      optimalStorage = 'Store in dry, dark, well-ventilated crates. Keep away from potatoes.';
    } else if (lower.includes('ginger')) {
      nutritionalProfile = 'Gingerols (anti-nausea, anti-inflammatory), Potassium, Vitamin B6.';
      allergyParameters = 'Hypoallergenic. Extremely safe, aids digestion.';
      optimalStorage = 'Refrigerate unpeeled in an airtight bag or freeze for up to 3 months.';
    }
    return { nutritionalProfile, allergyParameters, optimalStorage };
  };

  const getFreshnessCountdown = (score: number) => {
    const totalHours = Math.max(2, Math.round(((score - 50) / 50) * 108 + 12));
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    if (days > 0) return `${days}d ${hours}h left`;
    return `${hours}h remaining`;
  };

  type PriceAlert = {
    id: string;
    itemName: string;
    originalPrice: number;
    dealPrice: number;
    discount: string;
    farmer: string;
    emoji: string;
    category: string;
    imageUrl?: string;
  };
  const [toasts, setToasts] = useState<PriceAlert[]>([]);
  const [alertBadge, setAlertBadge] = useState(true);

  type CartToast = {
    id: string;
    title: string;
    message: string;
    imageUrl: string;
  };
  const [cartToasts, setCartToasts] = useState<CartToast[]>([]);

  // --- CONSUMER AUTO-PILOT AUTOMATION STATES ---
  const [weeklySubscriptionEnabled, setWeeklySubscriptionEnabled] = useState(false);
  const [isOptimizingCart, setIsOptimizingCart] = useState(false);
  const [cartOptimized, setCartOptimized] = useState(false);
  const [showAutoPilotSuccess, setShowAutoPilotSuccess] = useState(false);

  const priceScanDoneRef = useRef(false);

  const triggerPriceScan = (currentProducts?: StorageProduct[]) => {
    const listToUse = currentProducts || products;
    if (!listToUse || listToUse.length === 0) return;

    // Check if already sent in this session to avoid spamming Notification Center
    if (priceScanDoneRef.current || sessionStorage.getItem('price_drop_notified')) {
      return;
    }
    priceScanDoneRef.current = true;
    sessionStorage.setItem('price_drop_notified', 'true');

    // Route a single clean price drop alert into Notification Center
    const prod = listToUse[0];
    if (prod) {
      const originalPrice = Math.round(prod.price * 1.35);
      const dealPrice = prod.price;
      adminSyncService.pushPriceDropNotification(user?.id, {
        name: prod.name,
        originalPrice,
        dealPrice,
        discount: '25%',
        farmer: prod.farmer
      });
    }
    setAlertBadge(true);
  };

  useEffect(() => {
    if (products && products.length > 0 && !sessionStorage.getItem('price_drop_notified')) {
      const timer = setTimeout(() => {
        triggerPriceScan(products);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [products]);

  // Recalculate delivery shipping fee dynamically based on cascading geo-nodes (Node 7)
  useEffect(() => {
    let fee = 250; // Base transit dispatch fee
    if (checkoutState !== 'Lagos') {
      fee += 950; // Interstate freight transit
    } else {
      if (checkoutLga === 'Ikeja') {
        fee += 250; // Same hub dispatch
      } else if (['Ikorodu', 'Surulere'].includes(checkoutLga)) {
        fee += 550; // Outer metropolitan zone
      } else {
        fee += 400; // Sub-metropolitan
      }
    }
    setDeliveryFee(fee);
  }, [checkoutState, checkoutLga]);

  // Helper utilities for mapping Crop Types to categories and health benefits
  const getEmojiForCrop = (cropType: string) => {
    const lower = (cropType || '').toLowerCase();
    if (lower.includes('tomato')) return '🍅';
    if (lower.includes('spinach') || lower.includes('ugu')) return '🥬';
    if (lower.includes('banana')) return '🍌';
    if (lower.includes('pepper')) return '🫑';
    if (lower.includes('yam')) return '🍠';
    if (lower.includes('carrot')) return '🥕';
    if (lower.includes('onion')) return '🧅';
    if (lower.includes('cassava')) return '🌿';
    return '🌾';
  };

  const getCategoryForCrop = (cropType: string) => {
    const lower = (cropType || '').toLowerCase();
    if (lower.includes('tomato') || lower.includes('spinach') || lower.includes('ugu') || lower.includes('pepper') || lower.includes('carrot') || lower.includes('onion')) return 'Vegetables';
    if (lower.includes('banana') || lower.includes('watermelon') || lower.includes('orange')) return 'Fruits';
    if (lower.includes('yam') || lower.includes('cassava') || lower.includes('potato')) return 'Tubers';
    return 'Spices';
  };

  const getHealthForCrop = (cropType: string) => {
    const lower = (cropType || '').toLowerCase();
    if (lower.includes('tomato')) return 'Rich in Vitamin C & lycopene. Supports heart health.';
    if (lower.includes('spinach') || lower.includes('ugu')) return 'High in iron, folate & Vitamin K. Great for blood health.';
    if (lower.includes('banana')) return 'Excellent source of potassium. Natural energy booster.';
    if (lower.includes('pepper')) return 'Vitamin C content higher than oranges. Anti-inflammatory.';
    if (lower.includes('carrot')) return 'High in beta-carotene. Supports eye health & immunity.';
    if (lower.includes('cassava') || lower.includes('yam') || lower.includes('potato')) return 'Good source of complex carbohydrates and starch.';
    return 'Provides essential vitamins and supports daily nutrition.';
  };

  // Storage integration hooks (declared above)

  useEffect(() => {
    if (!profile) return;

    // 1. Instantly load local products for responsive offline startup
    setProducts(getProducts());

    // 2. Real-time listings subscription (ONLY approved listings)
    const approvedListingsQuery = query(collection(db, 'listings'), where('status', '==', 'approved'));
    const unsubListings = onSnapshot(approvedListingsQuery, (snapshot) => {
      const dbListings = snapshot.docs.map(doc => {
        const data = doc.data();
        const cropType = data.crop_type || data.name || "Unknown Produce";
        return {
          id: doc.id,
          name: cropType,
          farmer: data.farmer_name || data.farmer || "Abuji Musa",
          state: data.region || data.state || "Lagos",
          price: Number(data.price_per_kg || data.price || 350),
          qty: Number(data.weight || data.qty || 100),
          unit: data.unit || 'kg',
          freshness: data.freshness || 95,
          rating: data.rating || 4.8,
          reviews: data.reviews || 12,
          emoji: getEmojiForCrop(cropType),
          category: data.category || getCategoryForCrop(cropType),
          health: getHealthForCrop(cropType),
          status: (data.status === 'Sold Out' || data.status === 'archived') ? 'Sold Out' : (data.status || 'Available'),
          description: data.description || `Freshly prediction-priced ${cropType} from ${data.region || "Lagos"}`,
          imageUrl: data.imageUrl || undefined
        } as StorageProduct;
      });

      setProducts(dbListings);
      localStorage.setItem('freshchain_products', JSON.stringify(dbListings));
    }, (err) => {
      console.debug("Consumer listings snapshot debug:", err);
    });

    // 3. Real-time orders subscription
    const unsubOrders = onSnapshot(collection(db, "orders"), (snapshot) => {
      const dbOrders = snapshot.docs.map(doc => doc.data() as StorageOrder);
      const localOrders = getOrders();
      const merged = [...dbOrders];
      localOrders.forEach(localO => {
        if (!merged.some(o => o.id === localO.id)) {
          merged.push(localO);
        }
      });
      localStorage.setItem('freshchain_orders', JSON.stringify(merged));

      // Sync active order state in real-time
      if (currentTrackedOrder) {
        const matched = dbOrders.find(o => o.id === currentTrackedOrder.id);
        if (matched) {
          setCurrentTrackedOrder(matched);
        }
      }
    }, (err) => {
      console.debug("Consumer orders snapshot debug:", err);
    });

    return () => {
      unsubListings();
      unsubOrders();
    };
  }, [profile, currentTrackedOrder?.id]);

  // 4. Live Rider coordinate tracking subscription (Logistics dispatch integration)
  useEffect(() => {
    if (!orderTracking || !currentTrackedOrder) return;
    const unsubRiderGps = onSnapshot(doc(db, "rider_locations", currentTrackedOrder.id), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.latitude && data.longitude) {
          setRiderGps({ lat: data.latitude, lng: data.longitude });
        }
      }
    }, (err) => {
      console.debug("Consumer rider GPS snapshot debug:", err);
    });
    return unsubRiderGps;
  }, [orderTracking, currentTrackedOrder?.id]);

  if (!isLoaded || authChecking) {
    return <MarketplaceGridSkeleton />;
  }

  const categories = ['All', 'Vegetables', 'Fruits', 'Tubers', 'Spices', 'Near Expiry', 'B2B & Subscriptions'];
  const filteredProducts = products.filter(p => {
    const matchesCat = activeCategory === 'All' || p.category === activeCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.farmer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const cartCount = Array.isArray(cart) ? cart.reduce((sum, i) => sum + (i?.qty || 0), 0) : 0;
  const cartTotal = Array.isArray(cart) ? cart.reduce((sum, i) => sum + (i?.price || 0) * (i?.qty || 0), 0) : 0;

  const addToCart = (product: { id: number | string; name: string; price: number; unit: string; farmer: string; freshness: number; emoji: string; imageUrl?: string }) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...product, qty: 1 } as CartItem];
    });

    const newToast: CartToast = {
      id: `cart-toast-${Date.now()}-${product.id}`,
      title: 'Added to Cart!',
      message: `${product.name} (₦${product.price}) added to shopping list.`,
      imageUrl: product.imageUrl || getCropImageUrl(product.name)
    };
    setCartToasts(prev => [...prev, newToast]);
    setTimeout(() => {
      setCartToasts(prev => prev.filter(t => t.id !== newToast.id));
    }, 4000);
  };

  const updateQty = (id: number | string, delta: number) => {
    setCart(prev => prev.map(i => i.id === id ? { ...i, qty: i.qty + delta } : i).filter(i => i.qty > 0));
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    localStorage.setItem('freshchain_cart', JSON.stringify(cart));
    setCartOpen(false);
    navigate('/checkout');
  };

  const handleConfirmOrderAndPay = () => {
    const items = cart.map(item => ({
      id: item.id,
      name: item.name,
      price: item.price,
      qty: item.qty,
      unit: item.unit,
      farmer: item.farmer,
      emoji: item.emoji
    }));

    const newOrder = createOrder({
      customerName: user?.fullName || 'Adebayo Johnson',
      address: `${checkoutAddress}, ${checkoutLga}, ${checkoutState} State`,
      items,
      total: cartTotal,
      deliveryFee,
      grandTotal: cartTotal + deliveryFee,
      consumerId: user?.id || 'guest_consumer'
    });

    setPaymentPendingOrder(newOrder);
    setShowPaymentCheckout(true);
  };

  const handleEscrowPaymentSuccess = (verifiedData: any) => {
    setCart([]);
    setCheckoutOpen(false);
    setShowPaymentCheckout(false);
    setPaymentPendingOrder(null);

    if (paymentPendingOrder) {
      setCurrentTrackedOrder({
        ...paymentPendingOrder,
        status: 'PENDING',
        paymentStatus: 'PAID'
      });
    }

    if (weeklySubscriptionEnabled) {
      setShowAutoPilotSuccess(true);
    } else {
      setOrderTracking(true);
    }
  };

  const handleScanQrTraceability = async () => {
    if (!qrFile) return;
    setQrScanning(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(qrFile);
      reader.onload = async () => {
        const base64Data = reader.result as string;
        try {
          const response = await fetch('/api/ai/verify-id', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageBase64: base64Data, docType: 'QR Code' }),
          });
          if (response.ok) {
            const data = await response.json();
            setQrResult(data);
          } else {
            console.error("Failed to decode QR code.");
          }
        } catch (err) {
          console.error("QR verify endpoint error:", err);
        } finally {
          setQrScanning(false);
        }
      };
    } catch (err) {
      console.error("File reading error:", err);
      setQrScanning(false);
    }
  };

  const handleSubmitDispute = async () => {
    if (!disputeFile || !disputeItem) return;
    setDisputeSubmitting(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(disputeFile);
      reader.onload = async () => {
        const base64Data = reader.result as string;
        try {
          const response = await fetch('/api/ai/verify-id', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageBase64: base64Data, docType: 'Dispute Spoiled' }),
          });
          if (response.ok) {
            const data = await response.json();
            setDisputeResult(data);
          } else {
            console.error("Failed to process dispute.");
          }
        } catch (err) {
          console.error("Dispute endpoint error:", err);
        } finally {
          setDisputeSubmitting(false);
        }
      };
    } catch (err) {
      console.error("File reading error:", err);
      setDisputeSubmitting(false);
    }
  };

  const card = `bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl`;
  const txt = `text-gray-900 dark:text-white`;
  const txtMuted = `text-gray-500 dark:text-gray-400`;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F7F8F5] dark:bg-gray-950 pb-20 md:pb-0">
      {/* Header */}
      <header className="bg-blue-700 dark:bg-blue-900 text-white sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <button 
              type="button" 
              onClick={() => navigate('/consumer')} 
              className="flex items-center gap-3 cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-white rounded-lg p-0.5"
              aria-label="FreshChain Market Home"
            >
              <div className="w-8 h-8 bg-blue-600 dark:bg-blue-800 rounded-lg flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-white" />
              </div>
              <span style={{ fontWeight: 700 }}>FreshChain Market</span>
            </button>
            <div className="hidden md:flex flex-1 max-w-md mx-6 relative">
              <label htmlFor="marketplace-search-desktop" className="sr-only">Search produce or farmers</label>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300 pointer-events-none" />
              <input 
                id="marketplace-search-desktop"
                name="search"
                type="search"
                autoComplete="off"
                value={searchQuery} 
                onChange={e => setSearchQuery(e.target.value)} 
                placeholder="Search produce, farmers..." 
                className="w-full bg-blue-600/50 dark:bg-blue-800/50 border border-blue-500 text-white placeholder-blue-300 pl-9 pr-4 py-2 rounded-xl text-sm focus:outline-none focus:bg-blue-600" 
              />
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => setOrderTracking(true)} className="hidden md:flex items-center gap-1.5 bg-blue-600 dark:bg-blue-800 px-3 py-2 rounded-lg text-sm hover:bg-blue-500 transition-all font-semibold shadow-xs">
                <Package className="w-4 h-4" /> Track Order
              </button>
              <button onClick={() => setCartOpen(true)} className="hidden md:flex relative p-2 hover:bg-blue-600 rounded-lg transition-all">
                <ShoppingBag className="w-6 h-6" />
                {cartCount > 0 && <span className="absolute -top-1 -right-1 bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">{cartCount}</span>}
              </button>
              <button 
                onClick={() => setShowNotifications(true)}
                className="relative p-2 hover:bg-blue-600 rounded-lg transition-all"
                title="Notifications"
              >
                <AnimatedBell animateOnHover className="w-5 h-5 text-white" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-blue-700 animate-pulse" />
              </button>
              <button 
                onClick={() => navigate('/consumer/profile')} 
                className="w-9 h-9 bg-blue-500 dark:bg-blue-700 rounded-full flex items-center justify-center text-white text-xs font-bold font-sans overflow-hidden border border-blue-400/30 hover:scale-105 transition-all cursor-pointer" 
                title="My Profile"
              >
                {profile?.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="Consumer Avatar" className="w-full h-full object-cover" />
                ) : (
                  initials
                )}
              </button>
            </div>
          </div>
          <div className="md:hidden mt-3 relative">
            <label htmlFor="marketplace-search-mobile" className="sr-only">Search produce or farmers</label>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-300 pointer-events-none" />
            <input 
              id="marketplace-search-mobile"
              name="search"
              type="search"
              autoComplete="off"
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
              placeholder="Search produce, farmers..." 
              className="w-full bg-blue-600/50 border border-blue-500 text-white placeholder-blue-300 pl-9 pr-4 py-2 rounded-xl text-sm focus:outline-none" 
            />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-6">
        {/* Health Tip */}
        <div className={`${card} p-5 flex items-start gap-4 border-pink-100 dark:border-pink-900`}>
          <div className="w-10 h-10 bg-pink-50 dark:bg-pink-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
            <Heart className="w-5 h-5 text-pink-500" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="text-sm text-pink-600 dark:text-pink-400 font-semibold mb-1 block">Daily Wellness Tip</span>
              <span className={`text-xs ${txtMuted}`}>From FreshChain AI</span>
            </div>
            <p className={`text-sm ${txt} leading-relaxed`}>Include 5 different colored vegetables in today's meals. Each color provides unique phytonutrients that support different aspects of your health.</p>
          </div>
        </div>

        {/* Categories */}
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap pb-2 px-1 max-w-full touch-pan-x">
          {categories.map(cat => (
            <button key={cat} onClick={() => setActiveCategory(cat)}
              className={`px-5 py-2 rounded-full whitespace-nowrap text-sm transition-all border shrink-0 ${activeCategory === cat ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : `bg-white dark:bg-gray-800 ${txt} border-gray-200 dark:border-gray-700 hover:border-blue-300`}`}>
              {cat === 'Near Expiry' ? '⚡ ' + cat : cat}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        {activeCategory !== 'Near Expiry' && (
          <>
            <div className="flex items-center justify-between">
              <h2 className={txt} style={{ fontWeight: 600, fontSize: '1.1rem' }}>{filteredProducts.length} Products {searchQuery && `for "${searchQuery}"`}</h2>
              <button className={`flex items-center gap-2 text-sm ${txtMuted} border dark:border-gray-700 px-3 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800`}>
                <Filter className="w-4 h-4" /> Filter
              </button>
            </div>
            {filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4 text-center border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-3xl bg-gray-50/50 dark:bg-gray-900/10">
                <div className="text-5xl mb-4">🌾</div>
                <h3 className={`text-lg font-bold ${txt} mb-1`}>No Products Currently Listed</h3>
                <p className={`text-xs ${txtMuted} max-w-md mb-6 leading-relaxed`}>
                  All items are sold out or no farmers have listed their produce yet. Real-time listings added via the Farmer Dashboard will appear here immediately.
                </p>
                <div className="flex flex-wrap gap-3 justify-center">
                  <span className="text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 px-3.5 py-1.5 rounded-full border border-emerald-100 dark:border-emerald-900/30">
                    💡 Hint: Open the Farmer portal and add a product to see it appear here live!
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
                {filteredProducts.map(product => (
                  <div key={product.id} className={`${card} overflow-hidden hover:shadow-lg hover:border-blue-100 dark:hover:border-blue-900 transition-all group flex flex-col justify-between`}>
                    <div>
                      <div className="relative group overflow-hidden rounded-t-2xl">
                        <button 
                          type="button" 
                          onClick={() => setViewProduct(product)}
                          className="w-full text-left h-28 sm:h-36 md:h-40 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 flex items-center justify-center cursor-pointer overflow-hidden focus:outline-none focus:ring-2 focus:ring-blue-500"
                          aria-label={`View details for ${product.name}`}
                        >
                          <img 
                            src={product.imageUrl || getCropImageUrl(product.name)} 
                            alt={product.name} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </button>
                        <button
                          onClick={(e) => toggleSaveProduct(e, String(product.id))}
                          className="absolute top-2 right-2 p-1.5 sm:p-2 rounded-full bg-white/90 dark:bg-gray-800/90 shadow-md backdrop-blur-xs hover:scale-110 active:scale-95 transition-all text-pink-500 z-10"
                          title="Save to Favorites"
                        >
                          <Heart 
                            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-colors ${
                              savedProductIds.includes(String(product.id)) 
                                ? 'fill-pink-500 text-pink-500' 
                                : 'text-gray-400 dark:text-gray-300 hover:text-pink-500'
                            }`} 
                          />
                        </button>
                      </div>
                      <div className="p-2.5 sm:p-4">
                        <div className="flex items-start justify-between mb-1 gap-1">
                          <h3 className={`${txt} font-semibold text-xs sm:text-sm line-clamp-1`}>{product.name}</h3>
                          <div className={`text-[10px] sm:text-xs px-1.5 py-0.5 rounded-full flex-shrink-0 font-semibold ${product.freshness >= 90 ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30'}`}>{product.freshness}%</div>
                        </div>
                        
                        {/* Freshness prediction countdown ticker */}
                        <div className="text-[9px] sm:text-[10px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1 mb-1 truncate">
                          <span className="relative flex h-1.5 w-1.5 shrink-0">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                          </span>
                          <span className="truncate">IoT: <strong className="font-semibold">{getFreshnessCountdown(product.freshness)}</strong></span>
                        </div>

                        <div className={`flex items-center gap-1 text-[10px] sm:text-xs ${txtMuted} mb-1.5 truncate`}><MapPin className="w-3 h-3 shrink-0" /> <span className="truncate">{product.farmer}, {product.state}</span></div>
                        <div className="flex items-center gap-1 mb-2">
                          <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-yellow-400 fill-yellow-400 shrink-0" />
                          <span className={`text-[10px] sm:text-xs ${txtMuted}`}>{product.rating} ({product.reviews})</span>
                        </div>
                      </div>
                    </div>

                    <div className="px-2.5 pb-2.5 sm:px-4 sm:pb-4 pt-0">
                      <div className="flex items-center justify-between gap-1">
                        <div>
                          <div className="flex items-baseline gap-0.5">
                            <span className="text-blue-700 dark:text-blue-400 font-extrabold text-sm sm:text-base">₦{product.price}</span>
                            <span className={`text-[10px] sm:text-xs ${txtMuted}`}>/{product.unit}</span>
                          </div>
                        </div>
                        <button onClick={() => addToCart(product)} className="bg-blue-600 text-white px-2.5 py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold hover:bg-blue-700 active:scale-95 transition-all whitespace-nowrap">
                          + Add
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Near Expiry / Rescue Food Marketplace */}
        {activeCategory === 'Near Expiry' && (
          <div className="space-y-6">
            {/* Sleek Hero Banner */}
            <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 font-bold text-lg">
                  <Zap className="w-5 h-5 text-amber-200 fill-amber-200" /> Rescue Food Marketplace
                </div>
                <p className="text-xs text-orange-100 mt-1 max-w-xl leading-relaxed">
                  These products are perfectly good but need to be sold quickly. Help reduce food waste and save up to 40%!
                </p>
              </div>
              <span className="px-3.5 py-1.5 rounded-full bg-white/20 text-white text-xs font-bold backdrop-blur-xs border border-white/20 shrink-0">
                Eat Healthy on a Budget
              </span>
            </div>

            {/* Clean Radius Toolbar */}
            <div className="bg-slate-50 dark:bg-gray-800/80 border border-slate-200 dark:border-gray-700/80 rounded-2xl p-5 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5 text-slate-800 dark:text-slate-100 font-bold text-sm">
                  <MapPin className="w-4 h-4 text-orange-600" /> Geographic Rescue Radius Circle
                </div>
                <span className="text-xs font-bold text-orange-700 dark:text-orange-400 bg-orange-100/80 dark:bg-orange-950/40 px-3 py-1 rounded-lg border border-orange-200 dark:border-orange-800/60">
                  Matching {rescueDeals.filter(d => d.distance <= rescueRadius).length} budget deals within {rescueRadius}km
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label className={`block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1`}>Your Current State</label>
                  <select 
                    value={consumerState} 
                    onChange={e => {
                      const sVal = e.target.value;
                      setConsumerState(sVal);
                      const matched = nigeriaStates.find(item => item.state === sVal);
                      if (matched && matched.cities.length > 0) {
                        setConsumerLga(matched.cities[0]);
                      }
                    }} 
                    className="w-full bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  >
                    {nigeriaStates.map(s => (
                      <option key={s.state} value={s.state}>{s.state}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1`}>Your LGA Sector</label>
                  <select 
                    value={consumerLga} 
                    onChange={e => setConsumerLga(e.target.value)} 
                    className="w-full bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  >
                    {nigeriaStates.find(s => s.state === consumerState)?.cities.map(c => (
                      <option key={c} value={c}>{c}</option>
                    )) || <option value="">Select city</option>}
                  </select>
                </div>
                <div>
                  <div className="flex justify-between items-center text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    <span>Search Radius Limit</span>
                    <span className="text-orange-600 font-bold">{rescueRadius} km</span>
                  </div>
                  <input 
                    type="range" 
                    min="2" 
                    max="25" 
                    step="1" 
                    value={rescueRadius} 
                    onChange={e => setRescueRadius(parseInt(e.target.value))} 
                    className="w-full accent-orange-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Product Cards Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 md:gap-5">
              {rescueDeals.filter(d => d.distance <= rescueRadius).map(deal => (
                <div key={deal.id} className="bg-white dark:bg-gray-800 border border-slate-200 dark:border-gray-700/80 rounded-2xl p-2.5 sm:p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between relative group">
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-extrabold bg-orange-600 text-white shadow-xs z-10">
                    {deal.discount} OFF
                  </span>

                  <div>
                    <div className="h-24 sm:h-32 rounded-xl bg-orange-50/60 dark:bg-orange-950/30 flex items-center justify-center text-4xl sm:text-5xl mb-2 sm:mb-3">
                      {deal.emoji}
                    </div>

                    <div className="flex items-center justify-between gap-1 mb-1.5 flex-wrap">
                      <span className="inline-block text-[9px] sm:text-[10px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-gray-700 px-1.5 py-0.5 rounded-md truncate">
                        📍 {deal.distance} km away
                      </span>
                      <span className="text-[9px] sm:text-[10px] text-orange-600 dark:text-orange-400 font-bold flex items-center gap-0.5">
                        <Clock className="w-3 h-3 shrink-0" /> {deal.expires}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm mb-0.5 truncate">{deal.name}</h3>
                    <p className="text-[9px] sm:text-[10px] text-slate-400 font-medium mb-2 truncate">
                      {deal.qty} • {deal.lga}
                    </p>
                  </div>

                  <div className="pt-2 sm:pt-3 border-t border-slate-100 dark:border-gray-700 flex items-center justify-between gap-1">
                    <div>
                      <span className="text-[10px] sm:text-xs text-slate-400 line-through mr-1">
                        ₦{deal.original}
                      </span>
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        ₦{deal.discounted}
                      </span>
                    </div>
                    <button 
                      onClick={() => addToCart({ id: deal.id, name: deal.name, price: deal.discounted, unit: 'kg', farmer: 'Surplus Rescue', freshness: 75, emoji: deal.emoji })} 
                      className="px-2.5 py-1.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white text-[11px] sm:text-xs font-bold rounded-xl shadow-xs transition-all whitespace-nowrap"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              ))}
              {rescueDeals.filter(d => d.distance <= rescueRadius).length === 0 && (
                <div className="col-span-3 text-center py-12">
                  <p className={txtMuted}>No surplus rescue products within your coverage circle. Increase your Search Radius slider to expand matches!</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* B2B & Subscriptions Portal Tab */}
        {activeCategory === 'B2B & Subscriptions' ? (
          <B2BInstitutionalContractsPortal
            userId={user?.id}
            userName={profile?.fullName || user?.fullName}
            isDark={isDark}
          />
        ) : (
          /* Standard Subscription Boxes on general views */
          <WeeklyFreshBox userId={user?.id} />
        )}
      </div>

      {/* Notification Drawer Modal */}
      <NotificationDrawer 
        userId={user?.id} 
        isOpen={showNotifications} 
        onClose={() => setShowNotifications(false)} 
      />

      {/* Product Detail Modal */}
      {viewProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto" onClick={() => setViewProduct(null)}>
          <div className={`${card} max-w-lg w-full max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl my-auto flex flex-col relative`} onClick={e => e.stopPropagation()}>
            <div className="bg-gray-100 dark:bg-gray-800 h-44 sm:h-56 flex items-center justify-center text-7xl rounded-t-3xl relative overflow-hidden shrink-0">
              {viewProduct.imageUrl ? (
                <img src={viewProduct.imageUrl} alt={viewProduct.name} className="w-full h-full object-cover" />
              ) : (
                viewProduct.emoji
              )}
              <button 
                onClick={() => setViewProduct(null)} 
                className="absolute top-3 right-3 p-2 bg-white/90 dark:bg-gray-800/90 rounded-full flex items-center justify-center shadow-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-all z-10 cursor-pointer"
              >
                <X className="w-5 h-5 text-gray-700 dark:text-gray-200" />
              </button>
            </div>
            <div className="p-4 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className={`${txt} font-bold text-lg sm:text-xl`}>{viewProduct.name}</h3>
                  <div className={`flex items-center gap-1.5 text-xs sm:text-sm ${txtMuted} mt-0.5`}><MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" /> {viewProduct.farmer}, {viewProduct.state}</div>
                </div>
                <div className="text-xs font-bold bg-green-100 dark:bg-green-950/60 text-green-700 dark:text-green-300 px-2.5 py-1 rounded-full border border-green-200 dark:border-green-800/50 shrink-0">
                  {viewProduct.freshness}% fresh
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => <Star key={i} className={`w-4 h-4 ${i < Math.floor(viewProduct.rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'}`} />)}
                </div>
                <span className={`text-xs ${txtMuted} font-medium`}>{viewProduct.rating} ({viewProduct.reviews} reviews)</span>
              </div>

              {viewProduct.health && (
                <div className="bg-pink-50/60 dark:bg-pink-950/30 border border-pink-100 dark:border-pink-900/50 rounded-2xl p-3.5">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Heart className="w-4 h-4 text-pink-500 fill-pink-500" />
                    <span className="text-xs font-bold text-pink-700 dark:text-pink-300">Health Benefits</span>
                  </div>
                  <p className={`text-xs ${txt} leading-relaxed`}>{viewProduct.health}</p>
                </div>
              )}

              {/* Smart Food Benefit Labels */}
              <div className="bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/50 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 mb-1">
                  <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="text-xs font-bold text-blue-800 dark:text-blue-300">Smart Food Benefit Labels</span>
                </div>
                
                <div className="space-y-2 text-xs">
                  <div className="bg-white/60 dark:bg-gray-800/60 p-2 rounded-xl">
                    <span className="font-bold text-gray-700 dark:text-gray-300 block text-[11px]">🥗 Nutritional Profile:</span>
                    <span className="text-gray-600 dark:text-gray-400 text-xs">{getSmartFoodLabels(viewProduct.name).nutritionalProfile}</span>
                  </div>
                  <div className="bg-white/60 dark:bg-gray-800/60 p-2 rounded-xl">
                    <span className="font-bold text-gray-700 dark:text-gray-300 block text-[11px]">⚠️ Allergy Parameters:</span>
                    <span className="text-gray-600 dark:text-gray-400 text-xs">{getSmartFoodLabels(viewProduct.name).allergyParameters}</span>
                  </div>
                  <div className="bg-white/60 dark:bg-gray-800/60 p-2 rounded-xl">
                    <span className="font-bold text-gray-700 dark:text-gray-300 block text-[11px]">🌡️ Optimal Storage:</span>
                    <span className="text-gray-600 dark:text-gray-400 text-xs">{getSmartFoodLabels(viewProduct.name).optimalStorage}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t dark:border-gray-800">
                <div>
                  <span className="text-2xl sm:text-3xl text-blue-700 dark:text-blue-400 font-extrabold">₦{viewProduct.price}</span>
                  <span className={`${txtMuted} text-xs sm:text-sm font-medium`}>/{viewProduct.unit}</span>
                </div>
                <button 
                  onClick={() => { addToCart(viewProduct); setViewProduct(null); }} 
                  className="bg-blue-600 hover:bg-blue-700 active:scale-95 text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl font-bold text-sm transition-all shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Sidebar / Mobile Bottom Sheet Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end md:flex-row md:justify-end">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity" onClick={() => setCartOpen(false)} />
          <div className={`relative z-10 w-full md:max-w-md bg-white dark:bg-gray-900 rounded-t-3xl md:rounded-t-none md:rounded-l-3xl max-h-[85vh] md:max-h-full h-auto md:h-full flex flex-col shadow-2xl overflow-hidden pb-16 md:pb-0`}>
            <div className={`flex items-center justify-between p-5 border-b dark:border-gray-800`}>
              <h3 className={txt} style={{ fontWeight: 700, fontSize: '1.1rem' }}>Your Cart ({cartCount} items)</h3>
              <div className="flex items-center gap-2">
                {cart.length > 0 && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button className="text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 px-2 py-1 rounded-lg transition-all cursor-pointer">
                        Clear Cart
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogPopup from="top">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Clear Cart Confirmation</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to remove all items from your shopping cart?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => setCart([])}
                          className="bg-red-600 hover:bg-red-700 text-white font-bold"
                        >
                          Clear All Items
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogPopup>
                  </AlertDialog>
                )}
                <button onClick={() => setCartOpen(false)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg cursor-pointer"><X className="w-5 h-5 text-gray-600 dark:text-gray-300" /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 && (
                <div className="text-center py-16">
                  <ShoppingBag className={`w-14 h-14 mx-auto mb-3 ${txtMuted} opacity-30`} />
                  <p className={txtMuted}>Your cart is empty</p>
                  <button onClick={() => setCartOpen(false)} className="mt-3 text-blue-600 text-sm hover:underline">Browse products</button>
                </div>
              )}
              {cart.map(item => (
                <div key={item.id} className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                  <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center bg-gray-100 dark:bg-gray-700/50 rounded-lg overflow-hidden">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-3xl">{item.emoji || '🌱'}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-sm truncate ${txt}`} style={{ fontWeight: 600 }}>{item.name}</div>
                    <div className={`text-xs ${txtMuted}`}>{item.farmer}</div>
                    <div className="text-sm text-blue-700 dark:text-blue-400 mt-0.5" style={{ fontWeight: 700 }}>₦{(item.price * item.qty).toLocaleString()}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQty(item.id, -1)} className={`w-7 h-7 bg-white dark:bg-gray-700 border dark:border-gray-600 rounded-lg flex items-center justify-center hover:bg-gray-50`}><Minus className="w-3 h-3" /></button>
                    <span className={`text-sm w-6 text-center ${txt}`} style={{ fontWeight: 600 }}>{item.qty}</span>
                    <button onClick={() => updateQty(item.id, 1)} className="w-7 h-7 bg-blue-600 text-white rounded-lg flex items-center justify-center hover:bg-blue-700"><Plus className="w-3 h-3" /></button>
                  </div>
                </div>
              ))}
            </div>
            {cart.length > 0 && (
              <div className={`border-t dark:border-gray-800 p-5 space-y-3`}>
                {/* WEEKLY AUTO-PILOT SUBSCRIPTION TOGGLE (AUTOMATION 3) */}
                <div className="bg-green-50/50 dark:bg-green-950/20 rounded-xl p-3 border border-green-100 dark:border-green-900/40 space-y-2">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={weeklySubscriptionEnabled}
                      onChange={e => setWeeklySubscriptionEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-green-600 focus:ring-green-500 border-gray-300 mt-0.5"
                    />
                    <div>
                      <span className="text-xs font-extrabold text-green-700 dark:text-green-400 flex items-center gap-1">
                        <Leaf className="w-3.5 h-3.5" /> Convert to Weekly Auto-Pilot Box
                      </span>
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                        Automatically source and deliver these fresh items every Saturday morning at the best market prices. No more manual ordering.
                      </p>
                    </div>
                  </label>
                </div>

                <div className="flex justify-between text-sm">
                  <span className={txtMuted}>Subtotal</span>
                  <span className={txt} style={{ fontWeight: 600 }}>₦{cartTotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className={txtMuted}>Delivery Fee</span>
                  <span className="text-green-600 font-semibold">₦{deliveryFee}</span>
                </div>
                <div className={`flex justify-between border-t dark:border-gray-800 pt-3`}>
                  <span className={txt} style={{ fontWeight: 700 }}>Total</span>
                  <span className={txt} style={{ fontWeight: 700, fontSize: '1.1rem' }}>₦{(cartTotal + deliveryFee).toLocaleString()}</span>
                </div>
                <button onClick={handleCheckout} className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-semibold hover:bg-blue-700 transition-all flex items-center justify-center gap-2">
                  <Truck className="w-4 h-4" /> Proceed to Checkout
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cascading Geo-Node Checkout Modal (Node 7) */}
      {checkoutOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className={`${card} max-w-md w-full shadow-2xl p-6 relative`} style={{ maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => {
                setCheckoutOpen(false);
                setShowPaymentCheckout(false);
                setPaymentPendingOrder(null);
              }} 
              className="absolute top-4 right-4 w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center hover:bg-gray-200"
            >
              <X className="w-4 h-4 text-gray-600 dark:text-gray-300" />
            </button>

            {showPaymentCheckout && paymentPendingOrder ? (
              <div className="py-2 animate-fade-in">
                <MonnifyCheckout
                  orderId={paymentPendingOrder.id}
                  amount={paymentPendingOrder.grandTotal}
                  farmerId={cart[0]?.farmer?.toLowerCase().replace(/\s+/g, '_') || "amina_ibrahim"}
                  onPaymentSuccess={handleEscrowPaymentSuccess}
                  onPaymentCancelled={() => {
                    setShowPaymentCheckout(false);
                    setPaymentPendingOrder(null);
                  }}
                />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                    <Truck className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className={txt} style={{ fontWeight: 700, fontSize: '1.2rem' }}>Delivery Address & Dispatch</h3>
                    <p className={`text-xs ${txtMuted}`}>Cascade physical location nodes to align closest Rider delivery dispatch</p>
                  </div>
                </div>

                <div className="space-y-4 mb-6">
                  <div>
                    <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>Destination State</label>
                    <select 
                      value={checkoutState} 
                      onChange={e => {
                        const sVal = e.target.value;
                        setCheckoutState(sVal);
                        const matched = nigeriaStates.find(item => item.state === sVal);
                        if (matched && matched.cities.length > 0) {
                          setCheckoutLga(matched.cities[0]);
                        }
                      }} 
                      className={`w-full border dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 bg-white dark:bg-gray-700 ${txt}`}
                    >
                      {nigeriaStates.map(s => (
                        <option key={s.state} value={s.state}>{s.state}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>Local Government Area (LGA)</label>
                    <select 
                      value={checkoutLga} 
                      onChange={e => setCheckoutLga(e.target.value)} 
                      className={`w-full border dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 bg-white dark:bg-gray-700 ${txt}`}
                    >
                      {nigeriaStates.find(s => s.state === checkoutState)?.cities.map(c => {
                        let labelSuffix = '';
                        if (checkoutState === 'Lagos') {
                          if (c === 'Ikeja') labelSuffix = ' (Same Hub • Low Fee)';
                          else labelSuffix = ' (Outer Metro)';
                        } else {
                          labelSuffix = ' (Interstate Freight)';
                        }
                        return (
                          <option key={c} value={c}>{c}{labelSuffix}</option>
                        );
                      }) || <option value="">Select city</option>}
                    </select>
                  </div>

                  <div>
                    <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>Street Address & Apartment</label>
                    <input 
                      type="text" 
                      value={checkoutAddress} 
                      onChange={e => setCheckoutAddress(e.target.value)}
                      placeholder="e.g. 14 Allen Avenue"
                      className={`w-full border dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 bg-white dark:bg-gray-700 ${txt}`}
                    />
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 space-y-2 border dark:border-gray-700 text-xs">
                    <div className="flex justify-between">
                      <span className={txtMuted}>Cart Subtotal</span>
                      <span className={`font-semibold ${txt}`}>₦{cartTotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className={txtMuted}>Dynamic Route Dispatch Fee</span>
                      <span className="text-blue-600 dark:text-blue-400 font-bold">₦{deliveryFee}</span>
                    </div>
                    <div className="flex justify-between border-t dark:border-gray-700 pt-2 font-bold text-sm">
                      <span className={txt}>Total Amount due</span>
                      <span className="text-green-600">₦{(cartTotal + deliveryFee).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={handleConfirmOrderAndPay}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/10"
                >
                  <Check className="w-4 h-4" /> Secure Order & Dispatch Rider
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Order Tracking Modal */}
      {orderTracking && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className={`${card} max-w-lg w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-gray-100 dark:border-gray-800`}>
            {/* Modal Header */}
            <div className="p-4 border-b dark:border-gray-800 flex items-center justify-between shrink-0">
              <h3 className={txt} style={{ fontWeight: 700, fontSize: '1rem' }}>Track Order {currentTrackedOrder?.id || '#4518'}</h3>
              <button onClick={() => setOrderTracking(false)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>

            {/* Scrollable Modal Body */}
            <div className="p-5 space-y-3.5 overflow-y-auto">
              {/* Escrow Banner */}
              <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 rounded-xl p-3.5 text-center space-y-2">
                <div className="flex items-center justify-center gap-1.5 text-emerald-800 dark:text-emerald-400 font-extrabold text-xs uppercase tracking-wide">
                  <span>🛡️</span> ESCROW PAYMENT SECURED
                </div>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300 leading-tight">
                  Your payment is locked in the FreshChain Escrow Ledger. Farmers are only paid when you confirm fresh delivery.
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button 
                    onClick={() => alert("💬 Receipt details formatted and dispatched directly to your registered WhatsApp number!")}
                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold rounded-md transition-colors flex items-center gap-1 shadow-2xs"
                  >
                    <MessageCircle className="w-3 h-3" /> WhatsApp
                  </button>
                  <button 
                    onClick={() => alert("✉️ SMS notification with cryptographically signed receipt dispatched to your mobile!")}
                    className="px-3 py-1 bg-white dark:bg-gray-800 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-[10px] font-semibold rounded-md hover:bg-emerald-100/50 dark:hover:bg-emerald-900/30 transition-colors shadow-2xs"
                  >
                    📲 SMS Alert
                  </button>
                </div>
              </div>

              {/* Item & Rider Info */}
              <div className="bg-blue-50/70 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="font-bold text-xs text-gray-900 dark:text-gray-100 truncate">
                    {currentTrackedOrder ? currentTrackedOrder.items.map(item => `${item.name} (${item.qty}${item.unit})`).join(', ') : 'Organic Spinach (48kg) from Amina Ibrahim'}
                  </h4>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {currentTrackedOrder?.status === 'PENDING' ? 'Awaiting rider dispatch... • Ikeja GRA' : 'ETA: 35-45 minutes • Rider: Ibrahim Suleiman • ★ 4.9'}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-600 text-white shrink-0">
                  {currentTrackedOrder?.status || 'In Transit'}
                </span>
              </div>

              {/* Cold Chain Storage Metric */}
              <div className="bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-900/40 rounded-xl px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-cyan-900 dark:text-cyan-300 flex items-center gap-1.5">
                  <Thermometer className="w-4 h-4 text-cyan-600 dark:text-cyan-400 animate-pulse" /> Cold-Chain Storage Temp:
                </span>
                <span className="font-extrabold text-cyan-700 dark:text-cyan-300 bg-cyan-100 dark:bg-cyan-900/40 px-2 py-0.5 rounded-md">
                  4°C (Compliant)
                </span>
              </div>

              {riderGps && (
                <div className="p-2.5 bg-blue-100/40 dark:bg-blue-900/20 border border-blue-200/50 dark:border-blue-800/40 rounded-xl flex items-center justify-between animate-fade-in text-xs">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-blue-600 animate-pulse" />
                    <span className="font-semibold text-blue-900 dark:text-blue-300">Live GPS Coordinates:</span>
                  </div>
                  <span className="font-mono font-medium text-blue-800 dark:text-blue-400">
                    {riderGps.lat.toFixed(4)}°N, {riderGps.lng.toFixed(4)}°E
                  </span>
                </div>
              )}

              {/* Side-by-Side Action Triggers */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button 
                  onClick={() => {
                    setQrModalOpen(true);
                    setQrResult(null);
                    setQrPreview(null);
                    setQrFile(null);
                  }} 
                  className="px-3 py-2 bg-slate-50 dark:bg-gray-800 border border-slate-200 dark:border-gray-700 hover:bg-slate-100 dark:hover:bg-gray-750 text-slate-700 dark:text-slate-200 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                >
                  <Camera className="w-3.5 h-3.5 text-blue-600" /> Scan Traceability QR
                </button>
                <button 
                  onClick={() => {
                    setDisputeItem({ id: currentTrackedOrder?.id || '#4518', name: currentTrackedOrder ? currentTrackedOrder.items.map(i => i.name).join(', ') : 'Organic Spinach' });
                    setDisputeModalOpen(true);
                    setDisputeResult(null);
                    setDisputePreview(null);
                    setDisputeFile(null);
                  }} 
                  className="px-3 py-2 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-700 dark:text-red-400 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-red-600" /> File Quality Dispute
                </button>
              </div>

              {/* Delivery Timeline */}
              <div className="relative pl-6 space-y-3.5 pt-2">
                <div className="absolute left-2.5 top-3 bottom-3 w-0.5 bg-gray-200 dark:bg-gray-700" />
                {[
                  { title: 'Order Placed', time: '10:30 AM', done: true },
                  { title: 'Picked from Farm', time: '11:15 AM', done: currentTrackedOrder ? currentTrackedOrder.status !== 'PENDING' : true },
                  { title: 'In Transit', time: '11:45 AM', done: currentTrackedOrder ? ['IN_TRANSIT', 'DELIVERED'].includes(currentTrackedOrder.status) : true },
                  { title: 'Out for Delivery', time: 'Est. 12:30 PM', done: currentTrackedOrder ? currentTrackedOrder.status === 'DELIVERED' : false },
                  { title: 'Delivered', time: 'Est. 12:45 PM', done: currentTrackedOrder ? currentTrackedOrder.status === 'DELIVERED' : false },
                ].map((step, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs relative">
                    <div className="flex items-center gap-2.5">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold z-10 -ml-6 ${
                        step.done ? 'bg-blue-600 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-400'
                      }`}>
                        {step.done ? '✓' : idx + 1}
                      </span>
                      <span className={`font-semibold ${step.done ? txt : txtMuted}`}>
                        {step.title}
                      </span>
                    </div>
                    <span className={`text-[11px] ${step.done ? 'text-blue-600 font-medium' : txtMuted}`}>
                      {step.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 flex justify-end shrink-0">
              <button
                onClick={() => setOrderTracking(false)}
                className="w-full py-2 bg-gray-900 dark:bg-black hover:bg-black text-white rounded-xl text-xs font-bold transition-all shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Traceability Modal */}
      <TraceabilityQRModal 
        isOpen={qrModalOpen} 
        onClose={() => setQrModalOpen(false)} 
        batchId={currentTrackedOrder ? `BATCH-FC-2026-${currentTrackedOrder.id}` : "BATCH-FC-2026-0722-89A"}
        customProvenance={currentTrackedOrder ? {
          farmerName: currentTrackedOrder.items?.[0]?.farmer || "Amina Ibrahim",
          cropType: currentTrackedOrder.items?.[0]?.name || "Organic Produce",
          farmLocation: "Epe Farm Hub, Lagos State (6.5841° N, 3.9834° E)",
          coldChainTemp: "4°C (Compliant)",
          escrowStatus: "Secured in FreshChain Vault"
        } : undefined}
      />

      {/* Dispute Modal */}
      {disputeModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setDisputeModalOpen(false)}>
          <div className={`${card} max-w-md w-full shadow-2xl p-6`} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className={`text-lg font-bold ${txt}`}>Submit Quality Dispute</h3>
              <button onClick={() => setDisputeModalOpen(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <p className={`text-xs ${txtMuted} mb-4`}>
              If your received produce has spoiled or has poor quality, upload a photograph. Our AI vision system will verify the freshness and trigger automated escrow refunds.
            </p>

            <div className="space-y-4">
              <div>
                <label className={`block text-xs font-semibold ${txtMuted} mb-2`}>Upload Spoiled / Damaged Produce Photo</label>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={async e => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setDisputeFile(file);
                      setIsUploadingDispute(true);
                      try {
                        const uploadRes = await uploadFile(file, "disputes");
                        if (uploadRes.success) {
                          setUploadedDisputeUrl(uploadRes.url);
                        }
                      } catch (err) {
                        console.error("Dispute upload to Supabase failed:", err);
                      } finally {
                        setIsUploadingDispute(false);
                      }
                      const reader = new FileReader();
                      reader.onloadend = () => setDisputePreview(reader.result as string);
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="hidden" 
                  id="consumer-dispute-input" 
                />
                <label htmlFor="consumer-dispute-input" className="flex flex-col items-center justify-center border-2 border-dashed border-red-200 dark:border-red-900 rounded-2xl p-6 cursor-pointer hover:bg-red-50/20 transition-all">
                  <Camera className="w-8 h-8 text-red-500 mb-2" />
                  <span className={`text-sm font-semibold ${txt}`}>{isUploadingDispute ? "Uploading to Supabase..." : "Upload Produce Photo"}</span>
                  <span className="text-xs text-gray-400 mt-1">Requires close-up showing crop quality</span>
                </label>
              </div>

              {isUploadingDispute && (
                <div className="bg-red-500/10 border border-red-500/20 text-xs text-red-700 dark:text-red-300 p-2.5 rounded-xl flex items-center gap-2 animate-pulse justify-center">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-red-600" />
                  <span>Streaming dispute photo to Supabase Storage in real-time...</span>
                </div>
              )}

              {disputePreview && (
                <div className="relative border dark:border-gray-700 rounded-xl p-2 bg-gray-50 dark:bg-gray-900/50 flex flex-col items-center justify-center">
                  <img src={disputePreview} alt="Dispute Preview" className="max-h-32 object-contain rounded-lg" />
                  <button onClick={() => { setDisputeFile(null); setDisputePreview(null); setDisputeResult(null); setUploadedDisputeUrl(null); }} className="absolute top-2 right-2 p-1 bg-red-100 text-red-600 rounded-full hover:bg-red-200">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {disputeResult && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-xs space-y-2">
                  <div className="flex justify-between items-center font-bold text-red-800 dark:text-red-300">
                    <span className="flex items-center gap-1">
                      <AlertTriangle className="w-4 h-4 text-red-500" /> AI QUALITY REJECTION APPROVED
                    </span>
                    <span>Confidence: {disputeResult.confidence}%</span>
                  </div>
                  <div className={`${txt}`}><strong className="font-semibold">Result Type:</strong> {disputeResult.fullName}</div>
                  <div className={`${txt}`}><strong className="font-semibold">Smart Ticket ID:</strong> <span className="font-mono">{disputeResult.docNumber}</span></div>
                  <div className={`${txt}`}><strong className="font-semibold">Dispute Resolution Status:</strong> <span className="bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300 px-2 py-0.5 rounded-full text-[10px] font-bold">{disputeResult.status}</span></div>
                  <p className={`${txtMuted} italic`}>"{disputeResult.extractedDetails}"</p>
                </div>
              )}

              {!disputeResult && (
                <button 
                  onClick={handleSubmitDispute}
                  disabled={disputeSubmitting || !disputeFile}
                  className="w-full bg-red-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-red-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-md shadow-red-500/10"
                >
                  {disputeSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-white border-t-transparent rounded-full animate-spin" style={{ borderWidth: 2 }} />
                      Analyzing damage degree and verifying escrow...
                    </span>
                  ) : <><AlertTriangle className="w-4 h-4" /> Submit Quality Dispute Ticket</>}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Weekly Subscription Auto-Pilot Success Modal */}
      {showAutoPilotSuccess && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowAutoPilotSuccess(false)}>
          <div className={`${card} max-w-md w-full shadow-2xl p-6 text-center space-y-4`} onClick={e => e.stopPropagation()}>
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-full flex items-center justify-center mx-auto">
              <Leaf className="w-8 h-8 animate-bounce" />
            </div>
            <h3 className={`text-xl font-black ${txt}`}>Auto-Pilot Active! 🚀</h3>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              Congratulations! Your shopping basket is now converted to an automated <strong>Weekly Fresh Box</strong> on complete auto-pilot.
            </p>
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl border dark:border-gray-700 text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className={txtMuted}>Frequency:</span>
                <span className={`font-semibold ${txt}`}>Every Saturday Morning</span>
              </div>
              <div className="flex justify-between">
                <span className={txtMuted}>Consolidated Dispatch:</span>
                <span className="text-blue-600 font-semibold">Ibrahim Suleiman (Rider)</span>
              </div>
              <div className="flex justify-between">
                <span className={txtMuted}>Auto-Billing Method:</span>
                <span className="text-green-600 font-semibold">Direct Wallet Pre-auth</span>
              </div>
            </div>
            <p className="text-[10px] text-gray-400 italic">
              "We'll automatically match the lowest local prices every Friday evening and dispatch your fresh box Saturday morning, eliminating grocery shopping stress completely."
            </p>
            <button
              onClick={() => {
                setShowAutoPilotSuccess(false);
                setOrderTracking(true);
              }}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-xl text-sm font-semibold transition-all"
            >
              Excellent, Track Initial Dispatch
            </button>
          </div>
        </div>
      )}

      {/* --- GLASSMORPHISM FLOATING BOTTOM NAVIGATION BAR FOR MOBILE --- */}
      <div className="freshchain-glass-menu consumer-glass md:hidden">
        {/* 1. Market */}
        <button
          onClick={() => {
            navigate('/consumer');
            setCartOpen(false);
            setOrderTracking(false);
          }}
          className={`freshchain-glass-item ${(location.pathname === '/consumer' || location.pathname === '/consumer/') && !cartOpen && !orderTracking ? 'active' : ''}`}
        >
          <Store />
          <span>Market</span>
        </button>

        {/* 2. Explore */}
        <button
          onClick={() => {
            navigate('/consumer/explore');
            setCartOpen(false);
            setOrderTracking(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`freshchain-glass-item ${location.pathname === '/consumer/explore' && !cartOpen && !orderTracking ? 'active' : ''}`}
        >
          <Search />
          <span>Explore</span>
        </button>

        {/* 3. Orders */}
        <button
          onClick={() => {
            navigate('/consumer/orders');
            setCartOpen(false);
            setOrderTracking(true);
          }}
          className={`freshchain-glass-item ${location.pathname === '/consumer/orders' || (orderTracking && !cartOpen) ? 'active' : ''}`}
        >
          <PackageCheck className="w-5 h-5 mb-0.5" />
          <span>Orders</span>
        </button>

        {/* 4. Cart */}
        <button
          onClick={() => {
            navigate('/consumer/cart');
            setCartOpen(true);
            setOrderTracking(false);
          }}
          className={`freshchain-glass-item ${location.pathname === '/consumer/cart' || cartOpen ? 'active' : ''}`}
        >
          <div className="relative flex items-center justify-center">
            <ShoppingCart />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-emerald-300 min-w-[16px] text-center leading-none shadow-xs">
                {cartCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>
      </div>
    </div>
  );
}
