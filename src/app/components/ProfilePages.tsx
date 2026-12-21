import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Phone, MapPin, Edit, Camera, Award, Star, TrendingUp, Package, Clock, Heart, CreditCard, Shield, CheckCircle2, Sprout, ShoppingBag, TruckIcon, Settings, Bell, LogOut, Wallet, BarChart3, Calendar, AlertCircle, ChevronRight, Globe, Sun, Moon, X, BookOpen, Users, MessageSquare } from 'lucide-react';
import { MobileProfileStack } from './MobileProfileStack';
import { ProfileHeader } from './ProfileHeader';
import { useTheme } from '../context/ThemeContext';
import { ThemeTogglerButton } from './ui/ThemeTogglerButton';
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
import { Language } from '../utils/i18n';
import { useUser, useAuth } from '@clerk/clerk-react';
import { doc, onSnapshot, setDoc, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../../lib/firebase';
import { useProfileImageUpload } from '../../hooks/useProfileImageUpload';
import { syncUserToFirestore } from '../../services/adminSyncService';
import nigeriaStates from '../utils/nigeria-states.json';
import { CourseModal, LearningModule } from '../../components/CourseModal';
import { SEED_MODULES } from '../../utils/seedLearnModules';

// Farmer Profile Component
export function FarmerProfile() {
  const navigate = useNavigate();
  const { isDark, toggleDark, language, setLanguage, t } = useTheme();
  const [activeTab, setActiveTab] = useState('overview');
  const [activeSubView, setActiveSubView] = useState('main');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAvatarExpanded, setIsAvatarExpanded] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam === 'learn' || tabParam === 'education') {
      navigate('/farmer?tab=education');
    }
  }, [navigate]);

  const { user } = useUser();
  const { signOut } = useAuth();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: '',
    farmName: '',
    farmLocation: '',
    phone: '',
    email: '',
    farmSize: '',
    experience: ''
  });

  const { uploadAvatar, uploading: uploadingAvatar } = useProfileImageUpload('farmers');
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await uploadAvatar(file);
    if (res.success && res.avatarUrl) {
      setProfile((prev: any) => ({ ...prev, avatarUrl: res.avatarUrl }));
      if (user?.id) {
        try {
          const profileRef = doc(db, "profiles", user.id);
          await setDoc(profileRef, { avatarUrl: res.avatarUrl, updatedAt: new Date().toISOString() }, { merge: true });
        } catch (err) {
          console.warn("Firestore avatar update warning:", err);
        }
        localStorage.setItem(`user_avatar_${user.id}`, res.avatarUrl);
      }
      localStorage.setItem('freshchain_user_avatar', res.avatarUrl);
      window.dispatchEvent(new CustomEvent('freshchain-avatar-updated', { detail: { avatarUrl: res.avatarUrl, userId: user?.id } }));
    } else if (res.error) {
      alert(res.error);
    }
  };

  useEffect(() => {
    if (!user?.id) return;
    let unsubSnapshot: (() => void) | null = null;
    const unsubAuth = auth.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser && firebaseUser.uid === user.id) {
        if (!unsubSnapshot) {
          const profileRef = doc(db, "profiles", user.id);
          unsubSnapshot = onSnapshot(profileRef, (snap) => {
            if (snap.exists()) {
              const data = snap.data();
              setProfile(data);
            }
          }, (err) => {
            console.debug("Farmer profile snapshot debug:", err);
          });
        }
      } else {
        if (unsubSnapshot) {
          unsubSnapshot();
          unsubSnapshot = null;
        }
      }
    });
    return () => {
      unsubAuth();
      if (unsubSnapshot) (unsubSnapshot as () => void)();
    };
  }, [user]);

  useEffect(() => {
    if (profile) {
      setEditForm({
        fullName: profile.fullName || user?.fullName || 'OJIKUTU IMRAN SHINA-AYOMI',
        farmName: profile.farmName || 'Green Valley Farms',
        farmLocation: profile.farmLocation || 'Epe, Lagos State',
        phone: profile.phone || user?.primaryPhoneNumber?.phoneNumber || '+234 801 234 5678',
        email: profile.email || user?.primaryEmailAddress?.emailAddress || 'imran.valley@freshchain.ng',
        farmSize: profile.farmSize || '2.5',
        experience: profile.experience || '8 years'
      });
    } else if (user) {
      setEditForm({
        fullName: user.fullName || 'OJIKUTU IMRAN SHINA-AYOMI',
        farmName: 'Green Valley Farms',
        farmLocation: 'Epe, Lagos State',
        phone: user.primaryPhoneNumber?.phoneNumber || '+234 801 234 5678',
        email: user.primaryEmailAddress?.emailAddress || 'imran.valley@freshchain.ng',
        farmSize: '2.5',
        experience: '8 years'
      });
    }
  }, [profile, user]);

  const handleSave = async () => {
    if (!user?.id) return;
    setIsSaving(true);
    try {
      const profileRef = doc(db, "profiles", user.id);
      await setDoc(profileRef, {
        ...profile,
        ...editForm
      }, { merge: true });

      await syncUserToFirestore(user.id, {
        fullName: editForm.fullName || profile?.fullName || user.fullName,
        email: editForm.email || profile?.email || user.primaryEmailAddress?.emailAddress,
        role: 'farmer',
        phoneNumber: editForm.phone || profile?.phone || user.primaryPhoneNumber?.phoneNumber,
        status: 'active',
      });

      setIsSaving(false);
      setIsEditModalOpen(false);
    } catch (err) {
      console.error("Error saving farmer profile:", err);
      setIsSaving(false);
    }
  };

  const initials = (editForm.fullName || profile?.fullName || user?.fullName || "OJIKUTU IMRAN")
    .split(' ')
    .filter(Boolean)
    .map((n: string) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  return (
    <div className={`min-h-screen w-full max-w-full overflow-x-hidden ${isDark ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'} transition-colors duration-200`}>
      <ProfileHeader role="farmer" isDark={isDark} activeSubView={activeSubView} />

      <div className="max-w-7xl mx-auto px-2.5 sm:px-4 py-4 sm:py-8 space-y-4 sm:space-y-8 max-w-full overflow-hidden">
        {/* DESKTOP VIEW ONLY */}
        <div className="hidden md:block space-y-8">
        {/* Farmer Profile Header Card */}
        <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-lg border p-6 md:p-8`}>
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <input
              type="file"
              ref={avatarInputRef}
              onChange={handleAvatarSelect}
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
            />
            <div className="relative group cursor-pointer" onClick={() => setIsAvatarExpanded(true)}>
              <div className="w-28 h-28 sm:w-32 sm:h-32 bg-gradient-to-br from-emerald-500 to-green-700 rounded-2xl flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-emerald-600/20 overflow-hidden relative">
                {profile?.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="Farmer Avatar" className="w-full h-full object-cover" />
                ) : (
                  initials
                )}
                {uploadingAvatar && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-xs font-bold text-white">
                    Uploading...
                  </div>
                )}
              </div>
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); avatarInputRef.current?.click(); }}
                className="absolute bottom-[-6px] right-[-6px] bg-white dark:bg-gray-700 p-2 rounded-full shadow-md border border-emerald-500 hover:scale-110 transition-all cursor-pointer"
                title="Upload profile photo from local storage"
              >
                <Camera className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </button>
              <div className="absolute -top-2 -right-2 bg-blue-500 text-white p-1.5 rounded-full shadow-md" title="Verified Producer">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>

            <div className="flex-1 w-full space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{profile?.fullName || user?.fullName || "OJIKUTU IMRAN SHINA-AYOMI"}</h2>
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                    {profile?.farmName || "Green Valley Organic Farm"} • <span className="font-bold text-gray-500 dark:text-gray-400">{profile?.farmLocation || "Epe, Lagos State"}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 mt-2">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{profile?.farmLocation || "Epe LGA, Lagos State"}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      <span>Registered Member</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setIsEditModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-extrabold hover:bg-emerald-100 transition-all active:scale-95"
                >
                  <Edit className="w-4 h-4" /> Edit Profile
                </button>
              </div>

              {/* Core Operational Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-xl p-3 text-center border border-emerald-100 dark:border-emerald-900/40">
                  <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">4.8</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1 mt-0.5">
                    <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" /> Buyer Rating
                  </div>
                </div>
                <div className="bg-blue-50 dark:bg-blue-950/30 rounded-xl p-3 text-center border border-blue-100 dark:border-blue-900/40">
                  <div className="text-xl font-black text-blue-600 dark:text-blue-400">156</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5 font-mono">Farm Sales</div>
                </div>
                <div className="bg-purple-50 dark:bg-purple-950/30 rounded-xl p-3 text-center border border-purple-100 dark:border-purple-900/40">
                  <div className="text-xl font-black text-purple-600 dark:text-purple-400">₦842K</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Total Revenue</div>
                </div>
                <div className="bg-orange-50 dark:bg-orange-950/30 rounded-xl p-3 text-center border border-orange-100 dark:border-orange-900/40">
                  <div className="text-xl font-black text-orange-600 dark:text-orange-400">12</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Active Crops</div>
                </div>
              </div>

              {/* Verification & Tech Badges */}
              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex flex-wrap gap-2 text-xs font-bold">
                <span className="flex items-center gap-1 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5" /> NIN Verified
                </span>
                <span className="flex items-center gap-1 bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
                  <CreditCard className="w-3.5 h-3.5" /> Bank Linked
                </span>
                <span className="flex items-center gap-1 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 px-3 py-1 rounded-full border border-indigo-200 dark:border-indigo-800">
                  <Phone className="w-3.5 h-3.5" /> USSD Linked (*123#)
                </span>
                <span className="flex items-center gap-1 bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 px-3 py-1 rounded-full border border-purple-200 dark:border-purple-800">
                  <Award className="w-3.5 h-3.5" /> Pro Analytics Tier
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation & Content */}
        <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-lg border overflow-hidden`}>
          <div className={`border-b ${isDark ? 'border-gray-700 bg-gray-800/80' : 'border-gray-100 bg-gray-50/50'} flex gap-6 px-6 overflow-x-auto`}>
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'farm', label: 'Farm & Practices' },
              { id: 'financial', label: 'Financial Passport' },
              { id: 'reviews', label: 'Buyer Reviews' },
              { id: 'settings', label: 'Settings & Security' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 font-extrabold text-xs tracking-wider border-b-2 uppercase whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                    : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="p-6 space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Farmer Contact Details</h3>
                  <div className="space-y-3">
                    <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                      <Phone className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] text-gray-400 font-medium">Primary Phone</div>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-bold text-xs">{editForm.phone || "+234 801 234 5678"}</span>
                          <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full font-bold">
                            ✓ USSD Active (*123#)
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                      <Mail className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                      <div>
                        <div className="text-[11px] text-gray-400 font-medium">Email Address</div>
                        <div className="font-bold text-xs">{editForm.email || "imran.valley@freshchain.ng"}</div>
                      </div>
                    </div>
                    <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                      <MapPin className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                      <div>
                        <div className="text-[11px] text-gray-400 font-medium">Farm Settlement Address</div>
                        <div className="font-bold text-xs">{editForm.farmLocation || "Epe LGA, Lagos State"}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Monthly Yield Performance</h3>
                  <div className="space-y-3">
                    <div className={`flex items-center justify-between p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-emerald-50/50 border-emerald-100'}`}>
                      <div className="flex items-center gap-3">
                        <TrendingUp className="w-5 h-5 text-emerald-600" />
                        <span className="font-bold text-xs">Gross Revenue</span>
                      </div>
                      <span className="text-emerald-600 dark:text-emerald-400 font-black text-sm">₦245,800</span>
                    </div>
                    <div className={`flex items-center justify-between p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-blue-50/50 border-blue-100'}`}>
                      <div className="flex items-center gap-3">
                        <Package className="w-5 h-5 text-blue-600" />
                        <span className="font-bold text-xs">Fulfilled Crop Orders</span>
                      </div>
                      <span className="text-blue-600 dark:text-blue-400 font-black text-sm">43</span>
                    </div>
                    <div className={`flex items-center justify-between p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-purple-50/50 border-purple-100'}`}>
                      <div className="flex items-center gap-3">
                        <Star className="w-5 h-5 text-purple-600" />
                        <span className="font-bold text-xs">Positive Feedback Count</span>
                      </div>
                      <span className="text-purple-600 dark:text-purple-400 font-black text-sm">12 new</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Achievements & Badges */}
              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400 mb-3">Earned Agricultural Badges</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { icon: '🏆', name: 'Top Producer', desc: '150+ verified farm sales' },
                    { icon: '⭐', name: '5-Star Quality', desc: '4.8+ rating across buyers' },
                    { icon: '🌱', name: 'Organic First', desc: 'Zero synthetic chemicals' },
                    { icon: '⚡', name: 'Fast Dispatch', desc: 'Same-day cold dispatch' },
                  ].map((badge, idx) => (
                    <div key={idx} className={`p-4 rounded-xl text-center border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-emerald-50/40 border-emerald-100'}`}>
                      <div className="text-3xl mb-2">{badge.icon}</div>
                      <div className="font-bold text-xs mb-1">{badge.name}</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">{badge.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* FARM & PRACTICES TAB */}
          {activeTab === 'farm' && (
            <div className="p-6 space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Farm Specifications</h3>
                  <div className={`p-4 rounded-xl border space-y-3 ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-400">Farm Name:</span>
                      <span className="font-bold">{editForm.farmName}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-400">Total Cultivated Area:</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">{editForm.farmSize} Hectares</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-400">Farming Experience:</span>
                      <span className="font-bold">{editForm.experience}</span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-2">Primary Harvest Crops</label>
                    <div className="flex flex-wrap gap-2">
                      {['Fresh Tomatoes', 'Spinach (Efo Tete)', 'Habanero Peppers', 'Plantains', 'Cassava'].map((crop) => (
                        <span key={crop} className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded-full text-xs font-bold">
                          🌱 {crop}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Agricultural Methods & Standards</h3>
                  <div>
                    <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-2">Farming Methods</label>
                    <div className="flex flex-wrap gap-2">
                      {['100% Organic', 'Solar Drip Irrigation', 'Crop Rotation', 'Compost Fertilization'].map((method) => (
                        <span key={method} className="px-3 py-1 bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 rounded-full text-xs font-bold">
                          💧 {method}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-2">Verified Compliance Certifications</label>
                    <div className="p-3 bg-purple-50 dark:bg-purple-950/40 rounded-xl border border-purple-200 dark:border-purple-800 text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-purple-600" /> FreshChain Organic Compliance Standard 2026
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FINANCIAL PASSPORT TAB */}
          {activeTab === 'financial' && (
            <div className="p-6 space-y-6">
              {/* Farmer Wallet Banner */}
              <div className="bg-gradient-to-r from-emerald-700 to-green-600 text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <span className="text-xs text-emerald-100 font-bold uppercase tracking-wider block">Farmer Wallet Balance</span>
                  <span className="text-3xl font-black mt-1 block">₦127,450</span>
                  <p className="text-xs text-emerald-100/80 mt-0.5">Settlement payouts auto-clear via NIBSS bank network</p>
                </div>
                <button
                  onClick={() => navigate('/farmer')}
                  className="px-5 py-2.5 bg-white text-emerald-800 hover:bg-emerald-50 rounded-xl font-extrabold text-xs shadow-md transition-all"
                >
                  Withdraw to Bank Account →
                </button>
              </div>

              {/* Financial Passport Score */}
              <div className={`p-6 rounded-2xl border-2 ${isDark ? 'bg-gray-900/60 border-blue-900/60' : 'bg-blue-50/50 border-blue-200'} space-y-4`}>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 font-bold">
                    <BarChart3 className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <h4 className="font-black text-lg">Financial Passport Score: <span className="text-blue-600 dark:text-blue-400">742 / 850</span></h4>
                      <span className="text-[10px] uppercase tracking-wider font-extrabold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full">
                        Prime Smallholder Status
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">
                      Your verifiable sales logs in FreshChain generate a transparent credit profile for agricultural micro-loans and input subsidies.
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4 pt-2">
                  <div className={`p-3 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                    <div className="text-[11px] text-gray-400 font-bold">Sales History Index</div>
                    <div className="font-extrabold text-xs text-emerald-600 dark:text-emerald-400 mt-1">185 / 200 (Excellent)</div>
                  </div>
                  <div className={`p-3 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                    <div className="text-[11px] text-gray-400 font-bold">Delivery Reliability</div>
                    <div className="font-extrabold text-xs text-emerald-600 dark:text-emerald-400 mt-1">168 / 200 (98% fulfilled)</div>
                  </div>
                  <div className={`p-3 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                    <div className="text-[11px] text-gray-400 font-bold">Approved Agro Loan Limit</div>
                    <div className="font-extrabold text-xs text-blue-600 dark:text-blue-400 mt-1">Eligible (Up to ₦500,000)</div>
                  </div>
                </div>
              </div>

              {/* Linked Bank Account & Identity Verification */}
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-extrabold text-xs uppercase tracking-wider text-gray-400 mb-3">Settlement Bank Account</h4>
                  <div className={`p-4 rounded-xl border flex items-center justify-between ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-8 h-8 text-emerald-600" />
                      <div>
                        <div className="font-bold text-xs">{profile?.bankName || "OPay Microfinance Bank"}</div>
                        <div className="text-xs text-gray-400 font-mono mt-0.5">
                          {profile?.accountNumber ? `****${profile.accountNumber.slice(-4)}` : "2049****39"}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-full">
                      Linked & Verified
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="font-extrabold text-xs uppercase tracking-wider text-gray-400 mb-3">Identity Audit</h4>
                  <div className={`p-4 rounded-xl border flex items-center justify-between ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                    <div className="flex items-center gap-3">
                      <Shield className="w-8 h-8 text-blue-600" />
                      <div>
                        <div className="font-bold text-xs">{profile?.idType || "National Identification Number (NIN)"}</div>
                        <div className="text-xs text-gray-400 font-mono mt-0.5">NIN: 3128****20</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-black text-blue-600 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-2.5 py-1 rounded-full">
                      Passed OCR Audit
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

      {/* Expanded Profile Image Modal */}
      {isAvatarExpanded && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setIsAvatarExpanded(false)}
        >
          <div 
            className="relative max-w-sm w-full bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col items-center gap-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsAvatarExpanded(false)}
              className="absolute top-4 right-4 p-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-full transition-all cursor-pointer shadow-md"
              title="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-2xl overflow-hidden shadow-xl bg-gradient-to-br from-emerald-500 to-green-700 flex items-center justify-center text-white text-6xl font-black relative">
              {profile?.avatarUrl ? (
                <img src={profile.avatarUrl} alt="Expanded Avatar" className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>

            <div>
              <h3 className="text-lg font-black text-gray-900 dark:text-gray-100">
                {profile?.fullName || user?.fullName || "Farmer Profile"}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Profile Photo</p>
            </div>

            <div className="flex items-center gap-3 mt-1">
              <button
                type="button"
                onClick={() => {
                  setIsAvatarExpanded(false);
                  avatarInputRef.current?.click();
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4" /> Change Photo
              </button>
              <button
                type="button"
                onClick={() => setIsAvatarExpanded(false)}
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

          {/* REVIEWS TAB */}
          {activeTab === 'reviews' && (
            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-700">
                <div>
                  <h3 className="font-extrabold text-base">Buyer Ratings & Reviews</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Verified feedback from fresh produce buyers</p>
                </div>
                <div className="flex items-center gap-2 bg-yellow-50 dark:bg-yellow-950/40 px-3.5 py-1.5 rounded-xl border border-yellow-200 dark:border-yellow-800">
                  <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                  <span className="font-black text-sm">4.8</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">(156 reviews)</span>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  { name: 'Mrs. Adeyemi', rating: 5, comment: 'Best tomatoes I\'ve bought this season! Very crisp, fresh, and properly packaged.', date: '2 days ago' },
                  { name: 'Chef Michael', rating: 5, comment: 'Excellent quality organic peppers. Essential for our restaurant kitchen restock.', date: '5 days ago' },
                  { name: 'Amina Hassan', rating: 4, comment: 'Good quality spinach. Delivered quickly by FreshChain rider.', date: '1 week ago' },
                  { name: 'Mr. Babatunde', rating: 5, comment: 'Great plantains! Will order continuously from Valley Farm.', date: '2 weeks ago' },
                ].map((review, idx) => (
                  <div key={idx} className={`p-4 rounded-xl border ${isDark ? 'bg-gray-900/40 border-gray-700' : 'bg-gray-50/50 border-gray-100'}`}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="font-bold text-xs">{review.name}</div>
                      <span className="text-[11px] text-gray-400">{review.date}</span>
                    </div>
                    <div className="flex items-center gap-1 mb-2">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < review.rating ? 'fill-yellow-500 text-yellow-500' : 'text-gray-300 dark:text-gray-600'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300">{review.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="p-6 space-y-6">
              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400 mb-3">{t("Language Settings")}</h3>
                <div className={`flex items-center justify-between p-4 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                  <div className="flex items-center gap-3">
                    <Globe className="w-5 h-5 text-emerald-600" />
                    <div>
                      <span className="font-bold text-xs block">{t("Platform Language")}</span>
                      <span className="text-[11px] text-gray-400">{t("Change platform language")}</span>
                    </div>
                  </div>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language)}
                    className="border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-1.5 text-xs font-bold bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="English">English</option>
                    <option value="Yoruba">Yoruba</option>
                    <option value="Hausa">Hausa</option>
                    <option value="Igbo">Igbo</option>
                    <option value="Pidgin">Pidgin English</option>
                  </select>
                </div>
              </div>

              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400 mb-3">Theme Preferences</h3>
                <div className={`flex items-center justify-between p-4 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                  <div className="flex items-center gap-3">
                    {isDark ? <Moon className="w-5 h-5 text-emerald-500" /> : <Sun className="w-5 h-5 text-emerald-500" />}
                    <div>
                      <span className="font-bold text-xs block">{t("Theme Settings")}</span>
                      <span className="text-[11px] text-gray-400">{isDark ? t("Dark Mode enabled") : t("Light Mode enabled")}</span>
                    </div>
                  </div>
                  <ThemeTogglerButton variant="outline" size="default" showLabel />
                </div>
              </div>

              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-red-500 mb-3">Danger Zone</h3>
                <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                  <AlertDialogTrigger asChild>
                    <button 
                      type="button"
                      className="w-full flex items-center justify-between p-4 border border-red-200 dark:border-red-900/50 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <AlertCircle className="w-5 h-5" />
                        <span className="font-bold text-xs">Delete Account</span>
                      </div>
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogPopup from="top">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-red-600 dark:text-red-400 flex items-center gap-2">
                        <AlertCircle className="w-5 h-5" /> Delete Account Permanently?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This action is permanent and cannot be undone. All your farm listings and credentials will be permanently erased.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={async () => {
                          try {
                            if (user?.id) {
                              const profileRef = doc(db, "profiles", user.id);
                              await deleteDoc(profileRef);
                            }
                            try {
                              await user?.delete();
                            } catch (clerkErr) {
                              console.error("Clerk delete error:", clerkErr);
                            }
                            await signOut();
                            navigate('/');
                          } catch (err) {
                            console.error("Error deleting account:", err);
                          }
                        }}
                        className="bg-red-600 hover:bg-red-700 text-white font-bold"
                      >
                        Yes, Delete My Account
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogPopup>
                </AlertDialog>
              </div>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button 
                    type="button"
                    className="w-full flex items-center justify-center gap-2 p-3.5 bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 rounded-xl font-extrabold text-xs hover:opacity-90 transition-all cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out of Profile</span>
                  </button>
                </AlertDialogTrigger>
                <AlertDialogPopup from="top">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                      <LogOut className="w-5 h-5 text-emerald-600" /> Log Out Confirmation
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to log out of your account? Your current session will end safely.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={async () => {
                        await signOut();
                        navigate('/');
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                    >
                      Log Out
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogPopup>
              </AlertDialog>
            </div>
          )}
        </div>
        </div>

        {/* MOBILE VIEW ONLY (WhatsApp/iOS Settings Style Navigation) */}
        <div className="block md:hidden">
          <MobileProfileStack
            userRole="Farmer"
            userName={profile?.fullName || user?.fullName || "OJIKUTU IMRAN SHINA-AYOMI"}
            userSubtext={profile?.farmLocation || editForm.farmLocation || "Epe LGA, Lagos State"}
            roleBadgeText="Verified Farmer • Pro Analytics"
            roleBadgeTheme="emerald"
            avatarUrl={profile?.avatarUrl || user?.imageUrl || localStorage.getItem('freshchain_user_avatar') || ''}
            avatarInitials={initials}
            sections={[
              {
                id: 'overview',
                title: 'Overview & Contacts',
                subtitle: 'Farmer contact details, yield metrics & performance',
                icon: <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
                content: (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Farmer Contact Details</h3>
                      <div className="space-y-3">
                        <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <Phone className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="text-[11px] text-gray-400 font-medium">Primary Phone</div>
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="font-bold text-xs">{editForm.phone || "+234 801 234 5678"}</span>
                              <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full font-bold">
                                ✓ USSD Active (*123#)
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <Mail className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                          <div>
                            <div className="text-[11px] text-gray-400 font-medium">Email Address</div>
                            <div className="font-bold text-xs">{editForm.email || "imran.valley@freshchain.ng"}</div>
                          </div>
                        </div>
                        <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <MapPin className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                          <div>
                            <div className="text-[11px] text-gray-400 font-medium">Farm Settlement Address</div>
                            <div className="font-bold text-xs">{editForm.farmLocation || "Epe LGA, Lagos State"}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Monthly Yield Performance</h3>
                      <div className="space-y-3">
                        <div className={`flex items-center justify-between p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-emerald-50/50 border-emerald-100'}`}>
                          <div className="flex items-center gap-3">
                            <TrendingUp className="w-5 h-5 text-emerald-600" />
                            <span className="font-bold text-xs">Gross Revenue</span>
                          </div>
                          <span className="text-emerald-600 dark:text-emerald-400 font-black text-sm">₦245,800</span>
                        </div>
                        <div className={`flex items-center justify-between p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-blue-50/50 border-blue-100'}`}>
                          <div className="flex items-center gap-3">
                            <Package className="w-5 h-5 text-blue-600" />
                            <span className="font-bold text-xs">Fulfilled Crop Orders</span>
                          </div>
                          <span className="text-blue-600 dark:text-blue-400 font-black text-sm">43</span>
                        </div>
                        <div className={`flex items-center justify-between p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-purple-50/50 border-purple-100'}`}>
                          <div className="flex items-center gap-3">
                            <Star className="w-5 h-5 text-purple-600" />
                            <span className="font-bold text-xs">Positive Feedback Count</span>
                          </div>
                          <span className="text-purple-600 dark:text-purple-400 font-black text-sm">12 new</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400 mb-3">Earned Agricultural Badges</h3>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { icon: '🏆', name: 'Top Producer', desc: '150+ verified sales' },
                          { icon: '⭐', name: '5-Star Quality', desc: '4.8+ rating' },
                          { icon: '🌱', name: 'Organic First', desc: 'Zero synthetic chemicals' },
                          { icon: '⚡', name: 'Fast Dispatch', desc: 'Same-day cold dispatch' },
                        ].map((badge, idx) => (
                          <div key={idx} className={`p-3 rounded-xl text-center border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-emerald-50/40 border-emerald-100'}`}>
                            <div className="text-2xl mb-1">{badge.icon}</div>
                            <div className="font-bold text-xs">{badge.name}</div>
                            <div className="text-[10px] text-gray-500 dark:text-gray-400">{badge.desc}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                id: 'farm',
                title: 'Farm & Practices',
                subtitle: 'Farm size, location, crops & organic certifications',
                icon: <Sprout className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
                content: (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Farm Specifications</h3>
                      <div className={`p-4 rounded-xl border space-y-3 ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Farm Name:</span>
                          <span className="font-bold">{editForm.farmName}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Total Cultivated Area:</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">{editForm.farmSize} Hectares</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Farming Experience:</span>
                          <span className="font-bold">{editForm.experience}</span>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-2">Primary Harvest Crops</label>
                        <div className="flex flex-wrap gap-2">
                          {['Fresh Tomatoes', 'Spinach (Efo Tete)', 'Habanero Peppers', 'Plantains', 'Cassava'].map((crop) => (
                            <span key={crop} className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded-full text-xs font-bold">
                              🌱 {crop}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Agricultural Methods</h3>
                      <div className="flex flex-wrap gap-2">
                        {['100% Organic', 'Solar Drip Irrigation', 'Crop Rotation', 'Compost Fertilization'].map((method) => (
                          <span key={method} className="px-3 py-1 bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 rounded-full text-xs font-bold">
                            💧 {method}
                          </span>
                        ))}
                      </div>

                      <div className="pt-2">
                        <div className="p-3 bg-purple-50 dark:bg-purple-950/40 rounded-xl border border-purple-200 dark:border-purple-800 text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center gap-2">
                          <Shield className="w-4 h-4 text-purple-600" /> FreshChain Organic Certified 2026
                        </div>
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                id: 'financial',
                title: 'Financial Passport',
                subtitle: 'Bank account, escrow status & credit rating',
                icon: <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
                content: (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Settlement Account</h3>
                      <div className={`p-4 rounded-xl border space-y-3 ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Bank Name:</span>
                          <span className="font-bold">First Bank of Nigeria</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Account Number:</span>
                          <span className="font-mono font-bold">309****412</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Account Name:</span>
                          <span className="font-bold">OJIKUTU IMRAN S.</span>
                        </div>
                        <div className="pt-2 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center text-xs">
                          <span className="text-gray-400">Escrow Payout:</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">Instant Automated</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Agri-Credit Rating</h3>
                      <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-emerald-800 dark:text-emerald-300">Credit Score Tier</span>
                          <span className="text-base font-black text-emerald-600 dark:text-emerald-400">AAA (780/850)</span>
                        </div>
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Qualifies for zero-collateral micro-loans up to ₦1,500,000.</p>
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                id: 'reviews',
                title: 'Buyer Reviews',
                subtitle: 'Verified ratings & feedback',
                icon: <Star className="w-5 h-5 text-amber-500" />,
                content: (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Verified Marketplace Ratings</h3>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                        <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                        <span>4.8 / 5.0 (156 Reviews)</span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {[
                        { name: 'Kemi Adebayo', rating: 5, date: '2 days ago', comment: 'Extremely fresh tomatoes delivered in cold crate. Excellent farmer!' },
                        { name: 'Chidi Okafor', rating: 5, date: '1 week ago', comment: 'Quality spinach and habaneros. Very clean produce.' },
                        { name: 'Bisi Ogunleye', rating: 4, date: '2 weeks ago', comment: 'Great plantains, well packaged.' },
                      ].map((rev, idx) => (
                        <div key={idx} className={`p-4 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <div className="flex justify-between items-center mb-1.5">
                            <span className="font-bold text-xs">{rev.name}</span>
                            <span className="text-[10px] text-gray-400">{rev.date}</span>
                          </div>
                          <div className="flex items-center gap-1 mb-2">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={`w-3 h-3 ${i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300 dark:text-gray-600'}`} />
                            ))}
                          </div>
                          <p className="text-xs text-gray-600 dark:text-gray-300">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ),
              },
              {
                id: 'settings',
                title: 'Settings & Security',
                subtitle: 'Theme, language, notifications & account security',
                icon: <Settings className="w-5 h-5 text-slate-500" />,
                content: (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">App Preferences</h3>
                      <div className="space-y-3">
                        <div className={`p-4 rounded-xl border flex items-center justify-between ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <div>
                            <div className="font-bold text-xs">Appearance Theme</div>
                            <div className="text-[11px] text-gray-400">Toggle between Light & Dark Mode</div>
                          </div>
                          <ThemeTogglerButton />
                        </div>

                        <div className={`p-4 rounded-xl border flex items-center justify-between ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <div>
                            <div className="font-bold text-xs">Language Preference</div>
                            <div className="text-[11px] text-gray-400">Select interface language</div>
                          </div>
                          <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value as Language)}
                            className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1 text-xs font-bold"
                          >
                            <option value="en">English</option>
                            <option value="yo">Yorùbá</option>
                            <option value="ha">Hausa</option>
                            <option value="ig">Igbo</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-3">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button 
                            type="button"
                            className="w-full flex items-center justify-center gap-2 p-3.5 bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 rounded-xl font-extrabold text-xs hover:opacity-90 transition-all cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Log Out of Profile</span>
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogPopup from="top">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="flex items-center gap-2">
                              <LogOut className="w-5 h-5 text-emerald-600" /> Log Out Confirmation
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to log out of your account? Your current session will end safely.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={async () => {
                                await signOut();
                                navigate('/');
                              }}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                            >
                              Log Out
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogPopup>
                      </AlertDialog>

                      <button
                        onClick={async () => {
                          try {
                            if (user?.id) {
                              const profileRef = doc(db, "profiles", user.id);
                              await deleteDoc(profileRef);
                            }
                            try {
                              await user?.delete();
                            } catch (clerkErr) {
                              console.error("Clerk delete error:", clerkErr);
                            }
                            await signOut();
                            navigate('/');
                          } catch (err) {
                            console.error("Error deleting account:", err);
                          }
                        }}
                        className="w-full py-3 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-xl text-xs font-extrabold hover:bg-red-100 transition-all text-center"
                      >
                        Delete Account
                      </button>
                    </div>
                  </div>
                ),
              },
            ]}
            onEditProfile={() => setIsEditModalOpen(true)}
            onAvatarClick={() => avatarInputRef.current?.click()}
            isDark={isDark}
            externalActiveSubView={activeSubView}
            onSubViewChange={setActiveSubView}
          />
        </div>
      </div>

      {/* Slide-over Profile Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setIsEditModalOpen(false)}>
          <div className={`${isDark ? 'bg-gray-800 text-gray-100 border-gray-700' : 'bg-white text-gray-900 border-gray-200'} border max-w-lg w-full rounded-2xl shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in duration-200`} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-gray-700">
              <div>
                <h3 className="text-base font-extrabold">Edit Farmer Profile</h3>
                <p className="text-xs text-gray-400">Update your public farm profile in FreshChain</p>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 max-h-[70vh] overflow-y-auto pr-1">
              <div>
                <label htmlFor="farmer-edit-fullname" className="block text-xs font-bold text-gray-400 mb-1">Full Legal Name</label>
                <input
                  id="farmer-edit-fullname"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="farmer-edit-farmname" className="block text-xs font-bold text-gray-400 mb-1">Farm Name</label>
                  <input
                    id="farmer-edit-farmname"
                    name="farmName"
                    type="text"
                    autoComplete="organization"
                    value={editForm.farmName}
                    onChange={(e) => setEditForm({ ...editForm, farmName: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label htmlFor="farmer-edit-farmlocation" className="block text-xs font-bold text-gray-400 mb-1">Location / LGA</label>
                  <input
                    id="farmer-edit-farmlocation"
                    name="farmLocation"
                    type="text"
                    autoComplete="address-level2"
                    value={editForm.farmLocation}
                    onChange={(e) => setEditForm({ ...editForm, farmLocation: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="farmer-edit-phone" className="block text-xs font-bold text-gray-400 mb-1">Phone Number</label>
                  <input
                    id="farmer-edit-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label htmlFor="farmer-edit-email" className="block text-xs font-bold text-gray-400 mb-1">Email Address</label>
                  <input
                    id="farmer-edit-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="farmer-edit-farmsize" className="block text-xs font-bold text-gray-400 mb-1">Farm Size (Hectares)</label>
                  <input
                    id="farmer-edit-farmsize"
                    name="farmSize"
                    type="text"
                    autoComplete="off"
                    value={editForm.farmSize}
                    onChange={(e) => setEditForm({ ...editForm, farmSize: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label htmlFor="farmer-edit-experience" className="block text-xs font-bold text-gray-400 mb-1">Farming Experience</label>
                  <input
                    id="farmer-edit-experience"
                    name="experience"
                    type="text"
                    autoComplete="off"
                    value={editForm.experience}
                    onChange={(e) => setEditForm({ ...editForm, experience: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 flex gap-3 border-t border-gray-100 dark:border-gray-700">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow-md transition-all flex items-center justify-center gap-2"
              >
                {isSaving ? 'Saving Changes...' : 'Save Profile Changes'}
              </button>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="px-5 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-extrabold hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Consumer Profile Component
export function ConsumerProfile() {
  const navigate = useNavigate();
  const { isDark, toggleDark, language, setLanguage, t } = useTheme();
  const [activeTab, setActiveTab] = useState('overview');
  const [activeSubView, setActiveSubView] = useState('main');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAvatarExpanded, setIsAvatarExpanded] = useState(false);

  const { user } = useUser();
  const { signOut } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [editingAddressIdx, setEditingAddressIdx] = useState<number | null>(null);
  const [addressForm, setAddressForm] = useState({ label: 'Home', address: '', default: false });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    state: '',
    lga: ''
  });

  const { uploadAvatar, uploading: uploadingAvatar } = useProfileImageUpload('buyers');
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await uploadAvatar(file);
    if (res.success && res.avatarUrl) {
      setProfile((prev: any) => ({ ...prev, avatarUrl: res.avatarUrl }));
      if (user?.id) {
        try {
          const profileRef = doc(db, "profiles", user.id);
          await setDoc(profileRef, { avatarUrl: res.avatarUrl, updatedAt: new Date().toISOString() }, { merge: true });
        } catch (err) {
          console.warn("Firestore avatar update warning:", err);
        }
        localStorage.setItem(`user_avatar_${user.id}`, res.avatarUrl);
      }
      localStorage.setItem('freshchain_user_avatar', res.avatarUrl);
      window.dispatchEvent(new CustomEvent('freshchain-avatar-updated', { detail: { avatarUrl: res.avatarUrl, userId: user?.id } }));
    } else if (res.error) {
      alert(res.error);
    }
  };

  useEffect(() => {
    if (!user?.id) return;
    let unsubSnapshot: (() => void) | null = null;
    const unsubAuth = auth.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser && firebaseUser.uid === user.id) {
        if (!unsubSnapshot) {
          const profileRef = doc(db, "profiles", user.id);
          unsubSnapshot = onSnapshot(profileRef, (snap) => {
            if (snap.exists()) {
              setProfile(snap.data());
            }
          }, (err) => {
            console.debug("Consumer profile snapshot debug:", err);
          });
        }
      } else {
        if (unsubSnapshot) {
          unsubSnapshot();
          unsubSnapshot = null;
        }
      }
    });
    return () => {
      unsubAuth();
      if (unsubSnapshot) (unsubSnapshot as () => void)();
    };
  }, [user]);

  useEffect(() => {
    if (profile) {
      setEditForm({
        fullName: profile.fullName || user?.fullName || 'Sarah Adeyemi',
        phone: profile.phone || user?.primaryPhoneNumber?.phoneNumber || '+234 803 456 7890',
        email: profile.email || user?.primaryEmailAddress?.emailAddress || 'sarah.adeyemi@example.com',
        state: profile.state || 'Lagos',
        lga: profile.lga || 'Ikeja'
      });
    } else if (user) {
      setEditForm({
        fullName: user.fullName || 'Sarah Adeyemi',
        phone: user.primaryPhoneNumber?.phoneNumber || '+234 803 456 7890',
        email: user.primaryEmailAddress?.emailAddress || 'sarah.adeyemi@example.com',
        state: 'Lagos',
        lga: 'Ikeja'
      });
    }
  }, [profile, user]);

  const handleSave = async () => {
    if (!user?.id) return;
    setIsSaving(true);
    try {
      const profileRef = doc(db, "profiles", user.id);
      await setDoc(profileRef, {
        ...profile,
        ...editForm
      }, { merge: true });

      await syncUserToFirestore(user.id, {
        fullName: editForm.fullName || profile?.fullName || user.fullName,
        email: editForm.email || profile?.email || user.primaryEmailAddress?.emailAddress,
        role: 'consumer',
        phoneNumber: editForm.phone || profile?.phone || user.primaryPhoneNumber?.phoneNumber,
        status: 'active',
      });

      setIsSaving(false);
      setIsEditModalOpen(false);
    } catch (err) {
      console.error("Error saving consumer profile:", err);
      setIsSaving(false);
    }
  };

  const initials = (editForm.fullName || profile?.fullName || user?.fullName || "Sarah Adeyemi")
    .split(' ')
    .filter(Boolean)
    .map((n: string) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  return (
    <div className={`min-h-screen w-full max-w-full overflow-x-hidden ${isDark ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'} transition-colors duration-200`}>
      <ProfileHeader role="consumer" isDark={isDark} activeSubView={activeSubView} />

      <div className="max-w-7xl mx-auto px-2.5 sm:px-4 py-4 sm:py-8 space-y-4 sm:space-y-8 max-w-full overflow-hidden">
        {/* DESKTOP VIEW ONLY */}
        <div className="hidden md:block space-y-8">
        {/* Profile Header */}
        <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-lg border p-6 md:p-8`}>
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <input
              type="file"
              ref={avatarInputRef}
              onChange={handleAvatarSelect}
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
            />
            <div className="relative group cursor-pointer" onClick={() => setIsAvatarExpanded(true)}>
              <div className="w-28 h-28 sm:w-32 sm:h-32 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-blue-500/20 overflow-hidden relative">
                {profile?.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="Consumer Avatar" className="w-full h-full object-cover" />
                ) : (
                  initials
                )}
                {uploadingAvatar && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-xs font-bold text-white">
                    Uploading...
                  </div>
                )}
              </div>
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); avatarInputRef.current?.click(); }}
                className="absolute bottom-[-6px] right-[-6px] bg-white dark:bg-gray-700 p-2 rounded-full shadow-md border border-blue-500 hover:scale-110 transition-all cursor-pointer"
                title="Upload profile photo from local storage"
              >
                <Camera className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </button>
            </div>

            <div className="flex-1 w-full space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{profile?.fullName || user?.fullName || "Sarah Adeyemi"}</h2>
                  <div className="flex items-center gap-4 text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-blue-500" />
                      <span>{profile?.state ? `${profile.lga}, ${profile.state}` : "Ikeja, Lagos"}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      <span>Member since Feb 2025</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setIsEditModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-extrabold hover:bg-blue-100 transition-all active:scale-95"
                >
                  <Edit className="w-4 h-4" /> Edit Profile
                </button>
              </div>

              {/* Header Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-blue-50 dark:bg-blue-950/30 rounded-xl p-3 text-center border border-blue-100 dark:border-blue-900/40">
                  <div className="text-xl font-black text-blue-600 dark:text-blue-400">42</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Orders Placed</div>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-xl p-3 text-center border border-emerald-100 dark:border-emerald-900/40">
                  <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">₦125,000</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Total Spent</div>
                </div>
                <div className="bg-teal-50 dark:bg-teal-950/30 rounded-xl p-3 text-center border border-teal-100 dark:border-teal-900/40">
                  <div className="text-xl font-black text-teal-600 dark:text-teal-400">18.5 kg</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Rescued Food</div>
                </div>
                <div className="bg-amber-50 dark:bg-amber-950/30 rounded-xl p-3 text-center border border-amber-100 dark:border-amber-900/40">
                  <div className="text-xl font-black text-amber-600 dark:text-amber-400">0</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Active Disputes</div>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
                <div className="flex items-center gap-1.5 bg-pink-50 dark:bg-pink-950/40 text-pink-700 dark:text-pink-300 px-3 py-1 rounded-full font-bold border border-pink-200 dark:border-pink-900/50">
                  <Heart className="w-3.5 h-3.5 text-pink-500" />
                  <span>Wellness Tracker Active</span>
                </div>
                <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-3 py-1 rounded-full font-bold border border-emerald-200 dark:border-emerald-900/50">
                  <Package className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Subscription Member</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Navigation & Content */}
        <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-lg border overflow-hidden`}>
          <div className={`border-b ${isDark ? 'border-gray-700 bg-gray-800/80' : 'border-gray-100 bg-gray-50/50'} flex gap-6 px-6 overflow-x-auto`}>
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'health', label: 'Health & Wellness' },
              { id: 'addresses', label: 'Delivery Addresses' },
              { id: 'settings', label: 'Settings & Language' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 font-extrabold text-xs tracking-wider border-b-2 uppercase whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="p-6 space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Contact Information</h3>
                  <div className="space-y-3">
                    <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                      <Phone className="w-5 h-5 text-blue-500" />
                      <div>
                        <div className="text-[11px] text-gray-400 font-medium">Primary Phone</div>
                        <div className="font-bold text-xs">{editForm.phone || "+234 803 456 7890"}</div>
                      </div>
                    </div>
                    <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                      <Mail className="w-5 h-5 text-blue-500" />
                      <div>
                        <div className="text-[11px] text-gray-400 font-medium">Email Address</div>
                        <div className="font-bold text-xs">{editForm.email || "sarah.adeyemi@example.com"}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Dietary Preferences</h3>
                  <div className="flex flex-wrap gap-2">
                    {['Organic Only', 'Low-Sodium', 'Diabetic-Friendly'].map((pref) => (
                      <span key={pref} className="px-3 py-1.5 bg-pink-100 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 rounded-full text-xs font-bold border border-pink-200 dark:border-pink-900/40">
                        🥗 {pref}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Order Tracking Banner */}
              <div className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-black text-base">
                    <ShoppingBag className="w-5 h-5" /> Live Marketplace Orders & Tracking
                  </div>
                  <p className="text-xs text-blue-100 max-w-xl">
                    View active farm order statuses, real-time GPS delivery tracking, and escrow settlement details directly in the primary marketplace portal.
                  </p>
                </div>
                <button
                  onClick={() => navigate('/consumer?tab=orders')}
                  className="px-5 py-2.5 bg-white text-blue-700 hover:bg-blue-50 rounded-xl text-xs font-extrabold shadow-md transition-all whitespace-nowrap cursor-pointer"
                >
                  Go to Orders Hub →
                </button>
              </div>

              {/* Subscription Box */}
              <div className={`border-l-4 border-emerald-500 p-6 rounded-2xl border ${isDark ? 'bg-emerald-950/20 border-gray-700' : 'bg-gradient-to-r from-emerald-50 to-blue-50 border-emerald-100'}`}>
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-emerald-500 text-white rounded-xl">
                    <Package className="w-6 h-6" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <h4 className="font-extrabold text-base">Weekly Fresh Produce Box Subscription</h4>
                    <p className="text-xs text-gray-600 dark:text-gray-300">Next Scheduled Delivery: <span className="font-bold text-emerald-600 dark:text-emerald-400">Friday, May 16, 2026</span></p>
                    <div className="flex gap-3 pt-1">
                      <button className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 shadow-md transition-all">
                        Manage Subscription
                      </button>
                      <button className="px-4 py-2 border border-emerald-600 text-emerald-600 dark:text-emerald-400 rounded-xl text-xs font-bold hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-all">
                        Pause
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'health' && (
            <div className="p-6 space-y-6">
              <div className="bg-gradient-to-r from-pink-50 to-purple-50 border-l-4 border-pink-500 p-6 rounded-lg">
                <div className="flex items-start gap-4">
                  <Heart className="w-8 h-8 text-pink-600 flex-shrink-0" />
                  <div>
                    <h4 className="font-bold text-lg mb-2">Health & Wellness Tracker</h4>
                    <p className="text-sm text-gray-700 mb-4">
                      Track your nutrition goals and earn rewards for healthy purchases!
                    </p>
                    <div className="grid md:grid-cols-4 gap-4">
                      <div className="bg-white p-3 rounded-lg border border-pink-100">
                        <div className="text-xs text-gray-600 mb-1">Weekly Fruit Intake</div>
                        <div className="font-bold text-pink-600">12/15 servings</div>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-pink-100">
                        <div className="text-xs text-gray-600 mb-1">Organic Purchases</div>
                        <div className="font-bold text-green-600">85%</div>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-pink-100">
                        <div className="text-xs text-gray-600 mb-1">Health Points</div>
                        <div className="font-bold text-purple-600">890 pts</div>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-pink-100">
                        <div className="text-xs text-gray-600 mb-1">Loyalty Badge</div>
                        <div className="font-bold text-pink-600">Gold Tier Member</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-3">Personalized Recommendations</h4>
                <div className="space-y-2">
                  <div className="p-3 bg-blue-50 rounded-lg text-sm">
                    💡 Based on your diabetic-friendly preference, try our low-GI vegetable bundle
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg text-sm">
                    🥗 You're 3 servings away from your weekly vegetable goal!
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg text-slate-800 dark:text-white">Delivery Addresses</h3>
                {!isAddingAddress && (
                  <button 
                    onClick={() => {
                      setIsAddingAddress(true);
                      setEditingAddressIdx(null);
                      const currentAddresses = profile?.addresses || [
                        ...(profile?.homeAddress ? [{ label: 'Home', address: profile.homeAddress, default: true }] : []),
                        ...(profile?.officeAddress ? [{ label: 'Office', address: profile.officeAddress, default: false }] : [])
                      ];
                      setAddressForm({ label: 'Home', address: '', default: currentAddresses.length === 0 });
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold text-sm cursor-pointer"
                  >
                    + Add Address
                  </button>
                )}
              </div>

              {isAddingAddress && (
                <div className="p-4 border rounded-xl bg-slate-50 dark:bg-slate-900 space-y-4 transition-all">
                  <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">
                    {editingAddressIdx !== null ? 'Edit Address' : 'Add New Address'}
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">Address Label</label>
                      <select
                        value={addressForm.label}
                        onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                        className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-slate-950 text-slate-800 dark:text-white"
                      >
                        <option value="Home">Home</option>
                        <option value="Office">Office</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1">Street Address</label>
                      <textarea
                        rows={2}
                        required
                        value={addressForm.address}
                        onChange={(e) => setAddressForm({ ...addressForm, address: e.target.value })}
                        placeholder="Enter the full street address"
                        className="w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-slate-950 text-slate-800 dark:text-white"
                      />
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={addressForm.default}
                        onChange={(e) => setAddressForm({ ...addressForm, default: e.target.checked })}
                        className="w-4 h-4 text-blue-600 rounded border-slate-300"
                      />
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Set as default delivery address</span>
                    </label>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!addressForm.address.trim() || !user?.id) return;
                        const currentAddresses = profile?.addresses || [
                          ...(profile?.homeAddress ? [{ label: 'Home', address: profile.homeAddress, default: true }] : []),
                          ...(profile?.officeAddress ? [{ label: 'Office', address: profile.officeAddress, default: false }] : [])
                        ];
                        const newList = [...currentAddresses];
                        const addressToSave = { 
                          label: addressForm.label, 
                          address: addressForm.address.trim(), 
                          default: addressForm.default 
                        };

                        if (editingAddressIdx !== null) {
                          newList[editingAddressIdx] = addressToSave;
                        } else {
                          newList.push(addressToSave);
                        }

                        // Enforce single default address
                        if (addressForm.default) {
                          newList.forEach((item, idx) => {
                            if (idx !== (editingAddressIdx !== null ? editingAddressIdx : newList.length - 1)) {
                              item.default = false;
                            }
                          });
                        } else if (newList.length === 1) {
                          newList[0].default = true;
                        }

                        try {
                          const profileRef = doc(db, "profiles", user.id);
                          await setDoc(profileRef, { 
                            addresses: newList,
                            // Maintain compatibility with homeAddress / officeAddress fields
                            homeAddress: newList.find(a => a.label === 'Home')?.address || profile?.homeAddress || '',
                            officeAddress: newList.find(a => a.label === 'Office')?.address || profile?.officeAddress || ''
                          }, { merge: true });
                          setIsAddingAddress(false);
                          setEditingAddressIdx(null);
                        } catch (err) {
                          console.error("Error saving address:", err);
                        }
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold text-xs hover:bg-blue-700 transition cursor-pointer"
                    >
                      Save Address
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingAddress(false);
                        setEditingAddressIdx(null);
                      }}
                      className="px-4 py-2 bg-white border border-gray-300 dark:border-slate-800 rounded-lg font-semibold text-xs text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {((profile?.addresses || []).length === 0 && !profile?.homeAddress && !profile?.officeAddress) ? (
                <div className="text-center py-8 border-2 border-dashed rounded-xl border-slate-200 dark:border-slate-800">
                  <MapPin className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-400">No delivery addresses stored yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {(profile?.addresses || [
                    ...(profile?.homeAddress ? [{ label: 'Home', address: profile.homeAddress, default: true }] : []),
                    ...(profile?.officeAddress ? [{ label: 'Office', address: profile.officeAddress, default: false }] : [])
                  ]).map((addr: any, idx: number) => (
                    <div key={idx} className="border rounded-xl p-4 flex items-start justify-between bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800">
                      <div className="flex items-start gap-3">
                        <MapPin className="w-5 h-5 text-blue-500 mt-1 flex-shrink-0" />
                        <div>
                          <div className="font-bold flex items-center gap-2 text-slate-800 dark:text-white">
                            {addr.label}
                            {addr.default && (
                              <span className="text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 px-2 py-0.5 rounded-full border border-blue-100 dark:border-blue-900/50">
                                Default
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">{addr.address}</div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            setIsAddingAddress(true);
                            setEditingAddressIdx(idx);
                            setAddressForm({ 
                              label: addr.label, 
                              address: addr.address, 
                              default: !!addr.default 
                            });
                          }}
                          className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button 
                          onClick={async () => {
                            if (!user?.id) return;
                            const currentAddresses = profile?.addresses || [
                              ...(profile?.homeAddress ? [{ label: 'Home', address: profile.homeAddress, default: true }] : []),
                              ...(profile?.officeAddress ? [{ label: 'Office', address: profile.officeAddress, default: false }] : [])
                            ];
                            const newList = currentAddresses.filter((_: any, i: number) => i !== idx);
                            // If we deleted the default address, set another one as default
                            if (addr.default && newList.length > 0) {
                              newList[0].default = true;
                            }
                            try {
                              const profileRef = doc(db, "profiles", user.id);
                              await setDoc(profileRef, { 
                                addresses: newList,
                                homeAddress: newList.find((a: any) => a.label === 'Home')?.address || '',
                                officeAddress: newList.find((a: any) => a.label === 'Office')?.address || ''
                              }, { merge: true });
                            } catch (err) {
                              console.error("Error deleting address:", err);
                            }
                          }}
                          className="text-xs font-bold text-red-500 hover:text-red-600 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="p-6 space-y-6">
              <div>
                <h3 className="font-bold text-lg mb-4">Notifications</h3>
                <div className="space-y-3">
                  {[
                    { label: 'Order updates', checked: true },
                    { label: 'Health & wellness tips', checked: true },
                    { label: 'Special offers', checked: false },
                    { label: 'New products', checked: true },
                  ].map((notif, idx) => (
                    <label key={idx} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                      <span>{notif.label}</span>
                      <input type="checkbox" defaultChecked={notif.checked} className="w-5 h-5 text-blue-600" />
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-bold text-lg mb-4">{t("Language Settings")}</h3>
                <div className="w-full flex items-center justify-between p-4 border rounded-lg bg-white mb-4">
                  <div className="flex items-center gap-3">
                    <Globe className="w-5 h-5 text-gray-600" />
                    <div>
                      <span className="font-semibold block text-sm text-gray-800">{t("Platform Language")}</span>
                      <span className="text-xs text-gray-500">{t("Choose your preferred language")}</span>
                    </div>
                  </div>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language)}
                    className="border rounded-lg px-3 py-1.5 text-sm bg-gray-50 text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="English">English</option>
                    <option value="Yoruba">Yoruba</option>
                    <option value="Hausa">Hausa</option>
                    <option value="Igbo">Igbo</option>
                    <option value="Pidgin">Pidgin English</option>
                  </select>
                </div>

                <div className="w-full flex items-center justify-between p-4 border rounded-lg bg-white">
                  <div className="flex items-center gap-3">
                    {isDark ? <Moon className="w-5 h-5 text-blue-600" /> : <Sun className="w-5 h-5 text-blue-600" />}
                    <div>
                      <span className="font-semibold block text-sm text-gray-800">{t("Theme Settings")}</span>
                      <span className="text-xs text-gray-500">{isDark ? t("Dark Mode enabled") : t("Light Mode enabled")}</span>
                    </div>
                  </div>
                  <ThemeTogglerButton variant="outline" size="default" showLabel />
                </div>
              </div>

              <div>
                <h3 className="font-bold text-lg mb-4 text-red-600 dark:text-red-400">Danger Zone</h3>
                <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                  <AlertDialogTrigger asChild>
                    <button 
                      type="button"
                      className="w-full flex items-center justify-between p-4 border border-red-200 dark:border-red-900/50 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <AlertCircle className="w-5 h-5" />
                        <span className="font-semibold text-sm">Delete Account</span>
                      </div>
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogPopup from="top">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-red-600 dark:text-red-400 flex items-center gap-2">
                        <AlertCircle className="w-5 h-5" /> Delete Consumer Account?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This action is permanent and cannot be undone. All your consumer logs, preferences, and orders will be permanently erased.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={async () => {
                          try {
                            if (user?.id) {
                              const profileRef = doc(db, "profiles", user.id);
                              await deleteDoc(profileRef);
                            }
                            try {
                              await user?.delete();
                            } catch (clerkErr) {
                              console.error("Clerk delete error:", clerkErr);
                            }
                            await signOut();
                            navigate('/');
                          } catch (err) {
                            console.error("Error deleting account:", err);
                          }
                        }}
                        className="bg-red-600 hover:bg-red-700 text-white font-bold"
                      >
                        Yes, Delete My Account
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogPopup>
                </AlertDialog>
              </div>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button 
                    type="button"
                    className="w-full flex items-center justify-center gap-3 p-4 bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 rounded-xl font-bold text-xs hover:opacity-90 transition-all cursor-pointer"
                  >
                    <LogOut className="w-5 h-5" />
                    <span className="font-semibold">Log Out</span>
                  </button>
                </AlertDialogTrigger>
                <AlertDialogPopup from="top">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                      <LogOut className="w-5 h-5 text-blue-600" /> Confirm Sign Out
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to log out of FreshChain Consumer Portal?
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={async () => {
                        await signOut();
                        navigate('/');
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold"
                    >
                      Log Out
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogPopup>
              </AlertDialog>
            </div>
          )}
        </div>
        </div>

        {/* MOBILE VIEW ONLY (WhatsApp / iOS Settings Style Navigation) */}
        <div className="block md:hidden">
          <MobileProfileStack
            userRole="Consumer"
            userName={profile?.fullName || user?.fullName || "Sarah Adeyemi"}
            userSubtext={profile?.state ? `${profile.lga}, ${profile.state}` : "Ikeja, Lagos"}
            roleBadgeText="Consumer • Subscription Member"
            roleBadgeTheme="blue"
            avatarUrl={profile?.avatarUrl || user?.imageUrl || localStorage.getItem('freshchain_user_avatar') || ''}
            avatarInitials={initials}
            sections={[
              {
                id: 'overview',
                title: 'Overview & Activity',
                subtitle: 'Personal details, order statistics & saved produce',
                icon: <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
                content: (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Contact Information</h3>
                      <div className="space-y-3">
                        <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <Mail className="w-5 h-5 text-blue-500 flex-shrink-0" />
                          <div>
                            <div className="text-[11px] text-gray-400 font-medium">Email Address</div>
                            <div className="font-bold text-xs">{profile?.email || editForm.email || user?.primaryEmailAddress?.emailAddress || "sarah.adeyemi@example.com"}</div>
                          </div>
                        </div>
                        <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <Phone className="w-5 h-5 text-blue-500 flex-shrink-0" />
                          <div>
                            <div className="text-[11px] text-gray-400 font-medium">Primary Phone</div>
                            <div className="font-bold text-xs">{profile?.phone || editForm.phone || "+234 802 345 6789"}</div>
                          </div>
                        </div>
                        <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <MapPin className="w-5 h-5 text-blue-500 flex-shrink-0" />
                          <div>
                            <div className="text-[11px] text-gray-400 font-medium">Default Delivery Address</div>
                            <div className="font-bold text-xs">{profile?.address || "12 Allen Avenue, Ikeja, Lagos"}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Fresh Produce Impact</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-blue-50 dark:bg-blue-950/30 rounded-xl p-3 text-center border border-blue-100 dark:border-blue-900/40">
                          <div className="text-xl font-black text-blue-600 dark:text-blue-400">42</div>
                          <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Orders Placed</div>
                        </div>
                        <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-xl p-3 text-center border border-emerald-100 dark:border-emerald-900/40">
                          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">₦125,000</div>
                          <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Total Spent</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                id: 'health',
                title: 'Health & Wellness',
                subtitle: 'Nutritional preferences, dietary goals & freshness alerts',
                icon: <Heart className="w-5 h-5 text-rose-500" />,
                content: (
                  <div className="space-y-6">
                    <div className="p-4 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/50 flex items-start gap-3">
                      <Heart className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-xs text-rose-800 dark:text-rose-300">Freshness & Bio-Track Active</div>
                        <div className="text-[11px] text-rose-700 dark:text-rose-400">Personalized AI Nutritionist recommends vitamin-dense produce harvested within 24 hours.</div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Dietary Preferences</h3>
                      <div className="flex flex-wrap gap-2">
                        {['Low Glycemic', 'High Vitamin C', '100% Organic', 'Pesticide Free', 'Local Farm Direct'].map((diet) => (
                          <span key={diet} className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded-full text-xs font-bold">
                            🥗 {diet}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                id: 'addresses',
                title: 'Delivery Addresses',
                subtitle: 'Saved delivery locations & primary drop-off instructions',
                icon: <MapPin className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
                content: (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Saved Locations</h3>
                      <button
                        onClick={() => setIsAddingAddress(true)}
                        className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition-all"
                      >
                        + Add New
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div className={`p-4 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-bold text-xs flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-blue-500" /> Home (Primary)
                          </span>
                          <span className="text-[10px] bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full font-bold">
                            Default
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 dark:text-gray-300">{profile?.address || "12 Allen Avenue, Ikeja, Lagos State"}</p>
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                id: 'settings',
                title: 'Settings & Language',
                subtitle: 'Language preferences, dark mode, notifications & privacy',
                icon: <Settings className="w-5 h-5 text-slate-500" />,
                content: (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">App Preferences</h3>
                      <div className="space-y-3">
                        <div className={`p-4 rounded-xl border flex items-center justify-between ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <div>
                            <div className="font-bold text-xs">Appearance Theme</div>
                            <div className="text-[11px] text-gray-400">Toggle between Light & Dark Mode</div>
                          </div>
                          <ThemeTogglerButton />
                        </div>

                        <div className={`p-4 rounded-xl border flex items-center justify-between ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <div>
                            <div className="font-bold text-xs">Language Preference</div>
                            <div className="text-[11px] text-gray-400">Select interface language</div>
                          </div>
                          <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value as Language)}
                            className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1 text-xs font-bold"
                          >
                            <option value="en">English</option>
                            <option value="yo">Yorùbá</option>
                            <option value="ha">Hausa</option>
                            <option value="ig">Igbo</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-3">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button 
                            type="button"
                            className="w-full flex items-center justify-center gap-3 p-3.5 bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 rounded-xl font-bold text-xs hover:opacity-90 transition-all cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span className="font-semibold">Log Out</span>
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogPopup from="top">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="flex items-center gap-2">
                              <LogOut className="w-5 h-5 text-blue-600" /> Confirm Sign Out
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to log out of FreshChain Consumer Portal?
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={async () => {
                                await signOut();
                                navigate('/');
                              }}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-bold"
                            >
                              Log Out
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogPopup>
                      </AlertDialog>

                      <button
                        onClick={async () => {
                          try {
                            if (user?.id) {
                              const profileRef = doc(db, "profiles", user.id);
                              await deleteDoc(profileRef);
                            }
                            try {
                              await user?.delete();
                            } catch (clerkErr) {
                              console.error("Clerk delete error:", clerkErr);
                            }
                            await signOut();
                            navigate('/');
                          } catch (err) {
                            console.error("Error deleting account:", err);
                          }
                        }}
                        className="w-full py-3 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-xl text-xs font-extrabold hover:bg-red-100 transition-all text-center"
                      >
                        Delete Account
                      </button>
                    </div>
                  </div>
                ),
              },
            ]}
            onEditProfile={() => setIsEditModalOpen(true)}
            onAvatarClick={() => avatarInputRef.current?.click()}
            isDark={isDark}
            externalActiveSubView={activeSubView}
            onSubViewChange={setActiveSubView}
          />
        </div>
      </div>

      {/* Slide-over Modal for Consumer Edit Profile */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setIsEditModalOpen(false)}>
          <div className={`${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-100 text-gray-900'} max-w-md w-full rounded-2xl shadow-2xl border p-6 space-y-4 animate-in fade-in zoom-in duration-200`} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-gray-700">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Edit className="w-4 h-4 text-blue-600" /> Edit Consumer Profile
              </h3>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-gray-400 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-400 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-400 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-400 mb-1">State</label>
                  <select
                    value={editForm.state}
                    onChange={(e) => setEditForm({ ...editForm, state: e.target.value, lga: "" })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer text-xs"
                  >
                    <option value="">Select State</option>
                    {nigeriaStates.map(s => (
                      <option key={s.state} value={s.state}>{s.state}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-400 mb-1">LGA</label>
                  <select
                    value={editForm.lga}
                    onChange={(e) => setEditForm({ ...editForm, lga: e.target.value })}
                    disabled={!editForm.state}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer disabled:opacity-50 text-xs"
                  >
                    <option value="">Select LGA</option>
                    {nigeriaStates.find(s => s.state === editForm.state)?.cities.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSaving ? 'Saving Changes...' : 'Save Profile Changes'}
              </button>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl text-xs font-bold hover:bg-gray-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expanded Profile Image Modal */}
      {isAvatarExpanded && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setIsAvatarExpanded(false)}
        >
          <div 
            className="relative max-w-sm w-full bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col items-center gap-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsAvatarExpanded(false)}
              className="absolute top-4 right-4 p-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-full transition-all cursor-pointer shadow-md"
              title="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-2xl overflow-hidden shadow-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-6xl font-black relative">
              {profile?.avatarUrl ? (
                <img src={profile.avatarUrl} alt="Expanded Avatar" className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>

            <div>
              <h3 className="text-lg font-black text-gray-900 dark:text-gray-100">
                {profile?.fullName || user?.fullName || "Consumer Profile"}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Profile Photo</p>
            </div>

            <div className="flex items-center gap-3 mt-1">
              <button
                type="button"
                onClick={() => {
                  setIsAvatarExpanded(false);
                  avatarInputRef.current?.click();
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4" /> Change Photo
              </button>
              <button
                type="button"
                onClick={() => setIsAvatarExpanded(false)}
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Rider Profile Component
export function RiderProfile() {
  const navigate = useNavigate();
  const { isDark, toggleDark, language, setLanguage, t } = useTheme();
  const [activeTab, setActiveTab] = useState('overview');
  const [activeSubView, setActiveSubView] = useState('main');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAvatarExpanded, setIsAvatarExpanded] = useState(false);

  const { user } = useUser();
  const { signOut } = useAuth();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    vehicleType: '',
    vehicleReg: '',
    operatingArea: ''
  });

  const { uploadAvatar, uploading: uploadingAvatar } = useProfileImageUpload('riders');
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await uploadAvatar(file);
    if (res.success && res.avatarUrl) {
      setProfile((prev: any) => ({ ...prev, avatarUrl: res.avatarUrl }));
      if (user?.id) {
        try {
          const profileRef = doc(db, "profiles", user.id);
          await setDoc(profileRef, { avatarUrl: res.avatarUrl, updatedAt: new Date().toISOString() }, { merge: true });
        } catch (err) {
          console.warn("Firestore avatar update warning:", err);
        }
        localStorage.setItem(`user_avatar_${user.id}`, res.avatarUrl);
      }
      localStorage.setItem('freshchain_user_avatar', res.avatarUrl);
      window.dispatchEvent(new CustomEvent('freshchain-avatar-updated', { detail: { avatarUrl: res.avatarUrl, userId: user?.id } }));
    } else if (res.error) {
      alert(res.error);
    }
  };

  useEffect(() => {
    if (!user?.id) return;
    let unsubSnapshot: (() => void) | null = null;
    const unsubAuth = auth.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser && firebaseUser.uid === user.id) {
        if (!unsubSnapshot) {
          const profileRef = doc(db, "profiles", user.id);
          unsubSnapshot = onSnapshot(profileRef, (snap) => {
            if (snap.exists()) {
              setProfile(snap.data());
            }
          }, (err) => {
            console.debug("Rider profile snapshot debug:", err);
          });
        }
      } else {
        if (unsubSnapshot) {
          unsubSnapshot();
          unsubSnapshot = null;
        }
      }
    });
    return () => {
      unsubAuth();
      if (unsubSnapshot) (unsubSnapshot as () => void)();
    };
  }, [user]);

  useEffect(() => {
    if (profile) {
      setEditForm({
        fullName: profile.fullName || user?.fullName || 'Ibrahim Suleiman',
        phone: profile.phone || user?.primaryPhoneNumber?.phoneNumber || '+234 807 123 4567',
        email: profile.email || user?.primaryEmailAddress?.emailAddress || 'ibrahim.s@example.com',
        vehicleType: profile.vehicleType || 'Motorcycle',
        vehicleReg: profile.vehicleReg || 'ABC-123-XY',
        operatingArea: profile.operatingArea || 'Ikeja, Lagos'
      });
    } else if (user) {
      setEditForm({
        fullName: user.fullName || 'Ibrahim Suleiman',
        phone: user.primaryPhoneNumber?.phoneNumber || '+234 807 123 4567',
        email: user.primaryEmailAddress?.emailAddress || 'ibrahim.s@example.com',
        vehicleType: 'Motorcycle',
        vehicleReg: 'ABC-123-XY',
        operatingArea: 'Ikeja, Lagos'
      });
    }
  }, [profile, user]);

  const handleSave = async () => {
    if (!user?.id) return;
    setIsSaving(true);
    try {
      const profileRef = doc(db, "profiles", user.id);
      await setDoc(profileRef, {
        ...profile,
        ...editForm
      }, { merge: true });

      await syncUserToFirestore(user.id, {
        fullName: editForm.fullName || profile?.fullName || user.fullName,
        email: editForm.email || profile?.email || user.primaryEmailAddress?.emailAddress,
        role: 'rider',
        phoneNumber: editForm.phone || profile?.phone || user.primaryPhoneNumber?.phoneNumber,
        status: 'active',
      });

      setIsSaving(false);
      setIsEditModalOpen(false);
    } catch (err) {
      console.error("Error saving rider profile:", err);
      setIsSaving(false);
    }
  };

  const toggleAvailability = async () => {
    if (!user?.id) return;
    const currentStatus = profile?.isOnline ?? true;
    try {
      const profileRef = doc(db, "profiles", user.id);
      await setDoc(profileRef, {
        isOnline: !currentStatus
      }, { merge: true });
    } catch (err) {
      console.error("Error toggling rider availability:", err);
    }
  };

  const initials = (editForm.fullName || profile?.fullName || user?.fullName || "Ibrahim Suleiman")
    .split(' ')
    .filter(Boolean)
    .map((n: string) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const isOnline = profile?.isOnline ?? true;

  return (
    <div className={`min-h-screen w-full max-w-full overflow-x-hidden ${isDark ? 'bg-gray-900 text-gray-100' : 'bg-gray-50 text-gray-900'} transition-colors duration-200`}>
      <ProfileHeader role="rider" isDark={isDark} activeSubView={activeSubView} />

      <div className="max-w-7xl mx-auto px-2.5 sm:px-4 py-4 sm:py-8 space-y-4 sm:space-y-8 max-w-full overflow-hidden">
        {/* DESKTOP VIEW ONLY */}
        <div className="hidden md:block space-y-8">
        {/* Profile Header Card */}
        <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-lg border p-6 md:p-8`}>
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <input
              type="file"
              ref={avatarInputRef}
              onChange={handleAvatarSelect}
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
            />
            <div className="relative group cursor-pointer" onClick={() => setIsAvatarExpanded(true)}>
              <div className="w-28 h-28 sm:w-32 sm:h-32 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-orange-500/20 overflow-hidden relative">
                {profile?.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="Rider Avatar" className="w-full h-full object-cover" />
                ) : (
                  initials
                )}
                {uploadingAvatar && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-xs font-bold text-white">
                    Uploading...
                  </div>
                )}
              </div>
              <button 
                type="button"
                onClick={(e) => { e.stopPropagation(); avatarInputRef.current?.click(); }}
                className="absolute bottom-[-6px] right-[-6px] bg-white dark:bg-gray-700 p-2 rounded-full shadow-md border border-orange-500 hover:scale-110 transition-all cursor-pointer"
                title="Upload profile photo from local storage"
              >
                <Camera className="w-4 h-4 text-orange-600 dark:text-orange-400" />
              </button>
              <div className="absolute -top-2 -right-2 bg-emerald-500 text-white p-1.5 rounded-full shadow-md" title="ID & Insurance Verified">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>

            <div className="flex-1 w-full space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{profile?.fullName || user?.fullName || "Ibrahim Suleiman"}</h2>
                    <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${isOnline ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300' : 'bg-gray-100 dark:bg-gray-700 text-gray-500'}`}>
                      {isOnline ? '🟢 Available' : '⚪ Offline'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">
                    {profile?.vehicleType || 'Motorcycle'} • Plate: <span className="font-mono text-orange-600 dark:text-orange-400 font-bold">{profile?.vehicleReg || 'ABC-123-XY'}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 mt-2">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-orange-500" />
                      <span>{profile?.operatingArea || "Ikeja, Lagos"}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-blue-500" />
                      <span>Verified Rider</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setIsEditModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-300 border border-orange-200 dark:border-orange-800 rounded-xl text-xs font-extrabold hover:bg-orange-100 transition-all active:scale-95"
                >
                  <Edit className="w-4 h-4" /> Edit Profile
                </button>
              </div>

              {/* Core Operational Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-orange-50 dark:bg-orange-950/30 rounded-xl p-3 text-center border border-orange-100 dark:border-orange-900/40">
                  <div className="text-xl font-black text-orange-600 dark:text-orange-400">4.9</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1 mt-0.5">
                    <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" /> Customer Rating
                  </div>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-xl p-3 text-center border border-emerald-100 dark:border-emerald-900/40">
                  <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">324</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Jobs Completed</div>
                </div>
                <div className="bg-blue-50 dark:bg-blue-950/30 rounded-xl p-3 text-center border border-blue-100 dark:border-blue-900/40">
                  <div className="text-xl font-black text-blue-600 dark:text-blue-400">₦284K</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Lifetime Payouts</div>
                </div>
                <div className="bg-purple-50 dark:bg-purple-950/30 rounded-xl p-3 text-center border border-purple-100 dark:border-purple-900/40">
                  <div className="text-xl font-black text-purple-600 dark:text-purple-400">98%</div>
                  <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">On-Time Index</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation & Content */}
        <div className={`${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-lg border overflow-hidden`}>
          <div className={`border-b ${isDark ? 'border-gray-700 bg-gray-800/80' : 'border-gray-100 bg-gray-50/50'} flex gap-6 px-6 overflow-x-auto`}>
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'vehicle', label: 'Vehicle & Gear' },
              { id: 'reviews', label: 'Customer Reviews' },
              { id: 'settings', label: 'Settings & Security' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 font-extrabold text-xs tracking-wider border-b-2 uppercase whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? 'border-orange-600 text-orange-600 dark:text-orange-400'
                    : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="p-6 space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Rider Contact Information</h3>
                  <div className="space-y-3">
                    <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                      <Phone className="w-5 h-5 text-orange-500" />
                      <div>
                        <div className="text-[11px] text-gray-400 font-medium">Primary Phone</div>
                        <div className="font-bold text-xs">{editForm.phone || "+234 807 123 4567"}</div>
                      </div>
                    </div>
                    <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                      <Mail className="w-5 h-5 text-orange-500" />
                      <div>
                        <div className="text-[11px] text-gray-400 font-medium">Email Address</div>
                        <div className="font-bold text-xs">{editForm.email || "ibrahim.s@example.com"}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Financial Wallet Quick Link</h3>
                  <div className="bg-gradient-to-r from-orange-600 to-orange-500 text-white rounded-xl p-5 shadow-md flex items-center justify-between">
                    <div>
                      <div className="text-xs text-orange-100 font-semibold">Financial Earnings & Payouts</div>
                      <div className="text-sm font-bold mt-0.5">Manage bank transfers & order history</div>
                    </div>
                    <button 
                      onClick={() => navigate('/rider')}
                      className="px-4 py-2 bg-white text-orange-700 hover:bg-orange-50 rounded-lg text-xs font-extrabold shadow transition-all"
                    >
                      Open Earnings →
                    </button>
                  </div>
                </div>
              </div>

              {/* Achievements & Performance Badges */}
              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400 mb-3">Earned Performance Badges</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { icon: '🏆', name: 'Top Rider', desc: 'Top 5% rating in Lagos Hub' },
                    { icon: '⚡', name: 'Speed Demon', desc: '100+ fast cold-chain deliveries' },
                    { icon: '🎯', name: 'Accuracy Pro', desc: '98% on-time guarantee record' },
                    { icon: '💯', name: 'Century Club', desc: '300+ completed food shipments' },
                  ].map((badge, idx) => (
                    <div key={idx} className={`p-4 rounded-xl text-center border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-orange-50/50 border-orange-100'}`}>
                      <div className="text-3xl mb-2">{badge.icon}</div>
                      <div className="font-bold text-xs mb-1">{badge.name}</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">{badge.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VEHICLE & GEAR TAB */}
          {activeTab === 'vehicle' && (
            <div className="p-6 space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Vehicle Specifications</h3>
                  <div className={`p-4 rounded-xl border space-y-3 ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-400">Vehicle Type:</span>
                      <span className="font-bold">{editForm.vehicleType}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-400">License Plate:</span>
                      <span className="font-mono font-bold text-orange-600 dark:text-orange-400">{editForm.vehicleReg}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-400">Inspection Status:</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Passed (Valid until Dec 2026)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Assigned Operating Hubs & Equipment</h3>
                  <div>
                    <label className="text-xs text-gray-400 font-semibold">Active Dispatch Zones</label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {['Ikeja', 'Victoria Island', 'Lekki', 'Surulere', 'Yaba'].map((area) => (
                        <span key={area} className="px-3 py-1 bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 rounded-full text-xs font-bold">
                          📍 {area}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="pt-2">
                    <label className="text-xs text-gray-400 font-semibold font-mono">Cold-Chain Food Gear</label>
                    <div className="mt-2">
                      <span className="px-3 py-1.5 bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
                        <Shield className="w-4 h-4 text-blue-600" /> Insulated Thermal Cooling Box (Fresh Produce Grade)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* REVIEWS TAB */}
          {activeTab === 'reviews' && (
            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-700">
                <div>
                  <h3 className="font-extrabold text-base">Verified Customer Reviews</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Ratings from completed farm-to-door deliveries</p>
                </div>
                <div className="flex items-center gap-2 bg-yellow-50 dark:bg-yellow-950/40 px-3.5 py-1.5 rounded-xl border border-yellow-200 dark:border-yellow-800">
                  <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                  <span className="font-black text-sm">4.9</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">(324 reviews)</span>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  { name: 'Sarah Adeyemi', rating: 5, comment: 'Very fast delivery! Vegetables arrived crisp and cold.', date: '1 day ago' },
                  { name: 'Mr. Okonkwo', rating: 5, comment: 'Handled the cassava flour shipment cleanly. Recommended rider!', date: '3 days ago' },
                  { name: 'Chef Maria', rating: 5, comment: 'Always punctual for our restaurant morning restock.', date: '1 week ago' },
                  { name: 'Chief Adeleke', rating: 4, comment: 'Polite and careful rider. Excellent communication.', date: '2 weeks ago' },
                ].map((review, idx) => (
                  <div key={idx} className={`p-4 rounded-xl border ${isDark ? 'bg-gray-900/40 border-gray-700' : 'bg-gray-50/50 border-gray-100'}`}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="font-bold text-xs">{review.name}</div>
                      <span className="text-[11px] text-gray-400">{review.date}</span>
                    </div>
                    <div className="flex items-center gap-1 mb-2">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < review.rating ? 'fill-yellow-500 text-yellow-500' : 'text-gray-300 dark:text-gray-600'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300">{review.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="p-6 space-y-6">
              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400 mb-3">Rider Dispatch Availability</h3>
                <div className={`flex items-center justify-between p-4 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                  <div>
                    <span className="font-bold text-xs block">Currently Available for Deliveries</span>
                    <span className="text-[11px] text-gray-400">Status synced with main navigation and header controls</span>
                  </div>
                  <span className={`px-3 py-1 text-xs font-semibold rounded-full flex items-center gap-1.5 ${
                    isOnline 
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20" 
                      : "bg-slate-700/50 text-slate-500 dark:text-slate-400 border border-slate-600/50"
                  }`}>
                    <span className={`w-2 h-2 rounded-full ${isOnline ? "bg-emerald-400 animate-pulse" : "bg-slate-400"}`} />
                    {isOnline ? "Online" : "Offline"}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400 mb-3">{t("Language Settings")}</h3>
                <div className={`flex items-center justify-between p-4 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                  <div className="flex items-center gap-3">
                    <Globe className="w-5 h-5 text-orange-500" />
                    <div>
                      <span className="font-bold text-xs block">{t("Platform Language")}</span>
                      <span className="text-[11px] text-gray-400">{t("Choose your preferred language")}</span>
                    </div>
                  </div>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language)}
                    className="border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-1.5 text-xs font-bold bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="English">English</option>
                    <option value="Yoruba">Yoruba</option>
                    <option value="Hausa">Hausa</option>
                    <option value="Igbo">Igbo</option>
                    <option value="Pidgin">Pidgin English</option>
                  </select>
                </div>
              </div>

              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400 mb-3">Theme Preferences</h3>
                <div className={`flex items-center justify-between p-4 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                  <div className="flex items-center gap-3">
                    {isDark ? <Moon className="w-5 h-5 text-orange-500" /> : <Sun className="w-5 h-5 text-orange-500" />}
                    <div>
                      <span className="font-bold text-xs block">{t("Theme Mode")}</span>
                      <span className="text-[11px] text-gray-400">{isDark ? t("Dark Mode enabled") : t("Light Mode enabled")}</span>
                    </div>
                  </div>
                  <ThemeTogglerButton variant="outline" size="default" showLabel />
                </div>
              </div>

              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-red-500 mb-3">Danger Zone</h3>
                <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                  <AlertDialogTrigger asChild>
                    <button 
                      type="button"
                      className="w-full flex items-center justify-between p-4 border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/20 rounded-xl text-red-600 dark:text-red-400 transition-all hover:bg-red-100/50 cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <AlertCircle className="w-5 h-5" />
                        <span className="font-bold text-xs">Delete Rider Account</span>
                      </div>
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogPopup from="top">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-red-600 dark:text-red-400 flex items-center gap-2">
                        <AlertCircle className="w-5 h-5" /> Delete Rider Account?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This action is permanent and cannot be undone. Your delivery history, earnings, and credentials will be deleted.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={async () => {
                          try {
                            if (user?.id) {
                              const profileRef = doc(db, "profiles", user.id);
                              await deleteDoc(profileRef);
                            }
                            try {
                              await user?.delete();
                            } catch (clerkErr) {
                              console.error("Clerk delete error:", clerkErr);
                            }
                            await signOut();
                            navigate('/');
                          } catch (err) {
                            console.error("Error deleting account:", err);
                          }
                        }}
                        className="bg-red-600 hover:bg-red-700 text-white font-bold"
                      >
                        Confirm Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogPopup>
                </AlertDialog>
              </div>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button 
                    type="button"
                    className="w-full flex items-center justify-center gap-2 p-4 bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 rounded-xl font-bold text-xs hover:opacity-90 transition-all cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out of Account</span>
                  </button>
                </AlertDialogTrigger>
                <AlertDialogPopup from="top">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                      <LogOut className="w-5 h-5 text-orange-500" /> Confirm Logistics Sign Out
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to log out of the FreshChain Rider & Dispatch Portal?
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={async () => {
                        await signOut();
                        navigate('/');
                      }}
                      className="bg-orange-600 hover:bg-orange-700 text-white font-bold"
                    >
                      Log Out
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogPopup>
              </AlertDialog>
            </div>
          )}
        </div>
        </div>

        {/* MOBILE VIEW ONLY (WhatsApp / iOS Settings Style Navigation) */}
        <div className="block md:hidden">
          <MobileProfileStack
            userRole="Rider"
            userName={profile?.fullName || user?.fullName || "Ibrahim Suleiman"}
            userSubtext={profile?.operatingArea || editForm.operatingArea || "Ikeja, Lagos Hub"}
            roleBadgeText="Logistics Dispatcher • On-Duty"
            roleBadgeTheme="orange"
            avatarUrl={profile?.avatarUrl || user?.imageUrl || localStorage.getItem('freshchain_user_avatar') || ''}
            avatarInitials={initials}
            sections={[
              {
                id: 'overview',
                title: 'Overview & Performance',
                subtitle: 'Deliveries completed, on-time index & trip logs',
                icon: <TruckIcon className="w-5 h-5 text-orange-600 dark:text-orange-400" />,
                content: (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Rider Information</h3>
                      <div className="space-y-3">
                        <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <Phone className="w-5 h-5 text-orange-500 flex-shrink-0" />
                          <div>
                            <div className="text-[11px] text-gray-400 font-medium">Phone Number</div>
                            <div className="font-bold text-xs">{profile?.phone || editForm.phone || "+234 803 456 7890"}</div>
                          </div>
                        </div>
                        <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <Mail className="w-5 h-5 text-orange-500 flex-shrink-0" />
                          <div>
                            <div className="text-[11px] text-gray-400 font-medium">Email Address</div>
                            <div className="font-bold text-xs">{profile?.email || editForm.email || "ibrahim.rider@freshchain.ng"}</div>
                          </div>
                        </div>
                        <div className={`flex items-center gap-3 p-3.5 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <MapPin className="w-5 h-5 text-orange-500 flex-shrink-0" />
                          <div>
                            <div className="text-[11px] text-gray-400 font-medium">Operating Hub Area</div>
                            <div className="font-bold text-xs">{profile?.operatingArea || editForm.operatingArea || "Ikeja & Maryland Zone, Lagos"}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Delivery Metrics</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-orange-50 dark:bg-orange-950/30 rounded-xl p-3 text-center border border-orange-100 dark:border-orange-900/40">
                          <div className="text-xl font-black text-orange-600 dark:text-orange-400">184</div>
                          <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Completed Trips</div>
                        </div>
                        <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-xl p-3 text-center border border-emerald-100 dark:border-emerald-900/40">
                          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">99.2%</div>
                          <div className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mt-0.5">Cold Chain Intact</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                id: 'vehicle',
                title: 'Vehicle & Gear',
                subtitle: 'Vehicle model, plate reg & cold-chain bag status',
                icon: <Shield className="w-5 h-5 text-orange-600 dark:text-orange-400" />,
                content: (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Vehicle Passport</h3>
                      <div className={`p-4 rounded-xl border space-y-3 ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Vehicle Class:</span>
                          <span className="font-bold">{profile?.vehicleType || editForm.vehicleType || "TVS King Tricycle (Cold-Box)"}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Plate Registration:</span>
                          <span className="font-mono font-bold text-orange-600 dark:text-orange-400">{profile?.vehicleReg || editForm.vehicleReg || "KJA-842-XY"}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400">Cold Box Calibrated Temp:</span>
                          <span className="font-bold text-blue-600 dark:text-blue-400">4°C - 8°C Active</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                id: 'reviews',
                title: 'Customer Reviews & Tips',
                subtitle: 'Delivery ratings, customer feedback & tip history',
                icon: <Star className="w-5 h-5 text-amber-500" />,
                content: (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">Delivery Ratings</h3>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                        <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                        <span>4.9 / 5.0 (142 Trips Rated)</span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {[
                        { name: 'Funke Akindele', rating: 5, date: 'Yesterday', comment: 'Very polite rider. Food was still ice cold!' },
                        { name: 'Emeka Nwosu', rating: 5, date: '3 days ago', comment: 'Fastest delivery in Ikeja. Handle with care.' },
                      ].map((rev, idx) => (
                        <div key={idx} className={`p-4 rounded-xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <div className="flex justify-between items-center mb-1.5">
                            <span className="font-bold text-xs">{rev.name}</span>
                            <span className="text-[10px] text-gray-400">{rev.date}</span>
                          </div>
                          <div className="flex items-center gap-1 mb-2">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={`w-3 h-3 ${i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300 dark:text-gray-600'}`} />
                            ))}
                          </div>
                          <p className="text-xs text-gray-600 dark:text-gray-300">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ),
              },
              {
                id: 'settings',
                title: 'Settings & Security',
                subtitle: 'Duty availability, notifications, security & emergency contact',
                icon: <Settings className="w-5 h-5 text-slate-500" />,
                content: (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-gray-400">App Preferences</h3>
                      <div className="space-y-3">
                        <div className={`p-4 rounded-xl border flex items-center justify-between ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <div>
                            <div className="font-bold text-xs">Appearance Theme</div>
                            <div className="text-[11px] text-gray-400">Toggle between Light & Dark Mode</div>
                          </div>
                          <ThemeTogglerButton />
                        </div>

                        <div className={`p-4 rounded-xl border flex items-center justify-between ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                          <div>
                            <div className="font-bold text-xs">Language Preference</div>
                            <div className="text-[11px] text-gray-400">Select interface language</div>
                          </div>
                          <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value as Language)}
                            className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1 text-xs font-bold"
                          >
                            <option value="en">English</option>
                            <option value="yo">Yorùbá</option>
                            <option value="ha">Hausa</option>
                            <option value="ig">Igbo</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-3">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button 
                            type="button"
                            className="w-full flex items-center justify-center gap-2 p-3.5 bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 rounded-xl font-bold text-xs hover:opacity-90 transition-all cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Log Out of Account</span>
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogPopup from="top">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="flex items-center gap-2">
                              <LogOut className="w-5 h-5 text-orange-500" /> Confirm Logistics Sign Out
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to log out of the FreshChain Rider & Dispatch Portal?
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={async () => {
                                await signOut();
                                navigate('/');
                              }}
                              className="bg-orange-600 hover:bg-orange-700 text-white font-bold"
                            >
                              Log Out
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogPopup>
                      </AlertDialog>

                      <button
                        onClick={async () => {
                          try {
                            if (user?.id) {
                              const profileRef = doc(db, "profiles", user.id);
                              await deleteDoc(profileRef);
                            }
                            try {
                              await user?.delete();
                            } catch (clerkErr) {
                              console.error("Clerk delete error:", clerkErr);
                            }
                            await signOut();
                            navigate('/');
                          } catch (err) {
                            console.error("Error deleting account:", err);
                          }
                        }}
                        className="w-full py-3 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-xl text-xs font-extrabold hover:bg-red-100 transition-all text-center"
                      >
                        Delete Account
                      </button>
                    </div>
                  </div>
                ),
              },
            ]}
            onEditProfile={() => setIsEditModalOpen(true)}
            onAvatarClick={() => avatarInputRef.current?.click()}
            isDark={isDark}
            externalActiveSubView={activeSubView}
            onSubViewChange={setActiveSubView}
          />
        </div>
      </div>

      {/* Slide-over Modal for Edit Profile */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setIsEditModalOpen(false)}>
          <div className={`${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-100 text-gray-900'} max-w-md w-full rounded-2xl shadow-2xl border p-6 space-y-4 animate-in fade-in zoom-in duration-200`} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-gray-700">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Edit className="w-4 h-4 text-orange-600" /> Edit Rider Profile
              </h3>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-gray-400 mb-1">Full Name</label>
                <input
                  type="text"
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-400 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-400 mb-1">Operating Hub</label>
                  <input
                    type="text"
                    value={editForm.operatingArea}
                    onChange={(e) => setEditForm({ ...editForm, operatingArea: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-400 mb-1">Vehicle Type</label>
                  <input
                    type="text"
                    value={editForm.vehicleType}
                    onChange={(e) => setEditForm({ ...editForm, vehicleType: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-400 mb-1">Plate Reg Number</label>
                  <input
                    type="text"
                    value={editForm.vehicleReg}
                    onChange={(e) => setEditForm({ ...editForm, vehicleReg: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-400 mb-1">Email Address</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-2"
              >
                {isSaving ? 'Saving Changes...' : 'Save Profile Changes'}
              </button>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl text-xs font-bold hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expanded Profile Image Modal */}
      {isAvatarExpanded && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setIsAvatarExpanded(false)}
        >
          <div 
            className="relative max-w-sm w-full bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col items-center gap-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIsAvatarExpanded(false)}
              className="absolute top-4 right-4 p-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-full transition-all cursor-pointer shadow-md"
              title="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-2xl overflow-hidden shadow-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white text-6xl font-black relative">
              {profile?.avatarUrl ? (
                <img src={profile.avatarUrl} alt="Expanded Avatar" className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>

            <div>
              <h3 className="text-lg font-black text-gray-900 dark:text-gray-100">
                {profile?.fullName || user?.fullName || "Logistics Partner"}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Profile Photo</p>
            </div>

            <div className="flex items-center gap-3 mt-1">
              <button
                type="button"
                onClick={() => {
                  setIsAvatarExpanded(false);
                  avatarInputRef.current?.click();
                }}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4" /> Change Photo
              </button>
              <button
                type="button"
                onClick={() => setIsAvatarExpanded(false)}
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

