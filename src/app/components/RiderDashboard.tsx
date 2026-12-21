import { useState, useEffect, useRef, Component, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { getOrders, updateOrderStatus, StorageOrder } from '../utils/storage';
import {
  TruckIcon, MapPin, Bell, User, Star, Home, Wallet, BarChart3,
  Settings, LogOut, CheckCircle2, Clock, Navigation, Package, Zap,
  Phone, MessageSquare, ArrowUpRight, Award, ChevronRight, AlertCircle, AlertTriangle,
  Sun, Moon, Camera, X, RefreshCw
} from 'lucide-react';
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
import { useAuth, useUser } from '@clerk/clerk-react';
import { doc, onSnapshot, setDoc, collection } from 'firebase/firestore';
import { ref, update, set } from 'firebase/database';
import { db, auth, rtdb } from '../../lib/firebase';
import { usePlatformUpload } from '../../hooks/usePlatformUpload';
import { RiderDispatchSkeleton } from '../../components/skeletons/RiderDispatchSkeleton';
import { RiderComplianceCard } from '../../components/RiderComplianceCard';
import { NotificationDrawer } from '../../components/NotificationDrawer';
import { RiderNotificationPayload } from '../../services/riderNotificationEngine';
import { RiderMap } from '../../components/RiderMap';

const ADDRESS_COORDINATES: { [key: string]: { lat: number; lng: number } } = {
  '14 Admiralty Way, Lekki': { lat: 6.4358, lng: 3.4612 },
  'Victoria Island, Lagos': { lat: 6.4281, lng: 3.4219 },
  'Surulere, Lagos': { lat: 6.5050, lng: 3.3619 },
  'Yaba, Lagos': { lat: 6.5181, lng: 3.3694 },
  '14 Allen Avenue, Ikeja, Lagos': { lat: 6.5951, lng: 3.3424 },
  'Lekki': { lat: 6.4358, lng: 3.4612 },
  'Surulere': { lat: 6.5050, lng: 3.3619 },
  'Victoria Island': { lat: 6.4281, lng: 3.4219 },
  'Yaba': { lat: 6.5181, lng: 3.3694 }
};

type Tab = 'overview' | 'deliveries' | 'earnings' | 'route';

const weeklyEarnings = [
  { day: 'Mon', earned: 0, deliveries: 0 },
  { day: 'Tue', earned: 0, deliveries: 0 },
  { day: 'Wed', earned: 0, deliveries: 0 },
  { day: 'Thu', earned: 0, deliveries: 0 },
  { day: 'Fri', earned: 0, deliveries: 0 },
  { day: 'Sat', earned: 0, deliveries: 0 },
  { day: 'Sun', earned: 0, deliveries: 0 },
];

const pendingDeliveries: Array<{ id: string; customer: string; address: string; items: number; weight: string; earnings: number; distance: string; time: string; priority: 'normal' | 'high' | 'urgent' }> = [];

const completedToday: Array<{ id: string; customer: string; earnings: number; time: string; distance: string; rating: number }> = [];

const routeStops: Array<{ order: string; customer: string; address: string; time: string; status: string }> = [];

export function RiderDashboard() {
  const navigate = useNavigate();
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
              if (data.role !== 'rider') {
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
      console.log("RiderDashboard: resilient auth fallback triggered via event");
      runResilientFallback();
    };

    window.addEventListener('firebase-auth-fallback', handleFallbackEvent);

    if ((window as any).__firebase_resilient_fallback) {
      console.log("RiderDashboard: resilient auth fallback active on mount");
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

  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [activeDelivery, setActiveDelivery] = useState(true);
  const [acceptedOrders, setAcceptedOrders] = useState<string[]>([]);
  const [isOnline, setIsOnline] = useState(true);

  const handleToggleOnline = async () => {
    const nextState = !isOnline;
    setIsOnline(nextState);
    if (user?.id) {
      try {
        const nowIso = new Date().toISOString();
        const riderRtdbRef = ref(rtdb, `riders/${user.id}`);
        await update(riderRtdbRef, {
          isOnline: nextState,
          lastStatusUpdate: nowIso
        }).catch(async () => {
          await set(riderRtdbRef, {
            isOnline: nextState,
            lastStatusUpdate: nowIso
          });
        });

        const profileRef = doc(db, "profiles", user.id);
        await setDoc(profileRef, { isOnline: nextState, lastStatusUpdate: nowIso }, { merge: true });
      } catch (err) {
        console.warn("Global rider status sync notice:", err);
      }
    }
  };

  // --- UPLOAD PIPELINE HOOKS ---
  const { uploadFile } = usePlatformUpload();
  const [isUploadingOnboarding, setIsUploadingOnboarding] = useState(false);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [uploadedOnboardingUrl, setUploadedOnboardingUrl] = useState<string | null>(null);
  const [uploadedProofUrl, setUploadedProofUrl] = useState<string | null>(null);

  // --- RIDER DELIVERIES & PROOF OF DELIVERY STATES ---
  const [deliveryProofModalOpen, setDeliveryProofModalOpen] = useState(false);
  const [deliveryTargetOrderId, setDeliveryTargetOrderId] = useState<string | null>(null);
  const [deliveryProofFile, setDeliveryProofFile] = useState<File | null>(null);
  const [deliveryProofPreview, setDeliveryProofPreview] = useState<string | null>(null);
  const [deliveryProofSubmitting, setDeliveryProofSubmitting] = useState(false);
  const [deliveryProofResult, setDeliveryProofResult] = useState<any>(null);

  // --- IN-APP TURN-BY-TURN NAVIGATION MODE ---
  const [isNavigatingMode, setIsNavigatingMode] = useState(false);

  // --- DISPATCH FEED FILTER & ORDER DETAIL DRAWER STATES ---
  const [deliveryFilter, setDeliveryFilter] = useState<'all' | 'urgent' | 'nearest' | 'highest_pay'>('all');
  const [selectedOrderModal, setSelectedOrderModal] = useState<any>(null);

  // --- EARNINGS, WITHDRAWAL & STATEMENT STATES ---
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [selectedBank, setSelectedBank] = useState<string>('Kuda Microfinance Bank — 2049182390');
  const [isProcessingWithdrawal, setIsProcessingWithdrawal] = useState(false);
  const [withdrawalReceipt, setWithdrawalReceipt] = useState<any | null>(null);
  const [statementToast, setStatementToast] = useState(false);
  const [withdrawnTotal, setWithdrawnTotal] = useState(0);

  // Clean Order ID helper to prevent raw database string leaks
  const formatCleanOrderId = (rawId: string) => {
    if (!rawId) return '#FC-4520';
    if (rawId.startsWith('#')) return rawId;
    if (rawId.startsWith('order_')) {
      const clean = rawId.replace('order_', '');
      return `#FC-${clean.slice(-4).toUpperCase()}`;
    }
    if (rawId.length > 8) {
      return `#FC-${rawId.slice(-4).toUpperCase()}`;
    }
    return `#${rawId}`;
  };

  // --- SILENT RIDER COMPLIANCE & NOTIFICATIONS ---
  const [riderDoc, setRiderDoc] = useState<any>(null);
  const [showNotificationDrawer, setShowNotificationDrawer] = useState<boolean>(false);

  useEffect(() => {
    if (user?.id) {
      const riderRef = doc(db, 'riders', user.id);
      const unsubRider = onSnapshot(riderRef, (snap) => {
        if (snap.exists()) {
          setRiderDoc(snap.data());
        }
      }, (err) => console.debug("Rider doc subscription debug:", err));

      return () => unsubRider();
    }
  }, [user?.id]);

  const pushToNotificationCenter = async (notif: RiderNotificationPayload) => {
    if (!user?.id) return;
    try {
      const notifRef = doc(db, 'notifications', `${notif.id}_${user.id}`);
      await setDoc(
        notifRef,
        {
          id: `${notif.id}_${user.id}`,
          userId: user.id,
          title: notif.title,
          message: notif.message,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read: notif.read,
          type: notif.type === 'SUCCESS' ? 'delivery' : notif.type === 'WARNING' ? 'market' : 'escrow'
        },
        { merge: true }
      );
    } catch (err) {
      console.warn("Non-blocking notification push error:", err);
    }
  };

  // --- RIDER ONBOARDING DOCUMENT STATES ---
  const [onboardingDocType, setOnboardingDocType] = useState('Rider License');
  const [onboardingFile, setOnboardingFile] = useState<File | null>(null);
  const [onboardingPreview, setOnboardingPreview] = useState<string | null>(null);
  const [onboardingVerifying, setOnboardingVerifying] = useState(false);
  const [onboardingVerified, setOnboardingVerified] = useState(false);
  const [onboardingResult, setOnboardingResult] = useState<any>(null);

  const [simulatedCreatedAt, setSimulatedCreatedAt] = useState<Date | null>(null);
  const [simulatedOverSixMonths, setSimulatedOverSixMonths] = useState(false);

  // --- VERIFICATION INTERVAL CALCULATION ---
  const getVerificationStatus = () => {
    const accountCreatedAt = simulatedCreatedAt || (user?.createdAt ? new Date(user.createdAt) : new Date());
    const now = new Date();
    const diffInMs = now.getTime() - accountCreatedAt.getTime();
    const diffInMonths = diffInMs / (1000 * 60 * 60 * 24 * 30.4375);
    const nextVerificationDate = new Date(accountCreatedAt.getTime() + 6 * 30.4375 * 24 * 60 * 60 * 1000);
    
    return {
      needsReverification: diffInMonths >= 6,
      monthsRemaining: Math.max(0, 6 - diffInMonths).toFixed(1),
      nextVerificationDate: nextVerificationDate.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }),
      diffInMonths
    };
  };

  const { needsReverification, nextVerificationDate, monthsRemaining } = getVerificationStatus();

  useEffect(() => {
    if (isLoaded && user) {
      const accountCreatedAt = simulatedCreatedAt || (user.createdAt ? new Date(user.createdAt) : new Date());
      const now = new Date();
      const diffInMs = now.getTime() - accountCreatedAt.getTime();
      const diffInMonths = diffInMs / (1000 * 60 * 60 * 24 * 30.4375);
      const past = diffInMonths >= 6;
      
      if (!past) {
        setOnboardingVerified(true);
      } else if (!simulatedOverSixMonths) {
        setOnboardingVerified(false);
      }
    }
  }, [isLoaded, user, simulatedCreatedAt, simulatedOverSixMonths]);


  // --- REGIONAL LOGISTICS & COORDINATE SIMULATOR STATES (Node 4 & 8) ---
  const [operatingRadius, setOperatingRadius] = useState<number>(15); // Operating radius in KM
  const [isGpsStreaming, setIsGpsStreaming] = useState<boolean>(false);
  const [currentGps, setCurrentGps] = useState<{ lat: number; lng: number }>({ lat: 6.5244, lng: 3.3792 }); // Ikeja default

  // GPS Movement Simulation Effect (Node 4: Precise Pickup-to-Destination Tracking)
  useEffect(() => {
    if (isGpsStreaming) {
      const interval = setInterval(() => {
        setCurrentGps(prev => {
          // Progress from Ikeja (6.5244, 3.3792) to Lekki Hub (6.4281, 3.4219)
          const latDiff = 6.4281 - prev.lat;
          const lngDiff = 3.4219 - prev.lng;
          
          if (Math.abs(latDiff) < 0.005 && Math.abs(lngDiff) < 0.005) {
            setIsGpsStreaming(false);
            return { lat: 6.4281, lng: 3.4219 };
          }
          
          return {
            lat: parseFloat((prev.lat + latDiff * 0.15).toFixed(4)),
            lng: parseFloat((prev.lng + lngDiff * 0.15).toFixed(4))
          };
        });
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isGpsStreaming]);

  // Synchronize dynamic coordinates to Firestore with throttling to conserve daily write quota
  const lastLocationSyncRef = useRef<number>(0);
  useEffect(() => {
    if (user?.id) {
      const now = Date.now();
      // Throttle Firestore writes to at most once every 45 seconds to stay within free tier quota limits
      if (now - lastLocationSyncRef.current < 45000) {
        return;
      }
      lastLocationSyncRef.current = now;

      const syncLocation = async () => {
        try {
          // 1. PRIMARY: Sync to Firestore under rider document ID
          const riderLocRef = doc(db, 'rider_locations', user.id);
          await setDoc(riderLocRef, {
            riderId: user.id,
            location: {
              latitude: currentGps.lat,
              longitude: currentGps.lng,
            },
            latitude: currentGps.lat,
            longitude: currentGps.lng,
            updatedAt: new Date().toISOString()
          }, { merge: true }).catch(err => {
            if (err?.code === 'resource-exhausted') {
              console.debug("Firestore write quota reached. Skipping location write.");
            } else {
              console.debug("Firestore rider location sync error:", err);
            }
          });

          // 2. Sync to Firestore under all accepted orders
          if ((acceptedOrders || []).length > 0) {
            for (const orderId of acceptedOrders) {
              await setDoc(doc(db, 'rider_locations', orderId), {
                riderId: user.id,
                location: {
                  latitude: currentGps.lat,
                  longitude: currentGps.lng,
                },
                latitude: currentGps.lat,
                longitude: currentGps.lng,
                updatedAt: new Date().toISOString()
              }, { merge: true }).catch(err => {
                if (err?.code === 'resource-exhausted') {
                  console.debug("Firestore write quota reached.");
                } else {
                  console.debug("Firestore position sync error:", err);
                }
              });
            }
          }

        } catch (err) {
          console.debug("Location sync exception handled:", err);
        }
      };
      
      syncLocation();
    }
  }, [currentGps, user?.id, acceptedOrders]);

  // Subscribe to live location updates from Firestore
  useEffect(() => {
    if (user?.id) {
      // Primary Firestore Listener
      const riderLocDoc = doc(db, 'rider_locations', user.id);
      const unsubFirestoreLoc = onSnapshot(riderLocDoc, (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (data && (data.latitude || data.location?.latitude)) {
            const lat = parseFloat(data.latitude || data.location?.latitude);
            const lng = parseFloat(data.longitude || data.location?.longitude);
            if (!isNaN(lat) && !isNaN(lng)) {
              setCurrentGps({ lat, lng });
            }
          }
        }
      }, (err) => console.debug("Firestore live location subscription debug:", err));

      return () => {
        unsubFirestoreLoc();
      };
    }
  }, [user?.id]);

  // Storage integration states
  const [liveOrders, setLiveOrders] = useState<StorageOrder[]>([]);

  useEffect(() => {
    if (!profile) return;

    // 1. Load local orders first for offline responsiveness
    setLiveOrders(getOrders());

    // 2. Subscribe to orders collection in Firestore in real-time
    const unsubOrders = onSnapshot(collection(db, "orders"), (snapshot) => {
      const dbOrders = snapshot.docs.map(doc => doc.data() as StorageOrder);
      const localOrders = getOrders();
      const merged = [...dbOrders];
      
      localOrders.forEach(localO => {
        if (!merged.some(o => o.id === localO.id)) {
          merged.push(localO);
        }
      });
      
      setLiveOrders(merged);
      localStorage.setItem('freshchain_orders', JSON.stringify(merged));
    }, (err) => {
      console.error("Rider orders real-time error:", err);
    });

    return () => unsubOrders();
  }, [profile]);

  if (!isLoaded || authChecking) {
    return <RiderDispatchSkeleton />;
  }

  const handleAcceptOrder = (orderId: string) => {
    setAcceptedOrders(prev => [...prev, orderId]);
    updateOrderStatus(orderId, 'IN_TRANSIT', 'Ibrahim Suleiman', '+234 812 345 6789', user?.id);
    setLiveOrders(getOrders());
  };

  const handleDeliverOrder = (orderId: string) => {
    updateOrderStatus(orderId, 'DELIVERED', 'Ibrahim Suleiman', '+234 812 345 6789', user?.id);
    setAcceptedOrders(prev => prev.filter(id => id !== orderId));
    setLiveOrders(getOrders());
    alert(`Order ${orderId} successfully delivered! Earnings added to your wallet.`);
  };

  const handleVerifyOnboardingCredential = async () => {
    if (!onboardingFile) return;
    setOnboardingVerifying(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(onboardingFile);
      reader.onload = async () => {
        const base64Data = reader.result as string;
        try {
          const response = await fetch('/api/ai/verify-id', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageBase64: base64Data, docType: onboardingDocType }),
          });
          if (response.ok) {
            const data = await response.json();
            setOnboardingResult(data);
            setOnboardingVerified(true);
          } else {
            alert("Verification server error.");
          }
        } catch (err) {
          console.error("Onboarding verification failed:", err);
        } finally {
          setOnboardingVerifying(false);
        }
      };
    } catch (err) {
      console.error("FileReader failed:", err);
      setOnboardingVerifying(false);
    }
  };

  const handleVerifyDeliveryProof = async () => {
    if (!deliveryProofFile || !deliveryTargetOrderId) return;
    setDeliveryProofSubmitting(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(deliveryProofFile);
      reader.onload = async () => {
        const base64Data = reader.result as string;
        try {
          const response = await fetch('/api/ai/verify-id', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageBase64: base64Data, docType: 'Delivery Confirmation' }),
          });
          if (response.ok) {
            const data = await response.json();
            setDeliveryProofResult(data);
            
            // Actually deliver the order on storage too!
            if (deliveryTargetOrderId !== '#4521') {
              updateOrderStatus(deliveryTargetOrderId, 'DELIVERED', 'Ibrahim Suleiman', '+234 812 345 6789', user?.id);
              setAcceptedOrders(prev => prev.filter(id => id !== deliveryTargetOrderId));
              setLiveOrders(getOrders());
            } else {
              setActiveDelivery(false);
            }
          } else {
            alert("Failed to confirm visual delivery proof.");
          }
        } catch (err) {
          console.error("Delivery proof failed:", err);
        } finally {
          setDeliveryProofSubmitting(false);
        }
      };
    } catch (err) {
      console.error("FileReader failed:", err);
      setDeliveryProofSubmitting(false);
    }
  };

  const formattedPending = (Array.isArray(liveOrders) ? liveOrders : [])
    .filter(o => o && o.status === 'PENDING')
    .map(o => {
      const itemsArr = Array.isArray(o?.items) ? o.items : [];
      const totalItemsQty = itemsArr.reduce((acc: number, curr: any) => acc + (curr?.qty || 0), 0);
      return {
        id: o.id,
        customer: o.customerName,
        address: o.address,
        items: totalItemsQty,
        weight: `${totalItemsQty}kg`,
        earnings: Math.round((o.total || 0) * 0.15 + 500),
        distance: '5.4km',
        time: '18 min',
        priority: 'high' as const
      };
    });

  const allPendingDeliveries = [...formattedPending, ...pendingDeliveries];

  // Node 8 Rider Operating Radius dynamic filtering
  const filteredDeliveries = allPendingDeliveries.filter(del => {
    const numericDistance = parseFloat(del.distance.replace(/[^0-9.]/g, '')) || 5.0;
    return numericDistance <= operatingRadius;
  });

  const navItems: { id: Tab; label: string; icon: typeof Home }[] = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'deliveries', label: 'Deliveries', icon: Package },
    { id: 'route', label: 'Route AI', icon: Navigation },
    { id: 'earnings', label: 'Earnings', icon: Wallet },
  ];

  // --- COMPLETED TRANSACTIONS & DYNAMIC REALTIME EARNINGS ---
  const completedFromLive = (Array.isArray(liveOrders) ? liveOrders : [])
    .filter(o => o && ((o.status as string) === 'DELIVERED' || (o.status as string) === 'COMPLETED'))
    .map(o => ({
      id: formatCleanOrderId(o.id),
      customer: o.customerName || 'Customer',
      earnings: Math.round((o.total || 0) * 0.15 + 500),
      time: o.createdAt ? new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Today',
      distance: '5.2km',
      rating: 5
    }));

  const completedTransactionsList = [
    ...completedFromLive,
    ...completedToday
  ];

  const liveCompletedTotal = completedTransactionsList.reduce((acc, curr) => acc + (curr.earnings || 0), 0);
  const baseWeeklyTotal = Array.isArray(weeklyEarnings) ? weeklyEarnings.reduce((s: number, d: any) => s + (d?.earned || 0), 0) : 0;
  const grossWeeklyEarnings = baseWeeklyTotal + liveCompletedTotal;
  const netWithdrawableEarnings = Math.max(0, grossWeeklyEarnings - withdrawnTotal);
  const totalDeliveriesCount = completedTransactionsList.length;
  const avgPerDelivery = totalDeliveriesCount > 0 ? Math.round(grossWeeklyEarnings / totalDeliveriesCount) : 0;

  const formattedTodayDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const handleDownloadStatement = () => {
    const csvHeader = "Order ID,Customer,Time,Distance,Payout (NGN),Status\n";
    const rows = completedTransactionsList.map(t => 
      `"${formatCleanOrderId(t.id)}","${t.customer}","${t.time}","${t.distance || '5.0km'}","${t.earnings}","Paid to Wallet"`
    ).join("\n");
    
    const blob = new Blob([csvHeader + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `FreshChain_Rider_Earnings_Statement_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setStatementToast(true);
    setTimeout(() => setStatementToast(false), 4000);
  };

  const handleConfirmWithdrawal = () => {
    const amountToWithdraw = parseFloat(withdrawAmount);
    if (isNaN(amountToWithdraw) || amountToWithdraw <= 0) {
      setWithdrawError("Please enter a valid amount greater than ₦0.");
      return;
    }
    if (amountToWithdraw > netWithdrawableEarnings) {
      setWithdrawError(`Entered amount exceeds your available balance of ₦${netWithdrawableEarnings.toLocaleString()}.`);
      return;
    }

    setWithdrawError(null);
    setIsProcessingWithdrawal(true);
    setTimeout(() => {
      setWithdrawnTotal(prev => prev + amountToWithdraw);
      setIsProcessingWithdrawal(false);
      setWithdrawModalOpen(false);
      setWithdrawalReceipt({
        reference: `TX-PAYOUT-${Math.floor(100000 + Math.random() * 900000)}`,
        amount: amountToWithdraw,
        bank: selectedBank,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString()
      });
    }, 1500);
  };

  const card = `bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl`;
  const txt = `text-gray-900 dark:text-white`;
  const txtMuted = `text-gray-500 dark:text-gray-400`;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#F7F8F5] dark:bg-gray-950 flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 bg-orange-700 dark:bg-gray-900 text-white flex-col fixed h-full z-40 border-r border-orange-600 dark:border-gray-800">
        <button 
          type="button" 
          className="w-full text-left p-5 border-b border-orange-600 dark:border-gray-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-white" 
          onClick={() => navigate('/rider')}
          aria-label="FreshChain Rider Portal Home"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-orange-500 dark:bg-orange-600 rounded-lg flex items-center justify-center">
              <TruckIcon className="w-4 h-4 text-white" />
            </div>
            <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>FreshChain</span>
          </div>
          <div className="text-xs text-orange-300 mt-1 ml-10">Rider Portal</div>
        </button>

        <div className="hidden md:flex items-center gap-3 p-5 border-b border-orange-600 dark:border-gray-800">
          <div className="w-10 h-10 bg-orange-500 dark:bg-orange-600 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 border border-orange-400/30">
            {profile?.avatarUrl ? (
              <img src={profile.avatarUrl} alt="Rider Avatar" className="w-full h-full object-cover" />
            ) : (
              <User className="w-5 h-5 text-white" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{profile?.fullName || user?.fullName || "Ibrahim Suleiman"}</div>
            <div className="text-xs text-orange-300">{profile?.vehicleType ? `${profile.vehicleType} • ${profile.operatingArea}` : "Motorcycle • Lagos"}</div>
          </div>
          <button 
            onClick={handleToggleOnline} 
            className={`px-3 py-1 text-xs font-semibold rounded-full flex items-center gap-1.5 transition-all cursor-pointer ${
              isOnline 
                ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30" 
                : "bg-slate-700/50 text-slate-300 border border-slate-600/50"
            }`}
            title="Toggle Availability"
          >
            <span className={`w-2 h-2 rounded-full ${isOnline ? "bg-emerald-400 animate-pulse" : "bg-slate-400"}`} />
            {isOnline ? "Online" : "Offline"}
          </button>
        </div>

        <div className={`hidden md:block mx-4 mt-3 px-3 py-2 rounded-lg text-xs text-center ${isOnline ? 'bg-green-500/20 text-green-300' : 'bg-orange-600/50 dark:bg-gray-800 text-orange-300 dark:text-gray-400'}`}>
          {isOnline ? '🟢 Online — Accepting Orders' : '⚫ Offline — Not Available'}
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto mt-2">
          {navItems.map(item => (
            <button key={item.id} onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all ${activeTab === item.id ? 'bg-orange-500 dark:bg-orange-600 text-white shadow-lg' : 'text-orange-200 dark:text-gray-300 hover:bg-orange-600 dark:hover:bg-gray-800 hover:text-white'}`}>
              <item.icon className="w-4 h-4" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 space-y-1 border-t border-orange-600 dark:border-gray-800">
          <button onClick={() => navigate('/rider/profile')} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-orange-200 dark:text-gray-400 hover:bg-orange-600 dark:hover:bg-gray-800 hover:text-white transition-all cursor-pointer">
            <Settings className="w-4 h-4" /> Profile & Settings
          </button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-orange-300 dark:text-gray-400 hover:bg-orange-600 dark:hover:bg-gray-800 hover:text-white transition-all cursor-pointer">
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </AlertDialogTrigger>
            <AlertDialogPopup from="top">
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <LogOut className="w-5 h-5 text-orange-500" /> Sign Out Confirmation
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to sign out of the FreshChain Rider & Dispatch Portal?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => signOut()}
                  className="bg-orange-600 hover:bg-orange-700 text-white font-bold"
                >
                  Sign Out
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogPopup>
          </AlertDialog>
        </div>
      </aside>

      <main className="flex-1 min-w-0 w-full max-w-full overflow-x-hidden md:ml-60">
        <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-3.5 py-2.5 sm:px-6 sm:py-4 flex items-center justify-between sticky top-0 z-30">
          <div>
            <h1 className={`${txt} font-bold text-base sm:text-xl`}>{navItems.find(n => n.id === activeTab)?.label}</h1>
            <p className={`text-[11px] sm:text-xs ${txtMuted}`}>{formattedTodayDate} · Lagos, Nigeria</p>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3">
            {/* Desktop View toggle button */}
            <button
              onClick={handleToggleOnline}
              className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                isOnline 
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" 
                  : "bg-slate-700/50 text-slate-400 border-slate-600/50"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isOnline ? "bg-emerald-400 animate-pulse" : "bg-slate-400"}`} />
              {isOnline ? "Online" : "Offline"}
            </button>

            {/* Mobile View Sticky Top Header toggle button */}
            <button
              onClick={handleToggleOnline}
              className={`flex md:hidden items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                isOnline 
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" 
                  : "bg-slate-700/50 text-slate-400 border-slate-600/50"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isOnline ? "bg-emerald-400 animate-pulse" : "bg-slate-400"}`} />
              {isOnline ? "Online" : "Offline"}
            </button>
            <button 
              onClick={() => setShowNotificationDrawer(true)} 
              className="relative p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg"
              title="Notification Center"
            >
              <AnimatedBell animateOnHover className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
            </button>
            <button 
              onClick={() => navigate('/rider/profile')} 
              className="w-9 h-9 bg-orange-600 rounded-full flex items-center justify-center overflow-hidden border border-orange-400/30 hover:scale-105 transition-all cursor-pointer"
              title="Rider Profile & Settings"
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
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Today's Earnings", value: '₦8,400', sub: '7 deliveries', color: 'text-orange-600', up: true },
                  { label: 'Pending Orders', value: '4', sub: '1 urgent', color: txt, up: false },
                  { label: 'Rating', value: '4.9★', sub: '284 reviews', color: 'text-yellow-600', up: true },
                  { label: 'Weekly Total', value: '₦64,400', sub: '+18% vs last wk', color: 'text-green-600', up: true },
                ].map((stat, i) => (
                  <div key={i} className={`${card} p-5`}>
                    <div className={`text-xs ${txtMuted} mb-2`}>{stat.label}</div>
                    <div className={`text-2xl mb-1.5 ${stat.color}`} style={{ fontWeight: 800 }}>{stat.value}</div>
                    <div className={`text-xs ${stat.up ? 'text-green-600' : 'text-orange-500'}`}>{stat.up ? '↑' : '!'} {stat.sub}</div>
                  </div>
                ))}
              </div>

              {activeDelivery && (
                <div className="bg-gradient-to-r from-orange-600 to-orange-500 text-white rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse" />
                      <span style={{ fontWeight: 700 }}>Active Delivery</span>
                    </div>
                    <div className="bg-orange-400/50 px-3 py-1 rounded-full text-sm">In Transit</div>
                  </div>
                  <div className="bg-white/10 border border-white/20 rounded-xl p-5 mb-4">
                    <div className="grid md:grid-cols-3 gap-4">
                      <div>
                        <div className="text-orange-200 text-xs mb-1">Order</div>
                        <div style={{ fontWeight: 700, fontSize: '1.25rem' }}>#4521</div>
                        <div className="text-orange-100 text-sm">Mrs. Adeyemi</div>
                      </div>
                      <div>
                        <div className="text-orange-200 text-xs mb-1">Destination</div>
                        <div className="flex items-start gap-1 mt-1"><MapPin className="w-4 h-4 flex-shrink-0 mt-0.5" /><span className="text-sm">14 Allen Avenue, Ikeja, Lagos</span></div>
                      </div>
                      <div>
                        <div className="text-orange-200 text-xs mb-1">ETA</div>
                        <div style={{ fontWeight: 700, fontSize: '1.5rem' }}>8 min</div>
                        <div className="text-orange-200 text-xs">1.4km remaining</div>
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="bg-white/10 rounded-lg p-3"><div className="text-orange-200 text-xs mb-0.5">Contents</div><div className="text-sm">3 items • 8.5kg</div></div>
                      <div className="bg-white/10 rounded-lg p-3"><div className="text-orange-200 text-xs mb-0.5">Earnings</div><div className="text-sm" style={{ fontWeight: 700 }}>₦1,200</div></div>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => { setActiveTab('route'); setIsNavigatingMode(true); }} 
                      className="flex-1 flex items-center justify-center gap-2 bg-white text-orange-700 py-3 rounded-xl font-semibold hover:bg-orange-50 text-sm"
                    >
                      <Navigation className="w-4 h-4" /> View Route
                    </button>
                    <button className="flex items-center justify-center gap-2 bg-white text-orange-600 py-3 px-4 rounded-xl hover:bg-orange-50"><Phone className="w-4 h-4" /></button>
                    <button className="flex items-center justify-center gap-2 bg-white text-orange-600 py-3 px-4 rounded-xl hover:bg-orange-50"><MessageSquare className="w-4 h-4" /></button>
                    <button 
                      onClick={() => {
                        setDeliveryTargetOrderId('#4521');
                        setDeliveryProofModalOpen(true);
                        setDeliveryProofResult(null);
                        setDeliveryProofPreview(null);
                        setDeliveryProofFile(null);
                      }} 
                      className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 text-sm"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Mark Delivered
                    </button>
                  </div>
                </div>
              )}

              {/* Silent 6-Month Rider Compliance Engine */}
              <RiderComplianceCard
                riderData={riderDoc || {
                  riderId: user?.id,
                  verifiedAt: profile?.verifiedAt || (user?.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString()),
                  driverLicenseUrl: profile?.identity_docs_url,
                  vehiclePapersUrl: profile?.vehicle_papers_url,
                  isVerified: true
                }}
                userId={user?.id}
                pushToNotificationCenter={pushToNotificationCenter}
                cardStyle={card}
                txtStyle={txt}
                txtMutedStyle={txtMuted}
              />

              <div className={`${card} p-6`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className={txt} style={{ fontWeight: 600 }}>Next in Queue</h3>
                  <button onClick={() => setActiveTab('deliveries')} className="text-sm text-orange-600 hover:text-orange-700 flex items-center gap-1">View all <ChevronRight className="w-3.5 h-3.5" /></button>
                </div>
                <div className="space-y-3">
                  {filteredDeliveries.slice(0, 2).map((del, i) => (
                    <div key={`next-queue-${del.id || i}-${i}`} className={`border dark:border-gray-700 rounded-xl p-4 ${del.priority === 'urgent' ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/10' : del.priority === 'high' ? 'border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/10' : 'dark:bg-gray-700/30'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className={txt} style={{ fontWeight: 600, fontSize: '0.9rem' }}>{formatCleanOrderId(del.id)}</span>
                          {del.priority === 'urgent' && <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full">Urgent</span>}
                          {del.priority === 'high' && <span className="text-xs bg-orange-500 text-white px-2 py-0.5 rounded-full">Priority</span>}
                        </div>
                        <span className="text-green-700 dark:text-green-400 text-sm" style={{ fontWeight: 700 }}>₦{del.earnings.toLocaleString()}</span>
                      </div>
                      <div className={`text-sm ${txt}`}>{del.customer}</div>
                      <div className={`flex items-center gap-3 text-xs ${txtMuted} mt-1`}>
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{del.distance}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{del.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`${card} p-6`}>
                <h3 className={`mb-4 ${txt}`} style={{ fontWeight: 600 }}>Completed Today</h3>
                <div className="space-y-3">
                  {completedToday.map((d, i) => (
                    <div key={`completed-${d.id || i}-${i}`} className={`flex items-center justify-between py-2 border-b dark:border-gray-700 last:border-0`}>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-green-50 dark:bg-green-900/30 rounded-lg flex items-center justify-center"><CheckCircle2 className="w-4 h-4 text-green-600" /></div>
                        <div>
                          <div className={`text-sm ${txt}`} style={{ fontWeight: 500 }}>{d.customer}</div>
                          <div className={`text-xs ${txtMuted}`}>{formatCleanOrderId(d.id)} • {d.time}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-green-600" style={{ fontWeight: 700 }}>+₦{d.earnings.toLocaleString()}</div>
                        <div className="flex items-center gap-0.5 justify-end">{[...Array(d.rating)].map((_, j) => <Star key={`star-${j}`} className="w-3 h-3 text-yellow-400 fill-yellow-400" />)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* DELIVERIES */}
          {activeTab === 'deliveries' && (() => {
            const displayedDeliveries = filteredDeliveries.filter(del => {
              if (deliveryFilter === 'urgent') return del.priority === 'urgent' || del.priority === 'high';
              if (deliveryFilter === 'nearest') {
                const numDist = parseFloat(del.distance.replace(/[^0-9.]/g, '')) || 10;
                return numDist <= 8.0;
              }
              if (deliveryFilter === 'highest_pay') return del.earnings >= 2000;
              return true;
            });

            return (
              <div className="space-y-6">
                {/* Filter Bar */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                  <button 
                    onClick={() => setDeliveryFilter('all')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${deliveryFilter === 'all' ? 'bg-orange-600 text-white shadow-sm' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50'}`}
                  >
                    All Orders ({filteredDeliveries.length})
                  </button>
                  <button 
                    onClick={() => setDeliveryFilter('urgent')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${deliveryFilter === 'urgent' ? 'bg-red-600 text-white shadow-sm' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50'}`}
                  >
                    🔴 Urgent & Priority
                  </button>
                  <button 
                    onClick={() => setDeliveryFilter('nearest')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${deliveryFilter === 'nearest' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50'}`}
                  >
                    📍 Nearest (&lt; 8km)
                  </button>
                  <button 
                    onClick={() => setDeliveryFilter('highest_pay')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${deliveryFilter === 'highest_pay' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50'}`}
                  >
                    💰 Highest Pay (&ge; ₦2,000)
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>Showing {displayedDeliveries.length} available dispatch jobs</span>
                  <span className="flex items-center gap-1 text-green-600 dark:text-green-400"><Zap className="w-3.5 h-3.5" /> Live WebSocket Dispatch Feed</span>
                </div>

                <div className="space-y-4">
                  {displayedDeliveries.length === 0 ? (
                    <div className={`${card} p-8 text-center`}>
                      <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                      <p className={`text-sm font-semibold ${txt}`}>No orders matching this filter</p>
                      <p className={`text-xs ${txtMuted} mt-1`}>Try switching to "All Orders" or increasing your operating radius.</p>
                      <button onClick={() => setDeliveryFilter('all')} className="mt-4 px-4 py-2 bg-orange-600 text-white text-xs font-bold rounded-xl hover:bg-orange-700">
                        View All Orders
                      </button>
                    </div>
                  ) : (
                    displayedDeliveries.map((del, i) => (
                      <div key={`delivery-card-${del.id || i}-${i}`} className={`${card} overflow-hidden ${del.priority === 'urgent' ? 'border-red-200 dark:border-red-800' : del.priority === 'high' ? 'border-orange-200 dark:border-orange-800' : ''} hover:shadow-md transition-all cursor-pointer`} onClick={() => setSelectedOrderModal(del)}>
                        {/* Urgent Acceptance Window Banner */}
                        {(del.priority === 'urgent' || del.priority === 'high') && !acceptedOrders.includes(del.id) && (
                          <div className="bg-red-500/10 dark:bg-red-900/30 px-4 py-1.5 border-b border-red-200 dark:border-red-800 flex items-center justify-between text-xs text-red-700 dark:text-red-300 font-medium">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-red-600 animate-pulse flex-shrink-0" />
                              <span>Acceptance Window: <strong className="font-bold">18s remaining</strong></span>
                            </div>
                            <div className="w-20 bg-red-200 dark:bg-red-800 rounded-full h-1.5 overflow-hidden flex-shrink-0">
                              <div className="bg-red-600 h-full rounded-full animate-pulse" style={{ width: '70%' }} />
                            </div>
                          </div>
                        )}

                        <div className={`px-4 py-2 flex items-center justify-between text-xs ${del.priority === 'urgent' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400' : del.priority === 'high' ? 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400' : 'bg-gray-50 dark:bg-gray-700/50 text-gray-500'}`}>
                          <span>{del.priority === 'urgent' ? '🔴 Urgent Dispatch' : del.priority === 'high' ? '🟠 Priority Order' : '🟢 Standard Order'}</span>
                          <span style={{ fontWeight: 600 }}>{del.distance} away</span>
                        </div>
                        <div className="p-5">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <div className={`flex items-center gap-2 mb-0.5`}>
                                <span className={txt} style={{ fontWeight: 700, fontSize: '1rem' }}>{formatCleanOrderId(del.id)}</span>
                                <span className={txtMuted}>•</span>
                                <span className={`text-sm ${txt}`}>{del.customer}</span>
                              </div>
                              <div className={`flex items-center gap-1.5 text-sm ${txtMuted}`}><MapPin className="w-3.5 h-3.5 text-orange-500 flex-shrink-0" />{del.address}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-green-700 dark:text-green-400" style={{ fontWeight: 800, fontSize: '1.25rem' }}>₦{del.earnings.toLocaleString()}</div>
                              <div className={`text-xs ${txtMuted}`}>Est. payout</div>
                            </div>
                          </div>

                          {/* Refined Card Metrics (Hide 0 values) */}
                          <div className={`flex items-center gap-3 text-xs ${txtMuted} mb-4 flex-wrap`}>
                            {del.items && del.items > 0 ? (
                              <span className="flex items-center gap-1 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 px-2 py-0.5 rounded-md font-medium"><Package className="w-3.5 h-3.5 text-orange-500" />{del.items} {del.items === 1 ? 'item' : 'items'}</span>
                            ) : null}
                            {del.weight && del.weight !== '0' && del.weight !== '0kg' && del.weight !== '0.0kg' ? (
                              <span className="flex items-center gap-1 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-md font-medium"><Award className="w-3.5 h-3.5 text-blue-500" />{del.weight}</span>
                            ) : null}
                            {del.time ? (
                              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-emerald-500" />~{del.time}</span>
                            ) : null}
                            {del.distance ? (
                              <span className="flex items-center gap-1"><Navigation className="w-3.5 h-3.5 text-purple-500" />{del.distance}</span>
                            ) : null}
                          </div>

                          {acceptedOrders.includes(del.id) ? (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-green-50 dark:bg-green-950/30 p-3 rounded-xl border border-green-200 dark:border-green-800" onClick={e => e.stopPropagation()}>
                              <div className="flex items-center gap-2 text-green-700 dark:text-green-400 text-sm font-semibold"><CheckCircle2 className="w-4 h-4 text-green-600" /> Accepted — In Transit</div>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeliveryTargetOrderId(del.id);
                                  setDeliveryProofModalOpen(true);
                                  setDeliveryProofResult(null);
                                  setDeliveryProofPreview(null);
                                  setDeliveryProofFile(null);
                                }} 
                                className="w-full sm:w-auto px-4 py-2 text-xs bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold transition-all shadow-sm"
                              >
                                Mark as Delivered
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-3" onClick={e => e.stopPropagation()}>
                              <button 
                                onClick={() => handleAcceptOrder(del.id)} 
                                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all bg-orange-600 hover:bg-orange-700 text-white shadow-md shadow-orange-500/10 active:scale-[0.98]`}
                              >
                                Accept Delivery
                              </button>
                              <button 
                                onClick={() => setSelectedOrderModal(del)}
                                className="px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all"
                              >
                                Details
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })()}

          {/* ROUTE AI */}
          {activeTab === 'route' && (
            <div className="space-y-6">
              {/* Primary Interactive Map (Center Stage) */}
              <div className={`${card} p-4 sm:p-5 space-y-4 shadow-md`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-gray-100 dark:border-gray-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-950/50 flex items-center justify-center text-orange-600">
                      <Navigation className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className={`font-extrabold ${txt} text-base`}>Route AI Navigation</h3>
                      <p className={`text-xs ${txtMuted}`}>Real-time spatial dispatch & turn-by-turn route guidance</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 px-3 py-1 rounded-full flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Live GPS Sync
                    </span>
                  </div>
                </div>

                {/* Compact Route Efficiency Banner */}
                <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-center gap-4 text-xs font-medium">
                    <div>
                      <span className="text-orange-200 block text-[10px] uppercase tracking-wider">Distance</span>
                      <span className="font-extrabold text-sm">{(operatingRadius * 2.1).toFixed(1)} km</span>
                    </div>
                    <div className="h-6 w-px bg-white/20" />
                    <div>
                      <span className="text-orange-200 block text-[10px] uppercase tracking-wider">Est. Time</span>
                      <span className="font-extrabold text-sm">47 mins</span>
                    </div>
                    <div className="h-6 w-px bg-white/20" />
                    <div>
                      <span className="text-orange-200 block text-[10px] uppercase tracking-wider">Fuel Saved</span>
                      <span className="font-extrabold text-sm text-green-200">₦{Math.round(operatingRadius * 65)}</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsNavigatingMode(true)}
                    className="bg-white text-orange-700 hover:bg-orange-50 px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 shadow-sm ml-auto"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    {isNavigatingMode ? 'In-App Nav Active' : 'Start Turn-by-Turn'}
                  </button>
                </div>

                {/* Leaflet OpenStreetMap Engine */}
                <RiderMap
                  riderLocation={currentGps}
                  routeStops={routeStops}
                  addressCoordinates={ADDRESS_COORDINATES}
                  isStreaming={isOnline}
                  isNavigating={isNavigatingMode}
                  onCloseNavigation={() => setIsNavigatingMode(false)}
                  height="460px"
                />
              </div>

              {/* Immediate Next Stop Hero Card */}
              {(() => {
                const nextStop = routeStops.find(s => s.status === 'Next') || routeStops[0];
                return nextStop ? (
                  <div className={`${card} p-5 border-l-4 border-orange-500 shadow-md space-y-3`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-orange-600 dark:text-orange-400 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
                        Next Stop (1 of {routeStops.length})
                      </span>
                      <span className="text-xs font-bold bg-orange-100 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 px-2.5 py-0.5 rounded-full">
                        ETA: {nextStop.time}
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className={`text-base font-extrabold ${txt}`}>{nextStop.customer} — {nextStop.order}</h4>
                        <p className={`text-xs ${txtMuted} flex items-center gap-1 mt-1`}>
                          <MapPin className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
                          {nextStop.address}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        <button 
                          onClick={() => window.open(`tel:+2348012345678`)}
                          className="p-2.5 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl text-gray-700 dark:text-gray-300 font-semibold text-xs flex items-center gap-1.5"
                          title="Call Customer"
                        >
                          <Phone className="w-4 h-4 text-emerald-600" />
                          <span>Call</span>
                        </button>
                        <button 
                          onClick={() => setIsNavigatingMode(true)}
                          className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                        >
                          <Navigation className="w-4 h-4" />
                          <span>Launch Navigation</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null;
              })()}

              {/* Delivery Sequence */}
              <div className={`${card} p-6`}>
                <h3 className={`mb-5 ${txt}`} style={{ fontWeight: 600 }}>Delivery Sequence ({routeStops.length} Stops)</h3>
                <div className="relative">
                  <div className="absolute left-5 top-6 bottom-6 w-0.5 bg-gray-100 dark:bg-gray-700" />
                  <div className="space-y-4">
                    {routeStops.map((stop, i) => (
                      <div key={i} className="flex items-start gap-4 pl-1 relative">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 z-10 ${stop.status === 'Next' ? 'bg-orange-600 text-white shadow-md' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}`} style={{ fontWeight: 700 }}>{i + 1}</div>
                        <div className={`flex-1 bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <div className={`text-sm ${txt}`} style={{ fontWeight: 600 }}>{stop.order} — {stop.customer}</div>
                              <div className={`flex items-center gap-1 text-xs ${txtMuted} mt-0.5`}><MapPin className="w-3 h-3 text-orange-600" /> {stop.address}</div>
                            </div>
                            <div className="text-right">
                              <div className={`text-xs px-2 py-0.5 rounded-full font-bold ${stop.status === 'Next' ? 'bg-orange-100 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300' : 'bg-gray-100 dark:bg-gray-600 text-gray-500 dark:text-gray-400'}`}>{stop.status}</div>
                              <div className={`text-xs ${txtMuted} mt-1`}>{stop.time}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Traffic Alerts */}
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                  <h3 className={txt} style={{ fontWeight: 600 }}>Traffic & Sector Alerts</h3>
                </div>
                <div className="space-y-2">
                  {[
                    { road: 'Ikorodu Road', status: 'Heavy traffic', alt: 'Rerouted via Owode-Onirin' },
                    { road: 'Third Mainland Bridge', status: 'Light traffic', alt: 'Recommended route' },
                  ].map((alert, i) => (
                    <div key={i} className={`flex items-start gap-3 text-sm`}>
                      <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${alert.status.includes('Heavy') ? 'bg-red-500' : 'bg-green-500'}`} />
                      <div><span className={txt} style={{ fontWeight: 600 }}>{alert.road}</span><span className={txtMuted}> — {alert.status}. {alert.alt}</span></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* EARNINGS */}
          {activeTab === 'earnings' && (
            <div className="space-y-6">
              {/* Statement Download Toast Banner */}
              {statementToast && (
                <div className="bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-center justify-between animate-in fade-in slide-in-from-top duration-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                    <span>Earnings statement CSV downloaded successfully!</span>
                  </div>
                  <button onClick={() => setStatementToast(false)} className="text-white/80 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Weekly Earnings Hero Card */}
              <div className="bg-gradient-to-r from-orange-600 to-orange-500 text-white rounded-2xl p-8 shadow-xl relative overflow-hidden">
                <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-64 h-64 bg-white/5 rounded-full pointer-events-none" />
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 relative z-10">
                  <div>
                    <div className="text-orange-100 text-xs font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                      <Wallet className="w-4 h-4" /> Available Wallet Balance
                    </div>
                    <div className="font-black text-4xl sm:text-5xl tracking-tight leading-none">
                      ₦{netWithdrawableEarnings.toLocaleString()}
                    </div>
                    <div className="flex items-center gap-2 mt-3 text-xs text-orange-100">
                      <span className="flex items-center gap-1 bg-white/20 px-2 py-0.5 rounded-full font-semibold text-white">
                        <ArrowUpRight className="w-3.5 h-3.5 text-emerald-300" /> +18% vs last week
                      </span>
                      <span>• Gross total: ₦{grossWeeklyEarnings.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 min-w-[240px]">
                    <div className="bg-white/10 backdrop-blur-md rounded-xl p-3.5 border border-white/10">
                      <div className="text-orange-200 text-[11px] font-medium">Total Deliveries</div>
                      <div className="font-extrabold text-2xl mt-0.5">{totalDeliveriesCount}</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-md rounded-xl p-3.5 border border-white/10">
                      <div className="text-orange-200 text-[11px] font-medium">Avg Payout / Job</div>
                      <div className="font-extrabold text-2xl mt-0.5">₦{avgPerDelivery.toLocaleString()}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 mt-6 pt-6 border-t border-white/20 relative z-10">
                  <button 
                    onClick={() => {
                      setWithdrawAmount(netWithdrawableEarnings.toString());
                      setWithdrawModalOpen(true);
                    }}
                    className="bg-white text-orange-700 hover:bg-orange-50 px-6 py-3 rounded-xl text-xs font-extrabold transition-all shadow-md active:scale-95 flex items-center gap-2"
                  >
                    <Wallet className="w-4 h-4" /> Withdraw to Bank
                  </button>
                  <button 
                    onClick={handleDownloadStatement}
                    className="border border-white/40 hover:bg-white/10 text-white px-6 py-3 rounded-xl text-xs font-extrabold transition-all active:scale-95 flex items-center gap-2"
                  >
                    <BarChart3 className="w-4 h-4" /> Download Statement (.CSV)
                  </button>
                </div>
              </div>

              {/* Daily Earnings Chart */}
              <div className={`${card} p-6`}>
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className={`text-base font-bold ${txt}`}>Daily Earnings Progression</h3>
                    <p className={`text-xs ${txtMuted} mt-0.5`}>Current billing cycle payouts grouped by weekday</p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-900`}>
                    This Week
                  </span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={weeklyEarnings}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#f0f0f0'} vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: isDark ? '#9ca3af' : '#6b7280' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: isDark ? '#9ca3af' : '#6b7280' }} axisLine={false} tickLine={false} tickFormatter={v => `₦${(v / 1000).toFixed(0)}k`} />
                    <Tooltip contentStyle={{ background: isDark ? '#1f2937' : '#fff', border: 'none', borderRadius: 12, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} formatter={(v: number) => [`₦${v.toLocaleString()}`, 'Earned']} />
                    <Bar dataKey="earned" fill="#ea580c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Recent Completed Deliveries Table (Payout Audit Trail) */}
              <div className={`${card} p-6`}>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className={`text-base font-bold ${txt}`}>Completed Deliveries & Payout Log</h3>
                    <p className={`text-xs ${txtMuted} mt-0.5`}>Real-time record of completed jobs credited directly to your FreshChain wallet</p>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Real-time Audit Log
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 dark:border-gray-700 text-gray-400 font-bold uppercase tracking-wider">
                        <th className="py-3 px-2">Order ID</th>
                        <th className="py-3 px-2">Customer</th>
                        <th className="py-3 px-2">Completion Time</th>
                        <th className="py-3 px-2 text-right">Payout Amount</th>
                        <th className="py-3 px-2 text-center">Wallet Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                      {completedTransactionsList.map((t, i) => (
                        <tr key={`tx-${t.id}-${i}`} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/20 transition-all">
                          <td className={`py-3.5 px-2 font-extrabold ${txt}`}>{formatCleanOrderId(t.id)}</td>
                          <td className={`py-3.5 px-2 font-medium ${txt}`}>{t.customer}</td>
                          <td className={`py-3.5 px-2 ${txtMuted}`}>{t.time}</td>
                          <td className="py-3.5 px-2 text-right font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">
                            +₦{t.earnings.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-2 text-center">
                            <span className="inline-flex items-center gap-1 bg-green-50 dark:bg-green-950/50 text-green-700 dark:text-green-300 font-bold px-2.5 py-0.5 rounded-full text-[10px]">
                              <CheckCircle2 className="w-3 h-3 text-green-600" /> Paid
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Performance & Badges */}
              <div className={`${card} p-6`}>
                <h3 className={`mb-4 text-base font-bold ${txt}`}>Performance Badges & Ratings</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { icon: '🏆', title: 'Top Rider', desc: 'Top 5% in Lagos', earned: true },
                    { icon: '⚡', title: 'Speed King', desc: '< 30min avg delivery', earned: true },
                    { icon: '⭐', title: '5-Star Service', desc: '50+ perfect ratings', earned: true },
                    { icon: '🌱', title: 'Eco Rider', desc: '100+ waste-saving deliveries', earned: false },
                  ].map((badge, i) => (
                    <div key={i} className={`rounded-2xl p-4 text-center border transition-all ${badge.earned ? 'bg-orange-50/60 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800 shadow-sm' : 'bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-700 opacity-60'}`}>
                      <div className="text-3xl mb-2">{badge.icon}</div>
                      <div className={`text-sm ${txt}`} style={{ fontWeight: 700 }}>{badge.title}</div>
                      <div className={`text-xs ${txtMuted} mt-0.5`}>{badge.desc}</div>
                      {badge.earned && <div className="text-xs text-orange-600 dark:text-orange-400 font-extrabold mt-2 flex items-center justify-center gap-1"><CheckCircle2 className="w-3 h-3" /> Earned</div>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Visual Delivery Proof Confirmation Modal */}
      {deliveryProofModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setDeliveryProofModalOpen(false)}>
          <div className={`${card} max-w-md w-full shadow-2xl p-6`} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className={`text-lg font-bold ${txt}`}>Verify Visual Delivery Proof</h3>
              <button onClick={() => setDeliveryProofModalOpen(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <p className={`text-xs ${txtMuted} mb-4`}>
              FreshChain utilizes computer vision to verify physical crop deliveries. Upload or take a picture of the crops successfully handed over at the destination hub or customer doorstep.
            </p>

            <div className="space-y-4">
              <div>
                <label className={`block text-xs font-semibold ${txtMuted} mb-2`}>Upload Delivery Photo</label>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={async e => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setDeliveryProofFile(file);
                      setIsUploadingProof(true);
                      try {
                        const uploadRes = await uploadFile(file, "delivery-proofs");
                        if (uploadRes.success) {
                          setUploadedProofUrl(uploadRes.url);
                        }
                      } catch (err) {
                        console.error("Delivery proof upload failed:", err);
                      } finally {
                        setIsUploadingProof(false);
                      }
                      const reader = new FileReader();
                      reader.onloadend = () => setDeliveryProofPreview(reader.result as string);
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="hidden" 
                  id="rider-delivery-proof-input" 
                />
                <label htmlFor="rider-delivery-proof-input" className="flex flex-col items-center justify-center border-2 border-dashed border-orange-200 dark:border-orange-900 rounded-2xl p-6 cursor-pointer hover:bg-orange-50/20 transition-all">
                  <Camera className="w-8 h-8 text-orange-500 mb-2" />
                  <span className={`text-sm font-semibold ${txt}`}>{isUploadingProof ? "Uploading photo..." : "Take or Choose Photo"}</span>
                  <span className="text-xs text-gray-400 mt-1">Requires visual confirmation of delivery box/crates</span>
                </label>
              </div>

              {isUploadingProof && (
                <div className="bg-orange-500/10 border border-orange-500/20 text-xs text-orange-700 dark:text-orange-300 p-2.5 rounded-xl flex items-center gap-2 animate-pulse justify-center">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-orange-600" />
                  <span>Streaming delivery proof to Supabase Storage in real-time...</span>
                </div>
              )}

              {deliveryProofPreview && (
                <div className="relative border dark:border-gray-700 rounded-xl p-2 bg-gray-50 dark:bg-gray-900/50 flex flex-col items-center justify-center">
                  <img src={deliveryProofPreview} alt="Delivery Proof Preview" className="max-h-32 object-contain rounded-lg" />
                  <button onClick={() => { setDeliveryProofFile(null); setDeliveryProofPreview(null); setDeliveryProofResult(null); setUploadedProofUrl(null); }} className="absolute top-2 right-2 p-1 bg-red-100 text-red-600 rounded-full hover:bg-red-200">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {deliveryProofResult && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-xs space-y-2">
                  <div className="flex justify-between items-center font-bold text-green-800 dark:text-green-300">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4 text-green-500" /> PROOF VERIFIED BY AI
                    </span>
                    <span>Confidence: {deliveryProofResult.confidence}%</span>
                  </div>
                  <div className={`${txt}`}><strong className="font-semibold">Detected Crate Status:</strong> {deliveryProofResult.fullName}</div>
                  <div className={`${txt}`}><strong className="font-semibold">Tx Receipt Hash:</strong> <span className="font-mono">{deliveryProofResult.docNumber}</span></div>
                  <div className={`${txt}`}><strong className="font-semibold">Delivery Flow Status:</strong> <span className="bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300 px-2 py-0.5 rounded-full text-[10px] font-bold">{deliveryProofResult.status}</span></div>
                  <p className={`${txtMuted} italic`}>"{deliveryProofResult.extractedDetails}"</p>
                </div>
              )}

              {!deliveryProofResult && (
                <button 
                  onClick={handleVerifyDeliveryProof}
                  disabled={deliveryProofSubmitting || !deliveryProofFile}
                  className="w-full bg-orange-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-orange-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-md shadow-orange-500/10"
                >
                  {deliveryProofSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-white border-t-transparent rounded-full animate-spin" style={{ borderWidth: 2 }} />
                      Decrypting telemetry and validating escrow payload...
                    </span>
                  ) : <><Camera className="w-4 h-4" /> Authenticate Delivery & Claim Earnings</>}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Inspection Modal / Drawer */}
      {selectedOrderModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setSelectedOrderModal(null)}>
          <div className={`${card} max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200`} onClick={e => e.stopPropagation()}>
            <div className={`p-5 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between ${selectedOrderModal.priority === 'urgent' ? 'bg-red-50 dark:bg-red-900/20' : 'bg-orange-50/50 dark:bg-orange-950/20'}`}>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-orange-600 text-white font-bold px-2.5 py-0.5 rounded-full">
                  {formatCleanOrderId(selectedOrderModal.id)}
                </span>
                {selectedOrderModal.priority === 'urgent' && <span className="text-xs bg-red-600 text-white font-bold px-2.5 py-0.5 rounded-full">🔴 Urgent</span>}
                {selectedOrderModal.priority === 'high' && <span className="text-xs bg-orange-500 text-white font-bold px-2.5 py-0.5 rounded-full">🟠 Priority</span>}
              </div>
              <button onClick={() => setSelectedOrderModal(null)} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-all">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className={`text-lg font-extrabold ${txt}`}>{selectedOrderModal.customer}</h3>
                  <p className={`text-xs ${txtMuted} mt-0.5 flex items-center gap-1`}>
                    <MapPin className="w-3.5 h-3.5 text-orange-500" /> {selectedOrderModal.address}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-green-700 dark:text-green-400 font-extrabold text-xl">₦{selectedOrderModal.earnings?.toLocaleString()}</div>
                  <div className={`text-[11px] ${txtMuted}`}>Guaranteed payout</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-gray-50 dark:bg-gray-900/50 p-3.5 rounded-xl border border-gray-100 dark:border-gray-800 text-center">
                <div>
                  <div className={`text-[11px] ${txtMuted}`}>Distance</div>
                  <div className={`text-sm font-bold ${txt} mt-0.5`}>{selectedOrderModal.distance}</div>
                </div>
                <div>
                  <div className={`text-[11px] ${txtMuted}`}>Est. Time</div>
                  <div className={`text-sm font-bold ${txt} mt-0.5`}>~{selectedOrderModal.time}</div>
                </div>
                <div>
                  <div className={`text-[11px] ${txtMuted}`}>Payload</div>
                  <div className={`text-sm font-bold ${txt} mt-0.5`}>{selectedOrderModal.items || 1} items ({selectedOrderModal.weight || '5kg'})</div>
                </div>
              </div>

              <div className="space-y-2">
                <div className={`text-xs font-bold ${txtMuted} uppercase tracking-wider`}>Dispatch & Contact Options</div>
                <div className="flex gap-2">
                  <button onClick={() => alert(`Calling customer ${selectedOrderModal.customer}...`)} className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-semibold transition-all">
                    <Phone className="w-4 h-4 text-orange-600" /> Call Customer
                  </button>
                  <button onClick={() => alert(`Opening chat with ${selectedOrderModal.customer}...`)} className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-700 dark:text-gray-200 rounded-xl text-xs font-semibold transition-all">
                    <MessageSquare className="w-4 h-4 text-orange-600" /> Message
                  </button>
                  <button onClick={() => { setSelectedOrderModal(null); setActiveTab('route'); setIsNavigatingMode(true); }} className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300 rounded-xl text-xs font-semibold transition-all">
                    <Navigation className="w-4 h-4 text-orange-600" /> View Map
                  </button>
                </div>
              </div>

              {acceptedOrders.includes(selectedOrderModal.id) ? (
                <button 
                  onClick={() => {
                    const id = selectedOrderModal.id;
                    setSelectedOrderModal(null);
                    setDeliveryTargetOrderId(id);
                    setDeliveryProofModalOpen(true);
                  }}
                  className="w-full py-3.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-bold shadow-lg transition-all"
                >
                  Mark Order as Delivered
                </button>
              ) : (
                <button 
                  onClick={() => {
                    handleAcceptOrder(selectedOrderModal.id);
                    setSelectedOrderModal(null);
                  }}
                  className="w-full py-3.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-orange-500/20 transition-all active:scale-[0.98]"
                >
                  Accept Delivery — ₦{selectedOrderModal.earnings?.toLocaleString()}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Rider Bank Withdrawal Modal */}
      {withdrawModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setWithdrawModalOpen(false)}>
          <div className={`${card} max-w-md w-full shadow-2xl overflow-hidden p-6 animate-in fade-in zoom-in duration-200`} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-orange-100 dark:bg-orange-950/50 flex items-center justify-center text-orange-600">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className={`text-base font-extrabold ${txt}`}>Withdraw to Bank Account</h3>
                  <p className={`text-xs ${txtMuted}`}>Instant payout via NIBSS direct settlement</p>
                </div>
              </div>
              <button onClick={() => setWithdrawModalOpen(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="py-5 space-y-4">
              <div className="bg-orange-50/70 dark:bg-orange-950/30 p-4 rounded-xl border border-orange-100 dark:border-orange-900/50">
                <span className={`text-xs ${txtMuted} block`}>Available Withdrawable Balance</span>
                <span className="text-2xl font-black text-orange-600 dark:text-orange-400 mt-0.5 block">
                  ₦{netWithdrawableEarnings.toLocaleString()}
                </span>
              </div>

              <div>
                <label className={`block text-xs font-bold ${txtMuted} mb-1.5`}>Select Destination Bank Account</label>
                <select 
                  value={selectedBank} 
                  onChange={e => setSelectedBank(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="Kuda Microfinance Bank — 2049182390">Kuda Bank • 2049182390 (Ibrahim Suleiman)</option>
                  <option value="GTBank — 0129384812">Guaranty Trust Bank • 0129384812 (Ibrahim Suleiman)</option>
                  <option value="Zenith Bank — 2104938201">Zenith Bank • 2104938201 (Ibrahim Suleiman)</option>
                </select>
              </div>

              <div>
                <label className={`block text-xs font-bold ${txtMuted} mb-1.5`}>Withdrawal Amount (₦)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-3 text-gray-400 font-bold text-xs">₦</span>
                  <input 
                    type="number"
                    value={withdrawAmount}
                    onChange={e => {
                      setWithdrawAmount(e.target.value);
                      if (withdrawError) setWithdrawError(null);
                    }}
                    max={netWithdrawableEarnings}
                    min={100}
                    placeholder="Enter amount to withdraw"
                    className={`w-full bg-gray-50 dark:bg-gray-900 border rounded-xl p-3 pl-8 text-xs font-bold focus:outline-none transition-all ${
                      withdrawError
                        ? 'border-red-500 focus:ring-2 focus:ring-red-500/20 pr-16'
                        : 'border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-orange-500'
                    }`}
                  />
                  <button 
                    onClick={() => {
                      setWithdrawAmount(netWithdrawableEarnings.toString());
                      if (withdrawError) setWithdrawError(null);
                    }}
                    className="absolute right-2 top-2 px-2.5 py-1 bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-300 rounded-lg text-[10px] font-extrabold hover:bg-orange-200"
                  >
                    MAX
                  </button>
                </div>
                {/* Rule #1: Inline Error Message */}
                {withdrawError && (
                  <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {withdrawError}
                  </p>
                )}
              </div>

              <div className="text-[11px] text-gray-400 flex items-center gap-1.5 pt-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                <span>Zero withdrawal fees applied for active FreshChain logistics riders.</span>
              </div>
            </div>

            <button 
              onClick={handleConfirmWithdrawal}
              disabled={isProcessingWithdrawal || parseFloat(withdrawAmount) <= 0}
              className="w-full py-3.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isProcessingWithdrawal ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Processing Bank Transfer...
                </span>
              ) : (
                <>Confirm & Request Payout</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Payout Success Receipt Modal */}
      {withdrawalReceipt && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setWithdrawalReceipt(null)}>
          <div className={`${card} max-w-sm w-full shadow-2xl overflow-hidden p-6 text-center space-y-4 animate-in fade-in zoom-in duration-200`} onClick={e => e.stopPropagation()}>
            <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-950/50 rounded-full flex items-center justify-center mx-auto text-emerald-600">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/40 px-3 py-0.5 rounded-full">
                Payout Transferred
              </span>
              <h3 className={`text-2xl font-black ${txt} mt-2`}>
                ₦{withdrawalReceipt.amount.toLocaleString()}
              </h3>
              <p className={`text-xs ${txtMuted} mt-1`}>
                Directly deposited to {withdrawalReceipt.bank}
              </p>
            </div>

            <div className="bg-gray-50 dark:bg-gray-900/50 p-3.5 rounded-xl border border-gray-100 dark:border-gray-800 text-xs space-y-2 text-left">
              <div className="flex justify-between">
                <span className={txtMuted}>Transaction Ref:</span>
                <span className={`font-mono font-bold ${txt}`}>{withdrawalReceipt.reference}</span>
              </div>
              <div className="flex justify-between">
                <span className={txtMuted}>Time Stamp:</span>
                <span className={`font-bold ${txt}`}>{withdrawalReceipt.date} at {withdrawalReceipt.timestamp}</span>
              </div>
              <div className="flex justify-between">
                <span className={txtMuted}>Transfer Status:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">Settled ✓</span>
              </div>
            </div>

            <button 
              onClick={() => setWithdrawalReceipt(null)}
              className="w-full py-3 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded-xl text-xs font-extrabold hover:opacity-90 transition-all"
            >
              Close Receipt
            </button>
          </div>
        </div>
      )}

      {/* Notification Drawer Modal */}
      <NotificationDrawer 
        isOpen={showNotificationDrawer} 
        onClose={() => setShowNotificationDrawer(false)} 
        userId={user?.id} 
      />

      {/* Mobile Bottom Navigation Bar for Riders on Motorcycles */}
      <div className="freshchain-glass-menu rider-glass md:hidden">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`freshchain-glass-item ${isActive ? 'active' : ''}`}
            >
              <Icon />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
