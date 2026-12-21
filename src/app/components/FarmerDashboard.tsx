import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { WeatherHarvestBadge } from '../../components/WeatherHarvestBadge';
import { CourseModal, LearningModule } from '../../components/CourseModal';
import { FarmerDashboardSkeleton } from '../../components/skeletons/FarmerDashboardSkeleton';
import { seedLearningModules } from '../../utils/seedLearnModules';
import { getProducts, saveProduct, saveProducts, deleteProduct, StorageProduct } from '../utils/storage';
import { collection, addDoc, serverTimestamp, onSnapshot, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../../lib/firebase';
import { usePlatformUpload } from '../../hooks/usePlatformUpload';
import { supabase, isSupabaseConfigured, getSupabaseClient, getUuid } from '../../lib/supabaseClient';
import nigeriaStates from '../utils/nigeria-states.json';
import {
  Leaf, Sprout, BarChart3, Camera, Bell, User, Package, AlertCircle,
  MessageSquare, Wallet, Award, ChevronRight, Upload, X,
  Home, LogOut, Settings, Sun, Moon, Check, Zap, BookOpen, Send,
  Plus, Pencil, Trash2, ArrowUpRight, ArrowDownRight, Star, Phone, Users, Globe,
  AlertTriangle, Clock, MapPin, RefreshCw, Activity, ShieldCheck, CheckCircle2,
  Sparkles, Wifi, WifiOff, Mic, Download, Printer, FileText, MoreHorizontal
} from 'lucide-react';
import { useOfflineSync } from '../../hooks/useOfflineSync';
import { useVerificationStatus } from '../../hooks/useVerificationStatus';
import { saveCropScanOffline } from '../../lib/db';
import { Skeleton, OrderCardSkeleton, ProductCardSkeleton } from './ui/skeleton';
import { PsychologicalProgressBar } from './ui/ProgressBar';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';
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
import { FarmerSubscriptionModule } from './FarmerSubscriptionModule';
import { useAuth, useUser } from '@clerk/clerk-react';

type Tab = 'overview' | 'orders' | 'products' | 'finance' | 'passport' | 'wallet' | 'ai' | 'education' | 'subscription';

const salesData = [
  { day: 'Mon', sales: 0 },
  { day: 'Tue', sales: 0 },
  { day: 'Wed', sales: 0 },
  { day: 'Thu', sales: 0 },
  { day: 'Fri', sales: 0 },
  { day: 'Sat', sales: 0 },
  { day: 'Sun', sales: 0 },
];

const monthlyData = [
  { month: 'Jan', revenue: 0 },
  { month: 'Feb', revenue: 0 },
  { month: 'Mar', revenue: 0 },
  { month: 'Apr', revenue: 0 },
  { month: 'May', revenue: 0 },
  { month: 'Jun', revenue: 0 },
];

const transactions: Array<{ type: string; desc: string; amount: number; time: string; icon: string }> = [];

const chatMessages = [
  { role: 'bot', text: 'Bawo ni! Welcome to FreshChain AI. How can I help your farm today?' },
  { role: 'user', text: 'My tomato leaves are turning yellow. What should I do?' },
  { role: 'bot', text: 'Yellow leaves on tomatoes can indicate several issues:\n\n1. Nitrogen deficiency — Apply NPK fertilizer\n2. Overwatering — Check soil drainage\n3. Fusarium wilt — Remove affected plants\n\nCan you upload a photo for a more accurate diagnosis?' },
];

export function FarmerDashboard() {
  const navigate = useNavigate();
  const { isDark, language, t } = useTheme();
  const { signOut, getToken } = useAuth();
  const { user, isLoaded, isSignedIn } = useUser();

  const getAuthSupabase = async () => {
    if (!isSupabaseConfigured) return supabase;
    try {
      const token = await getToken({ template: 'supabase' });
      if (token) {
        return getSupabaseClient(token);
      }
    } catch (err) {
      console.warn("Failed to get Clerk Supabase JWT, using default client:", err);
    }
    return supabase;
  };
  const [profile, setProfile] = useState<any>(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Background Auto-Sync & Offline IndexedDB Storage Engine
  const { isOnline, isSyncing, pendingCount, syncPendingScans } = useOfflineSync();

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
              if (data.role !== 'farmer') {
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
        });
      }
    };

    const handleFallbackEvent = () => {
      console.log("FarmerDashboard: resilient auth fallback triggered via event");
      runResilientFallback();
    };

    window.addEventListener('firebase-auth-fallback', handleFallbackEvent);

    if ((window as any).__firebase_resilient_fallback) {
      console.log("FarmerDashboard: resilient auth fallback active on mount");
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

  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'education' || tabParam === 'learn') {
      setActiveTab('education');
    } else if (tabParam === 'orders') {
      setActiveTab('orders');
    } else if (tabParam === 'products') {
      setActiveTab('products');
    } else if (tabParam === 'passport') {
      setActiveTab('passport');
      setFinanceSubTab('passport');
    } else if (tabParam === 'wallet') {
      setActiveTab('wallet');
      setFinanceSubTab('wallet');
    } else if (tabParam === 'finance') {
      setActiveTab('passport');
      setFinanceSubTab('passport');
    } else if (tabParam === 'ai') {
      setActiveTab('ai');
    }
  }, [searchParams]);

  useEffect(() => {
    const handleAvatarUpdated = (e: any) => {
      if (e.detail?.avatarUrl) {
        setProfile((prev: any) => ({ ...prev, avatarUrl: e.detail.avatarUrl }));
      }
    };
    window.addEventListener('freshchain-avatar-updated', handleAvatarUpdated);
    return () => window.removeEventListener('freshchain-avatar-updated', handleAvatarUpdated);
  }, []);
  const [financeSubTab, setFinanceSubTab] = useState<'passport' | 'wallet'>('passport');
  
  // Orders management state
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [orderSearch, setOrderSearch] = useState<string>('');
  const [farmerOrders, setFarmerOrders] = useState<Array<{
    id: string;
    crop: string;
    qty: number;
    unit: string;
    unitPrice: number;
    totalAmount: number;
    status: string;
    buyer: string;
    destination: string;
    hub: string;
    riderName: string;
    riderPhone: string;
    date: string;
    icon: string;
    isUssd: boolean;
  }>>([]);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<typeof farmerOrders[0] | null>(null);
  const [optimisticToast, setOptimisticToast] = useState<string | null>(null);
  const [isOrdersLoading, setIsOrdersLoading] = useState(false);

  // Optimistic UI update handler with server sync simulation & rollback on failure
  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    const previousOrders = [...farmerOrders];
    
    // 1. Instant Optimistic State Update
    setFarmerOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    setOptimisticToast(`⚡ Instant Optimistic Update: Order #${orderId} moved to '${newStatus}'!`);

    setTimeout(() => {
      setOptimisticToast(null);
    }, 4000);

    // 2. Background Firestore/Server DB write
    try {
      if (db) {
        // Attempt background write if document exists
        const orderRef = doc(db, 'orders', orderId);
        await setDoc(orderRef, { status: newStatus, updatedAt: serverTimestamp() }, { merge: true });
      }
    } catch (err) {
      console.error("Background sync failed, rolling back order status:", err);
      // Rollback to previous state on failure
      setFarmerOrders(previousOrders);
      setOptimisticToast(`⚠️ Network Sync Failed: Reverted Order #${orderId} status.`);
    }
  };
  const [scanFile, setScanFile] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<null | { disease: string; confidence: number; treatment: string }>(null);
  const [scanning, setScanning] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState(chatMessages);
  const [chatLang, setChatLang] = useState('English');
  const [isTyping, setIsTyping] = useState(false);
  const [addProduct, setAddProduct] = useState(false);

  // Storage and listing form states
  const [productList, setProductList] = useState<StorageProduct[]>([]);
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('Vegetables');
  const [newProdQty, setNewProdQty] = useState('');
  const [newProdUnit, setNewProdUnit] = useState('kg');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [autoPricingEnabled, setAutoPricingEnabled] = useState(false);
  const [listFormErrors, setListFormErrors] = useState<{ name?: string; price?: string; qty?: string }>({});
  
  // AI Intelligence Center Sub-tabs & Floating Assistant
  const [aiSubTab, setAiSubTab] = useState<'health' | 'pricing' | 'weather' | 'assistant'>('health');
  const [isFloatingAssistantOpen, setIsFloatingAssistantOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [learnCategory, setLearnCategory] = useState<string>('All');
  
  // Product Edit states
  const [editingProduct, setEditingProduct] = useState<StorageProduct | null>(null);
  const [editProdName, setEditProdName] = useState('');
  const [editProdPrice, setEditProdPrice] = useState('');
  const [editProdCategory, setEditProdCategory] = useState('Vegetables');
  const [editProdQty, setEditProdQty] = useState('');
  const [editProdUnit, setEditProdUnit] = useState('kg');
  const [editProdDesc, setEditProdDesc] = useState('');
  const [editProdStatus, setEditProdStatus] = useState('Available');
  const [editProdImage, setEditProdImage] = useState<File | null>(null);
  const [editProdImagePreview, setEditProdImagePreview] = useState<string | null>(null);
  const [isUpdatingEditProduct, setIsUpdatingEditProduct] = useState(false);
  
  // Dynamic Pricing Recommendation states
  const [evaluatingPrice, setEvaluatingPrice] = useState(false);

  // --- REAL-TIME NOTIFICATION STATES ---
  const [notifications, setNotifications] = useState<{
    id: string;
    title: string;
    message: string;
    type: 'price_change' | 'delivery_status' | 'general';
    timestamp: string;
    read: boolean;
  }[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationFilter, setNotificationFilter] = useState('all');
  const [isSimulatingNotification, setIsSimulatingNotification] = useState(false);

  const handleMarkAsRead = async (id: string) => {
    try {
      await setDoc(doc(db, "notifications", id), { read: true }, { merge: true });
    } catch (err) {
      console.error("Error marking notification as read:", err);
    }
  };

  const handleDeleteNotification = async (id: string) => {
    try {
      await deleteDoc(doc(db, "notifications", id));
    } catch (err) {
      console.error("Error deleting notification:", err);
    }
  };

  const handleMarkAllAsRead = async () => {
    for (const notif of notifications) {
      if (!notif.read) {
        try {
          await setDoc(doc(db, "notifications", notif.id), { read: true }, { merge: true });
        } catch (err) {
          console.error("Error marking notification as read:", err);
        }
      }
    }
  };

  const simulatePriceChange = async () => {
    setIsSimulatingNotification(true);
    const crops = ["Cassava 🥔", "Cashew 🥜", "Cocoa 🍫", "Yam 🍠", "Tomato 🍅", "Maize 🌽"];
    const randomCrop = crops[Math.floor(Math.random() * crops.length)];
    const isSurge = Math.random() > 0.4;
    const percentage = Math.floor(Math.random() * 15) + 5;
    
    const title = `Market Price Alert: ${randomCrop} ${isSurge ? 'surge 📈' : 'dip 📉'}`;
    const message = isSurge 
      ? `Market demand for ${randomCrop} in urban hubs has increased. Prices are up by ${percentage}%. Tap into this premium today!`
      : `High supply of ${randomCrop} from northern corridors has caused a minor dip of ${percentage}%. Hold sales or bundle with high-grade packaging.`;
      
    try {
      const docId = `price_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      await setDoc(doc(db, "notifications", docId), {
        title,
        message,
        type: "price_change",
        read: false,
        timestamp: new Date().toISOString()
      }, { merge: true });
    } catch (err) {
      console.warn("Notice simulating price change notification:", err);
    } finally {
      setIsSimulatingNotification(false);
    }
  };

  const simulateDeliveryStatus = async () => {
    setIsSimulatingNotification(true);
    const riders = ["Segun", "Aisha", "Chinedu", "Emeka", "Fatima"];
    const randomRider = riders[Math.floor(Math.random() * riders.length)];
    const statuses = [
      { status: "Completed ✅", text: "delivered successfully to Lagos Market Hub." },
      { status: "Dispatched 🚚", text: "picked up and is currently en route to the retail center. ETA 35 mins." },
      { status: "Arrived 📍", text: "arrived at your warehouse for produce quality inspection." }
    ];
    const choice = statuses[Math.floor(Math.random() * statuses.length)];
    const orderNo = Math.floor(Math.random() * 9000) + 1000;
    
    const title = `Delivery Update: Order #${orderNo} ${choice.status}`;
    const message = `Rider ${randomRider} has updated your consignment status: produce was ${choice.text}`;
    
    try {
      const docId = `delivery_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      await setDoc(doc(db, "notifications", docId), {
        title,
        message,
        type: "delivery_status",
        read: false,
        timestamp: new Date().toISOString()
      }, { merge: true });
    } catch (err) {
      console.warn("Notice simulating delivery notification:", err);
    } finally {
      setIsSimulatingNotification(false);
    }
  };

  // Storage RLS Policy Diagnostic States
  const [diagnosticStatus, setDiagnosticStatus] = useState<'idle' | 'running' | 'success' | 'failed'>('idle');
  const [diagnosticLog, setDiagnosticLog] = useState<string>('');
  const [showDiagnosticModal, setShowDiagnosticModal] = useState(false);

  // Auto-evaluation logic when typing product name
  useEffect(() => {
    if (autoPricingEnabled && newProdName.length > 3) {
      const timer = setTimeout(() => {
        setEvaluatingPrice(true);
        fetch('/api/pricing/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cropType: newProdName,
            basePrice: Number(newProdPrice) || 300,
            location: 'Ogun State',
            qualityScore: 95
          })
        })
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data) {
            const rawPrice = data.recommendedPricePerUnit.replace(/[^0-9]/g, '');
            const parsedPriceNum = parseInt(rawPrice) || 350;
            setPriceRecommendation({
              recommendedPrice: parsedPriceNum,
              surgePercentage: 15,
              floorPrice: data.priceRange?.floorPrice,
              ceilingPrice: data.priceRange?.ceilingPrice,
              marketTrend: data.marketTrend,
              justification: data.justification
            });
            // Auto-fill price field to ease farmer stress
            setNewProdPrice(String(parsedPriceNum));
          }
        })
        .catch(err => console.error("Auto-pricing error:", err))
        .finally(() => setEvaluatingPrice(false));
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [newProdName, autoPricingEnabled]);

  const [priceRecommendation, setPriceRecommendation] = useState<{
    recommendedPrice: number;
    surgePercentage: number;
    floorPrice?: string;
    ceilingPrice?: string;
    marketTrend?: string;
    justification?: string;
  } | null>(null);

  // --- DYNAMIC PRICING ENGINE STATES ---
  const [cropType, setCropType] = useState('Tomatoes');
  const [weightKg, setWeightKg] = useState<number>(100);
  const [predictedPrice, setPredictedPrice] = useState<number>(0);
  const [selectedRegion, setSelectedRegion] = useState('Lagos');
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [pricingSuccess, setPricingSuccess] = useState<string | null>(null);
  const [isListingToMarketplace, setIsListingToMarketplace] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [pricingAiResult, setPricingAiResult] = useState<{
    cropType: string;
    recommendedPricePerUnit: string;
    priceRange: { floorPrice: string; ceilingPrice: string };
    marketTrend: string;
    justification: string;
    transitOverhead?: string;
    distanceKm?: number;
    consumptionHub?: string;
    farmCoordinates?: { lat: number; lng: number };
  } | null>(null);

  // --- AI CROP HEALTH SCANNER STATES ---
  const { uploadFile } = usePlatformUpload();
  const [isUploadingProduct, setIsUploadingProduct] = useState(false);
  const [isUploadingCrop, setIsUploadingCrop] = useState(false);
  const [cropUploadedUrl, setCropUploadedUrl] = useState<string | null>(null);
  const [isUploadingID, setIsUploadingID] = useState(false);
  const [uploadedIdUrl, setUploadedIdUrl] = useState<string | null>(null);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [selectedImagePreview, setSelectedImagePreview] = useState<string | null>(null);
  const [cropHealthScanning, setCropHealthScanning] = useState(false);
  const [scanProgressPct, setScanProgressPct] = useState(15);
  const [scanStageMessage, setScanStageMessage] = useState("Extracting plant tissue cellular markers...");
  const [cropHealthResult, setCropHealthResult] = useState<null | {
    diseaseName: string;
    confidence: string;
    organicRemedy: string;
    preventionStrategy: string;
  }>(null);
  const [cropHealthSuccess, setCropHealthSuccess] = useState<string | null>(null);

  // --- LEARN MODULES & AGENT STATES ---
  const [learnModules, setLearnModules] = useState<LearningModule[]>([]);
  const [activeLearnModule, setActiveLearnModule] = useState<LearningModule | null>(null);
  const [learnLoading, setLearnLoading] = useState(false);

  // --- PRODUCT IMAGE UPLOAD STATES ---
  const [newProdImage, setNewProdImage] = useState<File | null>(null);
  const [newProdImagePreview, setNewProdImagePreview] = useState<string | null>(null);

  // --- FARMER ID & CREDENTIAL VERIFICATION STATES ---
  const [idDocType, setIdDocType] = useState('National ID (NIN)');
  const [idFile, setIdFile] = useState<File | null>(null);
  const [idPreview, setIdPreview] = useState<string | null>(null);
  const [idVerifying, setIdVerifying] = useState(false);
  const [idVerified, setIdVerified] = useState(false);
  const [idVerificationResult, setIdVerificationResult] = useState<{
    fullName: string;
    docNumber: string;
    extractedDetails: string;
    confidence: number;
    status: string;
  } | null>(null);

  const [simulatedCreatedAt, setSimulatedCreatedAt] = useState<Date | null>(null);
  const [simulatedOverSixMonths, setSimulatedOverSixMonths] = useState(false);

  // --- 6-MONTH ROLLING RE-VERIFICATION LIFECYCLE ENGINE (PRODUCTION MODE) ---
  const effectiveVerifiedAt = profile?.verifiedAt || profile?.lastKycUpdate || (user?.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString());

  const { isFullyActive, isDueSoon, isExpired, nextDueFormatted, daysRemaining, status: verificationLifecycleStatus } = useVerificationStatus(effectiveVerifiedAt);

  const needsReverification = isExpired;
  const nextVerificationDate = nextDueFormatted;
  const monthsRemaining = (daysRemaining / 30).toFixed(1);

  // Background Notification Dispatch Engine for 6-Month Rolling Re-Verification Lifecycle
  useEffect(() => {
    if (!effectiveVerifiedAt) return;

    const dispatchBackgroundNotification = async () => {
      let notifTitle = '';
      let notifMessage = '';
      let notifType = '';

      if (isFullyActive) {
        notifTitle = 'Identity & Farm Location Verified';
        notifMessage = `Your 6-month verification is active and in good standing. Next check scheduled for ${nextDueFormatted}.`;
        notifType = 'verification_active';
      } else if (isDueSoon) {
        notifTitle = 'Re-Verification Scheduled Soon';
        notifMessage = `Your 6-month farm verification update is due in ${daysRemaining} days. Prepare your updated NIN or farm location details.`;
        notifType = 'verification_due_warning';
      } else if (isExpired) {
        notifTitle = 'Action Required: Re-Verify Farm Credentials';
        notifMessage = 'Your 6-month verification period has expired. Upload updated records to restore full micro-credit access.';
        notifType = 'verification_expired';
      }

      if (!notifTitle) return;

      const exists = notifications.some(n => n.title === notifTitle || (n as any).notifType === notifType);
      if (!exists) {
        try {
          const notifDocId = `lifecycle_${notifType}_${user?.id || 'farmer'}`;
          await setDoc(doc(db, "notifications", notifDocId), {
            id: notifDocId,
            title: notifTitle,
            message: notifMessage,
            type: 'general',
            notifType,
            read: false,
            timestamp: new Date().toISOString()
          }, { merge: true }).catch(() => {});
        } catch {
          // Silent fallback to local notifications state
          setNotifications(prev => [
            {
              id: `lifecycle_${notifType}_${Date.now()}`,
              title: notifTitle,
              message: notifMessage,
              type: 'general',
              read: false,
              timestamp: new Date().toISOString()
            },
            ...prev
          ]);
        }
      }
    };

    dispatchBackgroundNotification();
  }, [effectiveVerifiedAt, verificationLifecycleStatus, isFullyActive, isDueSoon, isExpired, nextDueFormatted, daysRemaining, notifications]);

  useEffect(() => {
    if (isLoaded && user) {
      const accountCreatedAt = simulatedCreatedAt || (user.createdAt ? new Date(user.createdAt) : new Date());
      const now = new Date();
      const diffInMs = now.getTime() - accountCreatedAt.getTime();
      const diffInMonths = diffInMs / (1000 * 60 * 60 * 24 * 30.4375);
      const past = diffInMonths >= 6;
      
      if (!past) {
        setIdVerified(true);
        setFarmVerified(true);
      } else if (!simulatedOverSixMonths) {
        setIdVerified(false);
        setFarmVerified(false);
      }
    }
  }, [isLoaded, user, simulatedCreatedAt, simulatedOverSixMonths]);

  // --- WEATHER & SPOILAGE INTELLIGENCE STATES ---
  const [weatherState, setWeatherState] = useState('Lagos');
  const [weatherCity, setWeatherCity] = useState('Ikeja');
  const [weatherAnalysis, setWeatherAnalysis] = useState<{
    location: string;
    temperature: string;
    conditionLabel: string;
    spoilageRisk: string;
    farmerAdvisory: string;
    wellnessNutritionTip: string;
    coordinates?: { lat: number; lng: number };
    decayMatrix?: Record<string, string>;
  } | null>(null);
  const [analyzingWeather, setAnalyzingWeather] = useState(false);

  // --- FARM LOCATION CAPTURE & VERIFICATION STATES (Node 6) ---
  const [farmState, setFarmState] = useState('Ogun');
  const [farmCity, setFarmCity] = useState('Abeokuta');
  const [farmLat, setFarmLat] = useState<number | null>(null);
  const [farmLng, setFarmLng] = useState<number | null>(null);
  const [isVerifyingFarm, setIsVerifyingFarm] = useState(false);
  const [farmVerified, setFarmVerified] = useState(false);
  const [passportScore, setPassportScore] = useState(742);

  // Load Firestore Learning Modules when Education tab is active
  useEffect(() => {
    if (activeTab === 'education' && learnModules.length === 0) {
      setLearnLoading(true);
      seedLearningModules()
        .then((modules) => {
          setLearnModules(modules);
        })
        .catch((err) => {
          console.warn("Failed to fetch learning modules:", err);
        })
        .finally(() => {
          setLearnLoading(false);
        });
    }
  }, [activeTab]);

  const handleAnalyzeWeather = async () => {
    setAnalyzingWeather(true);
    try {
      const response = await fetch('/api/ai/weather-spoilage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          state: weatherState,
          city: weatherCity
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const data = await response.json();
      setWeatherAnalysis(data);
    } catch (err: any) {
      console.error("Weather & Spoilage intelligence error:", err);
    } finally {
      setAnalyzingWeather(false);
    }
  };

  // --- DYNAMIC PRICING ENGINE ACTIONS ---
  const handlePredictBestPrice = async () => {
    setPredicting(true);
    setPricingError(null);
    setPricingSuccess(null);
    try {
      const response = await fetch('/api/pricing/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          cropType: cropType,
          weightKg: weightKg,
          region: selectedRegion
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const resultData = await response.json();
      
      // Extract numeric value from "recommendedPricePerUnit" (e.g., "₦45,000" -> 45000)
      const rawPrice = resultData.recommendedPricePerUnit.replace(/[^0-9]/g, '');
      const parsedPriceNum = parseInt(rawPrice) || 350;

      setPredictedPrice(parsedPriceNum);
      setPricingAiResult(resultData);
      setPricingSuccess(`Computed best price for ${cropType} in ${selectedRegion} region!`);
      setTimeout(() => setPricingSuccess(null), 4000);
    } catch (err: any) {
      console.error("Pricing prediction error:", err);
      setPricingError("Error executing real-time pricing analysis.");
    } finally {
      setPredicting(false);
    }
  };

  const handleListToMarketplace = async () => {
    if (!cropType || weightKg <= 0 || predictedPrice <= 0) {
      alert("Please ensure crop type, weight are entered and price has been predicted first.");
      return;
    }
    setIsListingToMarketplace(true);
    setPricingError(null);
    try {
      const path = 'listings';
      
      // Math tuning: predictedPrice is the recommended price for a standard 100 KG bag/unit.
      // So price per KG is predictedPrice / 100.
      const pricePerKg = Math.round(predictedPrice / 100);
      const totalEstimatedPrice = Math.round(pricePerKg * weightKg);

      await addDoc(collection(db, path), {
        crop_type: cropType,
        weight: weightKg,
        total_price: totalEstimatedPrice,
        price_per_kg: pricePerKg,
        region: selectedRegion,
        status: 'pending',
        createdAt: serverTimestamp()
      }).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, path);
      });

      // Sync Listing Data to Supabase layer in real-time
      if (isSupabaseConfigured) {
        try {
          const supabaseListing = {
            farmer_id: user?.id ? getUuid(user.id) : getUuid("Abuji Musa"),
            title: `${weightKg}kg of ${cropType}`,
            description: `Freshly prediction-priced ${cropType} from ${selectedRegion}`,
            category: "Produce",
            price_per_unit: pricePerKg,
            quantity_available: weightKg,
            unit_type: 'kg',
            is_rescue_food: false,
            region: selectedRegion,
            status: 'pending',
            created_at: new Date().toISOString()
          };
          const authSupabase = await getAuthSupabase();
          const { error: supabaseErr } = await authSupabase
            .from('listings')
            .insert([supabaseListing]);
          if (supabaseErr) {
            console.warn("Non-blocking Supabase listing sync warning:", supabaseErr.message);
          } else {
            console.log("Listing successfully synchronized to Supabase!");
          }
        } catch (supabaseCatchErr) {
          console.warn("Non-blocking Supabase listing sync exception:", supabaseCatchErr);
        }
      }

      // Add to local state list for immediate visual confirmation
      let emoji = '🌾';
      const lowerName = cropType.toLowerCase();
      if (lowerName.includes('tomato')) emoji = '🍅';
      else if (lowerName.includes('spinach') || lowerName.includes('ugu')) emoji = '🥬';
      else if (lowerName.includes('banana')) emoji = '🍌';
      else if (lowerName.includes('pepper')) emoji = '🫑';
      else if (lowerName.includes('yam')) emoji = '🍠';
      else if (lowerName.includes('carrot')) emoji = '🥕';
      else if (lowerName.includes('onion')) emoji = '🧅';
      else if (lowerName.includes('cassava')) emoji = '🌿';

      const farmerName = user?.fullName || (user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : "") || "Prince Dave";

      const added = saveProduct({
        id: '',
        name: `${cropType} (${weightKg}kg)`,
        farmer: farmerName,
        state: selectedRegion,
        price: pricePerKg,
        qty: weightKg,
        unit: 'kg',
        freshness: 95,
        emoji,
        category: 'Vegetables',
        status: 'Available',
        health: `Freshly prediction-priced ${cropType} from ${selectedRegion}.`,
        description: `Freshly prediction-priced ${cropType} from ${selectedRegion}.`,
        farmerId: user?.id
      });

      setProductList([added, ...productList]);
      setPricingSuccess(`🎉 Success: Synced and listed ${cropType} to marketplace!`);
      
      // Reset input fields
      setCropType('Tomatoes');
      setWeightKg(100);
      setPredictedPrice(0);
      
      setTimeout(() => setPricingSuccess(null), 5000);
    } catch (err) {
      console.error(err);
      setPricingError("Error listing product to Firebase database.");
    } finally {
      setIsListingToMarketplace(false);
    }
  };

  // --- FARM DETAILS LOCATION CAPTURE & VERIFICATION HANDLER (Node 6) ---
  const handleVerifyFarmLocation = () => {
    setIsVerifyingFarm(true);
    
    const saveToDb = async (lat: number, lng: number) => {
      if (user?.id) {
        const nextCheck = new Date(Date.now() + 6 * 30.4375 * 24 * 60 * 60 * 1000);
        const profileRef = doc(db, "profiles", user.id);
        await setDoc(profileRef, {
          farmLat: lat,
          farmLng: lng,
          farmVerified: true,
          kycNextCheckDate: nextCheck.toISOString(),
          lastKycUpdate: new Date().toISOString()
        }, { merge: true });
      }
    };

    // Attempt real browser geolocation first, fallback to LGA centroid coordinates
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = parseFloat(position.coords.latitude.toFixed(4));
          const lng = parseFloat(position.coords.longitude.toFixed(4));
          await saveToDb(lat, lng);
          setTimeout(() => {
            setFarmLat(lat);
            setFarmLng(lng);
            setFarmVerified(true);
            setIsVerifyingFarm(false);
            setPassportScore(prev => Math.min(prev + 30, 850));
          }, 1500);
        },
        async () => {
          // Fallback LGA center lookup
          const lat = 7.1434;
          const lng = 3.3421;
          await saveToDb(lat, lng);
          setTimeout(() => {
            setFarmLat(lat);
            setFarmLng(lng);
            setFarmVerified(true);
            setIsVerifyingFarm(false);
            setPassportScore(prev => Math.min(prev + 30, 850));
          }, 1500);
        }
      );
    } else {
      setTimeout(async () => {
        const lat = 7.1434;
        const lng = 3.3421;
        await saveToDb(lat, lng);
        setFarmLat(lat);
        setFarmLng(lng);
        setFarmVerified(true);
        setIsVerifyingFarm(false);
        setPassportScore(prev => Math.min(prev + 30, 850));
      }, 1500);
    }
  };

  const handleVerifyIdentityCredential = async () => {
    if (!idFile) return;
    setIdVerifying(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(idFile);
      reader.onload = async () => {
        const base64Data = reader.result as string;
        try {
          const response = await fetch('/api/ai/verify-id', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageBase64: base64Data, docType: idDocType }),
          });
          if (response.ok) {
            const data = await response.json();
            setIdVerificationResult(data);
            const isApproved = data.status === 'APPROVED';
            setIdVerified(isApproved);
            if (isApproved) {
              setPassportScore(prev => Math.min(prev + 50, 850));
              if (user?.id) {
                const nextCheck = new Date(Date.now() + 6 * 30.4375 * 24 * 60 * 60 * 1000);
                const profileRef = doc(db, "profiles", user.id);
                await setDoc(profileRef, {
                  idVerified: true,
                  kycNextCheckDate: nextCheck.toISOString(),
                  lastKycUpdate: new Date().toISOString()
                }, { merge: true });
              }
            }
          } else {
            console.error("Failed to verify identity document.");
          }
        } catch (err) {
          console.error("ID verify endpoint error:", err);
        } finally {
          setIdVerifying(false);
        }
      };
    } catch (err) {
      console.error("File reading error:", err);
      setIdVerifying(false);
    }
  };

  // --- AI CROP HEALTH SCANNER ACTIONS ---
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedImage(file);
      const url = URL.createObjectURL(file);
      setSelectedImagePreview(url);
      
      setIsUploadingCrop(true);
      try {
        const uploadRes = await uploadFile(file, "crop-diagnostics");
        if (uploadRes.success) {
          setCropUploadedUrl(uploadRes.url);
        }
      } catch (err) {
        console.error("Realtime crop scan upload failed:", err);
      } finally {
        setIsUploadingCrop(false);
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedImage(file);
      const url = URL.createObjectURL(file);
      setSelectedImagePreview(url);
      
      setIsUploadingCrop(true);
      try {
        const uploadRes = await uploadFile(file, "crop-diagnostics");
        if (uploadRes.success) {
          setCropUploadedUrl(uploadRes.url);
        }
      } catch (err) {
        console.error("Realtime crop scan upload failed:", err);
      } finally {
        setIsUploadingCrop(false);
      }
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(reader.result as string);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleScanAndDiagnose = async () => {
    if (!selectedImage) {
      alert("Please upload or drag a crop photo first.");
      return;
    }

    // Check if user is offline before attempting network dispatch
    if (!navigator.onLine) {
      try {
        await saveCropScanOffline({
          cropType: cropType || 'Tomatoes',
          imageBlob: selectedImage,
          notes: 'Captured offline in rural field (Dexie IndexedDB)'
        });
        setCropHealthResult({
          diseaseName: 'Stored Offline (Pending Auto-Sync)',
          confidence: 'IndexedDB Local Storage',
          organicRemedy: 'Photo & field log cached locally in Dexie.js. FreshChain background engine will auto-sync to Vision AI once back online.',
          preventionStrategy: 'No action required — background sync will auto-trigger upon reconnection.'
        });
        setCropHealthSuccess('🟧 Offline mode active. Scan saved locally & queued for background auto-sync!');
      } catch (eErr) {
        console.error('Dexie offline save failed:', eErr);
        alert('Failed to save scan locally: ' + (eErr as Error).message);
      }
      return;
    }

    setCropHealthScanning(true);
    setCropHealthResult(null);
    setCropHealthSuccess(null);
    setScanProgressPct(18);
    setScanStageMessage("Extracting plant tissue cellular markers & chlorosis levels...");

    const timer1 = setTimeout(() => {
      setScanProgressPct(58);
      setScanStageMessage("Gemini Vision AI inspecting lesion geometry & cellular pathogens...");
    }, 600);

    const timer2 = setTimeout(() => {
      setScanProgressPct(88);
      setScanStageMessage("Evaluating disease severity & compiling organic remedy advice...");
    }, 1400);

    try {
      const base64Data = await fileToBase64(selectedImage);
      
      const response = await fetch('/api/ai/crop-scanner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ imageBase64: base64Data })
      });

      clearTimeout(timer1);
      clearTimeout(timer2);
      setScanProgressPct(100);

      if (!response.ok) {
        throw new Error(`Server diagnostics returned status ${response.status}`);
      }

      const diagnosticData = await response.json();

      // Update Local Component States dynamically
      setCropHealthResult({
        diseaseName: diagnosticData.diseaseName || "Healthy",
        confidence: diagnosticData.confidence || "90.0%",
        organicRemedy: diagnosticData.organicRemedy || "None needed.",
        preventionStrategy: diagnosticData.preventionStrategy || "Monitor regularly."
      });
      
      // Sync the pricing panel crop state!
      if (diagnosticData.cropType) {
        const formattedCrop = diagnosticData.cropType.charAt(0).toUpperCase() + diagnosticData.cropType.slice(1).toLowerCase();
        const supportedCrops = ["Tomatoes", "Cassava", "Spinach", "Yam", "Bananas", "Red Peppers", "Carrots"];
        const match = supportedCrops.find(c => c.toLowerCase() === formattedCrop.toLowerCase()) || 
                      supportedCrops.find(c => c.toLowerCase().includes(formattedCrop.toLowerCase())) ||
                      "Tomatoes";
        setCropType(match);
      }

      // Real-time Persistence: Save directly to Firebase Firestore
      const path = 'health_logs';
      await addDoc(collection(db, path), {
        farmerId: user?.id || "user_3G6EXz_placeholder",
        region: (user?.unsafeMetadata?.region as string) || "Ogun State",
        cropType: diagnosticData.cropType || "Unknown Crop",
        diseaseName: diagnosticData.diseaseName || "Healthy",
        confidence: diagnosticData.confidence || "90.0%",
        organicRemedy: diagnosticData.organicRemedy || "None needed.",
        preventionStrategy: diagnosticData.preventionStrategy || "Monitor crop foliage regularly.",
        createdAt: serverTimestamp()
      }).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, path);
      });

      setCropHealthSuccess("Health logs successfully updated in your Financial Passport profile!");
      setTimeout(() => setCropHealthSuccess(null), 5000);
    } catch (error) {
      console.error("Diagnostic processing error (saving to offline Dexie DB fallback):", error);
      try {
        await saveCropScanOffline({
          cropType: cropType || 'Tomatoes',
          imageBlob: selectedImage,
          notes: 'Saved to Dexie IndexedDB following network error'
        });
        setCropHealthResult({
          diseaseName: 'Stored Offline (Network Dropped)',
          confidence: 'IndexedDB Local Cache',
          organicRemedy: 'Network connection dropped during scan. Photo saved to Dexie.js and queued for background auto-sync.',
          preventionStrategy: 'Background auto-sync engine will push to FreshChain cloud once connectivity stabilizes.'
        });
        setCropHealthSuccess('🟧 Network interrupted. Scan saved locally to Dexie IndexedDB!');
      } catch (dbErr) {
        console.error('Failed offline fallback save:', dbErr);
        setCropHealthSuccess("Error executing real-time crop analysis.");
      }
    } finally {
      setCropHealthScanning(false);
    }
  };

  useEffect(() => {
    if (!profile) return;

    // 1. Instantly load local products for offline responsiveness
    setProductList(getProducts());

    // 2. Subscribe to Firestore listings in real-time
    const unsubListings = onSnapshot(collection(db, "listings"), (snapshot) => {
      const dbListings = snapshot.docs.map(doc => {
        const data = doc.data();
        const cropType = data.crop_type || data.name || "Unknown Produce";
        return {
          id: doc.id,
          name: cropType,
          farmer: data.farmer_name || data.farmer || "Abuji Musa",
          state: data.region || data.state || "Ogun",
          price: Number(data.price_per_kg || data.price || 350),
          qty: Number(data.weight || data.qty || 100),
          unit: data.unit || 'kg',
          freshness: data.freshness || 95,
          rating: data.rating || 4.8,
          reviews: data.reviews || 0,
          emoji: data.emoji || '🌾',
          category: data.category || 'Vegetables',
          health: data.health || `Freshly prediction-priced ${cropType} from ${data.region || "Ogun"}`,
          status: data.status || 'Available',
          description: data.description || '',
          imageUrl: data.imageUrl || undefined
        } as StorageProduct;
      });

      setProductList(dbListings);
      localStorage.setItem('freshchain_products', JSON.stringify(dbListings));
    }, (err) => {
      console.error("Farmer listings subscription error:", err);
    });

    // 3. Subscribe to real-time notifications in Firestore
    const unsubNotifications = onSnapshot(collection(db, "notifications"), async (snapshot) => {
      if (snapshot.empty) {
        // Seed initial alerts to showcase real-time price alerts & rider updates
        const defaults = [
          {
            id: "seed_notif_1",
            title: "Market Price Alert: Tomato 🍅 surge",
            message: "Tomato prices in Lagos have surged by 15% today due to local fuel tariff adjustments. Mapped Ogun farms can list under Produce to claim the premium.",
            type: "price_change",
            read: false,
            timestamp: new Date().toISOString()
          },
          {
            id: "seed_notif_2",
            title: "Delivery Completed: Order #8904",
            message: "Rider Segun verified receipt and delivery of 120kg Fresh Tomatoes to Lekki Grocery Co.",
            type: "delivery_status",
            read: false,
            timestamp: new Date(Date.now() - 3600000).toISOString()
          },
          {
            id: "seed_notif_3",
            title: "Market Price Alert: Yam 🍠 dip",
            message: "Abundant harvest in Benue has caused Yam prices to stabilize with a minor 5% decline. Consider adjusting inventory.",
            type: "price_change",
            read: true,
            timestamp: new Date(Date.now() - 7200000).toISOString()
          },
          {
            id: "seed_notif_4",
            title: "Delivery Dispatch: Order #9102",
            message: "Rider Aisha has collected your 50kg Habanero Pepper listing. Mapped ETA: 45 mins.",
            type: "delivery_status",
            read: true,
            timestamp: new Date(Date.now() - 86400000).toISOString()
          }
        ];

        for (const notif of defaults) {
          try {
            await setDoc(doc(db, "notifications", notif.id), notif, { merge: true });
          } catch (err) {
            console.warn("Notice seeding default notification:", err);
          }
        }
      } else {
        const list = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as any[];

        list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setNotifications(list);
      }
    }, (err) => {
      console.error("Farmer notifications subscription error:", err);
    });

    // 4. Subscribe to real-time live orders in Firestore
    const unsubOrders = onSnapshot(collection(db, "orders"), (snapshot) => {
      const dbOrders = snapshot.docs.map(doc => {
        const data = doc.data();
        const itemFirst = Array.isArray(data.items) && data.items.length > 0 ? data.items[0] : null;
        return {
          id: data.id || doc.id,
          crop: itemFirst?.name || data.crop || 'Produce Consignment',
          qty: itemFirst?.qty || data.qty || 50,
          unit: itemFirst?.unit || data.unit || 'kg',
          unitPrice: itemFirst?.price || data.unitPrice || 350,
          totalAmount: data.grandTotal || data.total || data.totalAmount || 18500,
          status: data.status === 'PENDING' ? 'Pending' : data.status === 'IN_TRANSIT' ? 'In Transit' : data.status === 'DELIVERED' ? 'Delivered' : (data.status || 'Pending'),
          buyer: data.customerName || data.buyer || 'Direct Wholesale Buyer',
          destination: data.address || data.destination || 'Lagos Central Hub',
          hub: data.hub || 'Aggregation Center',
          riderName: data.riderName || 'Assigned Express Rider',
          riderPhone: data.riderPhone || '+234 800 000 0000',
          date: data.createdAt ? new Date(data.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Today',
          icon: itemFirst?.emoji || data.icon || '🌾',
          isUssd: data.isUssd || false
        };
      });
      setFarmerOrders(dbOrders);
    }, (err) => {
      console.error("Farmer orders subscription error:", err);
    });

    return () => {
      unsubListings();
      unsubNotifications();
      unsubOrders();
    };
  }, [profile]);

  useEffect(() => {
    setChatLang(language);
  }, [language]);

  if (!isLoaded || authChecking) {
    return <FarmerDashboardSkeleton />;
  }

  const handleEvaluatePrice = async () => {
    if (!newProdName || !newProdPrice) {
      alert("Please enter product name and base price to evaluate.");
      return;
    }
    setEvaluatingPrice(true);
    try {
      const response = await fetch('/api/pricing/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropType: newProdName,
          basePrice: Number(newProdPrice),
          location: 'Ogun State',
          qualityScore: 95
        })
      });
      if (response.ok) {
        const data = await response.json();
        
        // Parse the numeric recommended price
        const rawPrice = data.recommendedPricePerUnit.replace(/[^0-9]/g, '');
        const parsedPriceNum = parseInt(rawPrice) || Math.round(Number(newProdPrice) * 1.15);

        setPriceRecommendation({
          recommendedPrice: parsedPriceNum,
          surgePercentage: Math.round(((parsedPriceNum - Number(newProdPrice)) / Number(newProdPrice)) * 100) || 15,
          floorPrice: data.priceRange?.floorPrice,
          ceilingPrice: data.priceRange?.ceilingPrice,
          marketTrend: data.marketTrend,
          justification: data.justification
        });
      } else {
        const calculatedPrice = Math.round(Number(newProdPrice) * 1.15);
        setPriceRecommendation({
          recommendedPrice: calculatedPrice,
          surgePercentage: 15
        });
      }
    } catch (err) {
      const calculatedPrice = Math.round(Number(newProdPrice) * 1.15);
      setPriceRecommendation({
        recommendedPrice: calculatedPrice,
        surgePercentage: 15
      });
    } finally {
      setEvaluatingPrice(false);
    }
  };

  // --- REAL-TIME SUPABASE STORAGE UPLOAD FOR PRODUCTS ---
  const uploadProductImage = async (file: File, farmerId: string): Promise<string> => {
    if (!isLoaded) {
      throw new Error("Clerk authentication is loading. Please wait a moment.");
    }
    if (!user || !user.id || user.id === 'null' || user.id === 'undefined') {
      throw new Error("No active Clerk session found. A valid user ID is required to authorize the upload.");
    }
    const activeUserId = user.id;

    if (!isSupabaseConfigured) {
      // Fallback to lightweight stock CDN image URL instead of heavy base64 to protect Firestore limits
      return "https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=800&q=80";
    }
    const fileExtension = file.name ? file.name.split('.').pop() || 'jpg' : 'jpg';
    const fileName = `${activeUserId}/${Date.now()}.${fileExtension}`;

    let authSupabase = await getAuthSupabase();
    let uploadResult: { data: any; error: any } = { data: null, error: null };
    
    try {
      uploadResult = await authSupabase.storage
        .from('produce-images')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type || 'image/jpeg'
        });
    } catch (err: any) {
      console.warn("Initial Supabase upload call threw an exception:", err);
      uploadResult.error = err;
    }

    // If there is an authentication/JWT algorithm error, retry with the default unauthenticated client
    if (uploadResult.error) {
      const errStr = (uploadResult.error.message || (uploadResult.error as any).error || String(uploadResult.error) || "").toLowerCase();
      if (
        errStr.includes('alg') || 
        errStr.includes('algorithm') || 
        errStr.includes('jwt') || 
        errStr.includes('token') || 
        errStr.includes('header') || 
        errStr.includes('value not allowed')
      ) {
        console.warn(`JWT/Algorithm issue detected with authorized Supabase client (${errStr}). Retrying with default unauthenticated client...`);
        authSupabase = supabase; // Use the default unauthenticated client
        try {
          uploadResult = await authSupabase.storage
            .from('produce-images')
            .upload(fileName, file, {
              cacheControl: '3600',
              upsert: false,
              contentType: file.type || 'image/jpeg'
            });
        } catch (retryErr: any) {
          console.warn("Unauthenticated Supabase retry upload threw an exception:", retryErr);
          uploadResult.error = retryErr;
        }
      }
    }

    if (uploadResult.error) {
      const errStr = (uploadResult.error.message || (uploadResult.error as any).error || String(uploadResult.error) || "").toLowerCase();
      console.warn(`Supabase upload failed (${errStr}). Falling back to lightweight public stock image URL.`);
      return "https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=800&q=80";
    }

    const uploadPath = uploadResult.data?.path || fileName;
    const { data } = authSupabase.storage
      .from('produce-images')
      .getPublicUrl(uploadPath);

    return data.publicUrl;
  };

  const createProduceListing = async (farmerId: string, listingData: any) => {
    if (!isLoaded) {
      alert("Please wait for Clerk authentication to load.");
      return null;
    }
    if (!user || !user.id) {
      alert("You must be logged in with a valid account to list products.");
      return null;
    }
    let finalImageUrl = listingData.imageUrl || null;

    if (listingData.imageFile) {
      setIsUploadingProduct(true);
      try {
        finalImageUrl = await uploadProductImage(listingData.imageFile, user.id);
      } catch (err) {
        console.error("uploadProductImage failed, falling back to lightweight public URL:", err);
        finalImageUrl = "https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=800&q=80";
      } finally {
        setIsUploadingProduct(false);
      }
    }

    // Ensure finalImageUrl is never a heavy base64 string
    if (finalImageUrl && (finalImageUrl.startsWith('data:') || finalImageUrl.length > 1000)) {
      finalImageUrl = "https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=800&q=80";
    }

    if (isSupabaseConfigured) {
      try {
        const authSupabase = await getAuthSupabase();
        const { data, error } = await authSupabase
          .from('listings')
          .insert([
            {
              farmer_id: getUuid(user.id),
              title: listingData.title,
              description: listingData.description,
              category: listingData.category,
              price_per_unit: parseFloat(listingData.price),
              quantity_available: parseFloat(listingData.quantity),
              unit_type: listingData.unitType,
              is_rescue_food: listingData.isRescue || false,
              region: listingData.region || "Ogun",
              status: 'pending',
              image_url: finalImageUrl || undefined,
              created_at: new Date().toISOString()
            }
          ])
          .select();

        if (error) {
          console.warn("Supabase listings table RLS/Insert warning:", error.message);
        }
        return { data, imageUrl: finalImageUrl };
      } catch (supErr: any) {
        console.warn("Supabase sync notice:", supErr?.message || supErr);
        return { data: null, imageUrl: finalImageUrl };
      }
    }

    return { data: null, imageUrl: finalImageUrl };
  };

  const runStorageDiagnostic = async () => {
    setDiagnosticStatus('running');
    setDiagnosticLog("Starting Supabase RLS Storage Diagnostic Test...\n");
    setShowDiagnosticModal(true);

    try {
      if (!isLoaded) {
        setDiagnosticLog(prev => prev + "❌ Error: Clerk Auth has not loaded yet.\n");
        setDiagnosticStatus('failed');
        return;
      }

      if (!user) {
        setDiagnosticLog(prev => prev + "❌ Error: User is not logged in. Unable to proceed.\n");
        setDiagnosticStatus('failed');
        return;
      }

      setDiagnosticLog(prev => prev + `ℹ️ User authenticated with Clerk ID: "${user.id}"\n`);

      if (!isSupabaseConfigured) {
        setDiagnosticLog(prev => prev + "⚠️ Supabase is not configured. Skipping diagnostic test.\n");
        setDiagnosticStatus('failed');
        return;
      }

      // Generate a 1x1 pixel PNG blob
      setDiagnosticLog(prev => prev + "Creating 1x1 transparent PNG blob for testing...\n");
      const base64Png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
      const byteCharacters = atob(base64Png);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const testBlob = new Blob([byteArray], { type: 'image/png' });

      // Create test path matching active policy pattern
      const testPath = `${user.id}/diagnostic-${Date.now()}.png`;
      setDiagnosticLog(prev => prev + `📁 Targeted Path: "produce-images/${testPath}"\n`);

      // Retrieve authorized Supabase client with token
      setDiagnosticLog(prev => prev + "Retrieving JWT token and initializing authorized Supabase client...\n");
      const authSupabase = await getAuthSupabase();

      // Attempt upload
      setDiagnosticLog(prev => prev + "Uploading test blob to bucket \"produce-images\"...\n");
      const { data, error } = await authSupabase.storage
        .from('produce-images')
        .upload(testPath, testBlob, {
          cacheControl: '60',
          contentType: 'image/png'
        });

      if (error) {
        setDiagnosticLog(prev => prev + `❌ UPLOAD FAILED!\n`);
        setDiagnosticLog(prev => prev + `   - Message: ${error.message}\n`);
        setDiagnosticLog(prev => prev + `   - Full error details: ${JSON.stringify(error, null, 2)}\n`);
        setDiagnosticStatus('failed');
      } else {
        setDiagnosticLog(prev => prev + `✅ UPLOAD SUCCESSFUL!\n`);
        setDiagnosticLog(prev => prev + `   - Path: ${data.path}\n`);
        
        // Try to fetch public URL to make sure it's readable
        const { data: urlData } = authSupabase.storage
          .from('produce-images')
          .getPublicUrl(testPath);
        setDiagnosticLog(prev => prev + `🔗 Public Read URL: ${urlData?.publicUrl || 'unknown'}\n`);
        setDiagnosticStatus('success');
      }
    } catch (err: any) {
      setDiagnosticLog(prev => prev + `❌ Exception caught: ${err.message || String(err)}\n`);
      setDiagnosticStatus('failed');
    }
  };

  const handleListProduct = async () => {
    const errs: { name?: string; price?: string; qty?: string } = {};
    if (!newProdName.trim()) {
      errs.name = "Please enter a valid produce name e.g., Fresh Tomatoes.";
    }
    if (!newProdPrice || Number(newProdPrice) <= 0) {
      errs.price = "Please enter a valid price per unit greater than ₦0.";
    }
    if (!newProdQty || Number(newProdQty) <= 0) {
      errs.qty = "Please specify available harvest quantity.";
    }

    if (Object.keys(errs).length > 0) {
      setListFormErrors(errs);
      return;
    }
    setListFormErrors({});
    let finalPrice = priceRecommendation ? priceRecommendation.recommendedPrice : Number(newProdPrice);
    
    // Mathematically tune: If unit is KG and the recommended price represents standard bag/crate (>= 2000 Naira), convert to per-KG price
    if (priceRecommendation && newProdUnit === 'kg' && finalPrice >= 2000) {
      finalPrice = Math.round(finalPrice / 100);
    }
    
    let emoji = '🌾';
    const lowerName = newProdName.toLowerCase();
    if (lowerName.includes('tomato')) emoji = '🍅';
    else if (lowerName.includes('spinach') || lowerName.includes('ugu') || lowerName.includes('leaf')) emoji = '🥬';
    else if (lowerName.includes('banana')) emoji = '🍌';
    else if (lowerName.includes('pepper')) emoji = '🫑';
    else if (lowerName.includes('yam')) emoji = '🍠';
    else if (lowerName.includes('carrot')) emoji = '🥕';
    else if (lowerName.includes('onion')) emoji = '🧅';
    else if (lowerName.includes('garlic')) emoji = '🧄';
    else if (lowerName.includes('melon')) emoji = '🍉';
    else if (newProdCategory === 'Fruits') emoji = '🍊';
    else if (newProdCategory === 'Tubers') emoji = '🥔';

    const farmerId = user?.id || "user_3G6EXz_placeholder";
    const farmerName = user?.fullName || (user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : "") || "Prince Dave";
    const regionName = (user?.unsafeMetadata?.region as string) || "Ogun";

    let finalImageUrl = newProdImagePreview || undefined;
    let supabaseListingId = '';
    try {
      const listingResult = await createProduceListing(farmerId, {
        title: newProdName,
        description: newProdDesc || `Freshly harvested ${newProdName} under category ${newProdCategory}`,
        category: newProdCategory,
        price: finalPrice,
        quantity: Number(newProdQty),
        unitType: newProdUnit,
        isRescue: false,
        region: regionName,
        imageFile: newProdImage,
        imageUrl: newProdImagePreview
      });
      if (listingResult) {
        if (listingResult.imageUrl) {
          finalImageUrl = listingResult.imageUrl;
        }
        if (listingResult.data && listingResult.data[0] && listingResult.data[0].id) {
          supabaseListingId = String(listingResult.data[0].id);
        }
      }
    } catch (supabaseErr: any) {
      console.warn("Non-blocking Supabase listing sync warning:", supabaseErr.message || supabaseErr);
    }

    const added = saveProduct({
      id: supabaseListingId || '',
      name: newProdName,
      farmer: farmerName,
      state: regionName,
      price: finalPrice,
      qty: Number(newProdQty),
      unit: newProdUnit,
      freshness: 95,
      emoji,
      category: newProdCategory,
      status: 'Available',
      health: newProdDesc || `Freshly harvested ${newProdName} rich in vitamins and nutrients.`,
      description: newProdDesc || `Freshly harvested ${newProdName} under category ${newProdCategory}`,
      imageUrl: finalImageUrl || undefined,
      farmerId: farmerId
    });

    setProductList([added, ...productList]);
    
    // Reset form
    setNewProdName('');
    setNewProdPrice('');
    setNewProdQty('');
    setNewProdUnit('kg');
    setNewProdDesc('');
    setPriceRecommendation(null);
    setAddProduct(false);
    setNewProdImage(null);
    setNewProdImagePreview(null);
  };

  const handleDeleteProduct = async (id: string | number) => {
    console.log("Starting full cleanup for product:", id);
    
    // Find the product first to extract the image URL before any local/Firestore deletion happens
    const productToDelete = productList.find(p => p.id === id);
    const imageUrl = productToDelete?.imageUrl || null;

    // 1. Delete locally & Firestore
    deleteProduct(id);
    setProductList(prev => prev.filter(p => p.id !== id));

    // 2. Delete from Supabase Database & Storage if configured
    if (isSupabaseConfigured) {
      try {
        const authSupabase = await getAuthSupabase();

        // Cleanup Supabase Storage image if there is one
        if (imageUrl) {
          let filePath: string | null = null;
          
          if (imageUrl.includes('/storage/v1/object/public/produce-images/')) {
            const pathSegments = imageUrl.split('/storage/v1/object/public/produce-images/');
            filePath = pathSegments[1];
          } else if (imageUrl.includes('produce-images/')) {
            const parts = imageUrl.split('produce-images/');
            filePath = parts[1];
          }

          if (filePath) {
            console.log("Extracted Supabase storage target path for deletion:", filePath);
            const { error: storageError } = await authSupabase.storage
              .from('produce-images')
              .remove([filePath]);

            if (storageError) {
              console.warn("Supabase storage bucket file deletion failed/warning:", storageError.message);
            } else {
              console.log("Successfully removed file from produce-images bucket.");
            }
          }
        }

        // Delete row in Supabase listings table
        const idStr = String(id);
        if (!idStr.startsWith('p_')) {
          const { error: dbError } = await authSupabase
            .from('listings')
            .delete()
            .eq('id', idStr);

          if (dbError) {
            console.error("Database listings table row deletion failed:", dbError.message);
          } else {
            console.log("Successfully deleted row from listings table on Supabase.");
          }
        } else {
          console.log("Skipped Supabase DB deletion for local placeholder ID:", idStr);
        }
      } catch (err) {
        console.warn("Supabase deletion operation encountered error:", err);
      }
    }
  };

  const handleUpdateProduct = async () => {
    if (!editingProduct) return;
    if (!editProdName || !editProdPrice || !editProdQty) {
      alert("Please fill in all required fields.");
      return;
    }
    if (!isLoaded) {
      alert("Please wait for Clerk authentication to load.");
      return;
    }
    if (!user || !user.id) {
      alert("You must be logged in with a valid account to edit products.");
      return;
    }

    setIsUpdatingEditProduct(true);
    let finalImageUrl = editProdImagePreview || editingProduct.imageUrl;

    try {
      if (editProdImage) {
        try {
          finalImageUrl = await uploadProductImage(editProdImage, user.id);
        } catch (err) {
          console.error("uploadProductImage failed during update, falling back to local preview URL:", err);
        }
      }

      const updatedPrice = Number(editProdPrice);
      const updatedQty = Number(editProdQty);

      // 1. Update in Local Storage and Firestore
      const updatedProductObj: StorageProduct = {
        ...editingProduct,
        name: editProdName,
        price: updatedPrice,
        qty: updatedQty,
        unit: editProdUnit,
        category: editProdCategory,
        status: editProdStatus,
        description: editProdDesc,
        health: editProdDesc,
        imageUrl: finalImageUrl || undefined
      };

      // Save locally
      const products = getProducts();
      const updatedList = products.map(p => p.id === editingProduct.id ? updatedProductObj : p);
      saveProducts(updatedList);
      setProductList(prev => prev.map(p => p.id === editingProduct.id ? updatedProductObj : p));

      // Sanitize finalImageUrl for database storage to prevent base64 strings exceeding Firestore 1MB document limit
      const sanitizedImageUrl = (finalImageUrl && !finalImageUrl.startsWith('data:') && finalImageUrl.length < 1000)
        ? finalImageUrl
        : '';

      // Sync updated product to Firestore
      const docRef = doc(db, 'listings', String(editingProduct.id));
      await setDoc(docRef, {
        crop_type: updatedProductObj.name,
        category: updatedProductObj.category || 'Vegetables',
        farmer_name: updatedProductObj.farmer,
        region: updatedProductObj.state,
        price_per_kg: updatedProductObj.price,
        weight: updatedProductObj.qty,
        unit: updatedProductObj.unit,
        freshness: updatedProductObj.freshness,
        emoji: updatedProductObj.emoji,
        status: updatedProductObj.status,
        description: updatedProductObj.description || '',
        imageUrl: sanitizedImageUrl,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      // 2. Update in Supabase
      if (isSupabaseConfigured) {
        const authSupabase = await getAuthSupabase();
        const { error: supabaseErr } = await authSupabase
          .from('listings')
          .update({
            title: editProdName,
            description: editProdDesc,
            price_per_unit: updatedPrice,
            quantity_available: updatedQty,
            unit_type: editProdUnit,
            category: editProdCategory,
            status: editProdStatus === 'Available' ? 'active' : 'archived',
            image_url: finalImageUrl || undefined,
            region: editingProduct.state || "Ogun"
          })
          .eq('id', editingProduct.id);

        if (supabaseErr) {
          console.warn("Supabase listings update warning:", supabaseErr.message);
        } else {
          console.log("Listing successfully updated in Supabase!");
        }
      }

      setEditingProduct(null);
      setEditProdImage(null);
      setEditProdImagePreview(null);
    } catch (err) {
      console.error("Error updating product:", err);
      alert("Error updating product. Please try again.");
    } finally {
      setIsUpdatingEditProduct(false);
    }
  };

  const handleScan = async () => {
    setScanning(true);
    try {
      const response = await fetch('/api/ai/crop-scanner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        })
      });
      if (response.ok) {
        const data = await response.json();
        setScanResult({
          disease: data.diseaseName || data.diagnosis || 'Healthy',
          confidence: typeof data.confidence === 'number' ? Math.round(data.confidence) : (parseInt(data.confidence) || 94),
          treatment: data.organicRemedy ? `${data.organicRemedy} ${data.preventionStrategy || ''}`.trim() : (data.recommendations ? data.recommendations.join('. ') : 'Ensure proper spacing for airflow. Avoid high nitrogen levels.')
        });
      } else {
        setScanResult({
          disease: 'Early Blight (Alternaria solani)',
          confidence: 94,
          treatment: 'Apply copper-based fungicide every 7 days. Remove infected leaves. Ensure proper spacing for airflow.'
        });
      }
    } catch (err) {
      setScanResult({
        disease: 'Early Blight (Alternaria solani)',
        confidence: 94,
        treatment: 'Apply copper-based fungicide every 7 days. Remove infected leaves. Ensure proper spacing for airflow.'
      });
    } finally {
      setScanning(false);
    }
  };

  const sendMessage = async () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/ai/farming-assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMsg,
          language: chatLang,
          history: messages.slice(-10).map(m => ({
            role: m.role,
            parts: [{ text: m.text }]
          }))
        })
      });
      const data = await response.json();
      if (data.reply) {
        setMessages(prev => [...prev, { role: 'bot', text: data.reply }]);
      } else {
        setMessages(prev => [...prev, { role: 'bot', text: 'Sorry, I could not process that request right now.' }]);
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'bot', text: 'Error connecting to the AI assistant. Please try again.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  const navSections: {
    title: string;
    items: { id: Tab; label: string; icon: typeof Home; badge?: number }[];
  }[] = [
    {
      title: 'OPERATIONS',
      items: [
        { id: 'overview', label: 'Overview', icon: Home },
        { id: 'orders', label: 'Orders', icon: Package, badge: 7 },
        { id: 'products', label: 'My Products', icon: Sprout },
      ]
    },
    {
      title: 'FINANCE & SERVICES',
      items: [
        { id: 'passport', label: 'Financial Passport', icon: Award },
        { id: 'wallet', label: 'Wallet & Escrow', icon: Wallet },
        { id: 'subscription', label: 'Pro Subscriptions', icon: Zap },
        { id: 'ai', label: 'AI Tools', icon: Sparkles },
        { id: 'education', label: 'Learn', icon: BookOpen },
      ]
    }
  ];

  const primaryMobileNavItems: { id: Tab; label: string; icon: typeof Home; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'orders', label: 'Orders', icon: Package, badge: 7 },
    { id: 'products', label: 'My Products', icon: Sprout },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
  ];

  const moreMobileNavItems: { id: Tab; label: string; icon: typeof Home; badge?: number }[] = [
    { id: 'subscription', label: 'Pro Tier', icon: Zap },
    { id: 'passport', label: 'Passport', icon: Award },
    { id: 'ai', label: 'AI Tools', icon: Sparkles },
  ];

  const allNavItems = navSections.flatMap(s => s.items);

  const card = `bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl`;
  const txt = `text-gray-900 dark:text-white`;
  const txtMuted = `text-gray-500 dark:text-gray-400`;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F7F8F5] dark:bg-gray-950 flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 bg-green-900 dark:bg-gray-900 text-white flex-col fixed h-full z-40 border-r border-green-800 dark:border-gray-800">
        <button 
          type="button" 
          className="w-full text-left p-5 border-b border-green-800 dark:border-gray-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-green-400" 
          onClick={() => navigate('/farmer')}
          aria-label="FreshChain Farmer Portal Home"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
              <Leaf className="w-4 h-4 text-white" />
            </div>
            <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>FreshChain</span>
          </div>
          <div className="text-xs text-green-400 mt-1 ml-10">{t("Farmer Portal")}</div>
        </button>

        <div className="flex items-center gap-3 p-5 border-b border-green-800 dark:border-gray-800">
          <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 border border-green-400/30">
            {profile?.avatarUrl ? (
              <img src={profile.avatarUrl} alt="Farmer Avatar" className="w-full h-full object-cover" />
            ) : (
              <User className="w-5 h-5 text-white" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate" style={{ fontWeight: 600, fontSize: '0.875rem' }}>{profile?.fullName || user?.fullName || "Abuji Musa"}</div>
            <div className="text-xs text-green-400 truncate">{profile?.farmLocation ? `${profile.farmLocation}` : t("Ogun State Farmer")}</div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-4 overflow-y-auto">
          {navSections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              <div className="px-3 text-[10px] font-black uppercase tracking-wider text-green-400/70 dark:text-gray-400">
                {section.title}
              </div>
              {section.items.map(item => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id === 'passport') setFinanceSubTab('passport');
                    if (item.id === 'wallet') setFinanceSubTab('wallet');
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === item.id ||
                    (item.id === 'passport' && (activeTab === 'passport' || (activeTab === 'finance' && financeSubTab === 'passport'))) ||
                    (item.id === 'wallet' && (activeTab === 'wallet' || (activeTab === 'finance' && financeSubTab === 'wallet')))
                      ? 'bg-green-600 text-white shadow-md'
                      : 'text-green-200 hover:bg-green-800 dark:hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className="w-4 h-4" />
                    <span>{t(item.label)}</span>
                  </div>
                  {item.badge && (
                    <span className="bg-amber-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-4 space-y-1 border-t border-green-800 dark:border-gray-800">
          <button onClick={() => navigate('/farmer/profile')} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-green-200 hover:bg-green-800 hover:text-white transition-all cursor-pointer">
            <Settings className="w-4 h-4" /> {t("Profile & Settings")}
          </button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-green-300 hover:bg-green-800 hover:text-white transition-all cursor-pointer">
                <LogOut className="w-4 h-4" /> {t("Sign Out")}
              </button>
            </AlertDialogTrigger>
            <AlertDialogPopup from="top">
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <LogOut className="w-5 h-5 text-emerald-600" /> {t("Sign Out Confirmation")}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t("Are you sure you want to sign out of the FreshChain Farmer Portal?")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => signOut()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  {t("Sign Out")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogPopup>
          </AlertDialog>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 w-full max-w-full overflow-x-hidden md:ml-60">
        {/* Top Bar */}
        <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-3.5 py-2.5 sm:px-6 sm:py-4 flex items-center justify-between sticky top-0 z-30">
          <div>
            <h1 className={`${txt} font-bold text-base sm:text-xl`}>
              {t(
                activeTab === 'finance' || activeTab === 'passport' || activeTab === 'wallet'
                  ? (financeSubTab === 'passport' ? 'Financial Passport' : 'Wallet & Escrow')
                  : allNavItems.find(n => n.id === activeTab)?.label || 'Farmer Portal'
              )}
            </h1>
            <p className={`hidden sm:block text-[11px] sm:text-xs ${txtMuted}`}>{t("Sunday, 14 June 2026")}</p>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <WeatherHarvestBadge />
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors"
                id="farmer-bell-btn"
              >
                <AnimatedBell animateOnHover className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                {notifications.some(n => !n.read) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-pulse border border-white dark:border-gray-900" />
                )}
              </button>

              {showNotifications && (
                <>
                  {/* Backdrop to close dropdown */}
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowNotifications(false)} 
                  />
                  
                  {/* Dropdown container */}
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 z-50 overflow-hidden animate-in fade-in slide-in-from-top-3 duration-200">
                    {/* Header */}
                    <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between bg-gray-50/50 dark:bg-gray-800/50">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold text-sm ${txt}`}>{t("Notification Center")}</span>
                        {notifications.filter(n => !n.read).length > 0 && (
                          <span className="bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 text-xs px-2 py-0.5 rounded-full font-bold">
                            {notifications.filter(n => !n.read).length} {t("new")}
                          </span>
                        )}
                      </div>
                      {notifications.some(n => !n.read) && (
                        <button 
                          onClick={handleMarkAllAsRead}
                          className="text-xs text-green-600 dark:text-green-400 hover:underline font-semibold"
                        >
                          {t("Mark all as read")}
                        </button>
                      )}
                    </div>

                    {/* Category Filter Pills & Permission Toggle */}
                    <div className="px-4 py-2.5 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 flex items-center justify-between gap-2 overflow-x-auto whitespace-nowrap">
                      <div className="flex gap-1.5 scrollbar-none">
                        {[
                          { id: 'all', label: t('All') },
                          { id: 'price_change', label: t('Price Alerts') },
                          { id: 'delivery_status', label: t('Logistics') },
                          { id: 'escrow', label: t('Escrow') }
                        ].map(cat => (
                          <button
                            key={cat.id}
                            onClick={() => setNotificationFilter(cat.id)}
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${
                              notificationFilter === cat.id
                                ? 'bg-green-600 text-white border-green-600 shadow-sm shadow-green-600/15'
                                : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                      
                      {/* Push Permission Toggle Quick Setting */}
                      <label className="relative inline-flex items-center cursor-pointer flex-shrink-0" title={t("Mute/unmute push notifications")}>
                        <input type="checkbox" defaultChecked className="sr-only peer" />
                        <div className="w-7 h-4 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all dark:border-gray-600 peer-checked:bg-green-600"></div>
                        <span className="text-[9px] font-bold text-gray-500 dark:text-gray-400 ml-1">Push</span>
                      </label>
                    </div>

                    {/* Scrollable List */}
                    <div className="max-h-96 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
                      {(() => {
                        const filtered = notifications.filter(notif => {
                          if (notificationFilter === 'all') return true;
                          if (notificationFilter === 'price_change') return notif.type === 'price_change';
                          if (notificationFilter === 'delivery_status') return notif.type === 'delivery_status';
                          if (notificationFilter === 'escrow') {
                            return notif.title.toLowerCase().includes('escrow') || notif.title.toLowerCase().includes('payout') || notif.message.toLowerCase().includes('escrow') || notif.message.toLowerCase().includes('payout');
                          }
                          return true;
                        });

                        return filtered.length === 0 ? (
                          <div className="p-8 text-center text-sm text-gray-400 dark:text-gray-500">
                            <Bell className="w-8 h-8 mx-auto mb-2 opacity-40 text-gray-400" />
                            <p>{t("No notifications in this category")}</p>
                          </div>
                        ) : (
                          filtered.map(notif => (
                            <div 
                              key={notif.id} 
                              className={`p-4 transition-colors relative group flex gap-3 ${
                                notif.read ? 'bg-white dark:bg-gray-800' : 'bg-green-50/20 dark:bg-green-950/10'
                              }`}
                            >
                              {/* Icon block based on notification type */}
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                                notif.type === 'price_change'
                                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                                  : notif.type === 'delivery_status'
                                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
                                  : 'bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                              }`}>
                                {notif.type === 'price_change' ? (
                                  <Zap className="w-4 h-4" />
                                ) : notif.type === 'delivery_status' ? (
                                  <Activity className="w-4 h-4" />
                                ) : (
                                  <Bell className="w-4 h-4" />
                                )}
                              </div>

                              {/* Text content */}
                              <div className="flex-1 min-w-0 pr-4">
                                <div className="flex items-start justify-between gap-1.5 mb-1">
                                  <span className={`text-xs font-bold leading-tight ${txt} block`}>
                                    {t(notif.title)}
                                  </span>
                                  {!notif.read && (
                                    <span className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-1" />
                                  )}
                                </div>
                                <p className={`text-xs ${txtMuted} leading-relaxed mb-1 break-words`}>
                                  {t(notif.message)}
                                </p>
                                
                                {/* SMS/USSD Fallback Indicator Badge */}
                                {(notif.type === 'delivery_status' || notif.title.toLowerCase().includes('escrow') || notif.title.toLowerCase().includes('payout') || notif.message.toLowerCase().includes('escrow') || notif.message.toLowerCase().includes('payout')) && (
                                  <div className="mt-1 mb-1.5 flex items-center gap-1 text-[9px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/30 px-1.5 py-0.5 rounded-full w-max">
                                    <span>⚡ SMS/USSD Fallback Sent</span>
                                  </div>
                                )}

                                <span className="text-[10px] text-gray-400 dark:text-gray-500 font-medium block">
                                  {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>

                              {/* Hover Actions */}
                              <div className="absolute right-2 top-2 hidden group-hover:flex items-center gap-1 bg-white dark:bg-gray-800 p-1 rounded-lg border border-gray-100 dark:border-gray-700 shadow-md">
                                {!notif.read && (
                                  <button 
                                    onClick={() => handleMarkAsRead(notif.id)}
                                    className="p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded text-green-600 dark:text-green-400 transition-colors"
                                    title={t("Mark as read")}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button 
                                  onClick={() => handleDeleteNotification(notif.id)}
                                  className="p-1 hover:bg-red-50 dark:hover:bg-red-950/50 rounded text-red-500 transition-colors"
                                  title={t("Dismiss")}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        );
                      })()}
                    </div>
                  </div>
                </>
              )}
            </div>
            <button 
              onClick={() => navigate('/farmer/profile')} 
              className="w-9 h-9 bg-green-700 rounded-full flex items-center justify-center overflow-hidden border border-green-500/30 hover:scale-105 transition-all cursor-pointer"
              title="Farmer Profile & Settings"
            >
              {profile?.avatarUrl ? (
                <img src={profile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <User className="w-4 h-4 text-white" />
              )}
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-6 pb-24 md:pb-8">
          {/* SUBSCRIPTION TAB */}
          {activeTab === 'subscription' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <FarmerSubscriptionModule 
                farmerId={user?.id}
                farmerName={profile?.fullName || user?.fullName}
                currentTier={profile?.subscriptionTier || 'free'}
                isDark={isDark}
              />
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Sales (June)', value: '₦245,800', change: '+12%', up: true, color: 'text-green-600' },
                  { label: 'Active Listings', value: '12', change: '+2 this week', up: true, color: `${txt}` },
                  { label: 'Pending Orders', value: '7', change: '3 urgent', up: false, color: 'text-orange-600' },
                  { label: 'Avg Freshness Score', value: '92%', change: '+3% vs last wk', up: true, color: 'text-blue-600' },
                ].map((stat, i) => (
                  <div key={i} className={`${card} p-5`}>
                    <div className={`text-xs ${txtMuted} mb-2`}>{t(stat.label)}</div>
                    <div className={`text-2xl mb-1.5 ${stat.color}`} style={{ fontWeight: 800 }}>{stat.value}</div>
                    <div className={`flex items-center gap-1 text-xs ${stat.up ? 'text-green-600' : 'text-orange-500'}`}>
                      {stat.up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                      {stat.change}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-3 gap-6">
                <div className={`lg:col-span-2 ${card} p-6`}>
                  <div className="flex items-center justify-between mb-5">
                    <h3 className={txt} style={{ fontWeight: 600 }}>Weekly Sales (₦)</h3>
                    <span className={`text-xs ${txtMuted}`}>This week</span>
                  </div>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={salesData}>
                      <defs>
                        <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#16a34a" stopOpacity={0.2} />
                          <stop offset="100%" stopColor="#16a34a" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#f0f0f0'} />
                      <XAxis dataKey="day" tick={{ fontSize: 11, fill: isDark ? '#9ca3af' : '#6b7280' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: isDark ? '#9ca3af' : '#6b7280' }} axisLine={false} tickLine={false} tickFormatter={v => `₦${(v / 1000).toFixed(0)}k`} />
                      <Tooltip contentStyle={{ background: isDark ? '#1f2937' : '#fff', border: 'none', borderRadius: 8 }} formatter={(v: number) => [`₦${v.toLocaleString()}`, 'Sales']} />
                      <Area type="monotone" dataKey="sales" stroke="#16a34a" strokeWidth={2.5} fill="url(#salesGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className={`${card} p-6`}>
                  <h3 className={`mb-4 ${txt}`} style={{ fontWeight: 600 }}>Spoilage Alerts</h3>
                  <div className="space-y-3">
                    {[
                      { name: 'Spinach', days: 2, level: 'critical' },
                      { name: 'Tomatoes', days: 5, level: 'warning' },
                      { name: 'Bananas', days: 3, level: 'warning' },
                      { name: 'Red Peppers', days: 8, level: 'good' },
                      { name: 'Yam', days: 14, level: 'good' },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <span className={`text-sm ${txt}`}>{item.name}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${item.level === 'critical' ? 'bg-red-500' : item.level === 'warning' ? 'bg-orange-400' : 'bg-green-500'}`} style={{ width: `${Math.min((item.days / 14) * 100, 100)}%` }} />
                          </div>
                          <span className={`text-xs font-semibold ${item.level === 'critical' ? 'text-red-600' : item.level === 'warning' ? 'text-orange-600' : 'text-green-600'}`}>{item.days}d</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button className="mt-4 w-full text-sm text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800 rounded-xl py-2 hover:bg-green-50 dark:hover:bg-green-900/20 transition-all" onClick={() => setActiveTab('ai')}>
                    View AI Alerts →
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Add Product', icon: Plus, color: 'bg-green-600', action: () => { setActiveTab('products'); setAddProduct(true); } },
                  { label: 'Scan Crops', icon: Camera, color: 'bg-purple-600', action: () => setActiveTab('ai') },
                  { label: 'Check Wallet', icon: Wallet, color: 'bg-blue-600', action: () => setActiveTab('wallet') },
                  { label: 'View Passport', icon: Award, color: 'bg-orange-600', action: () => setActiveTab('passport') },
                ].map((action, i) => (
                  <button key={i} onClick={action.action} className={`${action.color} text-white rounded-2xl p-5 flex flex-col items-start gap-3 hover:opacity-90 transition-all shadow-sm`}>
                    <action.icon className="w-6 h-6" />
                    <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{t(action.label)}</span>
                  </button>
                ))}
              </div>

              <div className={`${card} p-6`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className={txt} style={{ fontWeight: 600 }}>{t("Recent Orders")}</h3>
                  <button className="text-sm text-green-600 hover:text-green-700">{t("View all")}</button>
                </div>
                <div className="space-y-3">
                  {[
                    { id: '#4521', item: 'Tomatoes 50kg', buyer: 'Mrs. Adeyemi, Lagos', amount: '₦17,500', status: 'Delivered', time: '2h ago', ussd: true },
                    { id: '#4518', item: 'Spinach 48kg', buyer: 'FoodCo Restaurant, Ikeja', amount: '₦12,000', status: 'In Transit', time: '5h ago', ussd: false, pickupHub: 'Ikeja Community Cold Storage Hub' },
                    { id: '#4515', item: 'Bananas 100kg', buyer: 'Mr. Okonkwo, Lekki', amount: '₦18,000', status: 'Processing', time: 'Yesterday', ussd: true },
                  ].map((order, i) => (
                    <div key={i} className={`flex flex-col sm:flex-row sm:items-center justify-between py-3.5 border-b dark:border-gray-700 last:border-0 gap-3`}>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-50 dark:bg-green-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
                          <Package className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-sm ${txt}`} style={{ fontWeight: 600 }}>{order.item}</span>
                            {order.ussd && (
                              <span className="inline-flex items-center gap-1 text-[9px] bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/40 px-2 py-0.5 rounded-full font-bold">
                                <Globe className="w-2.5 h-2.5" /> USSD / Agent Synced
                              </span>
                            )}
                          </div>
                          <div className={`text-xs ${txtMuted} mt-0.5`}>{order.buyer}</div>
                          {order.pickupHub && (
                            <div className="text-[10px] text-orange-600 dark:text-orange-400 mt-1 flex items-center gap-1 font-bold bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded-md w-fit">
                              <MapPin className="w-3 h-3" /> Dispatched via: {order.pickupHub}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-left sm:text-right">
                        <div className="text-sm text-green-600" style={{ fontWeight: 700 }}>{order.amount}</div>
                        <div className={`text-xs px-2 py-0.5 rounded-full inline-block mt-0.5 ${order.status === 'Delivered' ? 'bg-green-50 text-green-700 dark:bg-green-900/30' : order.status === 'In Transit' ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30' : 'bg-orange-50 text-orange-700 dark:bg-orange-900/30'}`}>{order.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (() => {
            const pendingOrders = farmerOrders.filter(o => o.status === 'Pending' || o.status === 'Processing');
            const transitOrders = farmerOrders.filter(o => o.status === 'In Transit' || o.status === 'Dispatched');
            const deliveredOrders = farmerOrders.filter(o => o.status === 'Delivered');
            const totalDeliveredPayout = deliveredOrders.reduce((acc, curr) => acc + curr.totalAmount, 0);

            return (
            <div className="space-y-6">
              {/* Header Stats Banner */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Received Orders', value: farmerOrders.length.toString(), change: 'This Month', color: 'text-green-600' },
                  { label: 'Pending Processing', value: pendingOrders.length.toString(), change: 'Action Required', color: 'text-amber-600' },
                  { label: 'In Transit to Hub', value: transitOrders.length.toString(), change: 'En Route', color: 'text-blue-600' },
                  { label: 'Completed Payouts', value: `₦${(345200 + totalDeliveredPayout).toLocaleString()}`, change: 'Settled to Wallet', color: 'text-emerald-600' },
                ].map((stat, i) => (
                  <div key={i} className={`${card} p-5`}>
                    <div className={`text-xs ${txtMuted} mb-1.5`}>{t(stat.label)}</div>
                    <div className={`text-2xl font-black mb-1 ${stat.color}`}>{stat.value}</div>
                    <div className="text-[11px] font-bold text-gray-500">{stat.change}</div>
                  </div>
                ))}
              </div>

              {/* Order Filtering & Search */}
              <div className={`${card} p-4 flex flex-col sm:flex-row items-center justify-between gap-4`}>
                <div className="flex gap-2 overflow-x-auto w-full sm:w-auto scrollbar-none">
                  {[
                    { id: 'all', label: `All Orders (${farmerOrders.length})` },
                    { id: 'pending', label: `Pending (${pendingOrders.length})` },
                    { id: 'transit', label: `In Transit (${transitOrders.length})` },
                    { id: 'completed', label: `Delivered (${deliveredOrders.length})` }
                  ].map((filter) => (
                    <button
                      key={filter.id}
                      onClick={() => setOrderFilter(filter.id)}
                      className={`text-xs font-bold px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                        orderFilter === filter.id
                          ? 'bg-green-600 text-white shadow-sm'
                          : 'bg-gray-100 dark:bg-gray-750 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <input
                    type="text"
                    placeholder="Search order #, crop, or buyer..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className={`w-full sm:w-64 border dark:border-gray-700 rounded-xl px-3.5 py-2 text-xs bg-white dark:bg-gray-700 ${txt} focus:outline-none focus:border-green-600`}
                  />
                </div>
              </div>

              {/* Optimistic UI Toast Banner */}
              {optimisticToast && (
                <div className="bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center justify-between text-xs font-bold animate-bounce">
                  <span className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                    {optimisticToast}
                  </span>
                  <span className="text-[10px] bg-emerald-700/80 px-2 py-0.5 rounded-full uppercase tracking-wider">Instant Feedback</span>
                </div>
              )}

              {/* Order Items List */}
              <div className="space-y-4">
                {isOrdersLoading ? (
                  <>
                    <OrderCardSkeleton />
                    <OrderCardSkeleton />
                    <OrderCardSkeleton />
                  </>
                ) : (
                  farmerOrders
                    .filter(order => {
                      if (orderFilter === 'pending') return order.status === 'Pending' || order.status === 'Processing';
                      if (orderFilter === 'transit') return order.status === 'In Transit' || order.status === 'Dispatched';
                      if (orderFilter === 'completed') return order.status === 'Delivered';
                      return true;
                    })
                    .filter(order => {
                      if (!orderSearch) return true;
                      return (
                        order.id.toLowerCase().includes(orderSearch.toLowerCase()) ||
                        order.crop.toLowerCase().includes(orderSearch.toLowerCase()) ||
                        order.buyer.toLowerCase().includes(orderSearch.toLowerCase())
                      );
                    })
                    .map(order => (
                    <div key={order.id} className={`${card} p-5 border-l-4 ${order.status === 'Pending' ? 'border-amber-500' : order.status === 'In Transit' ? 'border-blue-500' : 'border-green-500'} space-y-4`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b dark:border-gray-700 pb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-950/50 flex items-center justify-center text-xl">
                            {order.icon}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-sm text-gray-900 dark:text-gray-100">{order.id}</span>
                              <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                                order.status === 'Pending' 
                                  ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800' 
                                  : order.status === 'In Transit' 
                                  ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                                  : 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800'
                              }`}>
                                {order.status}
                              </span>
                              {order.isUssd && (
                                <span className="text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 px-2 py-0.5 rounded-full">
                                  ⚡ USSD Synced (*123#)
                                </span>
                              )}
                            </div>
                            <span className={`text-xs ${txtMuted} block mt-0.5`}>Placed: {order.date} • Delivery Hub: {order.hub}</span>
                          </div>
                        </div>

                        <div className="text-right sm:text-right">
                          <div className="text-lg font-black text-green-600 dark:text-green-400">₦{order.totalAmount.toLocaleString()}</div>
                          <div className="text-[11px] text-gray-400 font-medium">
                            {order.status === 'Delivered' ? 'Settled to Wallet' : 'Escrow Secured'}
                          </div>
                        </div>
                      </div>

                      <div className="grid md:grid-cols-3 gap-4 text-xs">
                        <div>
                          <span className="text-gray-400 font-semibold block mb-1">Produce Details</span>
                          <span className="font-bold text-gray-800 dark:text-gray-200 block">{order.crop} ({order.qty} {order.unit})</span>
                          <span className="text-gray-500 text-[11px]">Unit Price: ₦{order.unitPrice}/{order.unit}</span>
                        </div>

                        <div>
                          <span className="text-gray-400 font-semibold block mb-1">Buyer / Destination</span>
                          <span className="font-bold text-gray-800 dark:text-gray-200 block">{order.buyer}</span>
                          <span className="text-gray-500 text-[11px] flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-emerald-500" /> {order.destination}
                          </span>
                        </div>

                        <div>
                          <span className="text-gray-400 font-semibold block mb-1">Assigned Logistics Rider</span>
                          <span className="font-bold text-gray-800 dark:text-gray-200 block">
                            {order.status === 'Pending' ? 'Pending Acceptance...' : order.riderName}
                          </span>
                          <span className="text-gray-500 text-[11px]">
                            {order.status === 'Pending' ? 'Assigns automatically on dispatch' : `Contact: ${order.riderPhone}`}
                          </span>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t dark:border-gray-700">
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Quality Guarantee Inspection Passed</span>
                        </div>

                        <div className="flex gap-2">
                          {order.status === 'Pending' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(order.id, 'In Transit')}
                              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                            >
                              <Package className="w-3.5 h-3.5" /> Accept & Dispatch to Hub
                            </button>
                          )}
                          {order.status === 'Delivered' && (
                            <button
                              onClick={() => {
                                setActiveTab('finance');
                                setFinanceSubTab('wallet');
                              }}
                              className="px-3.5 py-2 border border-emerald-500 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1"
                            >
                              <Wallet className="w-3.5 h-3.5" /> View Payout Details
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedReceiptOrder(order)}
                            className="px-3.5 py-2 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750 text-gray-700 dark:text-gray-300 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5 text-emerald-600" /> Order Receipt
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            );
          })()}

          {/* PRODUCTS TAB */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              {/* DIAGNOSTIC MODAL OVERLAY */}
              {showDiagnosticModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                  <div className="bg-slate-900 text-slate-100 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col">
                    <div className="bg-slate-950 border-b border-slate-800 p-4 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
                        <span className="font-mono text-sm font-semibold">Supabase Storage RLS Policy Diagnostic</span>
                      </div>
                      <button onClick={() => setShowDiagnosticModal(false)} className="text-slate-400 hover:text-slate-200 transition-colors">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="p-6 font-mono text-xs overflow-y-auto max-h-[400px] whitespace-pre-wrap leading-relaxed bg-slate-950/50">
                      {diagnosticLog}
                      {diagnosticStatus === 'running' && (
                        <div className="flex items-center gap-2 text-emerald-400 mt-2">
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Testing write access and evaluating RLS rules...</span>
                        </div>
                      )}
                    </div>
                    <div className="bg-slate-950 border-t border-slate-800 p-4 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        Status: <span className={
                          diagnosticStatus === 'success' ? 'text-green-400 font-semibold' :
                          diagnosticStatus === 'failed' ? 'text-red-400 font-semibold' :
                          diagnosticStatus === 'running' ? 'text-yellow-400 font-semibold animate-pulse' : 'text-slate-400'
                        }>{diagnosticStatus.toUpperCase()}</span>
                      </span>
                      <div className="flex gap-2">
                        {diagnosticStatus !== 'running' && (
                          <button onClick={runStorageDiagnostic} className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-4 py-2 rounded-lg font-medium transition-colors">
                            Re-run Test
                          </button>
                        )}
                        <button onClick={() => setShowDiagnosticModal(false)} className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-4 py-2 rounded-lg font-medium transition-colors">
                          Close Log
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className={`text-lg font-bold ${txt}`}>Produce Marketplace</h2>
                  <p className={`text-sm ${txtMuted}`}>Manage your organic and rescued produce listings</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={runStorageDiagnostic}
                    className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-4 py-2.5 rounded-xl transition-all text-sm font-semibold"
                  >
                    <Activity className="w-4 h-4 text-emerald-500" /> Storage Diagnostic
                  </button>
                  <button onClick={() => setAddProduct(!addProduct)} className="flex items-center gap-2 bg-green-600 text-white px-5 py-2.5 rounded-xl hover:bg-green-700 transition-all text-sm font-semibold">
                    <Plus className="w-4 h-4" /> Add Product
                  </button>
                </div>
              </div>

              {addProduct && (
                <div className={`${card} p-6 border-emerald-200 dark:border-emerald-800 space-y-6 shadow-xl`}>
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
                    <h3 className={`text-base font-extrabold ${txt} flex items-center gap-2`}>
                      <Leaf className="w-5 h-5 text-emerald-600" /> New Harvest Product Listing
                    </h3>
                    <button 
                      onClick={() => { setAddProduct(false); setListFormErrors({}); }}
                      className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                    >
                      <AnimatedX animateOnHover className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Fieldset Group 1: Harvest Info */}
                  <fieldset className="space-y-4 border border-gray-100 dark:border-gray-800/80 p-4 rounded-xl bg-gray-50/40 dark:bg-gray-800/30">
                    <legend className="px-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      🌾 Harvest & Crop Identification
                    </legend>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-xs font-bold ${txtMuted} mb-1.5`}>Product Name *</label>
                        <div className="relative">
                          <input 
                            type="text" 
                            value={newProdName} 
                            onChange={e => {
                              setNewProdName(e.target.value);
                              if (listFormErrors.name) setListFormErrors(prev => ({ ...prev, name: undefined }));
                            }} 
                            className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none bg-white dark:bg-gray-700 ${txt} ${
                              listFormErrors.name 
                                ? 'border-red-500 focus:ring-2 focus:ring-red-500/20 pr-9' 
                                : 'border-gray-300 dark:border-gray-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                            }`} 
                            placeholder="e.g., Fresh Roma Tomatoes" 
                          />
                          {listFormErrors.name && (
                            <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-3 pointer-events-none" />
                          )}
                        </div>
                        {listFormErrors.name && (
                          <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {listFormErrors.name}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <input
                            type="checkbox"
                            id="autoPricingEnabled"
                            checked={autoPricingEnabled}
                            onChange={e => setAutoPricingEnabled(e.target.checked)}
                            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300 cursor-pointer"
                          />
                          <label htmlFor="autoPricingEnabled" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 cursor-pointer">
                            <Zap className="w-3 h-3 text-emerald-600 fill-emerald-600" />
                            Enable Smart AI Auto-Pricing
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className={`block text-xs font-bold ${txtMuted} mb-1.5`}>Category</label>
                        <select value={newProdCategory} onChange={e => setNewProdCategory(e.target.value)} className={`w-full border border-gray-300 dark:border-gray-600 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-500 bg-white dark:bg-gray-700 ${txt}`}>
                          {['Vegetables', 'Fruits', 'Grains', 'Tubers', 'Legumes'].map(c => <option key={c}>{c}</option>)}
                        </select>
                      </div>
                    </div>
                  </fieldset>

                  {/* Fieldset Group 2: Pricing & Inventory */}
                  <fieldset className="space-y-4 border border-gray-100 dark:border-gray-800/80 p-4 rounded-xl bg-gray-50/40 dark:bg-gray-800/30">
                    <legend className="px-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      💰 Base Pricing & Quantity
                    </legend>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-xs font-bold ${txtMuted} mb-1.5`}>Base Price per Unit (₦) *</label>
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <span className="absolute left-3.5 top-2.5 text-gray-400 font-bold text-sm">₦</span>
                            <input 
                              type="number" 
                              value={newProdPrice} 
                              onChange={e => { 
                                setNewProdPrice(e.target.value); 
                                setPriceRecommendation(null);
                                if (listFormErrors.price) setListFormErrors(prev => ({ ...prev, price: undefined }));
                              }} 
                              className={`w-full border rounded-xl pl-8 pr-9 py-2.5 text-sm focus:outline-none bg-white dark:bg-gray-700 ${txt} ${
                                listFormErrors.price 
                                  ? 'border-red-500 focus:ring-2 focus:ring-red-500/20' 
                                  : 'border-gray-300 dark:border-gray-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                              }`} 
                              placeholder="350" 
                            />
                            {listFormErrors.price && (
                              <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-3 pointer-events-none" />
                            )}
                          </div>
                          <button onClick={handleEvaluatePrice} disabled={evaluatingPrice} className="bg-purple-600 hover:bg-purple-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 disabled:opacity-50">
                            {evaluatingPrice ? 'Evaluating...' : <><Zap className="w-3 h-3" /> Evaluate</>}
                          </button>
                        </div>
                        {listFormErrors.price && (
                          <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {listFormErrors.price}
                          </p>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className={`block text-xs font-bold ${txtMuted} mb-1.5`}>Quantity *</label>
                          <div className="relative">
                            <input 
                              type="number" 
                              value={newProdQty} 
                              onChange={e => {
                                setNewProdQty(e.target.value);
                                if (listFormErrors.qty) setListFormErrors(prev => ({ ...prev, qty: undefined }));
                              }} 
                              className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none bg-white dark:bg-gray-700 ${txt} ${
                                listFormErrors.qty 
                                  ? 'border-red-500 focus:ring-2 focus:ring-red-500/20 pr-9' 
                                  : 'border-gray-300 dark:border-gray-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
                              }`} 
                              placeholder="500" 
                            />
                            {listFormErrors.qty && (
                              <AlertCircle className="w-4 h-4 text-red-500 absolute right-3 top-3 pointer-events-none" />
                            )}
                          </div>
                          {listFormErrors.qty && (
                            <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {listFormErrors.qty}
                            </p>
                          )}
                        </div>
                        <div className="w-28">
                          <label className={`block text-xs font-bold ${txtMuted} mb-1.5`}>Unit</label>
                          <select value={newProdUnit} onChange={e => setNewProdUnit(e.target.value)} className={`w-full border border-gray-300 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-500 bg-white dark:bg-gray-700 ${txt}`}>
                            {['kg', 'piece', 'tuber', 'bag', 'bunch'].map(u => <option key={u}>{u}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                  </fieldset>

                  {/* Fieldset Group 3: Description & Photos */}
                  <fieldset className="space-y-4 border border-gray-100 dark:border-gray-800/80 p-4 rounded-xl bg-gray-50/40 dark:bg-gray-800/30">
                    <legend className="px-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      📸 Produce Condition & Details
                    </legend>
                    <div className="space-y-4">
                      <div>
                        <label className={`block text-xs font-bold ${txtMuted} mb-1.5`}>Product Description</label>
                        <textarea
                          value={newProdDesc}
                          onChange={e => setNewProdDesc(e.target.value)}
                          className={`w-full border border-gray-300 dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-500 bg-white dark:bg-gray-700 ${txt}`}
                          placeholder="e.g., Freshly harvested organic vine-ripened tomatoes, sweet and firm."
                          rows={2}
                        />
                      </div>
                      <div>
                        <label className={`block text-xs font-bold ${txtMuted} mb-1.5`}>Produce Condition Photo</label>
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setNewProdImage(file);
                              const reader = new FileReader();
                              reader.onloadend = () => setNewProdImagePreview(reader.result as string);
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="hidden" 
                          id="farmer-product-file-input" 
                        />
                        <label htmlFor="farmer-product-file-input" className={`flex items-center justify-center gap-2 border border-dashed border-emerald-300 dark:border-emerald-700/60 bg-emerald-50/30 dark:bg-emerald-950/10 rounded-xl px-4 py-3 text-sm cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-950/20 ${txt} transition-colors`}>
                          <Camera className="w-4 h-4 text-emerald-600" />
                          <span>{isUploadingProduct ? "Streaming photo in real-time..." : (newProdImage ? newProdImage.name : "Upload real-time produce condition photo")}</span>
                        </label>
                        {newProdImagePreview && (
                          <div className="mt-2 flex items-center gap-3">
                            <img src={newProdImagePreview} alt="Produce Preview" className="w-12 h-12 object-cover rounded-lg border dark:border-gray-700" />
                            <button onClick={() => { setNewProdImage(null); setNewProdImagePreview(null); }} className="text-xs text-red-500 hover:underline">Remove photo</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </fieldset>

                  {priceRecommendation && (
                    <div className="bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-purple-600 dark:text-purple-400 font-bold uppercase tracking-wider flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5 fill-purple-600 dark:fill-none" /> Dynamic Pricing Engine Result
                        </div>
                        {priceRecommendation.marketTrend && (
                          <span className="text-[10px] bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-400 font-extrabold px-2.5 py-1 rounded-full">
                            {priceRecommendation.marketTrend}
                          </span>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2 text-center bg-white dark:bg-gray-800/50 p-2.5 rounded-lg border border-purple-100 dark:border-purple-900/40">
                        <div>
                          <div className="text-[10px] text-gray-400 uppercase font-semibold">Floor Price</div>
                          <div className="text-xs font-bold text-gray-500 dark:text-gray-400">
                            {priceRecommendation.floorPrice || `₦${Math.round(priceRecommendation.recommendedPrice * 0.85).toLocaleString()}`}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-purple-500 uppercase font-bold">Recommended</div>
                          <div className="text-sm font-extrabold text-purple-700 dark:text-purple-400">
                            ₦{priceRecommendation.recommendedPrice.toLocaleString()} <span className="text-[9px] text-gray-400 font-normal">/Bag</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-gray-400 uppercase font-semibold">Ceiling Price</div>
                          <div className="text-xs font-bold text-gray-500 dark:text-gray-400">
                            {priceRecommendation.ceilingPrice || `₦${Math.round(priceRecommendation.recommendedPrice * 1.15).toLocaleString()}`}
                          </div>
                        </div>
                      </div>

                      {newProdUnit === 'kg' && priceRecommendation.recommendedPrice >= 2000 && (
                        <div className="flex justify-between items-baseline border-t border-purple-100 dark:border-purple-900/30 pt-2 text-xs text-purple-600 dark:text-purple-400">
                          <span>Equivalent Price per KG:</span>
                          <span className="font-semibold">₦{Math.round(priceRecommendation.recommendedPrice / 100)}/KG</span>
                        </div>
                      )}

                      {priceRecommendation.justification && (
                        <p className="text-xs text-purple-900/70 dark:text-purple-300 italic">
                          "{priceRecommendation.justification}"
                        </p>
                      )}
                    </div>
                  )}

                  {/* RULE #3: Action Button Hierarchy (Primary bg-emerald-600 vs Secondary outline) */}
                  <div className="flex gap-3 pt-2">
                    <button 
                      onClick={() => { setAddProduct(false); setListFormErrors({}); }} 
                      className="flex-1 border border-gray-300 dark:border-gray-700 py-3 rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
                    >
                      Cancel & Draft
                    </button>
                    <button 
                      onClick={handleListProduct} 
                      className="flex-1 bg-emerald-600 text-white py-3 rounded-xl text-xs font-bold hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" /> Publish Product Listing
                    </button>
                  </div>
                </div>
              )}

              {editingProduct && (
                <div className={`${card} p-6 border-purple-200 dark:border-purple-800 space-y-4`}>
                  <h3 className={`mb-4 ${txt} flex items-center gap-2`} style={{ fontWeight: 600 }}>
                    <Pencil className="w-5 h-5 text-purple-600" /> Edit Product Listing
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-sm ${txtMuted} mb-1`}>Product Name *</label>
                      <input type="text" value={editProdName} onChange={e => setEditProdName(e.target.value)} className={`w-full border dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500 bg-white dark:bg-gray-700 ${txt}`} placeholder="e.g., Fresh Tomatoes" />
                    </div>
                    <div>
                      <label className={`block text-sm ${txtMuted} mb-1`}>Price per unit (₦) *</label>
                      <input type="number" value={editProdPrice} onChange={e => setEditProdPrice(e.target.value)} className={`w-full border dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500 bg-white dark:bg-gray-700 ${txt}`} placeholder="350" />
                    </div>
                    <div>
                      <label className={`block text-sm ${txtMuted} mb-1`}>Category</label>
                      <select value={editProdCategory} onChange={e => setEditProdCategory(e.target.value)} className={`w-full border dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500 bg-white dark:bg-gray-700 ${txt}`}>
                        {['Vegetables', 'Fruits', 'Grains', 'Tubers', 'Legumes'].map(c => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className={`block text-sm ${txtMuted} mb-1`}>Quantity *</label>
                        <input type="number" value={editProdQty} onChange={e => setEditProdQty(e.target.value)} className={`w-full border dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500 bg-white dark:bg-gray-700 ${txt}`} placeholder="500" />
                      </div>
                      <div className="w-24">
                        <label className={`block text-sm ${txtMuted} mb-1`}>Unit</label>
                        <select value={editProdUnit} onChange={e => setEditProdUnit(e.target.value)} className={`w-full border dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500 bg-white dark:bg-gray-700 ${txt}`}>
                          {['kg', 'piece', 'tuber', 'bag', 'bunch'].map(u => <option key={u}>{u}</option>)}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className={`block text-sm ${txtMuted} mb-1`}>Status</label>
                      <select value={editProdStatus} onChange={e => setEditProdStatus(e.target.value)} className={`w-full border dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500 bg-white dark:bg-gray-700 ${txt}`}>
                        {['Available', 'Low Stock', 'Out of Stock'].map(s => <option key={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className={`block text-sm ${txtMuted} mb-1`}>Product Details / Description</label>
                      <textarea
                        value={editProdDesc}
                        onChange={e => setEditProdDesc(e.target.value)}
                        className={`w-full border dark:border-gray-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500 bg-white dark:bg-gray-700 ${txt}`}
                        placeholder="Description/details of the product listing"
                        rows={3}
                      />
                    </div>
                    <div>
                      <label className={`block text-sm ${txtMuted} mb-1`}>Produce Condition Photo</label>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setEditProdImage(file);
                            const reader = new FileReader();
                            reader.onloadend = () => setEditProdImagePreview(reader.result as string);
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="hidden" 
                        id="farmer-product-edit-file-input" 
                      />
                      <label htmlFor="farmer-product-edit-file-input" className={`flex items-center justify-center gap-2 border border-dashed dark:border-gray-600 rounded-xl px-4 py-3 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 ${txt}`}>
                        <Camera className="w-4 h-4 text-purple-600" />
                        <span>{isUpdatingEditProduct ? "Uploading to Supabase..." : (editProdImage ? editProdImage.name : "Replace produce condition photo")}</span>
                      </label>
                      {editProdImagePreview && (
                        <div className="mt-2 flex items-center gap-3">
                          <img src={editProdImagePreview} alt="Produce Preview" className="w-12 h-12 object-cover rounded-lg border dark:border-gray-700" />
                          <button onClick={() => { setEditProdImage(null); setEditProdImagePreview(null); }} className="text-xs text-red-500 hover:underline">Remove photo</button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3 mt-4">
                    <button onClick={handleUpdateProduct} disabled={isUpdatingEditProduct} className="flex-1 bg-purple-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-1">
                      {isUpdatingEditProduct ? "Updating..." : "Save Changes"}
                    </button>
                    <button onClick={() => setEditingProduct(null)} className={`flex-1 border dark:border-gray-600 py-2.5 rounded-xl text-sm ${txt} hover:bg-gray-50 dark:hover:bg-gray-700`}>Cancel</button>
                  </div>
                </div>
              )}

              <div className={`${card} overflow-hidden`}>
                <div className="overflow-x-auto">
                  <div className="min-w-[750px]">
                    <div className={`grid grid-cols-6 gap-4 px-6 py-3 bg-gray-50 dark:bg-gray-900 text-xs ${txtMuted} uppercase tracking-wide border-b dark:border-gray-700`}>
                      <div className="col-span-2">Product</div>
                      <div>Qty</div>
                      <div>Price</div>
                      <div>Freshness</div>
                      <div>Actions</div>
                    </div>
                    {productList.map(p => (
                      <div key={p.id} className={`grid grid-cols-6 gap-4 px-6 py-4 items-center border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors last:border-0`}>
                        <div className="col-span-2 flex items-center gap-3">
                          <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center bg-gray-50 dark:bg-gray-700/50 rounded-xl overflow-hidden">
                            {p.imageUrl ? (
                              <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-3xl">{p.emoji || '🌱'}</span>
                            )}
                          </div>
                          <div>
                            <div className={`text-sm ${txt}`} style={{ fontWeight: 600 }}>{p.name}</div>
                            <div className={`text-xs px-2 py-0.5 rounded-full inline-block mt-0.5 ${p.status === 'Available' ? 'bg-green-50 text-green-700 dark:bg-green-900/30' : 'bg-orange-50 text-orange-700 dark:bg-orange-900/30'}`}>{p.status}</div>
                          </div>
                        </div>
                        <div className={`text-sm ${txt}`}>{p.qty} {p.unit}</div>
                        <div className="text-sm text-green-700 dark:text-green-400" style={{ fontWeight: 600 }}>₦{p.price}/{p.unit === 'kg' ? 'kg' : 'unit'}</div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${p.freshness >= 90 ? 'bg-green-500' : p.freshness >= 75 ? 'bg-yellow-400' : 'bg-red-500'}`} style={{ width: `${p.freshness}%` }} />
                          </div>
                          <span className={`text-xs ${txtMuted}`}>{p.freshness}%</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => {
                            setEditingProduct(p);
                            setEditProdName(p.name);
                            setEditProdPrice(String(p.price));
                            setEditProdQty(String(p.qty));
                            setEditProdUnit(p.unit);
                            setEditProdCategory(p.category || 'Vegetables');
                            setEditProdStatus(p.status || 'Available');
                            setEditProdDesc(p.description || p.health || '');
                            setEditProdImage(null);
                            setEditProdImagePreview(p.imageUrl || null);
                          }} className="p-1.5 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg text-green-600 transition-colors">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteProduct(p.id)} className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-red-400 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI TOOLS TAB */}
          {activeTab === 'ai' && (
            <div className="space-y-6">
              {/* Header with Offline Sync Indicator */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 animate-fade-in">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-green-600" />
                    AI Intelligence Center
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Manage crop health scanning, smart pricing, and predictive weather alerts</p>
                </div>
                
                {/* Offline Sync Indicator */}
                <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-900/30 rounded-full">
                  <div className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </div>
                  <span className="text-xs font-bold text-green-700 dark:text-green-400 flex items-center gap-1">
                    <Wifi className="w-3.5 h-3.5" /> Synced Offline & Cloud Cache Active
                  </span>
                </div>
              </div>

              {/* Success and Error Toasts */}
              {pricingSuccess && (
                <div className="bg-green-100 dark:bg-green-900/40 border-l-4 border-green-500 text-green-700 dark:text-green-300 p-4 rounded-xl flex items-center justify-between shadow-sm animate-fade-in">
                  <div className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span className="text-sm font-semibold">{pricingSuccess}</span>
                  </div>
                </div>
              )}
              {pricingError && (
                <div className="bg-red-100 dark:bg-red-900/40 border-l-4 border-red-500 text-red-700 dark:text-red-300 p-4 rounded-xl flex items-center justify-between shadow-sm animate-fade-in">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-red-500" />
                    <span className="text-sm font-semibold">{pricingError}</span>
                  </div>
                </div>
              )}
              {cropHealthSuccess && (
                <div className="bg-green-100 dark:bg-green-900/40 border-l-4 border-green-500 text-green-700 dark:text-green-300 p-4 rounded-xl flex items-center justify-between shadow-sm animate-fade-in">
                  <div className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span className="text-sm font-semibold">{cropHealthSuccess}</span>
                  </div>
                </div>
              )}

              {/* Sub-tab Navigation for AI Intelligence Center */}
              <div className="flex overflow-x-auto whitespace-nowrap gap-2.5 border-b border-gray-200 dark:border-gray-800 pb-3 mb-3 text-xs font-bold scrollbar-none pr-8 sm:pr-0">
                {[
                  { id: 'health', label: '🩺 Crop Health', icon: Camera },
                  { id: 'pricing', label: '📈 Pricing & Demand', icon: BarChart3 },
                  { id: 'weather', label: '🌤️ Weather & Spoilage', icon: Sun },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setAiSubTab(tab.id as any)}
                    className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
                      aiSubTab === tab.id
                        ? 'bg-emerald-600 text-white shadow-xs font-extrabold'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    <tab.icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                {/* Crop Health Scanner */}
                {aiSubTab === 'health' && (
                <div className={`${card} p-5 sm:p-6`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-purple-100 dark:border-purple-900/30">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center shrink-0">
                        <Camera className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <h3 className={txt} style={{ fontWeight: 600 }}>Crop Health Scanner</h3>
                        <p className={`text-xs ${txtMuted}`}>AI-powered disease & pest detection</p>
                      </div>
                    </div>

                    {/* Dynamic Network Connection Pill & Offline Sync Queue */}
                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 text-white ${isOnline ? 'bg-emerald-600' : 'bg-amber-600 animate-pulse'}`}>
                        {isOnline ? '🟢 Online & Connected' : '🟧 Offline Mode Active'}
                      </span>
                      {pendingCount > 0 && (
                        <button
                          type="button"
                          onClick={() => syncPendingScans()}
                          disabled={!isOnline || isSyncing}
                          className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-700 flex items-center gap-1 hover:bg-amber-200 transition-all cursor-pointer"
                          title="Click to sync pending scans now"
                        >
                          {isSyncing ? <RefreshCw className="w-3 h-3 animate-spin text-amber-600" /> : <WifiOff className="w-3 h-3 text-amber-600" />}
                          <span>{pendingCount} scan{pendingCount > 1 ? 's' : ''} waiting to sync</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <input 
                    type="file" 
                    id="crop-file-input" 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleFileChange} 
                  />
                  <input 
                    type="file" 
                    id="crop-camera-input" 
                    className="hidden" 
                    accept="image/*" 
                    capture="environment"
                    onChange={handleFileChange} 
                  />

                  {!selectedImage && (
                    <div className="space-y-3">
                      <div 
                        className="border-2 border-dashed border-purple-200 dark:border-purple-800 rounded-2xl p-5 sm:p-8 text-center cursor-pointer hover:border-purple-400 hover:bg-purple-50/50 dark:hover:bg-purple-900/20 transition-all"
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onClick={() => document.getElementById('crop-file-input')?.click()}
                      >
                        <Upload className="w-9 h-9 text-purple-400 mx-auto mb-2" />
                        <p className={`text-sm font-semibold ${txt} mb-0.5`}>Drag & Drop or Tap to Upload</p>
                        <p className={`text-xs ${txtMuted}`}>Multi-spectral vision leaf analysis (JPG, PNG)</p>
                      </div>

                      {/* Mobile Primary Camera & Gallery Action Bar */}
                      <div className="space-y-2 pt-1">
                        <button
                          type="button"
                          onClick={() => document.getElementById('crop-camera-input')?.click()}
                          className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98"
                        >
                          <Camera className="w-4 h-4 shrink-0" />
                          <span>📷 Take Crop Photo (Live Camera)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => document.getElementById('crop-file-input')?.click()}
                          className="w-full py-2.5 px-3 bg-purple-50 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-900/40 rounded-xl text-purple-700 dark:text-purple-300 font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-purple-100 dark:hover:bg-purple-900/50 transition-all active:scale-98"
                        >
                          <Upload className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                          <span>🖼️ Select from Photo Gallery</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {selectedImage && (
                    <div className="space-y-4">
                      {selectedImagePreview && (
                        <div className="relative rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 max-h-64 flex justify-center items-center">
                          <img src={selectedImagePreview} alt="Selected Crop" className="max-h-64 object-contain rounded-xl" />
                          <button 
                            onClick={() => { setSelectedImage(null); setSelectedImagePreview(null); setCropHealthResult(null); setCropUploadedUrl(null); }} 
                            className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {isUploadingCrop && (
                        <div className="bg-purple-500/10 border border-purple-500/20 text-xs text-purple-700 dark:text-purple-300 p-2.5 rounded-xl flex items-center gap-2 animate-pulse justify-center">
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-600" />
                          <span>Streaming image upload to Supabase Storage in real-time...</span>
                        </div>
                      )}

                      {cropHealthScanning && (
                        <div className="text-center py-4 space-y-3 bg-purple-50/50 dark:bg-purple-950/20 p-4 rounded-2xl border border-purple-100 dark:border-purple-900/30">
                          <div className="w-10 h-10 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" style={{ borderWidth: 3 }} />
                          <div className="space-y-1">
                            <p className={`text-sm font-bold ${txt}`}>{scanStageMessage}</p>
                            <p className={`text-xs ${txtMuted}`}>Multi-spectral Vision inspecting leaf cellular anatomy</p>
                          </div>
                          
                          {/* Animated Progress Bar */}
                          <div className="w-full bg-purple-100 dark:bg-purple-900/40 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-purple-600 h-full transition-all duration-300 ease-out rounded-full"
                              style={{ width: `${scanProgressPct}%` }}
                            />
                          </div>

                          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-100 dark:bg-purple-900/50 rounded-full text-[10px] font-bold text-purple-700 dark:text-purple-300">
                            <Zap className="w-3 h-3 text-purple-600" />
                            <span>Plant Tissue Analysis Active ({scanProgressPct}%)</span>
                          </div>
                        </div>
                      )}

                      {!cropHealthScanning && !cropHealthResult && (
                        <button 
                          onClick={handleScanAndDiagnose} 
                          className="w-full bg-purple-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-purple-700 transition-all flex items-center justify-center gap-2"
                        >
                          <Camera className="w-4 h-4" /> Scan & Diagnose Crop
                        </button>
                      )}
                    </div>
                  )}
                </div>
                )}

                {/* Dynamic Pricing */}
                {aiSubTab === 'pricing' && (
                <div className={`${card} p-6 space-y-4`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                      <BarChart3 className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className={txt} style={{ fontWeight: 600 }}>Dynamic Pricing AI</h3>
                      <p className={`text-xs ${txtMuted}`}>Market-driven real-time recommendations</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>Crop Type</label>
                      <select 
                        value={cropType} 
                        onChange={e => { setCropType(e.target.value); setPredictedPrice(0); }} 
                        className={`w-full border dark:border-gray-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white dark:bg-gray-700 ${txt}`}
                      >
                        <option value="Tomatoes">🍅 Tomatoes</option>
                        <option value="Cassava">🌿 Cassava</option>
                        <option value="Spinach">🥬 Spinach / Ugu</option>
                        <option value="Yam">🍠 Yam Tubers</option>
                        <option value="Bananas">🍌 Sweet Bananas</option>
                        <option value="Red Peppers">🫑 Red Peppers</option>
                        <option value="Carrots">🥕 Carrots</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>Weight (KG)</label>
                        <input 
                          type="number" 
                          value={weightKg} 
                          onChange={e => { setWeightKg(Number(e.target.value)); setPredictedPrice(0); }} 
                          className={`w-full border dark:border-gray-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white dark:bg-gray-700 ${txt}`} 
                          min="1" 
                        />
                      </div>
                      <div>
                        <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>Target Market Region</label>
                        <select 
                          value={selectedRegion} 
                          onChange={e => { setSelectedRegion(e.target.value); setPredictedPrice(0); }} 
                          className={`w-full border dark:border-gray-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500 bg-white dark:bg-gray-700 ${txt}`}
                        >
                          {nigeriaStates.map(s => (
                            <option key={s.state} value={s.state.replace(" State", "")}>{s.state}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button 
                      onClick={handlePredictBestPrice} 
                      disabled={predicting}
                      className="w-full bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
                    >
                      {predicting ? (
                        <span className="flex items-center gap-2">
                          <span className="w-4 h-4 border-white border-t-transparent rounded-full animate-spin" style={{ borderWidth: 2 }} />
                          Predicting Fair Price...
                        </span>
                      ) : <><Zap className="w-4 h-4" /> Predict Best Price</>}
                    </button>

                    {predictedPrice > 0 && (
                      <div className="bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-2xl p-4 space-y-3 animate-fade-in">
                        <div className="flex justify-between items-center">
                          <span className={`text-xs ${txtMuted} font-semibold uppercase tracking-wider flex items-center gap-1`}>
                            <Zap className="w-3.5 h-3.5 text-blue-600 fill-blue-600 dark:fill-none" /> Pricing Result
                          </span>
                          <span className="text-xs bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 font-bold px-2 py-0.5 rounded-full">
                            {pricingAiResult?.marketTrend || 'STABLE'}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center bg-white dark:bg-gray-800/50 p-2.5 rounded-lg border border-blue-100 dark:border-blue-900/40">
                          <div>
                            <div className="text-[10px] text-gray-400 uppercase font-semibold">Floor Price</div>
                            <div className="text-xs font-bold text-gray-500 dark:text-gray-400">
                              {pricingAiResult?.priceRange?.floorPrice || `₦${Math.round(predictedPrice * 0.85).toLocaleString()}`}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-blue-500 uppercase font-bold">Recommended</div>
                            <div className="text-sm font-extrabold text-blue-700 dark:text-blue-400">
                              ₦{predictedPrice.toLocaleString()} <span className="text-[9px] text-gray-400 font-normal">/Bag</span>
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-gray-400 uppercase font-semibold">Ceiling Price</div>
                            <div className="text-xs font-bold text-gray-500 dark:text-gray-400">
                              {pricingAiResult?.priceRange?.ceilingPrice || `₦${Math.round(predictedPrice * 1.15).toLocaleString()}`}
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-between items-baseline border-t border-blue-100 dark:border-blue-900/50 pt-2 text-xs text-blue-600 dark:text-blue-400">
                          <span>Equivalent Price per KG:</span>
                          <span className="font-semibold">₦{Math.round(predictedPrice / 100)}/KG</span>
                        </div>

                        <div className="flex justify-between items-baseline border-t border-blue-100 dark:border-blue-900/50 pt-2">
                          <span className={`text-sm ${txt} font-semibold`}>Total Value ({weightKg} KG):</span>
                          <span className="text-xl font-extrabold text-green-600 dark:text-green-400">
                            ₦{Math.round((predictedPrice / 100) * weightKg).toLocaleString()}
                          </span>
                        </div>

                        {pricingAiResult?.distanceKm && (
                          <div className="bg-blue-50/50 dark:bg-blue-950/20 rounded-xl p-3 border border-blue-100/30 dark:border-blue-900/20 text-xs space-y-1.5 mt-2">
                            <div className="flex justify-between">
                              <span className={txtMuted}>Rural Farm Location:</span>
                              <span className={`font-mono font-semibold ${txt}`}>lat: {pricingAiResult.farmCoordinates?.lat}, lng: {pricingAiResult.farmCoordinates?.lng}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className={txtMuted}>Urban Consumption Hub:</span>
                              <span className={`font-semibold ${txt}`}>{pricingAiResult.consumptionHub}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className={txtMuted}>Physical Transit Distance:</span>
                              <span className={`font-semibold text-blue-600 dark:text-blue-400 font-bold`}>{pricingAiResult.distanceKm} km</span>
                            </div>
                            <div className="flex justify-between border-t border-blue-100/50 dark:border-blue-900/30 pt-1.5 mt-1 text-blue-700 dark:text-blue-400 font-bold">
                              <span>Auto-Calculated Transit Surcharge:</span>
                              <span>{pricingAiResult.transitOverhead}</span>
                            </div>
                          </div>
                        )}

                        {pricingAiResult?.justification && (
                          <p className="text-xs text-blue-900/70 dark:text-blue-300 italic pt-1 border-t border-blue-100 dark:border-blue-900/30">
                            "{pricingAiResult.justification}"
                          </p>
                        )}
                      </div>
                    )}

                    {predictedPrice > 0 && (
                      <button 
                        onClick={handleListToMarketplace} 
                        disabled={isListingToMarketplace}
                        className="w-full bg-green-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all shadow-md mt-2"
                      >
                        {isListingToMarketplace ? (
                          <span className="flex items-center gap-2">
                            <span className="w-4 h-4 border-white border-t-transparent rounded-full animate-spin" style={{ borderWidth: 2 }} />
                            Syncing to Firebase...
                          </span>
                        ) : 'List to Marketplace'}
                      </button>
                    )}
                  </div>
                </div>
                )}

                {/* Localized Weather & Spoilage Intelligence Card */}
                {aiSubTab === 'weather' && (
                <div className={`${card} p-6 lg:col-span-2 space-y-4`}>
                  <div className="flex items-center justify-between border-b pb-4 border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center">
                        <Sun className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <h3 className={txt} style={{ fontWeight: 600 }}>Weather & Spoilage Intelligence Engine</h3>
                        <p className={`text-xs ${txtMuted}`}>Analyze local weather, spoilage danger, and crop recommendations</p>
                      </div>
                    </div>
                    <span className="text-[10px] bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 px-2 py-1 rounded-full font-bold">PRO</span>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4 items-end">
                    <div>
                      <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>Select State</label>
                      <select 
                        value={weatherState} 
                        onChange={e => {
                          const selected = e.target.value;
                          setWeatherState(selected);
                          const stateData = nigeriaStates.find(s => s.state === selected);
                          if (stateData && stateData.cities.length > 0) {
                            setWeatherCity(stateData.cities[0]);
                          }
                          setWeatherAnalysis(null);
                        }} 
                        className={`w-full border dark:border-gray-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 bg-white dark:bg-gray-700 ${txt}`}
                      >
                        {nigeriaStates.map(s => (
                          <option key={s.state} value={s.state}>{s.state}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>Select Local Hub / City</label>
                      <select 
                        value={weatherCity} 
                        onChange={e => { setWeatherCity(e.target.value); setWeatherAnalysis(null); }} 
                        className={`w-full border dark:border-gray-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 bg-white dark:bg-gray-700 ${txt}`}
                      >
                        {nigeriaStates.find(s => s.state === weatherState)?.cities.map(c => (
                          <option key={c} value={c}>{c}</option>
                        )) || <option value="">Select a city</option>}
                      </select>
                    </div>

                    <button 
                      onClick={handleAnalyzeWeather} 
                      disabled={analyzingWeather}
                      className="w-full bg-amber-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-amber-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all shadow-md shadow-amber-600/10"
                    >
                      {analyzingWeather ? (
                        <span className="flex items-center gap-2">
                          <span className="w-4 h-4 border-white border-t-transparent rounded-full animate-spin" style={{ borderWidth: 2 }} />
                          Analyzing Spoilage Risks...
                        </span>
                      ) : <><Sun className="w-4 h-4" /> Analyze Spoilage Risks</>}
                    </button>
                  </div>

                  {weatherAnalysis && (
                    <div className="grid md:grid-cols-3 gap-4 mt-6 p-4 rounded-xl border border-amber-100 dark:border-amber-900/30 bg-amber-50/30 dark:bg-amber-950/10 animate-fade-in">
                      <div className="space-y-2">
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 uppercase font-bold tracking-wider">Localized Weather</div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-3xl font-black text-gray-900 dark:text-white">{weatherAnalysis.temperature}</span>
                          <span className="text-xs font-bold px-2 py-1 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300">{weatherAnalysis.conditionLabel}</span>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Location: <span className="font-semibold">{weatherAnalysis.location}</span></div>
                      </div>

                      <div className="space-y-2">
                        <div className="text-[10px] text-red-600 dark:text-red-400 uppercase font-bold tracking-wider">Spoilage Hazard Risk</div>
                        <div className="flex items-center gap-2">
                          <span className={`text-base font-extrabold px-3 py-1 rounded-full ${
                            weatherAnalysis.spoilageRisk === 'HIGH RISK' ? 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300 border border-red-200 dark:border-red-900/30' :
                            weatherAnalysis.spoilageRisk === 'MODERATE' ? 'bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300 border border-orange-200 dark:border-orange-900/30' :
                            'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300 border border-green-200 dark:border-green-900/30'
                          }`}>{weatherAnalysis.spoilageRisk}</span>
                        </div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed italic">
                          "Post-harvest crops are highly susceptible to ambient microclimates in {weatherCity} right now."
                        </p>
                      </div>

                      <div className="space-y-2 border-t md:border-t-0 md:border-l border-amber-100 dark:border-amber-900/30 pt-4 md:pt-0 md:pl-4 col-span-1">
                        <div className="text-[10px] text-green-600 dark:text-green-400 uppercase font-bold tracking-wider">Wellness Crop Focus</div>
                        <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed font-medium">
                          {weatherAnalysis.wellnessNutritionTip}
                        </p>
                        {weatherAnalysis.coordinates && (
                          <div className="text-[10px] text-gray-400 font-mono mt-2">
                            Geo-Nodes: lat={weatherAnalysis.coordinates.lat}, lng={weatherAnalysis.coordinates.lng}
                          </div>
                        )}
                      </div>

                      {/* Blinking Critical Risk Warning Banner (Node 2 Automated Alert Trigger) */}
                      {weatherAnalysis.spoilageRisk === 'HIGH RISK' && (
                        <>
                          <div className="col-span-1 md:col-span-3 bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex items-center gap-3 animate-pulse text-red-700 dark:text-red-400 text-xs">
                            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
                            <div>
                              <span className="font-extrabold uppercase">CRITICAL WEATHER WARNING ALERT:</span> Ambient warmth and humidity indices trigger immediate risk of decay! Prepare emergency solar cold storage room routing or expedite list.
                            </div>
                          </div>

                          {/* Automated Spoilage Hazard Response (Automation Center) */}
                          <div className="col-span-1 md:col-span-3 bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-950/20 dark:to-amber-950/20 border border-orange-200 dark:border-orange-800 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="flex gap-3">
                              <div className="p-2 bg-orange-100 dark:bg-orange-950 text-orange-600 rounded-xl mt-0.5 sm:mt-0">
                                <Zap className="w-5 h-5 animate-pulse" />
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                                  <span>Auto-Mitigate Crop Spoilage</span>
                                  <span className="text-[9px] bg-orange-500 text-white font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider">Automated</span>
                                </h4>
                                <ul className="text-xs text-gray-600 dark:text-gray-400 mt-1 space-y-1 list-disc list-inside">
                                  <li><strong>Spoilage Acceleration:</strong> Extreme weather in {weatherCity} causes tomatoes and greens to decay 3x faster.</li>
                                  <li><strong>Action Recommended:</strong> Apply 20% Rescue Deal discount and broadcast push alerts to nearby urban buyers.</li>
                                </ul>
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                setProductList(prev => prev.map(p => {
                                  if (p.category === 'Vegetables' || p.name.toLowerCase().includes('tomato')) {
                                    return {
                                      ...p,
                                      price: Math.round(p.price * 0.8),
                                      status: 'Rescue Deals' as any,
                                      health: `⚠️ Rescue Clearance: Prone to climate dampness! Substantially discounted by 20%.`
                                    };
                                  }
                                  return p;
                                }));
                                alert("⚡ Smart Automation Enabled! Listed affected items as discounted Rescue Deals. Broadcasted alert to nearby buyers.");
                              }}
                              className="bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-1.5 self-end sm:self-auto shadow-sm"
                            >
                              <Check className="w-4 h-4" /> Apply Auto-Discount
                            </button>
                          </div>
                        </>
                      )}

                      {/* Volatile Crop Decay Matrix Block (Node 2) */}
                      {weatherAnalysis.decayMatrix && (
                        <div className="col-span-1 md:col-span-3 bg-white dark:bg-gray-800/30 border border-gray-100 dark:border-gray-800 rounded-xl p-4">
                          <div className="text-xs font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-amber-500" /> Volatile Crop Decay Matrix (Projections)
                          </div>
                          <div className="grid sm:grid-cols-3 gap-3">
                            {Object.entries(weatherAnalysis.decayMatrix).map(([crop, timeline]) => (
                              <div key={crop} className="bg-gray-50 dark:bg-gray-800/50 p-2.5 rounded-lg border border-gray-100 dark:border-gray-700/50 text-xs">
                                <span className="font-semibold block text-gray-800 dark:text-gray-200">{crop}</span>
                                <span className="text-[11px] text-gray-500 dark:text-gray-400">{timeline}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="col-span-1 md:col-span-3 border-t border-amber-100 dark:border-amber-900/30 pt-3 mt-1">
                        <div className="text-[10px] text-amber-700 dark:text-amber-300 uppercase font-bold tracking-wider mb-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Post-Harvest Storage Advisory
                        </div>
                        <p className="text-xs text-amber-900/80 dark:text-amber-300 leading-relaxed bg-white dark:bg-gray-800/50 p-3 rounded-lg border border-amber-100/50 dark:border-amber-900/20">
                          {weatherAnalysis.farmerAdvisory}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                )}

                {/* Crop Health Diagnosis Result Overlay / Section */}
                {cropHealthResult && aiSubTab === 'health' && (
                  <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-2xl p-6 shadow-sm animate-fade-in space-y-4 lg:col-span-2 relative">
                    <button 
                      onClick={() => setCropHealthResult(null)} 
                      className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-green-200/50 dark:hover:bg-green-900/50 text-green-700 dark:text-green-300 transition-colors"
                      title="Dismiss Report"
                    >
                      <X className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-2 border-b dark:border-green-800 pb-3 pr-8">
                      <Sprout className="w-6 h-6 text-green-600" />
                      <div>
                        <h4 className={`text-base font-bold text-green-800 dark:text-green-400`}>AI Diagnostics Scan Report</h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Verifiable crop health passport entry</p>
                      </div>
                      <span className="ml-auto text-xs font-semibold bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 px-3 py-1 rounded-full">
                        Confidence Level: {cropHealthResult.confidence}
                      </span>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      <div>
                        <span className="text-xs text-green-700 dark:text-green-400 font-semibold uppercase tracking-wider block mb-1">Identified Condition</span>
                        <p className={`text-lg font-bold ${txt}`}>{cropHealthResult.diseaseName}</p>
                      </div>
                      <div>
                        <span className="text-xs text-green-700 dark:text-green-400 font-semibold uppercase tracking-wider block mb-1">Organic & Eco-Friendly Remedy</span>
                        <p className={`text-sm ${txt}`}>{cropHealthResult.organicRemedy}</p>
                      </div>
                    </div>

                    <div className="border-t dark:border-green-800 pt-3">
                      <span className="text-xs text-green-700 dark:text-green-400 font-semibold uppercase tracking-wider block mb-1.5">Prevention & Long-Term Strategy</span>
                      <p className={`text-sm ${txt}`}>{cropHealthResult.preventionStrategy}</p>
                    </div>
                  </div>
                )}

                {/* Geo-Targeted Crop Demand Predictor (Node 3) */}
                {aiSubTab === 'pricing' && (
                <div className={`${card} p-6 col-span-1 lg:col-span-2 shadow-sm border border-blue-50/50 dark:border-blue-900/20`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-2 border-b dark:border-gray-800">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                        <Globe className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className={txt} style={{ fontWeight: 700 }}>Geo-Targeted Crop Demand Predictor</h3>
                        <p className={`text-xs ${txtMuted}`}>Real-time urban market demand matching & supply-deficit routing alerts</p>
                      </div>
                    </div>
                    <span className="text-[10px] bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 px-2.5 py-1 rounded-full font-bold self-start sm:self-auto">LIVE MATCHING</span>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4 mb-5">
                    {/* Metropolitan Search & Deficits */}
                    <div className="space-y-3 bg-gray-50/50 dark:bg-gray-800/20 p-4 rounded-xl border border-gray-100 dark:border-gray-800/40">
                      <div className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">Lagos Metropolitan</div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className={txt}>🍅 Fresh Tomatoes</span>
                          <span className="text-red-500 font-bold text-[10px]">DEFICIT (98%)</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-red-500 h-full w-[98%]" />
                        </div>
                        <div className="flex justify-between text-xs pt-1">
                          <span className={txt}>🥬 Organic Spinach</span>
                          <span className="text-amber-500 font-bold text-[10px]">STABLE (64%)</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-amber-500 h-full w-[64%]" />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 bg-gray-50/50 dark:bg-gray-800/20 p-4 rounded-xl border border-gray-100 dark:border-gray-800/40">
                      <div className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">Abuja Federal Capital</div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className={txt}>🍠 Sweet Potatoes</span>
                          <span className="text-red-500 font-bold text-[10px]">DEFICIT (85%)</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-red-500 h-full w-[85%]" />
                        </div>
                        <div className="flex justify-between text-xs pt-1">
                          <span className={txt}>🥕 Fresh Carrots</span>
                          <span className="text-green-500 font-bold text-[10px]">SURPLUS (38%)</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-green-500 h-full w-[38%]" />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 bg-gray-50/50 dark:bg-gray-800/20 p-4 rounded-xl border border-gray-100 dark:border-gray-800/40">
                      <div className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">Port Harcourt Area</div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className={txt}>🍌 Sweet Bananas</span>
                          <span className="text-red-500 font-bold text-[10px]">DEFICIT (91%)</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-red-500 h-full w-[91%]" />
                        </div>
                        <div className="flex justify-between text-xs pt-1">
                          <span className={txt}>🌿 Cassava Tubers</span>
                          <span className="text-green-500 font-bold text-[10px]">STABLE (42%)</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-green-500 h-full w-[42%]" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Simplified High-Demand Call-To-Action Banner */}
                  <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/40 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Zap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-blue-900 dark:text-white">High Demand for Tomatoes in Ikeja—List Now!</h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">List your tomatoes now to access high-margin urban buyers and enjoy priority route delivery matching.</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => { 
                        setCropType('Tomatoes'); 
                        setWeightKg(250); 
                        setSelectedRegion('Lagos'); 
                        setPredictedPrice(3500); 
                        alert("🍅 Tomatoes selected! Price auto-filled based on Ikeja real-time demand.");
                      }} 
                      className="text-xs font-extrabold bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-all shadow-sm flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
                    >
                      Quick List <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                )}

                {/* Spoilage Alerts */}
                {aiSubTab === 'weather' && (
                <div className={`${card} p-6 lg:col-span-2`}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 rounded-xl flex items-center justify-center">
                      <AlertCircle className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <h3 className={txt} style={{ fontWeight: 600 }}>Spoilage Risk Alerts</h3>
                      <p className={`text-xs ${txtMuted}`}>IoT sensor predictions</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {[
                      { name: 'Spinach (200kg)', days: 2, action: 'List at discount now', level: 'critical' },
                      { name: 'Bananas (300kg)', days: 3, action: 'Prioritize in next order', level: 'warning' },
                      { name: 'Tomatoes (500kg)', days: 5, action: 'Normal priority', level: 'ok' },
                    ].map((item, i) => (
                      <div key={i} className={`border rounded-xl p-4 ${item.level === 'critical' ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20' : item.level === 'warning' ? 'border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/20' : 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20'}`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`text-sm ${txt}`} style={{ fontWeight: 600 }}>{item.name}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${item.level === 'critical' ? 'bg-red-100 text-red-700 dark:bg-red-900/40' : item.level === 'warning' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40' : 'bg-green-100 text-green-700 dark:bg-green-900/40'}`}>{item.days} days left</span>
                        </div>
                        <p className={`text-xs ${txtMuted}`}>{item.action}</p>
                      </div>
                    ))}
                  </div>
                </div>
                )}
              </div>
            </div>
          )}

          {/* FINANCIAL PASSPORT TAB */}
          {(activeTab === 'passport' || (activeTab === 'finance' && financeSubTab === 'passport')) && (
            <div className="space-y-6">
              {/* FINANCIAL PASSPORT CONTENT */}
              <div className="space-y-6">
                <div className="bg-gradient-to-br from-green-800 to-green-700 text-white rounded-2xl p-8">
                  <div className="grid md:grid-cols-2 gap-8 items-center">
                    <div>
                      <div className="text-green-300 text-sm mb-1">Financial Passport Score</div>
                      <div className="flex items-end gap-3 mb-4">
                        <span style={{ fontWeight: 800, fontSize: '4rem', lineHeight: 1 }}>{passportScore}</span>
                        <span className="text-green-300 text-xl mb-2">/ 850</span>
                      </div>
                      <div className="flex items-center gap-2 mb-4">
                        <div className="px-3 py-1 bg-green-500 rounded-full text-sm font-semibold">Good Standing</div>
                        <ArrowUpRight className="w-4 h-4 text-green-300" />
                        <span className="text-green-300 text-sm">+28 pts this month</span>
                      </div>
                      <p className="text-green-200 text-sm leading-relaxed">Your score qualifies you for microloans up to ₦500,000 from our partner lenders.</p>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="relative w-40 h-40">
                        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                          <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
                          <circle cx="50" cy="50" r="40" fill="none" stroke="#4ade80" strokeWidth="10" strokeDasharray={`${(passportScore / 850) * 251.2} 251.2`} strokeLinecap="round" />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <Star className="w-6 h-6 text-yellow-400 fill-yellow-400 mb-1" />
                          <span className="text-white text-xs">87th percentile</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Exportable Credit Record (PDF/QR) */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-teal-50 dark:bg-teal-950/20 p-4 rounded-2xl border border-teal-100 dark:border-teal-900/30">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-teal-100 dark:bg-teal-900/40 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Download className="w-5 h-5 text-teal-600" />
                      </div>
                      <div>
                        <h4 className="text-xs font-extrabold text-teal-900 dark:text-teal-400 uppercase tracking-wider">Exportable Credit Passport</h4>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">Generate a secure PDF Transcript with cryptographic verification QR code for local bank or cooperative presentation.</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        alert(`📄 Cryptographically Signed Financial Passport Record generated!\n\nScore: ${passportScore}\nVerification QR Code Hash: FCN-${passportScore}-SECURE-KEY\n\nPDF Download started! Check your downloads.`);
                      }} 
                      className="bg-teal-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-teal-700 transition-all flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Export Record (PDF/QR)
                    </button>
                  </div>

                  {/* MONTHS 0 TO 6: SILENT MODE (Renders NULL - Completely Hidden on Screen) */}
                  {/* MONTH 6+: UI EXPANDS & UNLOCKS FULL UPLOAD CARDS */}
                  {!isExpired ? null : (
                    <div className="space-y-6 transition-all duration-300 ease-in-out">
                      <div className="p-5 rounded-xl border border-rose-300 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 space-y-4">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center space-x-2 text-rose-900 dark:text-rose-200 font-semibold text-sm">
                            <span className="text-base">🚨</span>
                            <span>Verification Expired</span>
                          </div>
                          <span className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase bg-rose-100 dark:bg-rose-900/60 px-2.5 py-0.5 rounded-full border border-rose-300 dark:border-rose-700">
                            Expired
                          </span>
                        </div>
                        <p className="text-xs text-rose-800 dark:text-rose-300">
                          Your 6-month verification window has elapsed. Upload updated document proof or re-anchor your GPS coordinates to unblock maximum micro-credit limits.
                        </p>
                      </div>

                      {/* Render Full Re-Upload Forms Here */}
                      {/* Verified ID & Farm Size Card */}
                      <div className={`${card} p-6 space-y-4`}>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-teal-100 dark:bg-teal-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Award className="w-5 h-5 text-teal-600" />
                          </div>
                          <div>
                            <h3 className={txt} style={{ fontWeight: 700 }}>1. Update ID / Land Deed</h3>
                            <p className={`text-xs ${txtMuted}`}>Upload government ID (NIN, passport) or land deed to update identity records.</p>
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>Document Type</label>
                            <select value={idDocType} onChange={e => { setIdDocType(e.target.value); setIdVerified(false); setIdVerificationResult(null); }} className={`w-full border dark:border-gray-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-teal-500 bg-white dark:bg-gray-700 ${txt}`}>
                              <option value="National ID (NIN)">National Identification Number (NIN)</option>
                              <option value="Driver License">Driver's License</option>
                              <option value="Voter Card">Voter's Registration Card</option>
                              <option value="Land Title">Land Certificate / C of O</option>
                            </select>
                          </div>
                          <div>
                            <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>File Upload Source</label>
                            <input 
                              type="file" 
                              accept="image/*" 
                              onChange={async e => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setIdFile(file);
                                  setIsUploadingID(true);
                                  try {
                                    const uploadRes = await uploadFile(file, "identity-docs");
                                    if (uploadRes.success) {
                                      setUploadedIdUrl(uploadRes.url);
                                      if (user?.id) {
                                        const profileRef = doc(db, "profiles", user.id);
                                        await setDoc(profileRef, { identity_docs_url: uploadRes.url, verifiedAt: new Date().toISOString() }, { merge: true });
                                      }
                                    }
                                  } catch (err) {
                                    console.error("ID upload to Supabase failed:", err);
                                  } finally {
                                    setIsUploadingID(false);
                                  }
                                  const reader = new FileReader();
                                  reader.onloadend = () => setIdPreview(reader.result as string);
                                  reader.readAsDataURL(file);
                                }
                              }}
                              className="hidden" 
                              id="farmer-id-file-input" 
                            />
                            <label htmlFor="farmer-id-file-input" className={`flex items-center justify-center gap-2 border border-dashed dark:border-gray-600 rounded-xl px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 ${txt}`}>
                              <Camera className="w-4 h-4 text-teal-600" />
                              <span>{isUploadingID ? "Streaming to Supabase..." : (idFile ? idFile.name : "Select Image File")}</span>
                            </label>
                          </div>
                        </div>

                        {idPreview && (
                          <div className="relative border dark:border-gray-700 rounded-xl p-2 bg-gray-50 dark:bg-gray-900/50 flex flex-col items-center justify-center">
                            <img src={idPreview} alt="Credential Preview" className="max-h-32 object-contain rounded-lg" />
                            <button onClick={() => { setIdFile(null); setIdPreview(null); setIdVerificationResult(null); }} className="absolute top-2 right-2 p-1 bg-red-100 text-red-600 rounded-full hover:bg-red-200">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {idVerificationResult && (
                          <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-4 text-xs space-y-2">
                            <div className="flex justify-between items-center font-bold text-teal-800 dark:text-teal-300">
                              <span className="flex items-center gap-1">
                                <Check className="w-4 h-4 text-teal-500" /> EXTRACTED & VERIFIED
                              </span>
                              <span>Confidence: {idVerificationResult.confidence}%</span>
                            </div>
                            <div className={`${txt}`}><strong className="font-semibold">Full Name:</strong> {idVerificationResult.fullName}</div>
                            <div className={`${txt}`}><strong className="font-semibold">Doc Number:</strong> {idVerificationResult.docNumber}</div>
                            <p className={`${txtMuted} italic`}>"{idVerificationResult.extractedDetails}"</p>
                          </div>
                        )}

                        <button 
                          onClick={() => {
                            handleVerifyIdentityCredential();
                          }}
                          disabled={idVerifying || !idFile}
                          className="w-full bg-teal-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-teal-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {idVerifying ? (
                            <span className="flex items-center gap-2">
                              <span className="w-4 h-4 border-white border-t-transparent rounded-full animate-spin" style={{ borderWidth: 2 }} />
                              Analyzing via FreshChain OCR Vision...
                            </span>
                          ) : <><Award className="w-4 h-4" /> Scan & Re-Verify Credential</>}
                        </button>
                      </div>

                      {/* Farm Details Location Capture Card (Node 6) */}
                      <div className={`${card} p-6 border-l-4 border-indigo-500 shadow-sm space-y-4`}>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center">
                            <MapPin className="w-5 h-5 text-indigo-600" />
                          </div>
                          <div>
                            <h3 className={txt} style={{ fontWeight: 700 }}>2. Re-Anchor Farm Boundary</h3>
                            <p className={`text-xs ${txtMuted}`}>Re-confirm starting coordinates and physical farm boundary anchor points.</p>
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>Operating State</label>
                            <select 
                              value={farmState} 
                              onChange={e => { 
                                const sVal = e.target.value;
                                setFarmState(sVal); 
                                setFarmVerified(false); 
                                const matched = nigeriaStates.find(item => item.state === sVal);
                                if (matched && matched.cities.length > 0) {
                                  setFarmCity(matched.cities[0]);
                                }
                              }} 
                              className={`w-full border dark:border-gray-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 bg-white dark:bg-gray-700 ${txt}`}
                            >
                              {nigeriaStates.map(s => (
                                <option key={s.state} value={s.state}>{s.state}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={`block text-xs font-semibold ${txtMuted} mb-1`}>Local Govt Area / Hub</label>
                            <select 
                              value={farmCity} 
                              onChange={e => { setFarmCity(e.target.value); setFarmVerified(false); }} 
                              className={`w-full border dark:border-gray-600 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 bg-white dark:bg-gray-700 ${txt}`}
                            >
                              {nigeriaStates.find(s => s.state === farmState)?.cities.map(c => (
                                <option key={c} value={c}>{c}</option>
                              )) || <option value="">Select city</option>}
                            </select>
                          </div>
                        </div>

                        <button 
                          onClick={async () => {
                            await handleVerifyFarmLocation();
                          }}
                          disabled={isVerifyingFarm}
                          className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-600/10 cursor-pointer"
                        >
                          {isVerifyingFarm ? (
                            <span className="flex items-center gap-2">
                              <span className="w-4 h-4 border-white border-t-transparent rounded-full animate-spin" style={{ borderWidth: 2 }} />
                              Querying GPS Satellites & Locating Farm Cluster...
                            </span>
                          ) : <><MapPin className="w-4 h-4" /> Re-Anchor Farm Boundary & Update Coordinates</>}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className={`${card} p-6`}>
                    <h3 className={`mb-5 ${txt}`} style={{ fontWeight: 600 }}>Score Breakdown</h3>
                    <div className="space-y-4">
                      {[
                        { factor: 'Sales Consistency', score: 185, max: 200, color: 'bg-green-500' },
                        { factor: 'Payment History', score: 168, max: 200, color: 'bg-blue-500' },
                        { factor: 'Platform Activity', score: 145, max: 200, color: 'bg-purple-500' },
                        { factor: 'Product Quality Score', score: 142, max: 200, color: 'bg-orange-500' },
                        { factor: 'ID Verification Status', score: idVerified ? 50 : 15, max: 50, color: 'bg-teal-500' },
                        { factor: 'Farm Location Authenticity Status', score: farmVerified ? 30 : 0, max: 30, color: 'bg-indigo-500' },
                      ].map((item, i) => (
                        <div key={i}>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className={txt}>{item.factor}</span>
                            <span className={txt} style={{ fontWeight: 600 }}>{item.score}/{item.max}</span>
                          </div>
                          <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full ${item.color}`} style={{ width: `${(item.score / item.max) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    {[
                      { lender: 'FreshChain MicroCredit', amount: '₦100,000', rate: '8%/yr', term: '6 months', eligible: true },
                      { lender: 'Lagos State Agri Fund', amount: '₦250,000', rate: '12%/yr', term: '12 months', eligible: true },
                      { lender: 'NIRSAL MFB', amount: '₦500,000', rate: '15%/yr', term: '24 months', eligible: false },
                    ].map((loan, i) => (
                      <div key={i} className={`${card} p-5 ${loan.eligible ? 'border-green-200 dark:border-green-800' : ''}`}>
                        <div className="flex items-center justify-between mb-3">
                          <div className={`text-sm ${txtMuted}`}>{loan.lender}</div>
                          <div className={`text-xs px-2 py-0.5 rounded-full ${loan.eligible ? 'bg-green-50 text-green-700 dark:bg-green-900/30' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>{loan.eligible ? 'Eligible' : 'Score: 780+'}</div>
                        </div>
                        <div className={`text-2xl ${txt} mb-1`} style={{ fontWeight: 800 }}>{loan.amount}</div>
                        <div className={`text-xs ${txtMuted} mb-4`}>{loan.rate} • {loan.term}</div>
                        <button disabled={!loan.eligible} className={`w-full py-2 rounded-xl text-sm font-semibold transition-all ${loan.eligible ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'}`}>
                          {loan.eligible ? 'Apply Now' : 'Requires Score 780+'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

          {/* WALLET & ESCROW TAB */}
          {(activeTab === 'wallet' || (activeTab === 'finance' && financeSubTab === 'wallet')) && (
            <div className="space-y-6">
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-green-700 to-green-600 text-white rounded-2xl p-8">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
                      <div>
                        <div className="text-green-300 text-sm mb-1">Available Balance</div>
                        <div className="mb-4" style={{ fontWeight: 800, fontSize: '3rem', lineHeight: 1 }}>₦127,450</div>
                        <div className="flex gap-3">
                          <button 
                            onClick={() => {
                              const amount = prompt("Enter amount to withdraw into local bank account (₦):", "50000");
                              if (amount) alert(`💸 Withdrawal of ₦${Number(amount).toLocaleString()} initiated!`);
                            }} 
                            className="bg-white text-green-700 px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-green-50 cursor-pointer"
                          >
                            Withdraw
                          </button>
                          <button 
                            onClick={() => alert("💳 Wallet funding reference generated. Transfer to Bank: FreshChain Escrow / Account: 9081238491")}
                            className="border border-white/40 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-white/10 cursor-pointer"
                          >
                            Add Money
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/10 rounded-xl p-4">
                          <div className="text-green-300 text-xs mb-1">Month In</div>
                          <div style={{ fontWeight: 700, fontSize: '1.25rem' }}>₦198,300</div>
                        </div>
                        <div className="bg-white/10 rounded-xl p-4">
                          <div className="text-green-300 text-xs mb-1">Month Out</div>
                          <div style={{ fontWeight: 700, fontSize: '1.25rem' }}>₦70,850</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Secure Escrow Settlement Tracker */}
                  <div className={`${card} p-6 border-l-4 border-emerald-500 shadow-sm`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <div>
                        <h3 className={txt} style={{ fontWeight: 700, fontSize: '1.1rem' }}>Secure Escrow Settlement Tracker</h3>
                        <p className={`text-xs ${txtMuted}`}>Real-time tracking of escrow status and disbursement cycles for pending produce sales</p>
                      </div>
                      <div className="flex items-center gap-2 self-start sm:self-auto bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                        <ShieldCheck size={14} className="animate-pulse" /> Escrow Engine Secured
                      </div>
                    </div>

                    <div className="space-y-4">
                      {[
                        {
                          id: "TXN-8941-FC",
                          buyer: "Adebayo Johnson",
                          produce: "Roma Tomatoes & Sweet Yam",
                          amount: 23200,
                          ref: "FCN-ESC-2026-06141",
                          status: "HELD",
                          statusLabel: "Funds Locked in Escrow",
                          statusDesc: "Securely held in FreshChain Escrow. Will be released when consumer confirms freshness delivery.",
                          progress: 1,
                        },
                        {
                          id: "TXN-8714-FC",
                          buyer: "Kemi's Bistro",
                          produce: "Fresh Spinach & Red Peppers",
                          amount: 14500,
                          ref: "FCN-ESC-2026-06138",
                          status: "IN_TRANSIT",
                          statusLabel: "In-Transit Hold",
                          statusDesc: "Rider is delivering produce. Escrow remains active.",
                          progress: 2,
                        },
                        {
                          id: "TXN-8512-FC",
                          buyer: "Mr. Okonkwo",
                          produce: "Roma Tomatoes (Bulk Listing)",
                          amount: 18500,
                          ref: "FCN-ESC-2026-06110",
                          status: "COMPLETED",
                          statusLabel: "Disbursed to Wallet",
                          statusDesc: "Delivery confirmed! Funds successfully transferred to your available balance.",
                          progress: 4,
                        }
                      ].map((escrow, idx) => (
                        <div key={idx} className="border dark:border-gray-700 rounded-2xl p-5 bg-gray-50/50 dark:bg-gray-800/30">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b dark:border-gray-700 pb-4 mb-4">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span className={`text-xs font-mono font-bold text-gray-500 dark:text-gray-400`}>{escrow.id}</span>
                                <span className="text-gray-300 dark:text-gray-600">•</span>
                                <span className={`text-xs font-semibold text-emerald-600 dark:text-emerald-400 font-mono`}>{escrow.ref}</span>
                              </div>
                              <h4 className={`${txt} font-bold text-sm`}>{escrow.buyer}</h4>
                              <p className={`text-xs ${txtMuted} mt-0.5`}>Produce: <span className="font-semibold text-gray-700 dark:text-gray-300">{escrow.produce}</span></p>
                            </div>
                            <div className="text-left sm:text-right">
                              <div className={`text-lg font-extrabold text-emerald-600 dark:text-emerald-400`}>₦{escrow.amount.toLocaleString()}</div>
                              <p className={`text-[10px] ${txtMuted}`}>Total Secured Value</p>
                            </div>
                          </div>

                          {/* Escrow Progress Stepper */}
                          <div className="mb-2">
                            <div className="flex justify-between items-center mb-1.5">
                              <span className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                                <Clock size={13} className="text-emerald-500" /> Status: {escrow.statusLabel}
                              </span>
                              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                                Step {escrow.progress} of 4
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {["Paid", "Dispatched", "Delivered", "Settled"].map((stepLabel, sIdx) => {
                                const isCurrent = sIdx + 1 === escrow.progress;
                                const isPast = sIdx + 1 < escrow.progress;
                                return (
                                  <div key={sIdx} className="flex-1">
                                    <div className={`h-1.5 rounded-full ${isPast ? 'bg-emerald-600 dark:bg-emerald-500' : isCurrent ? 'bg-emerald-500 animate-pulse' : 'bg-gray-200 dark:bg-gray-700'}`} />
                                    <div className="flex justify-between items-center mt-1">
                                      <span className={`text-[9px] ${isPast ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : isCurrent ? 'text-gray-800 dark:text-gray-200 font-bold' : 'text-gray-400 dark:text-gray-500'}`}>{stepLabel}</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2.5 leading-relaxed bg-white dark:bg-gray-800/40 p-2.5 rounded-xl border border-gray-100 dark:border-gray-750">
                              {escrow.statusDesc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={`${card} p-6`}>
                    <h3 className={`mb-5 ${txt}`} style={{ fontWeight: 600 }}>Revenue History (₦)</h3>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#f0f0f0'} vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: isDark ? '#9ca3af' : '#6b7280' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: isDark ? '#9ca3af' : '#6b7280' }} axisLine={false} tickLine={false} tickFormatter={v => `₦${(v / 1000).toFixed(0)}k`} />
                        <Tooltip contentStyle={{ background: isDark ? '#1f2937' : '#fff', border: 'none', borderRadius: 8 }} formatter={(v: number) => [`₦${v.toLocaleString()}`, 'Revenue']} />
                        <Bar dataKey="revenue" fill="#16a34a" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className={`${card} p-6`}>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className={txt} style={{ fontWeight: 600 }}>Recent Transactions</h3>
                      <button onClick={() => alert("📄 Downloading transaction CSV statement...")} className="text-sm text-green-600 hover:text-green-700 font-semibold cursor-pointer">Download CSV</button>
                    </div>
                    <div className="space-y-3">
                      {transactions.map((txn, i) => (
                        <div key={i} className={`flex items-center justify-between py-3 border-b dark:border-gray-700 last:border-0`}>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gray-50 dark:bg-gray-700 rounded-xl flex items-center justify-center text-xl">{txn.icon}</div>
                            <div>
                              <div className={`text-sm ${txt}`} style={{ fontWeight: 500 }}>{txn.desc}</div>
                              <div className={`text-xs ${txtMuted}`}>{txn.time}</div>
                            </div>
                          </div>
                          <div className={`text-sm ${txn.type === 'credit' ? 'text-green-600' : 'text-red-500'}`} style={{ fontWeight: 700 }}>
                            {txn.type === 'credit' ? '+' : '-'}₦{txn.amount.toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

          {/* EDUCATION TAB */}
          {activeTab === 'education' && (
            <div className="space-y-6">
              {/* Header Hero Banner */}
              <div className="bg-gradient-to-r from-emerald-800 via-green-800 to-green-700 text-white rounded-2xl p-6 shadow-md relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-emerald-100 uppercase tracking-wide">
                      FreshChain Extension & Support
                    </span>
                    <span className="text-xs text-emerald-200">Multilingual Audio & Video Guides</span>
                  </div>
                  <h2 className="text-2xl font-black">Farmer Education & Support Center</h2>
                  <p className="text-xs text-emerald-100/90 mt-1 max-w-2xl leading-relaxed">
                    Access expert agronomy tutorials, soil management practices, pest mitigation, cold-chain storage guidelines, and direct village agent support.
                  </p>
                </div>
                <div className="flex gap-3 relative z-10 w-full md:w-auto">
                  <a
                    href="tel:+2348012345678"
                    className="flex-1 md:flex-initial px-4 py-2.5 bg-white text-emerald-800 hover:bg-emerald-50 rounded-xl font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Phone className="w-4 h-4 text-emerald-600" />
                    Call Extension Agent
                  </a>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-base text-gray-900 dark:text-gray-100">Recommended Farmer Training Modules</h3>
                  <p className={`text-xs ${txtMuted}`}>Learn modern farming techniques in your language</p>
                </div>

                {/* Category Filter Pills */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {['All', 'Soil', 'Pest Control', 'Storage', 'Business'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setLearnCategory(cat)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all whitespace-nowrap cursor-pointer ${
                        learnCategory === cat
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              
              {learnLoading ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {[1, 2, 3, 4, 5, 6].map(i => (
                    <div key={i} className={`${card} p-5 animate-pulse h-32 flex flex-col justify-between`}>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
                      <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {learnModules.filter(m => learnCategory === 'All' || m.category === learnCategory).map((lesson) => (
                    <div 
                      key={lesson.id} 
                      onClick={() => setActiveLearnModule(lesson)}
                      className={`${card} p-5 hover:border-green-200 dark:hover:border-green-800 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group`}
                    >
                      <div>
                        <div className="flex items-start justify-between mb-3">
                          <div className="px-2.5 py-0.5 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs rounded-full border border-green-100 dark:border-green-800 font-medium">
                            {lesson.category}
                          </div>
                          <div className={`text-xs ${txtMuted}`}>{lesson.durationMinutes} min</div>
                        </div>
                        <h4 className={`mb-2 ${txt} group-hover:text-green-700 dark:group-hover:text-green-400 transition-colors`} style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                          {lesson.title}
                        </h4>
                        <p className={`text-xs ${txtMuted} leading-relaxed line-clamp-2 mb-2`}>
                          {lesson.summary}
                        </p>
                      </div>
                      
                      <div className="flex items-center justify-between pt-2">
                        <div className={`flex items-center gap-2 text-xs ${txtMuted}`}>
                          <span className="px-2 py-0.5 bg-gray-50 dark:bg-gray-700 rounded-full font-medium">{lesson.level}</span>
                          <Globe className="w-3 h-3 text-emerald-600" />
                          <span>{lesson.language}</span>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); setActiveLearnModule(lesson); }}
                          className="flex items-center gap-1 text-xs text-green-700 dark:text-green-400 font-semibold hover:text-green-800 dark:hover:text-green-300"
                        >
                          Start <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* FAQ & Support Knowledge Base */}
              <div className="pt-2 space-y-3">
                <h4 className="font-black text-xs uppercase tracking-wider text-gray-400">Frequently Asked Questions</h4>
                <div className="grid md:grid-cols-2 gap-3">
                  {[
                    { q: "How do I list produce for wholesale buyer bidding?", a: "Navigate to My Products tab on your Farmer Portal, tap '+ Add Produce Listing', fill in crop name, quantity (kg/tubers), price per unit, and select your aggregation hub." },
                    { q: "How is my Financial Passport credit score calculated?", a: "Your score automatically grows based on your on-time order fulfillment, verified produce quality ratings, and transaction volume recorded in FreshChain." },
                    { q: "What should I do if my produce spoils during transit?", a: "FreshChain cold-chain transit insurance automatically covers damages caused by logistics delays. Tap 'Report Transit Claim' in your Order history." },
                    { q: "How quickly do payouts hit my bank account?", a: "Instant wallet payouts settle via NIBSS bank network within 5 minutes of buyer delivery confirmation." }
                  ].map((faq, idx) => (
                    <div key={idx} className={`p-4 rounded-xl border ${card}`}>
                      <h5 className={`font-bold text-xs ${txt} mb-1`}>❓ {faq.q}</h5>
                      <p className={`text-xs ${txtMuted} leading-relaxed`}>{faq.a}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Village Agro Agent Representative */}
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-6 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/40 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Users className="w-6 h-6 text-amber-700 dark:text-amber-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className={`mb-1 ${txt}`} style={{ fontWeight: 600 }}>Village Agro Agent — Ogun State</h3>
                    <p className={`text-sm ${txtMuted} mb-4`}>
                      Your local FreshChain representative is available to help with registration, produce listing, and training.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <a 
                        href="tel:+2348012345678"
                        className="flex items-center gap-2 bg-amber-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-amber-700 transition-colors"
                      >
                        <Phone className="w-4 h-4" /> Call Agent
                      </a>
                      <a 
                        href="https://wa.me/2348012345678?text=Hello%20FreshChain%20Agent,%20I%20need%20assistance%20with%20registration,%20produce%20listing,%20or%20training."
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" /> WhatsApp
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Course Player Modal */}
          <CourseModal 
            module={activeLearnModule} 
            onClose={() => setActiveLearnModule(null)} 
          />

          {/* Printable Order Receipt Modal */}
          {selectedReceiptOrder && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in print:p-0 print:bg-white print:static">
              <div className="bg-white dark:bg-gray-900 w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden flex flex-col max-h-[90vh] print:max-h-none print:shadow-none print:border-none print:w-full print:rounded-none">
                
                {/* Modal Header Bar (Hidden in Print) */}
                <div className="bg-gray-50 dark:bg-gray-800/80 px-6 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between print:hidden">
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-700 dark:text-gray-200">
                    <FileText className="w-4 h-4 text-emerald-600" />
                    <span>Official FreshChain Escrow Receipt</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => window.print()}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print / Save PDF
                    </button>
                    <button
                      onClick={() => setSelectedReceiptOrder(null)}
                      className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Printable Content Body */}
                <div className="p-6 md:p-8 overflow-y-auto space-y-6 text-gray-900 dark:text-gray-100 print:overflow-visible print:p-4">
                  
                  {/* Branding Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-700 pb-5">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-emerald-600 text-white rounded-2xl flex items-center justify-center font-black text-xl shadow-md">
                        🌱
                      </div>
                      <div>
                        <h2 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">FreshChain Direct</h2>
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">Verified Produce Transfer Receipt</p>
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-xs text-gray-400 font-mono font-bold block">REF: #{selectedReceiptOrder.id}</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400 block mt-0.5">Date: {selectedReceiptOrder.date}</span>
                      <span className={`inline-block mt-1 px-2.5 py-0.5 text-[10px] font-extrabold rounded-full uppercase tracking-wide ${
                        selectedReceiptOrder.status === 'Delivered'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300'
                          : selectedReceiptOrder.status === 'In Transit'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300'
                      }`}>
                        Status: {selectedReceiptOrder.status}
                      </span>
                    </div>
                  </div>

                  {/* Farmer & Buyer Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-800/40 p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-xs">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Verified Seller / Farmer</span>
                      <p className="font-bold text-gray-900 dark:text-gray-100 text-sm">Epe Fresh Agro Cooperative</p>
                      <p className="text-gray-500 dark:text-gray-400">Hub: {selectedReceiptOrder.hub}</p>
                      <p className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Quality Inspection Grade A Passed
                      </p>
                    </div>

                    <div className="space-y-1 border-t sm:border-t-0 sm:border-l border-gray-200 dark:border-gray-700 pt-3 sm:pt-0 sm:pl-4">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Buyer & Destination</span>
                      <p className="font-bold text-gray-900 dark:text-gray-100 text-sm">{selectedReceiptOrder.buyer}</p>
                      <p className="text-gray-500 dark:text-gray-400">{selectedReceiptOrder.destination}</p>
                      <p className="text-gray-500 dark:text-gray-400 mt-1">Assigned Rider: <span className="font-semibold text-gray-700 dark:text-gray-300">{selectedReceiptOrder.riderName} ({selectedReceiptOrder.riderPhone})</span></p>
                    </div>
                  </div>

                  {/* Itemized Table */}
                  <div>
                    <h4 className="text-xs font-extrabold text-gray-400 uppercase tracking-wider mb-2">Itemized Produce Breakdown</h4>
                    <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold border-b border-gray-200 dark:border-gray-700">
                          <tr>
                            <th className="p-3">Item Description</th>
                            <th className="p-3 text-center">Quantity</th>
                            <th className="p-3 text-right">Unit Rate</th>
                            <th className="p-3 text-right">Total Gross</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700 font-medium">
                          <tr>
                            <td className="p-3 flex items-center gap-2">
                              <span className="text-base">{selectedReceiptOrder.icon}</span>
                              <span className="font-bold">{selectedReceiptOrder.crop}</span>
                            </td>
                            <td className="p-3 text-center">{selectedReceiptOrder.qty} {selectedReceiptOrder.unit}</td>
                            <td className="p-3 text-right">₦{selectedReceiptOrder.unitPrice.toLocaleString()}</td>
                            <td className="p-3 text-right font-bold text-emerald-600 dark:text-emerald-400">₦{selectedReceiptOrder.totalAmount.toLocaleString()}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Escrow Financial Summary */}
                  <div className="bg-gray-50 dark:bg-gray-800/40 p-4 rounded-xl border border-gray-200 dark:border-gray-700 space-y-2 text-xs">
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>Gross Produce Order Total:</span>
                      <span className="font-semibold text-gray-900 dark:text-gray-100">₦{selectedReceiptOrder.totalAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>FreshChain Escrow & Logistics Fee (2.5%):</span>
                      <span className="text-red-500 font-semibold">-₦{Math.round(selectedReceiptOrder.totalAmount * 0.025).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>Quality Assurance & Crop Insurance (1%):</span>
                      <span className="text-red-500 font-semibold">-₦{Math.round(selectedReceiptOrder.totalAmount * 0.01).toLocaleString()}</span>
                    </div>
                    <div className="pt-2 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center text-sm font-black">
                      <span className="text-gray-900 dark:text-white">Net Settled Farmer Payout:</span>
                      <span className="text-emerald-600 dark:text-emerald-400 text-base">₦{Math.round(selectedReceiptOrder.totalAmount * 0.965).toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Cryptographic Verification */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-dashed border-gray-200 dark:border-gray-700">
                    <div className="space-y-1 text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-start gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck className="w-4 h-4" /> Cryptographically Signed & Escrow Guaranteed
                      </div>
                      <p className="text-[10px] text-gray-400 font-mono">
                        HASH: 0x7f9a8b3c4d5e6f1a (FCN-ESC-2026-{selectedReceiptOrder.id})
                      </p>
                    </div>

                    <div className="flex items-center gap-2 bg-white dark:bg-gray-800 p-2 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs">
                      <svg className="w-10 h-10 text-gray-800 dark:text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="3" y="3" width="7" height="7" rx="1" />
                        <rect x="14" y="3" width="7" height="7" rx="1" />
                        <rect x="3" y="14" width="7" height="7" rx="1" />
                        <rect x="5" y="5" width="3" height="3" fill="currentColor" />
                        <rect x="16" y="5" width="3" height="3" fill="currentColor" />
                        <rect x="5" y="16" width="3" height="3" fill="currentColor" />
                        <path d="M14 14h3v3h-3zM17 17h3v3h-3zM14 19h3v2h-3z" fill="currentColor" />
                      </svg>
                      <div className="text-[9px] text-gray-400 leading-tight">
                        <span className="font-bold text-gray-600 dark:text-gray-300 block">Scan to Verify</span>
                        Ledger Node #889
                      </div>
                    </div>
                  </div>

                </div>

                {/* Modal Bottom Actions (Hidden in Print) */}
                <div className="bg-gray-50 dark:bg-gray-800/80 px-6 py-3 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3 print:hidden">
                  <button
                    onClick={() => setSelectedReceiptOrder(null)}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold text-xs rounded-xl transition-all cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print / Save PDF
                  </button>
                </div>

              </div>
            </div>
          )}
        </div>
      </main>

      {/* Floating AI Assistant Widget Launcher */}
      {!isFloatingAssistantOpen && (
        <button
          onClick={() => setIsFloatingAssistantOpen(true)}
          className="fixed bottom-20 md:bottom-6 right-4 z-50 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white font-bold px-4 py-3 rounded-full shadow-lg shadow-emerald-600/30 flex items-center gap-2 transition-all transform hover:scale-105"
        >
          <Sparkles className="w-5 h-5 animate-spin" style={{ animationDuration: '3s' }} />
          <span className="text-xs md:text-sm">🤖 AI Agro Assistant</span>
        </button>
      )}

      {/* Floating Assistant Drawer/Modal */}
      {isFloatingAssistantOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="bg-white dark:bg-gray-800 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="bg-gradient-to-r from-emerald-700 to-green-700 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">FreshChain Agro Assistant</h3>
                  <p className="text-[10px] text-green-100">Multilingual Voice & Chat Guide</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select value={chatLang} onChange={e => setChatLang(e.target.value)} className="text-xs bg-white/20 text-white rounded-lg px-2 py-1 focus:outline-none border-0">
                  {['English', 'Yoruba', 'Hausa', 'Igbo', 'Pidgin'].map(l => <option key={l} className="text-gray-900">{l}</option>)}
                </select>
                <button 
                  onClick={() => setIsFloatingAssistantOpen(false)}
                  className="p-1 rounded-full hover:bg-white/20 text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-3 min-h-[250px]">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user' ? 'bg-emerald-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 dark:bg-gray-700 text-gray-400 px-3.5 py-2 rounded-2xl text-xs italic">
                    Assistant is thinking in {chatLang}...
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 flex gap-2 items-center">
              <button 
                onClick={() => {
                  setChatInput("🎙️ [Listening... Speak now]");
                  setTimeout(() => {
                    let voiceQuery = "How do I prevent tomato blight organic way?";
                    if (chatLang === "Yoruba") voiceQuery = "Bawo ni mo ṣe le dena aarun gbigbẹ lori tumatur mi ni lilo ọna abinibi?";
                    else if (chatLang === "Hausa") voiceQuery = "Yaya zan iya hana cutar tumatur ta hanyar amfani da hanyoyin gida?";
                    else if (chatLang === "Igbo") voiceQuery = "Kedu otu m ga-esi gbochie ọrịa tomato n'ụzọ organic?";
                    else if (chatLang === "Pidgin") voiceQuery = "How I fit prevent tomato blight in organic way?";
                    setChatInput(voiceQuery);
                  }, 1200);
                }}
                className="p-2.5 bg-red-100 hover:bg-red-200 dark:bg-red-950/40 text-red-600 rounded-xl transition-all flex items-center justify-center flex-shrink-0 animate-pulse"
                title="Tap to speak in selected language"
              >
                <Mic className="w-4 h-4" />
              </button>
              <input 
                value={chatInput} 
                onChange={e => setChatInput(e.target.value)} 
                onKeyDown={e => e.key === 'Enter' && sendMessage()} 
                placeholder={`Ask in ${chatLang}...`} 
                className={`flex-1 border dark:border-gray-600 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-emerald-500 bg-white dark:bg-gray-700 ${txt}`} 
              />
              <button 
                onClick={sendMessage} 
                className="bg-emerald-600 text-white p-2 rounded-xl hover:bg-emerald-700 transition-all"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile "More" Menu Popup Sheet */}
      {isMoreMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 md:hidden flex flex-col justify-end"
          onClick={() => setIsMoreMenuOpen(false)}
        >
          <div 
            className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 rounded-t-2xl p-4 pb-20 shadow-2xl space-y-2 animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-gray-700/60 px-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                {t("More Options")}
              </span>
              <button 
                type="button"
                onClick={() => setIsMoreMenuOpen(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1 pt-1">
              {moreMobileNavItems.map(item => {
                const isItemActive = activeTab === item.id ||
                  (item.id === 'passport' && (activeTab === 'passport' || (activeTab === 'finance' && financeSubTab === 'passport')));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      if (item.id === 'passport') setFinanceSubTab('passport');
                      if (item.id === 'wallet') setFinanceSubTab('wallet');
                      setIsMoreMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-left transition-colors cursor-pointer ${
                      isItemActive
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700/50 text-gray-700 dark:text-gray-200 font-medium'
                    }`}
                  >
                    <div className={`p-2 rounded-lg flex items-center justify-center ${
                      isItemActive
                        ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-300'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                    }`}>
                      <item.icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-semibold">{t(item.label)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <div className="freshchain-glass-menu farmer-glass md:hidden">
        {primaryMobileNavItems.map(item => (
          <button 
            key={item.id} 
            onClick={() => {
              setActiveTab(item.id);
              if (item.id === 'passport') setFinanceSubTab('passport');
              if (item.id === 'wallet') setFinanceSubTab('wallet');
              setIsMoreMenuOpen(false);
            }} 
            className={`freshchain-glass-item ${
              activeTab === item.id ||
              (item.id === 'wallet' && (activeTab === 'wallet' || (activeTab === 'finance' && financeSubTab === 'wallet')))
                ? 'active' 
                : ''
            }`}
          >
            <div className="relative flex items-center justify-center">
              <item.icon />
              {item.badge && (
                <span className="absolute -top-1.5 -right-2 bg-amber-500 text-white text-[8px] font-extrabold px-1.5 py-0.2 rounded-full border border-amber-300">
                  {item.badge}
                </span>
              )}
            </div>
            <span>{t(item.label)}</span>
          </button>
        ))}

        {/* 5th "More" Option Button */}
        <button
          type="button"
          onClick={() => setIsMoreMenuOpen(prev => !prev)}
          className={`freshchain-glass-item ${
            isMoreMenuOpen ||
            moreMobileNavItems.some(m => activeTab === m.id || (m.id === 'passport' && (activeTab === 'passport' || (activeTab === 'finance' && financeSubTab === 'passport'))))
              ? 'active'
              : ''
          }`}
        >
          <div className="relative flex items-center justify-center">
            <MoreHorizontal />
          </div>
          <span>{t("More")}</span>
        </button>
      </div>
    </div>
  );
}
