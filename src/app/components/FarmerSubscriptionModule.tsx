import React, { useState, useEffect } from 'react';
import { 
  Zap, Check, ShieldCheck, Sparkles, TrendingUp, BarChart3, 
  Building2, CreditCard, ArrowRight, CheckCircle2, Lock, 
  HelpCircle, RefreshCw, Layers, Award, FileText, Send, Clock,
  Calendar, DollarSign, Download, ChevronRight, AlertCircle, X
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { doc, setDoc, collection, addDoc, serverTimestamp, getDoc } from 'firebase/firestore';

export type SubscriptionTier = 'free' | 'pro' | 'enterprise';

export interface FarmerSubscriptionData {
  tier: SubscriptionTier;
  isPremium: boolean;
  expiresAt?: string;
  gateway?: 'monnify' | 'flutterwave';
  paymentRef?: string;
  amountPaid?: number;
  subscribedAt?: string;
}

interface Props {
  farmerId?: string;
  farmerName?: string;
  currentTier?: SubscriptionTier;
  onTierChange?: (tier: SubscriptionTier) => void;
  isDark?: boolean;
}

// Monnify & Flutterwave Payment Modal
interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  tier: 'pro' | 'enterprise';
  billingCycle: 'monthly' | 'yearly';
  amount: number;
  farmerId: string;
  farmerName: string;
  onSuccess: (ref: string, gateway: 'monnify' | 'flutterwave') => void;
  isDark?: boolean;
}

