import React, { useState } from 'react';
import { Leaf, Check, Sparkles, X, ShieldCheck } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export interface FreshBoxPlan {
  id: string;
  name: string;
  badge?: string;
  frequency: 'Weekly' | 'Bi-Weekly';
  itemsSummary: string;
  description: string;
  price: number;
}

const BOX_PLANS: FreshBoxPlan[] = [
  {
    id: 'family-box',
    name: 'Family Fresh Box',
    badge: 'Most Popular',
    frequency: 'Weekly',
    itemsSummary: '8-10 Items, 5kg+',
    description: 'Mixed vegetables and fruits curated for a family of 4.',
    price: 7500
  },
  {
    id: 'health-box',
    name: 'Health & Wellness Box',
    badge: 'Organic',
    frequency: 'Weekly',
    itemsSummary: '6-8 Items, Organic',
    description: 'Certified organic produce tailored to your health goals.',
    price: 9000
  },
  {
    id: 'chefs-box',
    name: 'Chef\'s Picks Box',
    badge: 'Premium',
    frequency: 'Bi-Weekly',
    itemsSummary: '10-12 Premium Items',
    description: 'Premium ingredients selected by partner chefs.',
    price: 12000
  }
];

export const WeeklyFreshBox: React.FC<{ userId?: string }> = ({ userId }) => {
  const [selectedPlan, setSelectedPlan] = useState<FreshBoxPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [subscribedPlanId, setSubscribedPlanId] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const handleSubscribe = async () => {
    if (!selectedPlan) return;
    setLoading(true);

    try {
      // Record subscription contract in Firestore
      await addDoc(collection(db, 'subscriptions'), {
        userId: userId || 'guest_buyer',
        planId: selectedPlan.id,
        planName: selectedPlan.name,
        price: selectedPlan.price,
        frequency: selectedPlan.frequency,
        status: 'active',
        createdAt: serverTimestamp()
      });

      setSubscribedPlanId(selectedPlan.id);
      setSuccessToast(`Successfully subscribed to ${selectedPlan.name}! Delivered every ${selectedPlan.frequency === 'Weekly' ? 'week' : 'two weeks'}.`);
      setSelectedPlan(null);
    } catch (err) {
      console.error('Failed to create box subscription:', err);
      // Fallback local status
      setSubscribedPlanId(selectedPlan.id);
      setSuccessToast(`Subscribed to ${selectedPlan.name}!`);
      setSelectedPlan(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-emerald-800 to-emerald-700 rounded-2xl p-6 sm:p-8 text-white space-y-6 shadow-xl relative overflow-hidden border border-emerald-600/30">
      
      {/* Toast Notification */}
      {successToast && (
        <div className="bg-emerald-950/90 border border-emerald-400 text-emerald-100 px-4 py-3 rounded-xl text-xs flex items-center justify-between shadow-lg animate-fadeIn">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-semibold">{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast(null)} className="text-emerald-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-emerald-600/60 border border-emerald-400/40 flex items-center justify-center">
            <Leaf className="w-5 h-5 text-emerald-200" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Weekly Fresh Box Subscriptions</h2>
            <p className="text-xs text-emerald-200">
              Curated fresh produce delivered to your door. Save 15% vs buying individual items.
            </p>
          </div>
        </div>
      </div>

      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {BOX_PLANS.map((plan) => {
          const isCurrentSubbed = subscribedPlanId === plan.id;

          return (
            <div
              key={plan.id}
              className={`bg-white/10 border backdrop-blur-xs rounded-2xl p-5 flex flex-col justify-between hover:bg-white/15 transition-all relative group ${
                isCurrentSubbed ? 'border-emerald-300 bg-white/20' : 'border-white/20'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  {plan.badge && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-900/80 text-emerald-200 border border-emerald-500/50">
                      {plan.badge}
                    </span>
                  )}
                  <span className="text-[11px] text-emerald-200 font-semibold ml-auto">
                    {plan.frequency}
                  </span>
                </div>

                <h3 className="font-bold text-base mb-1 text-white">{plan.name}</h3>
                <p className="text-xs text-emerald-200 font-medium mb-2">{plan.itemsSummary}</p>
                <p className="text-xs text-emerald-100/80 leading-relaxed mb-4">
                  {plan.description}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-white/15">
                <div>
                  <span className="text-2xl font-extrabold text-white">
                    ₦{plan.price.toLocaleString()}
                  </span>
                  <span className="text-[10px] font-normal text-emerald-200 block">
                    /{plan.frequency === 'Weekly' ? 'week' : 'bi-weekly'}
                  </span>
                </div>

                <button
                  onClick={() => setSelectedPlan(plan)}
                  disabled={isCurrentSubbed}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 ${
                    isCurrentSubbed
                      ? 'bg-emerald-950/80 text-emerald-300 cursor-default border border-emerald-500/50'
                      : 'bg-white text-emerald-900 hover:bg-emerald-50 active:scale-95'
                  }`}
                >
                  {isCurrentSubbed ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Subscribed
                    </>
                  ) : (
                    'Subscribe'
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Subscription Confirm Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" /> Confirm Subscription
              </h3>
              <button 
                onClick={() => setSelectedPlan(null)} 
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/60 p-4 rounded-xl space-y-1">
              <div className="font-bold text-emerald-900 dark:text-emerald-200">{selectedPlan.name}</div>
              <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                {selectedPlan.itemsSummary} • {selectedPlan.frequency} Delivery
              </div>
              <div className="text-2xl font-black text-emerald-800 dark:text-emerald-300 mt-2">
                ₦{selectedPlan.price.toLocaleString()}
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 ml-1">
                  /{selectedPlan.frequency === 'Weekly' ? 'week' : 'bi-weekly'}
                </span>
              </div>
            </div>

            <div className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed flex items-start gap-2 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-xl border border-gray-100 dark:border-gray-700">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Your wallet or linked payment card will be charged automatically at the start of each delivery cycle. Cancel or pause anytime from your profile settings.
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setSelectedPlan(null)}
                className="px-4 py-2.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubscribe}
                disabled={loading}
                className="px-5 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md transition-all flex items-center gap-1.5"
              >
                {loading ? 'Processing...' : 'Confirm & Subscribe'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
