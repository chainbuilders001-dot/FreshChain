import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { useUser } from "@clerk/clerk-react";
import { createOrder } from "../utils/storage";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import nigeriaStates from "../utils/nigeria-states.json";
import { MonnifyCheckout } from "../../components/MonnifyCheckout";
import {
  ShieldCheck,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Truck,
  Clock,
  AlertCircle,
  Copy,
  Moon,
  Sun,
  Leaf,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Step = "review" | "details" | "processing" | "success";

interface OrderItem {
  id: string;
  name: string;
  emoji: string;
  farmer: string;
  state: string;
  qty: number;
  unit: string;
  pricePerUnit: number;
}

interface CustomerDetails {
  name: string;
  email: string;
  phone: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ORDER_ITEMS: OrderItem[] = [
  { id: "1", name: "Roma Tomatoes", emoji: "🍅", farmer: "Emeka Obi", state: "Anambra", qty: 3, unit: "kg", pricePerUnit: 800 },
  { id: "2", name: "Fresh Spinach", emoji: "🥬", farmer: "Aisha Bello", state: "Kano", qty: 2, unit: "kg", pricePerUnit: 900 },
  { id: "3", name: "Puna Yam", emoji: "🍠", farmer: "Sunday Adeyemi", state: "Oyo", qty: 5, unit: "kg", pricePerUnit: 700 },
];

const DELIVERY_FEE = 500;
const PLATFORM_RATE = 0.05;

const PROCESSING_STEPS = [
  "Connecting to Monnify secure gateway...",
  "Generating escrow transaction reference...",
  "Verifying order with FreshChain ledger...",
  "Initializing buyer protection hold...",
  "Confirming escrow reserve...",
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function EscrowBadge() {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-4">
      <ShieldCheck className="text-green-700 dark:text-green-400 shrink-0 mt-0.5" size={18} />
      <div>
        <p className="text-sm font-semibold text-green-900 dark:text-green-300">Your payment is held in escrow</p>
        <p className="text-xs text-green-700 dark:text-green-400 mt-0.5 leading-relaxed">
          Funds are released to the farmer only after you confirm delivery. If anything goes wrong, your money comes back.
        </p>
      </div>
    </div>
  );
}

function StepIndicator({ step }: { step: Step }) {
  const steps: { key: Step; label: string }[] = [
    { key: "review", label: "Review" },
    { key: "details", label: "Payment" },
    { key: "success", label: "Done" },
  ];

  const activeIndex =
    step === "review" ? 0 : step === "details" ? 1 : step === "processing" ? 1 : 2;

  return (
    <div className="flex items-center gap-2">
      {steps.map((s, i) => {
        const isActive = i === activeIndex;
        const isDone = i < activeIndex;
        return (
          <div key={s.key} className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  isDone
                    ? "bg-green-700 text-white"
                    : isActive
                    ? "bg-green-900 dark:bg-green-700 text-white"
                    : "bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500"
                }`}
              >
                {isDone ? <CheckCircle2 size={14} /> : i + 1}
              </div>
              <span
                className={`text-xs font-medium hidden sm:block ${
                  isActive
                    ? "text-green-900 dark:text-green-300"
                    : isDone
                    ? "text-green-700 dark:text-green-500"
                    : "text-gray-400 dark:text-gray-500"
                }`}
              >
                {s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`w-8 h-px ${
                  isDone ? "bg-green-700" : "bg-gray-200 dark:bg-gray-700"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function OrderSummaryPanel({
  items,
  subtotal,
  commission,
  farmerPayout,
  total,
  isDark,
}: {
  items: OrderItem[];
  subtotal: number;
  commission: number;
  farmerPayout: number;
  total: number;
  isDark: boolean;
}) {
  return (
    <div className="flex flex-col gap-5">
      {/* Items */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3">
          Order Items
        </p>
        <div className="flex flex-col gap-3">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-lg shrink-0">
                {item.emoji}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{item.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {item.farmer} · {item.state} · {item.qty}{item.unit}
                </p>
              </div>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 shrink-0">
                ₦{(item.qty * item.pricePerUnit).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-100 dark:border-gray-700 pt-4 flex flex-col gap-2">
        <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
          <span>Subtotal</span>
          <span>₦{subtotal.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
          <span className="flex items-center gap-1">
            <Truck size={12} /> Delivery
          </span>
          <span>₦{DELIVERY_FEE.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
          <span className="flex items-center gap-1">
            <ShieldCheck size={12} /> Buyer protection
          </span>
          <span className="text-green-700 dark:text-green-400 font-medium">Free</span>
        </div>
        <div className="border-t border-gray-100 dark:border-gray-700 pt-3 flex justify-between">
          <span className="font-bold text-gray-900 dark:text-gray-100">Total</span>
          <span className="font-bold text-gray-900 dark:text-gray-100 text-lg">
            ₦{total.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Breakdown for transparency */}
      <div className="rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-700 p-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3">
          How your money flows
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-700 shrink-0" />
            <span className="text-xs text-gray-600 dark:text-gray-400 flex-1">Farmer payout (on delivery)</span>
            <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">₦{farmerPayout.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-orange-400 shrink-0" />
            <span className="text-xs text-gray-600 dark:text-gray-400 flex-1">Platform commission (5%)</span>
            <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">₦{commission.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
            <span className="text-xs text-gray-600 dark:text-gray-400 flex-1">Delivery rider fee</span>
            <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">₦{DELIVERY_FEE.toLocaleString()}</span>
          </div>
        </div>
      </div>

      <EscrowBadge />
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CheckoutPage() {
  const navigate = useNavigate();
  const { isDark, toggleDark } = useTheme();

  const [items, setItems] = useState<OrderItem[]>(() => {
    try {
      const stored = localStorage.getItem("freshchain_cart");
      if (stored) {
        const parsed = JSON.parse(stored) as any[];
        if (parsed && parsed.length > 0) {
          return parsed.map((item, index) => ({
            id: String(item.id || index),
            name: item.name,
            emoji: item.emoji || "🌾",
            farmer: item.farmer || "Local Farmer",
            state: item.state || "Lagos",
            qty: item.qty || 1,
            unit: item.unit || "kg",
            pricePerUnit: item.price || item.pricePerUnit || 0,
          }));
        }
      }
    } catch (e) {
      console.error("Failed to load cart in CheckoutPage:", e);
    }
    return [];
  });

  const { user, isLoaded } = useUser();
  const [step, setStep] = useState<Step>("review");
  const [details, setDetails] = useState<CustomerDetails>({
    name: "",
    email: "",
    phone: "",
  });

  const [address, setAddress] = useState("14B Adeyemi Lawson Street, Victoria Island");
  const [deliveryState, setDeliveryState] = useState("Lagos");
  const [deliveryLga, setDeliveryLga] = useState("Ikeja");
  const [isEditingAddress, setIsEditingAddress] = useState(false);

  useEffect(() => {
    if (isLoaded && user) {
      setDetails(d => ({
        ...d,
        name: user.fullName || `${user.firstName || ""} ${user.lastName || ""}`.trim() || d.name,
        email: user.primaryEmailAddress?.emailAddress || d.email,
        phone: user.primaryPhoneNumber?.phoneNumber || d.phone,
      }));

      // Fetch additional database details
      const profileRef = doc(db, "profiles", user.id);
      getDoc(profileRef).then((snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (data) {
            setDetails(d => ({
              ...d,
              name: data.fullName || d.name,
              email: data.email || d.email,
              phone: data.phone || d.phone,
            }));
            if (data.deliveryAddress) {
              setAddress(data.deliveryAddress);
            }
            if (data.state) {
              setDeliveryState(data.state);
            }
            if (data.lga) {
              setDeliveryLga(data.lga);
            }
          }
        }
      }).catch(err => {
        console.error("Failed to load user profile in CheckoutPage:", err);
      });
    }
  }, [isLoaded, user]);

  const [errors, setErrors] = useState<Partial<CustomerDetails>>({});
  const [processingStep, setProcessingStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"card" | "transfer" | "ussd">("transfer");

  const subtotal = Array.isArray(items) ? items.reduce((s, i) => s + (i?.qty || 0) * (i?.pricePerUnit || 0), 0) : 0;
  const total = subtotal + DELIVERY_FEE;
  const commission = Math.round(subtotal * PLATFORM_RATE);
  const farmerPayout = subtotal - commission;

  const [orderId, setOrderId] = useState(() => `ORD-${Math.floor(7000 + Math.random() * 1000)}-FC`);
  const txRef = `FC-TX-${orderId}-${Date.now()}`.slice(0, 28);

  function validate(): boolean {
    const errs: Partial<CustomerDetails> = {};
    if (!details.name.trim()) errs.name = "Name is required";
    if (!details.email.trim() || !details.email.includes("@")) errs.email = "Valid email required";
    if (!details.phone.trim() || details.phone.length < 10) errs.phone = "Valid phone required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleRealtimePaymentSuccess(verificationResult: any) {
    if (!validate()) return;

    try {
      // 1. Create and sync the real-time order with the Firestore database and local lists
      const newOrder = createOrder({
        customerName: details.name,
        address: `${address}, ${deliveryLga}, ${deliveryState} State`,
        items: items.map(item => ({
          id: item.id,
          name: item.name,
          price: item.pricePerUnit,
          qty: item.qty,
          unit: item.unit,
          farmer: item.farmer,
          emoji: item.emoji
        })),
        total: subtotal,
        deliveryFee: DELIVERY_FEE,
        grandTotal: total,
        consumerId: user?.id || "guest_consumer",
        farmerId: items[0]?.farmer?.toLowerCase().replace(/\s+/g, '_') || "amina_ibrahim"
      });

      setOrderId(newOrder.id);

      // 2. Clear the cart from localStorage instantly to mark a successful real checkout transaction
      localStorage.removeItem("freshchain_cart");

      // 3. Instantly set step to success
      setStep("success");
    } catch (err) {
      console.error("Database order placement failed:", err);
      alert("Error processing your real-time transaction. Please check your connectivity and try again.");
    }
  }

  function copyTxRef() {
    navigator.clipboard?.writeText(txRef).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const card = `bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl`;
  const input = `w-full rounded-xl border px-4 py-3 text-sm bg-white dark:bg-gray-700/60 border-gray-200 dark:border-gray-600 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:border-green-700 dark:focus:border-green-500 focus:ring-2 focus:ring-green-700/10 transition-all`;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-gray-50 dark:bg-gray-950 transition-colors">

      {/* Nav */}
      <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-12 sm:h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={() => navigate("/consumer")}
              className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
            >
              <ArrowLeft size={16} /> Back
            </button>
            <div className="w-px h-4 bg-gray-200 dark:bg-gray-700" />
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Leaf size={16} className="text-green-700" />
              <span className="font-bold text-green-900 dark:text-green-300 text-xs sm:text-sm">FreshChain</span>
              <span className="text-gray-300 dark:text-gray-600 hidden sm:inline">/</span>
              <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 hidden sm:inline">Secure Checkout</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-[11px] sm:text-xs text-gray-500 dark:text-gray-400">
              <Lock size={12} /> SSL secured
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">

        {/* Header */}
        {step !== "success" && step !== "processing" && (
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Checkout</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Order {orderId} · {items.length} items</p>
            </div>
            <StepIndicator step={step} />
          </div>
        )}

        {/* ── PROCESSING ──────────────────────────────────────────────────── */}
        {step === "processing" && (
          <div className="max-w-md mx-auto py-20 flex flex-col items-center text-center">
            <div className="relative w-20 h-20 mb-8">
              <div className="absolute inset-0 rounded-full border-4 border-green-100 dark:border-green-900" />
              <div className="absolute inset-0 rounded-full border-4 border-t-green-700 dark:border-t-green-400 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <ShieldCheck size={28} className="text-green-700 dark:text-green-400" />
              </div>
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              Securing your payment
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 leading-relaxed">
              Do not close this tab. We are setting up a protected escrow hold via Monnify.
            </p>
            <div className="w-full flex flex-col gap-3">
              {PROCESSING_STEPS.map((s, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-3 text-sm transition-all duration-300 ${
                    i < processingStep
                      ? "text-green-700 dark:text-green-400"
                      : i === processingStep
                      ? "text-gray-900 dark:text-gray-100"
                      : "text-gray-300 dark:text-gray-600"
                  }`}
                >
                  {i < processingStep ? (
                    <CheckCircle2 size={16} className="shrink-0" />
                  ) : i === processingStep ? (
                    <div className="w-4 h-4 rounded-full border-2 border-gray-900 dark:border-gray-100 border-t-transparent animate-spin shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border-2 border-gray-200 dark:border-gray-700 shrink-0" />
                  )}
                  {s}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── SUCCESS ─────────────────────────────────────────────────────── */}
        {step === "success" && (
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={32} className="text-green-700 dark:text-green-400" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Payment confirmed</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Your money is safe in escrow. It releases to the farmer when you confirm delivery.
              </p>
            </div>

            {/* Receipt card */}
            <div className={`${card} overflow-hidden mb-4`}>
              {/* Receipt header */}
              <div className="bg-green-900 dark:bg-green-950 px-6 py-5 flex items-center justify-between">
                <div>
                  <p className="text-green-300 text-xs font-medium uppercase tracking-widest">Transaction Receipt</p>
                  <p className="text-white font-bold text-2xl mt-1">₦{total.toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <div className="inline-flex items-center gap-1.5 bg-green-700/50 rounded-full px-3 py-1">
                    <ShieldCheck size={12} className="text-green-300" />
                    <span className="text-green-300 text-xs font-semibold">HELD IN ESCROW</span>
                  </div>
                  <p className="text-green-400 text-xs mt-2">{new Date().toLocaleDateString("en-NG", { dateStyle: "long" })}</p>
                </div>
              </div>

              {/* Receipt body */}
              <div className="px-6 py-5 flex flex-col gap-5">
                {/* Tx reference */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
                    Transaction Reference
                  </p>
                  <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl px-4 py-3">
                    <code className="text-sm font-mono text-gray-900 dark:text-gray-100 flex-1 break-all">{txRef}</code>
                    <button
                      onClick={copyTxRef}
                      className="shrink-0 text-gray-400 hover:text-green-700 dark:hover:text-green-400 transition-colors"
                    >
                      {copied ? <CheckCircle2 size={16} className="text-green-600" /> : <Copy size={16} />}
                    </button>
                  </div>
                </div>

                {/* Details grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Buyer</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{details.name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Order ID</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{orderId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Phone</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{details.phone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Payment method</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 capitalize">{paymentMethod === "transfer" ? "Bank Transfer" : paymentMethod === "ussd" ? "USSD" : "Card"}</p>
                  </div>
                </div>

                {/* Money flow */}
                <div className="border-t border-gray-100 dark:border-gray-700 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3">
                    Settlement breakdown
                  </p>
                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Subtotal (produce)</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">₦{subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Delivery fee</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">₦{DELIVERY_FEE.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Platform commission (5%)</span>
                      <span className="font-medium text-orange-600 dark:text-orange-400">₦{commission.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm border-t border-gray-100 dark:border-gray-700 pt-2 mt-1">
                      <span className="font-semibold text-gray-900 dark:text-gray-100">Farmer payout (on delivery)</span>
                      <span className="font-bold text-green-700 dark:text-green-400">₦{farmerPayout.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Escrow status */}
                <div className="rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <ShieldCheck size={18} className="text-green-700 dark:text-green-400" />
                    <p className="font-semibold text-green-900 dark:text-green-300 text-sm">Escrow Status: Active</p>
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    {["Payment received", "Escrow hold active", "Awaiting delivery", "Release to farmer"].map((s, i) => (
                      <div key={i} className="flex-1 text-center">
                        <div className={`h-1 rounded-full mb-1 ${i <= 1 ? "bg-green-700 dark:bg-green-500" : "bg-gray-200 dark:bg-gray-700"}`} />
                        <p className="text-[9px] text-gray-500 dark:text-gray-400 leading-tight hidden sm:block">{s}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-green-700 dark:text-green-400 mt-2">
                    Funds will be released when you confirm delivery in your order history.
                  </p>
                </div>

                {/* Items summary */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3">Items ordered</p>
                  <div className="flex flex-col gap-2">
                    {items.map(item => (
                      <div key={item.id} className="flex items-center gap-3 text-sm">
                        <span>{item.emoji}</span>
                        <span className="flex-1 text-gray-700 dark:text-gray-300">{item.name} × {item.qty}{item.unit}</span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">₦{(item.qty * item.pricePerUnit).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Estimated delivery */}
              <div className="border-t border-gray-100 dark:border-gray-700 px-6 py-4 flex items-center gap-3 bg-gray-50/50 dark:bg-gray-800/30">
                <Clock size={16} className="text-gray-400" />
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Estimated delivery: <span className="font-semibold text-gray-900 dark:text-gray-100">Today, 2–4 hours</span>
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => navigate("/consumer")}
                className="flex-1 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Continue shopping
              </button>
              <button
                onClick={() => navigate("/consumer")}
                className="flex-1 py-3 rounded-xl bg-green-900 dark:bg-green-700 text-white text-sm font-semibold hover:bg-green-800 dark:hover:bg-green-600 transition-colors"
              >
                Track my order
              </button>
            </div>

            <p className="text-xs text-center text-gray-400 dark:text-gray-600 mt-4">
              A receipt has been sent to {details.email}
            </p>
          </div>
        )}

        {/* ── REVIEW + DETAILS ────────────────────────────────────────────── */}
        {(step === "review" || step === "details") && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

            {/* Left: Order summary */}
            <div className={`lg:col-span-2 ${card} p-5 h-fit`}>
              <OrderSummaryPanel
                items={items}
                subtotal={subtotal}
                commission={commission}
                farmerPayout={farmerPayout}
                total={total}
                isDark={isDark}
              />
            </div>

            {/* Right: Step content */}
            <div className="lg:col-span-3 flex flex-col gap-4">

              {/* ── REVIEW STEP ── */}
              {step === "review" && (
                <>
                  {/* Delivery address */}
                  <div className={`${card} p-5`}>
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">Delivery address</p>
                      <button 
                        onClick={() => setIsEditingAddress(!isEditingAddress)} 
                        className="text-xs font-semibold text-green-700 dark:text-green-400 hover:underline"
                      >
                        {isEditingAddress ? "Cancel" : "Change"}
                      </button>
                    </div>

                    {isEditingAddress ? (
                      <div className="flex flex-col gap-3">
                        <div>
                          <label className="text-xs font-semibold text-gray-500 block mb-1">Street Address</label>
                          <input
                            type="text"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            className="w-full text-sm border rounded-xl px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-semibold text-gray-500 block mb-1">State</label>
                            <select
                              value={deliveryState}
                              onChange={(e) => {
                                setDeliveryState(e.target.value);
                                setDeliveryLga("");
                              }}
                              className="w-full text-sm border rounded-xl px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            >
                              <option value="">Select State</option>
                              {nigeriaStates.map(s => (
                                <option key={s.state} value={s.state}>{s.state}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-gray-500 block mb-1">LGA</label>
                            <select
                              value={deliveryLga}
                              onChange={(e) => setDeliveryLga(e.target.value)}
                              disabled={!deliveryState}
                              className="w-full text-sm border rounded-xl px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white disabled:opacity-50"
                            >
                              <option value="">Select LGA</option>
                              {nigeriaStates.find(s => s.state === deliveryState)?.cities.map(c => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <button
                          onClick={() => setIsEditingAddress(false)}
                          className="mt-2 text-xs font-semibold bg-green-700 hover:bg-green-800 text-white px-3 py-1.5 rounded-lg w-fit transition-colors"
                        >
                          Save Address
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                          <Truck size={16} className="text-green-700 dark:text-green-400" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm">{details.name || "Customer"}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed mt-0.5">
                            {address}<br />
                            {deliveryLga}, {deliveryState} State
                          </p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{details.phone || "No phone added"}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Delivery estimate */}
                  <div className={`${card} p-5`}>
                    <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-4">Delivery estimate</p>
                    <div className="flex flex-col gap-3">
                      {[
                        { label: "Standard (2–4 hours)", detail: "Rider picks up from farm cooperative", price: 500, selected: true },
                        { label: "Express (under 90 min)", detail: "Priority routing, limited availability", price: 1200, selected: false },
                      ].map((opt, i) => (
                        <label
                          key={i}
                          className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                            opt.selected
                              ? "border-green-700 dark:border-green-600 bg-green-50 dark:bg-green-900/20"
                              : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                          }`}
                        >
                          <input type="radio" name="delivery" defaultChecked={opt.selected} className="mt-0.5 accent-green-700" />
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{opt.label}</p>
                              <p className="text-sm font-bold text-gray-900 dark:text-gray-100">₦{opt.price.toLocaleString()}</p>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{opt.detail}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => setStep("details")}
                    className="w-full py-4 rounded-xl bg-green-900 dark:bg-green-700 text-white font-bold text-sm hover:bg-green-800 dark:hover:bg-green-600 transition-colors flex items-center justify-center gap-2"
                  >
                    Continue to payment <ChevronRight size={16} />
                  </button>
                </>
              )}

              {/* ── DETAILS STEP ── */}
              {step === "details" && (
                <>
                  {/* Customer details */}
                  <div className={`${card} p-5`}>
                    <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-4">Your details</p>
                    <div className="flex flex-col gap-4">
                      <div>
                        <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 block">Full name</label>
                        <input
                          className={`${input} ${errors.name ? "border-red-400 dark:border-red-500" : ""}`}
                          value={details.name}
                          onChange={e => setDetails(d => ({ ...d, name: e.target.value }))}
                          placeholder="Your full name"
                        />
                        {errors.name && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertCircle size={11} /> {errors.name}</p>}
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 block">Email address</label>
                        <input
                          className={`${input} ${errors.email ? "border-red-400 dark:border-red-500" : ""}`}
                          type="email"
                          value={details.email}
                          onChange={e => setDetails(d => ({ ...d, email: e.target.value }))}
                          placeholder="you@email.com"
                        />
                        {errors.email && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertCircle size={11} /> {errors.email}</p>}
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 block">Phone number</label>
                        <input
                          className={`${input} ${errors.phone ? "border-red-400 dark:border-red-500" : ""}`}
                          type="tel"
                          value={details.phone}
                          onChange={e => setDetails(d => ({ ...d, phone: e.target.value }))}
                          placeholder="+234 800 000 0000"
                        />
                        {errors.phone && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertCircle size={11} /> {errors.phone}</p>}
                      </div>
                    </div>
                  </div>

                  {/* Real-time Monnify Escrow Gateway */}
                  <div className="mt-2">
                    <MonnifyCheckout
                      orderId={orderId}
                      amount={total}
                      farmerId={items[0]?.farmer?.toLowerCase().replace(/\s+/g, '_') || "amina_ibrahim"}
                      onPaymentSuccess={handleRealtimePaymentSuccess}
                      onPaymentCancelled={() => {
                        console.log("Payment cancelled.");
                      }}
                    />
                  </div>

                  <button
                    onClick={() => setStep("review")}
                    className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                  >
                    <ArrowLeft size={14} /> Back to review
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Monnify + security footer */}
      {step !== "processing" && (
        <footer className="border-t border-gray-100 dark:border-gray-800 mt-12 py-6">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-xs text-gray-400 dark:text-gray-600">
              <span className="flex items-center gap-1.5"><Lock size={11} /> SSL encrypted</span>
              <span className="flex items-center gap-1.5"><ShieldCheck size={11} /> Escrow protection</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={11} /> PCI DSS compliant</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-gray-600">
              <span>Powered by</span>
              <span className="font-bold text-gray-600 dark:text-gray-400">Monnify</span>
              <span>·</span>
              <span className="text-green-700 dark:text-green-500 font-semibold">Sandbox / Test Mode</span>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