const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  tier,
  billingCycle,
  amount,
  farmerId,
  farmerName,
  onSuccess,
  isDark = false,
}) => {
  const [gateway, setGateway] = useState<'monnify' | 'flutterwave'>('monnify');
  const [method, setMethod] = useState<'transfer' | 'card' | 'ussd'>('transfer');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'select' | 'processing' | 'success'>('select');
  const [txRef, setTxRef] = useState('');

  // Simulated Monnify virtual account
  const virtualAccount = {
    bank: 'Wema Bank (Monnify)',
    accountNumber: '5290' + Math.floor(100000 + Math.random() * 900000),
    accountName: `FreshChain / ${farmerName || 'Farmer Pro'}`,
  };

  useEffect(() => {
    if (isOpen) {
      const ref = `FC-SUB-${gateway.toUpperCase()}-${Date.now().toString().slice(-6)}`;
      setTxRef(ref);
      setStep('select');
    }
  }, [isOpen, gateway]);

  if (!isOpen) return null;

  const handlePayNow = async () => {
    setLoading(true);
    setStep('processing');

    // Simulate payment processing delay (2 seconds)
    setTimeout(async () => {
      try {
        // Record transaction in Firestore
        const subData: FarmerSubscriptionData = {
          tier,
          isPremium: true,
          expiresAt: new Date(Date.now() + (billingCycle === 'yearly' ? 365 : 30) * 24 * 60 * 60 * 1000).toISOString(),
          gateway,
          paymentRef: txRef,
          amountPaid: amount,
          subscribedAt: new Date().toISOString(),
        };

        if (farmerId) {
          const profileRef = doc(db, 'profiles', farmerId);
          await setDoc(profileRef, {
            subscriptionTier: tier,
            isPremium: true,
            subscriptionExpiresAt: subData.expiresAt,
            updatedAt: serverTimestamp(),
          }, { merge: true });

          await addDoc(collection(db, 'farmer_subscriptions'), {
            farmerId,
            farmerName,
            ...subData,
            createdAt: serverTimestamp(),
          });
        }

        setStep('success');
        setLoading(false);
        setTimeout(() => {
          onSuccess(txRef, gateway);
        }, 1500);
      } catch (err) {
        console.error('Subscription record error:', err);
        setStep('success');
        setLoading(false);
        onSuccess(txRef, gateway);
      }
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className={`max-w-md w-full rounded-3xl p-6 shadow-2xl relative space-y-5 border ${
        isDark ? 'bg-slate-900 text-slate-100 border-slate-800' : 'bg-white text-slate-900 border-slate-200'
      }`}>
        {/* Header */}
        <div className="flex items-center justify-between border-b pb-4 border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-emerald-100 dark:bg-emerald-950/80 rounded-2xl text-emerald-600 dark:text-emerald-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base tracking-tight">
                Upgrade to {tier === 'pro' ? 'Pro Farmer' : 'Enterprise Agribusiness'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {billingCycle === 'yearly' ? 'Billed annually' : 'Billed monthly'} · Instant Unlock
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'select' && (
          <div className="space-y-4">
            {/* Amount Summary */}
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Total Subscription Fee</span>
                <div className="text-2xl font-black text-emerald-900 dark:text-emerald-100">
                  ₦{amount.toLocaleString()} <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">/{billingCycle === 'yearly' ? 'yr' : 'mo'}</span>
                </div>
              </div>
              <ShieldCheck className="w-8 h-8 text-emerald-600 dark:text-emerald-400 opacity-80" />
            </div>

            {/* Gateway Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Select Payment Processor
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGateway('monnify')}
                  className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    gateway === 'monnify'
                      ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/60 ring-2 ring-emerald-500/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-blue-700 dark:text-blue-400">Monnify</span>
                    {gateway === 'monnify' && <Check className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                    Direct Bank Transfer, USSD & Cards
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setGateway('flutterwave')}
                  className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    gateway === 'flutterwave'
                      ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/60 ring-2 ring-emerald-500/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-amber-600 dark:text-amber-400">Flutterwave</span>
                    {gateway === 'flutterwave' && <Check className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                    Cards, Mobile Money & Bank Debit
                  </span>
                </button>
              </div>
            </div>

            {/* Payment Method Details */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMethod('transfer')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${
                    method === 'transfer'
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 border-slate-900'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Bank Transfer
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('card')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${
                    method === 'card'
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 border-slate-900'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Card / USSD
                </button>
              </div>

              {method === 'transfer' ? (
                <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <span>Virtual Bank:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{virtualAccount.bank}</span>
                  </div>
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <span>Account Number:</span>
                    <span className="font-mono font-black text-sm text-emerald-600 dark:text-emerald-400">{virtualAccount.accountNumber}</span>
                  </div>
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <span>Account Name:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{virtualAccount.accountName}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 text-center pt-1">
                    Transfer exactly ₦{amount.toLocaleString()} to activate your subscription instantly.
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                  <input
                    type="text"
                    placeholder="Card Number (4111 •••• •••• 1111)"
                    defaultValue="4111 2222 3333 4444"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="MM/YY"
                      defaultValue="12/28"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <input
                      type="password"
                      placeholder="CVV"
                      defaultValue="321"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* CTA */}
            <button
              type="button"
              onClick={handlePayNow}
              disabled={loading}
              className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm rounded-xl transition-all shadow-lg active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>Confirm & Pay ₦{amount.toLocaleString()} via {gateway === 'monnify' ? 'Monnify' : 'Flutterwave'}</span>
            </button>
          </div>
        )}

        {step === 'processing' && (
          <div className="py-12 flex flex-col items-center justify-center space-y-4 text-center">
            <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
            <div>
              <h4 className="font-extrabold text-base">Verifying Payment with {gateway === 'monnify' ? 'Monnify' : 'Flutterwave'}...</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Ref: {txRef} · Authorizing escrow subscription tier...
              </p>
            </div>
          </div>
        )}

        {step === 'success' && (
          <div className="py-8 flex flex-col items-center justify-center space-y-4 text-center animate-in zoom-in-95">
            <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h4 className="font-black text-xl text-emerald-600 dark:text-emerald-400">Subscription Activated!</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-xs mx-auto">
                Welcome to FreshChain {tier === 'pro' ? 'Pro Farmer' : 'Enterprise Agribusiness'}. Advanced analytics & B2B bids unlocked!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const FarmerSubscriptionModule: React.FC<Props> = ({
  farmerId,
  farmerName = 'Farm Owner',
  currentTier = 'free',
  onTierChange,
  isDark = false,
}) => {
  const [tier, setTier] = useState<SubscriptionTier>(currentTier);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedUpgrade, setSelectedUpgrade] = useState<'pro' | 'enterprise'>('pro');
  const [activeTab, setActiveTab] = useState<'plans' | 'forecast' | 'tenders'>('plans');

  useEffect(() => {
    setTier(currentTier);
  }, [currentTier]);

  const handleOpenUpgrade = (targetTier: 'pro' | 'enterprise') => {
    setSelectedUpgrade(targetTier);
    setModalOpen(true);
  };

  const handleSubscriptionSuccess = (ref: string, gateway: 'monnify' | 'flutterwave') => {
    setTier(selectedUpgrade);
    setModalOpen(false);
    if (onTierChange) onTierChange(selectedUpgrade);
  };

  const isPro = tier === 'pro' || tier === 'enterprise';
  const isEnterprise = tier === 'enterprise';

  const prices = {
    pro: billingCycle === 'yearly' ? 50000 : 5000,
    enterprise: billingCycle === 'yearly' ? 250000 : 25000,
  };

  return (
    <div className={`w-full rounded-3xl border p-4 sm:p-6 space-y-6 ${
      isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
    }`}>
      {/* Banner / Current Status Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white shadow-lg relative overflow-hidden">
        <div className="space-y-1.5 z-10">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-black uppercase tracking-wider">
              Farmer Growth Tier
            </span>
            {isPro && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> {tier.toUpperCase()} ACTIVE
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">
            FreshChain Agribusiness Pro & B2B Portal
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/90 max-w-2xl">
            Upgrade your farm with Monnify & Flutterwave automated escrow. Unlock AI Price Forecasting, Demand Heatmaps, and direct B2B supply contracts with hotels & schools.
          </p>
        </div>

        <div className="flex items-center gap-2 z-10">
          <button
            onClick={() => setActiveTab('plans')}
            className={`px-3.5 py-2 rounded-xl font-extrabold text-xs transition-all ${
              activeTab === 'plans'
                ? 'bg-white text-emerald-950 shadow-md'
                : 'bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900'
            }`}
          >
            Plans & Pricing
          </button>
          <button
            onClick={() => setActiveTab('forecast')}
            className={`px-3.5 py-2 rounded-xl font-extrabold text-xs transition-all ${
              activeTab === 'forecast'
                ? 'bg-white text-emerald-950 shadow-md'
                : 'bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900'
            }`}
          >
            Price Forecasts
          </button>
          <button
            onClick={() => setActiveTab('tenders')}
            className={`px-3.5 py-2 rounded-xl font-extrabold text-xs transition-all ${
              activeTab === 'tenders'
                ? 'bg-white text-emerald-950 shadow-md'
                : 'bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900'
            }`}
          >
            B2B Tenders
          </button>
        </div>
      </div>

      {/* Main Content Tabs */}
      {activeTab === 'plans' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Monthly / Yearly Toggle */}
          <div className="flex items-center justify-center gap-3 pt-2">
            <span className={`text-xs font-bold ${billingCycle === 'monthly' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
              Monthly Billing
            </span>
            <button
              type="button"
              onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
              className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out bg-emerald-600 focus:outline-none"
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  billingCycle === 'yearly' ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <div className="flex items-center gap-1.5">
              <span className={`text-xs font-bold ${billingCycle === 'yearly' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                Yearly Billing
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                SAVE 17%
              </span>
            </div>
          </div>

          {/* Pricing Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* 1. Starter Free Tier */}
            <div className={`rounded-2xl p-5 border flex flex-col justify-between space-y-4 ${
              tier === 'free' 
                ? 'border-slate-400 dark:border-slate-600 bg-slate-50/50 dark:bg-slate-950/40' 
                : 'border-slate-200 dark:border-slate-800'
            }`}>
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-extrabold text-base">Smallholder Starter</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Basic market access for new farmers</p>
                  </div>
                  {tier === 'free' && (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
                      CURRENT
                    </span>
                  )}
                </div>
                <div className="text-2xl font-black">
                  ₦0 <span className="text-xs font-medium text-slate-500">/ forever</span>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" /> Max 5 Active Produce Listings
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" /> Standard 48-hr Escrow Settlement
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" /> Basic Sales Summary
                  </li>
                  <li className="flex items-center gap-2 text-slate-400">
                    <X className="w-4 h-4 text-slate-300 dark:text-slate-700" /> No Price Forecasting
                  </li>
                  <li className="flex items-center gap-2 text-slate-400">
                    <X className="w-4 h-4 text-slate-300 dark:text-slate-700" /> No B2B Institutional Tenders
                  </li>
                </ul>
              </div>
              <button
                disabled={tier === 'free'}
                className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-500 opacity-60"
              >
                Included by Default
              </button>
            </div>

            {/* 2. Pro Farmer Tier */}
            <div className={`rounded-2xl p-5 border relative flex flex-col justify-between space-y-4 shadow-md ${
              tier === 'pro'
                ? 'border-emerald-600 ring-2 ring-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-950/20'
                : 'border-emerald-500 dark:border-emerald-700 bg-white dark:bg-slate-900'
            }`}>
              <div className="absolute -top-3 right-4 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white shadow-sm">
                MOST POPULAR
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-extrabold text-base text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      Pro Commercial Farmer <Zap className="w-4 h-4" />
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">For scaling farms seeking maximum profit</p>
                  </div>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-white">
                  ₦{prices.pro.toLocaleString()} <span className="text-xs font-semibold text-slate-500">/{billingCycle === 'yearly' ? 'year' : 'month'}</span>
                </div>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" /> <strong>Unlimited</strong> Harvest Listings
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" /> <strong>Verified Farmer Badge</strong> (+35% Buyers)
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" /> <strong>24-hr Express</strong> Escrow Payout
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" /> <strong>AI Price Trend Forecast Engine</strong>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600" /> <strong>B2B Institutional Tender Bidding</strong>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => handleOpenUpgrade('pro')}
                className={`w-full py-3 rounded-xl font-black text-xs transition-all shadow-md cursor-pointer ${
                  tier === 'pro'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {tier === 'pro' ? 'Active Tier (Manage)' : 'Upgrade via Monnify / Flutterwave'}
              </button>
            </div>

            {/* 3. Enterprise Agribusiness */}
            <div className={`rounded-2xl p-5 border flex flex-col justify-between space-y-4 ${
              tier === 'enterprise'
                ? 'border-amber-500 ring-2 ring-amber-500/30 bg-amber-50/20 dark:bg-amber-950/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}>
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-extrabold text-base text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                      Enterprise Agribusiness <Building2 className="w-4 h-4" />
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Cooperatives, estates & exporters</p>
                  </div>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-white">
                  ₦{prices.enterprise.toLocaleString()} <span className="text-xs font-semibold text-slate-500">/{billingCycle === 'yearly' ? 'year' : 'month'}</span>
                </div>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-500" /> Multi-Farm & Manager Accounts
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-500" /> Priority Institutional Contract Matching
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-500" /> Cold-Chain Telemetry Integration
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-500" /> Automated Monnify Multi-Split Payouts
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-amber-500" /> Dedicated Key Account Manager
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => handleOpenUpgrade('enterprise')}
                className={`w-full py-3 rounded-xl font-black text-xs transition-all cursor-pointer ${
                  tier === 'enterprise'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    : 'bg-amber-600 hover:bg-amber-700 text-white'
                }`}
              >
                {tier === 'enterprise' ? 'Active Enterprise Tier' : 'Upgrade to Enterprise'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Price Forecast Tab */}
      {activeTab === 'forecast' && (
        <div className="space-y-5 animate-in fade-in duration-200">
          <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2 text-slate-900 dark:text-white">
                <TrendingUp className="w-5 h-5 text-emerald-600" /> 30-Day Crop Price Movement Projections
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                AI market intelligence trained on historical weather, transport fuel, and wholesale market data in Lagos, Kano, & Port Harcourt.
              </p>
            </div>
            {!isPro && (
              <button
                onClick={() => handleOpenUpgrade('pro')}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-sm shrink-0 cursor-pointer"
              >
                Unlock Pro Projections
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-black">Plum Tomatoes (50kg)</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> +18.5% Predicted
                </span>
              </div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                ₦42,000 <span className="text-xs text-slate-400 font-normal">from ₦35,500</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Rainfall in Mile 12 supply corridor expected to tighten supply next week. Optimal harvest window: <strong>Aug 12 - Aug 18</strong>.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-black">Organic Spinach (10kg)</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 flex items-center gap-1">
                  Stable 0.0%
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                ₦8,500 <span className="text-xs text-slate-400 font-normal">steady demand</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Steady demand from Lagos salad bars and hotels. Recommended pricing strategy: maintain premium grade quality tags.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-black">New Yam (100 Tubers)</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> +24% Peak Demand
                </span>
              </div>
              <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
                ₦180,000 <span className="text-xs text-slate-400 font-normal">from ₦145,000</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Early new yam harvest festival driving high institutional buying in Victoria Island and Ikeja hotels.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* B2B Tenders Tab */}
      {activeTab === 'tenders' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-600" /> Active B2B Institutional Procurement Tenders
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Open bulk supply requests from verified hotels, hospitals, and school catering boards.
              </p>
            </div>
            {!isPro && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                Pro License Required to Bid
              </span>
            )}
          </div>

          <div className="space-y-3">
            {/* Tender Item 1 */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                    Radisson Blu Hotel, Lagos
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Escrow Guaranteed
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Requires <strong>400kg/week Grade A Plum Tomatoes</strong> & <strong>150kg Hydroponic Bell Peppers</strong>.
                </p>
                <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
                  <span>Target Rate: ₦400/kg</span>
                  <span>Contract Term: 3 Months</span>
                  <span>Delivery: Mon & Thu</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isPro) handleOpenUpgrade('pro');
                  else alert('Bid application submitted to Radisson Blu Procurement office!');
                }}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
              >
                {isPro ? 'Submit Supply Bid' : 'Unlock Pro to Bid'}
              </button>
            </div>

            {/* Tender Item 2 */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                    Lagos State University Hospital Catering
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    Quarterly Bulk Contract
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Requires <strong>1,200 Tubers Organic Yam</strong> & <strong>500 Bags Clean Rice</strong>.
                </p>
                <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
                  <span>Value: ₦2,400,000 / month</span>
                  <span>Monnify Auto Split</span>
                  <span>Closes in 4 days</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isPro) handleOpenUpgrade('pro');
                  else alert('Bid application submitted to LASUTH Board!');
                }}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
              >
                {isPro ? 'Submit Supply Bid' : 'Unlock Pro to Bid'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Gateway Modal */}
      <PaymentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        tier={selectedUpgrade}
        billingCycle={billingCycle}
        amount={prices[selectedUpgrade]}
        farmerId={farmerId || 'farmer_demo'}
        farmerName={farmerName}
        onSuccess={handleSubscriptionSuccess}
        isDark={isDark}
      />
    </div>
  );
};
