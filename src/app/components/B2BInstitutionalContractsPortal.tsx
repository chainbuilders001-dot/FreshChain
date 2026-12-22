import React, { useState, useEffect } from 'react';
import { 
  Building2, Leaf, ShieldCheck, Calendar, Check, Clock, DollarSign, 
  FileText, Download, Plus, AlertCircle, RefreshCw, Send, ChevronRight,
  Package, Truck, ArrowRight, Lock, CheckCircle2, Sparkles, Filter, X
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { collection, addDoc, getDocs, query, where, serverTimestamp } from 'firebase/firestore';

export interface B2BContract {
  id?: string;
  clientName: string;
  clientType: 'hotel' | 'school' | 'hospital' | 'restaurant' | 'luxury_household';
  contactPerson: string;
  email: string;
  phone: string;
  items: Array<{
    name: string;
    qtyKg: number;
    unitPrice: number;
  }>;
  totalMonthlyVal: number;
  frequency: 'Daily' | 'Twice Weekly' | 'Weekly' | 'Bi-Weekly';
  priceLockMonths: 3 | 6 | 12;
  escrowStatus: 'active' | 'pending_approval' | 'paused' | 'completed';
  gateway: 'monnify' | 'flutterwave';
  nextDeliveryDate: string;
  contractHash: string;
  createdAt?: any;
}

const LUXURY_BOXES = [
  {
    id: 'family-luxury',
    name: 'Family Organic Harvest Box',
    price: 9500,
    frequency: 'Weekly',
    items: 'Organic Plum Tomatoes, Spinach, Sweet Bananas, Fresh Yam, Plantain, Carrots (10kg+ total)',
    badge: 'Popular Household Choice',
    provenance: 'Certified Ogun & Oyo Co-op Farms',
  },
  {
    id: 'health-wellness',
    name: 'Executive Hydroponic Wellness Box',
    price: 14000,
    frequency: 'Weekly',
    items: 'Hydroponic Bell Peppers, Kale, Broccoli, Cherry Tomatoes, Avocado, Mint (8kg+ total)',
    badge: '100% Pesticide Free',
    provenance: 'Lagos Hydroponic Urban Estate',
  },
  {
    id: 'chefs-artisanal',
    name: 'Chef’s Artisanal Gourmet Reserve',
    price: 22000,
    frequency: 'Bi-Weekly',
    items: 'Exotic Herbs, Heirloom Tomatoes, Baby Carrots, Organic Strawberries, Fresh Basil, Truffle Oil (12kg+)',
    badge: 'Hotel & Luxury Standard',
    provenance: 'Jos Plateau Special Greenhouses',
  },
];

interface Props {
  userId?: string;
  userName?: string;
  isDark?: boolean;
}

export const B2BInstitutionalContractsPortal: React.FC<Props> = ({
  userId = 'demo_institution',
  userName = 'Eko Hotel Procurement',
  isDark = false,
}) => {
  const [portalMode, setPortalMode] = useState<'b2b' | 'luxury_box'>('b2b');
  const [contracts, setContracts] = useState<B2BContract[]>([]);
  const [loadingContracts, setLoadingContracts] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Form State for new B2B Contract
  const [clientName, setClientName] = useState('Eko Hotel & Suites');
  const [clientType, setClientType] = useState<'hotel' | 'school' | 'hospital' | 'restaurant' | 'luxury_household'>('hotel');
  const [contactPerson, setContactPerson] = useState('Chief Executive Chef');
  const [email, setEmail] = useState('procurement@ekohotels.com');
  const [phone, setPhone] = useState('+234 803 123 4567');
  const [frequency, setFrequency] = useState<'Daily' | 'Twice Weekly' | 'Weekly' | 'Bi-Weekly'>('Twice Weekly');
  const [priceLockMonths, setPriceLockMonths] = useState<3 | 6 | 12>(6);
  const [gateway, setGateway] = useState<'monnify' | 'flutterwave'>('monnify');

  // Contract Items
  const [items, setItems] = useState([
    { name: 'Grade A Plum Tomatoes', qtyKg: 300, unitPrice: 420 },
    { name: 'Hydroponic Sweet Peppers', qtyKg: 100, unitPrice: 650 },
    { name: 'Clean Organic Rice', qtyKg: 200, unitPrice: 900 },
  ]);

  const totalMonthlyVal = items.reduce((acc, item) => acc + item.qtyKg * item.unitPrice * (frequency === 'Daily' ? 12 : frequency === 'Twice Weekly' ? 8 : 4), 0);

  // Fetch Existing Contracts from Firestore
  useEffect(() => {
    async function loadContracts() {
      setLoadingContracts(true);
      try {
        const q = query(collection(db, 'b2b_contracts'));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const fetched: B2BContract[] = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as B2BContract));
          setContracts(fetched);
        } else {
          setContracts([]);
        }
      } catch (err) {
        console.error('Failed to load B2B contracts:', err);
      } finally {
        setLoadingContracts(false);
      }
    }

    loadContracts();
  }, []);

  const handleAddItem = () => {
    setItems([...items, { name: 'Fresh Yam / Tubers', qtyKg: 100, unitPrice: 1200 }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    const hash = `FC-B2B-${gateway.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const newContract: B2BContract = {
      clientName,
      clientType,
      contactPerson,
      email,
      phone,
      items,
      totalMonthlyVal,
      frequency,
      priceLockMonths,
      escrowStatus: 'active',
      gateway,
      nextDeliveryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      contractHash: hash,
      createdAt: new Date().toISOString(),
    };

    try {
      const docRef = await addDoc(collection(db, 'b2b_contracts'), {
        ...newContract,
        createdAt: serverTimestamp(),
      });
      newContract.id = docRef.id;
    } catch (err) {
      console.error('Firestore contract save fallback:', err);
    }

    setContracts([newContract, ...contracts]);
    setCreateModalOpen(false);
    setSuccessToast(`B2B Contract ${hash} created successfully! Escrow billing initiated via ${gateway.toUpperCase()}.`);
  };

  return (
    <div className={`w-full rounded-3xl border p-4 sm:p-6 space-y-6 ${
      isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
    }`}>
      {/* Toast */}
      {successToast && (
        <div className="p-4 rounded-2xl bg-emerald-900 text-emerald-100 border border-emerald-700 flex items-center justify-between text-xs shadow-xl animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="font-bold">{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast(null)} className="text-emerald-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white space-y-3 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-400/20 text-blue-300 border border-blue-400/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                <Building2 className="w-3 h-3" /> Institutional B2B & Luxury Portal
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Monnify / Flutterwave Escrow
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Institutional Produce Contracts & Luxury Farm Subscriptions
            </h2>
            <p className="text-xs sm:text-sm text-blue-100/90 max-w-2xl">
              Lock in guaranteed supply and fixed prices for hotels, schools, hospitals & luxury estates with automated escrow auto-debiting.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative z-10">
            <button
              onClick={() => setPortalMode('b2b')}
              className={`px-3.5 py-2 rounded-xl font-black text-xs transition-all ${
                portalMode === 'b2b'
                  ? 'bg-white text-blue-950 shadow-md'
                  : 'bg-blue-950/60 text-blue-200 hover:bg-blue-900'
              }`}
            >
              Institutional B2B Contracts
            </button>
            <button
              onClick={() => setPortalMode('luxury_box')}
              className={`px-3.5 py-2 rounded-xl font-black text-xs transition-all ${
                portalMode === 'luxury_box'
                  ? 'bg-white text-blue-950 shadow-md'
                  : 'bg-blue-950/60 text-blue-200 hover:bg-blue-900'
              }`}
            >
              Luxury Boxes
            </button>
          </div>
        </div>
      </div>

      {/* PORTAL MODE A: INSTITUTIONAL B2B CONTRACTS */}
      {portalMode === 'b2b' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" /> Active B2B Supply Contracts & Escrow Vaults
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Manage corporate procurement schedules, price-lock terms, and automated escrow payouts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl transition-all shadow-md flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Initiate B2B Contract</span>
            </button>
          </div>

          {/* Active Contracts List */}
          <div className="space-y-4">
            {contracts.map(contract => (
              <div 
                key={contract.id || contract.contractHash}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3 border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center font-black">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-base text-slate-900 dark:text-white">
                        {contract.clientName}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {contract.contactPerson} · {contract.phone} · {contract.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-black uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> ESCROW ACTIVE
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-400">
                      {contract.contractHash}
                    </span>
                  </div>
                </div>

                {/* Items Summary Table */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Recurring Deliveries</span>
                    <div className="font-extrabold text-slate-800 dark:text-slate-200">
                      {contract.frequency} · Next: {contract.nextDeliveryDate}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Price Lock Guarantee</span>
                    <div className="font-extrabold text-emerald-600 dark:text-emerald-400">
                      {contract.priceLockMonths} Months Fixed Price Shield
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Monthly Contract Value</span>
                    <div className="font-black text-sm text-slate-900 dark:text-white">
                      ₦{contract.totalMonthlyVal.toLocaleString()} <span className="text-[10px] font-normal text-slate-400">({contract.gateway.toUpperCase()})</span>
                    </div>
                  </div>
                </div>

                {/* Items detail list */}
                <div className="pt-1">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Contract Produce Items:</span>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {contract.items.map((it, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold">
                        {it.name}: <strong>{it.qtyKg}kg</strong> @ ₦{it.unitPrice}/kg
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action footer */}
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button 
                    onClick={() => alert(`Official B2B Invoice & Escrow Contract Certificate for ${contract.contractHash} exported.`)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Digital Invoice
                  </button>
                  <button 
                    onClick={() => alert(`Emergency volume top-up request sent to FreshChain Logistics rider team.`)}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Truck className="w-3.5 h-3.5" /> Request Emergency Top-Up
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PORTAL MODE B: LUXURY HOUSEHOLD FRESH BOXES */}
      {portalMode === 'luxury_box' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="text-center space-y-1 max-w-xl mx-auto py-2">
            <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              Luxury Household Farm-to-Table Subscriptions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Freshly harvested organic fruit & vegetable baskets delivered directly from verified co-op farms on auto-pilot.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {LUXURY_BOXES.map(box => (
              <div 
                key={box.id}
                className="p-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-md flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {box.badge}
                    </span>
                    <span className="text-xs font-bold text-slate-400">{box.frequency}</span>
                  </div>

                  <div>
                    <h4 className="font-extrabold text-base text-slate-900 dark:text-white">{box.name}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{box.items}</p>
                  </div>

                  <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                    ₦{box.price.toLocaleString()} <span className="text-xs text-slate-400 font-medium">/ delivery</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                    <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                      <Leaf className="w-3.5 h-3.5 text-emerald-600" /> Origin Provenance:
                    </div>
                    <p>{box.provenance}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSuccessToast(`Subscribed to ${box.name}! Delivered every ${box.frequency.toLowerCase()} with Escrow Guarantee.`);
                  }}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" /> Subscribe via Monnify Escrow
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: Initiate B2B Contract Form */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className={`max-w-2xl w-full rounded-3xl p-6 shadow-2xl relative space-y-5 max-h-[90vh] overflow-y-auto border ${
            isDark ? 'bg-slate-900 text-slate-100 border-slate-800' : 'bg-white text-slate-900 border-slate-200'
          }`}>
            <div className="flex items-center justify-between border-b pb-4 border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-2xl">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-lg tracking-tight">Initiate B2B Institutional Contract</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Lock in recurring produce deliveries with Monnify/Flutterwave Escrow</p>
                </div>
              </div>
              <button 
                onClick={() => setCreateModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateContract} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400">Institution / Entity Name</label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={e => setClientName(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400">Entity Category</label>
                  <select
                    value={clientType}
                    onChange={e => setClientType(e.target.value as any)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="hotel">Hotel / Resort (HORECA)</option>
                    <option value="school">School / University Board</option>
                    <option value="hospital">Hospital / Healthcare</option>
                    <option value="restaurant">Restaurant / Catering Chain</option>
                    <option value="luxury_household">Luxury Estate Household</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400">Contact Person Name</label>
                  <input
                    type="text"
                    required
                    value={contactPerson}
                    onChange={e => setContactPerson(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400">Corporate Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex justify-between items-center">
                  <label className="font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Required Produce & Volumes</label>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Produce Line
                  </button>
                </div>

                {items.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={it.name}
                      onChange={e => {
                        const next = [...items];
                        next[idx].name = e.target.value;
                        setItems(next);
                      }}
                      className="col-span-5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="Qty (kg)"
                      value={it.qtyKg}
                      onChange={e => {
                        const next = [...items];
                        next[idx].qtyKg = Number(e.target.value);
                        setItems(next);
                      }}
                      className="col-span-3 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="Price/kg"
                      value={it.unitPrice}
                      onChange={e => {
                        const next = [...items];
                        next[idx].unitPrice = Number(e.target.value);
                        setItems(next);
                      }}
                      className="col-span-3 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="col-span-1 text-slate-400 hover:text-red-500 flex justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Delivery Frequency & Price Lock */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400">Delivery Frequency</label>
                  <select
                    value={frequency}
                    onChange={e => setFrequency(e.target.value as any)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="Daily">Daily Fresh Delivery</option>
                    <option value="Twice Weekly">Twice Weekly (Mon / Thu)</option>
                    <option value="Weekly">Weekly (Saturdays)</option>
                    <option value="Bi-Weekly">Bi-Weekly</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400">Price Lock Guarantee</label>
                  <select
                    value={priceLockMonths}
                    onChange={e => setPriceLockMonths(Number(e.target.value) as any)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value={3}>3 Months Price Fixed</option>
                    <option value={6}>6 Months Price Fixed</option>
                    <option value={12}>1 Year Inflation Shield</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-600 dark:text-slate-400">Escrow Gateway</label>
                  <select
                    value={gateway}
                    onChange={e => setGateway(e.target.value as any)}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="monnify">Monnify Corporate Escrow</option>
                    <option value="flutterwave">Flutterwave B2B Debit</option>
                  </select>
                </div>
              </div>

              {/* Total Calculation Summary */}
              <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold text-blue-900 dark:text-blue-300">Estimated Monthly Value:</span>
                  <div className="text-xl font-black text-blue-900 dark:text-blue-100">
                    ₦{totalMonthlyVal.toLocaleString()}
                  </div>
                </div>
                <ShieldCheck className="w-8 h-8 text-blue-600 dark:text-blue-400 opacity-80" />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-black text-sm rounded-xl transition-all shadow-lg active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Confirm Contract & Initialize Escrow Vault</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
