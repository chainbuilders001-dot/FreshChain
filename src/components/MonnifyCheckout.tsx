import React, { useState, useEffect } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { toast } from "sonner";
import { CreditCard, ShieldCheck, HelpCircle, Loader2, CheckCircle, AlertTriangle } from "lucide-react";

declare global {
  interface Window {
    MonnifySDK?: {
      initialize: (config: any) => void;
    };
  }
}

interface MonnifyCheckoutProps {
  orderId: string;
  amount: number; // in NGN
  farmerId: string;
  onPaymentSuccess?: (data: any) => void;
  onPaymentCancelled?: () => void;
}

export const MonnifyCheckout: React.FC<MonnifyCheckoutProps> = ({
  orderId,
  amount,
  farmerId,
  onPaymentSuccess,
  onPaymentCancelled,
}) => {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [isSdkLoaded, setIsSdkLoaded] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<"IDLE" | "PROCESSING" | "SUCCESS" | "FAILED">("IDLE");

  // Dynamically load the Monnify SDK script
  useEffect(() => {
    const scriptId = "monnify-sdk-script";
    const existingScript = document.getElementById(scriptId);

    if (existingScript) {
      setIsSdkLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = "https://sdk.monnify.com/plugin/monnify.js";
    script.async = true;
    
    script.onload = () => {
      console.log("Monnify SDK script loaded successfully.");
      setIsSdkLoaded(true);
    };

    script.onerror = () => {
      console.error("Failed to load Monnify SDK script.");
      toast.error("Unable to load Monnify payment gateway. Please check your network connection.");
    };

    document.body.appendChild(script);

    return () => {
      // Keep SDK loaded globally to prevent re-injection overhead
    };
  }, []);

  const handlePayNow = async () => {
    if (!isSdkLoaded || !window.MonnifySDK) {
      toast.error("Payment SDK is still loading. Please wait a moment.");
      return;
    }

    setIsInitializing(true);
    setPaymentStatus("PROCESSING");

    try {
      const clerkToken = await getToken();
      if (!clerkToken) {
        toast.error("Authentication expired. Please sign in again.");
        setIsInitializing(false);
        setPaymentStatus("IDLE");
        return;
      }

      // Customer info extracted from Clerk with default fallbacks
      const customerEmail = user?.primaryEmailAddress?.emailAddress || "guest@freshchain.ng";
      const customerName = user?.fullName || user?.username || "FreshChain Consumer";
      const customerPhone = user?.primaryPhoneNumber?.phoneNumber || "08012345678";

      // 1. Fetch secure transaction payload from backend
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${clerkToken}`,
        },
        body: JSON.stringify({
          orderId,
          amount,
          customerEmail,
          customerName,
          customerPhone,
          farmerId,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to initialize payment reference.");
      }

      const checkoutData = await response.json();
      const { transactionReference } = checkoutData;

      const apiKey = (import.meta as any).env.VITE_MONNIFY_API_KEY || "MK_TEST_DUMMY_KEY";
      const contractCode = (import.meta as any).env.VITE_MONNIFY_CONTRACT_CODE || "1234567890";

      console.log("Initializing Monnify inline payment frame with reference:", transactionReference);

      const handlePaymentVerification = async (monnifyRes: any) => {
        console.log("Monnify onComplete callback fired:", monnifyRes);
        toast.loading("Verifying transaction escrow ledger...", { id: "escrow-verify" });

        try {
          // 3. Send verification payload to backend for server-to-server validation & firestore atomic updates
          const verifyResponse = await fetch("/api/payments/verify", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${clerkToken}`,
            },
            body: JSON.stringify({
              transactionReference,
              orderId,
              farmerId,
              monnifyResponse: monnifyRes,
            }),
          });

          if (!verifyResponse.ok) {
            const verifyErr = await verifyResponse.json();
            throw new Error(verifyErr.error || "Server transaction verification rejected.");
          }

          const verificationResult = await verifyResponse.json();
          console.log("Backend verification result:", verificationResult);

          toast.success("Payment Secured in Escrow!", { id: "escrow-verify", description: `Reference: ${transactionReference}` });
          setPaymentStatus("SUCCESS");
          setIsInitializing(false);

          if (onPaymentSuccess) {
            onPaymentSuccess(verificationResult);
          }
        } catch (verifyError: any) {
          console.error("Post-payment verification endpoint error:", verifyError);
          toast.error("Failed to verify ledger placement.", {
            id: "escrow-verify",
            description: verifyError.message || "Please contact FreshChain support.",
          });
          setPaymentStatus("FAILED");
          setIsInitializing(false);
        }
      };

      // 2. Initialize Monnify SDK integration
      window.MonnifySDK.initialize({
        amount: amount,
        currency: "NGN",
        reference: transactionReference,
        customerName: customerName,
        customerEmail: customerEmail,
        customerMobileNumber: customerPhone,
        apiKey: apiKey,
        contractCode: contractCode,
        paymentDescription: `Escrow Payment for Order ${orderId}`,
        isTestMode: false,
        onComplete: function(response: any) {
          handlePaymentVerification(response);
        },
        onClose: function(data: any) {
          console.log("Modal closed", data);
          toast.warning("Payment cancelled.", { description: "You closed the secure checkout interface." });
          setPaymentStatus("IDLE");
          setIsInitializing(false);
          if (onPaymentCancelled) {
            onPaymentCancelled();
          }
        }
      });
    } catch (err: any) {
      console.error("Monnify initialization error:", err);
      toast.error("Escrow checkout failed", { description: err.message || "An unexpected error occurred." });
      setPaymentStatus("IDLE");
      setIsInitializing(false);
    }
  };

  const formattedAmount = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount);

  return (
    <div id="monnify-checkout-card" className="w-full max-w-md mx-auto p-6 rounded-2xl bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all">
      <div className="flex items-center justify-between border-b border-slate-50 pb-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-base tracking-tight">Secure Escrow Checkout</h3>
            <p className="text-[11px] font-mono text-slate-400 tracking-wider">ORDER: #{orderId}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Live Settlement
          </span>
        </div>
      </div>

      <div className="space-y-4 mb-6">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex justify-between items-center">
          <span className="text-xs font-medium text-slate-500">Total Escrow Value</span>
          <span className="text-xl font-bold font-sans text-slate-900 tracking-tight">{formattedAmount}</span>
        </div>

        <div className="space-y-2 px-1">
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-slate-400 flex items-center gap-1">
              Farmer Payout (95%)
              <span title="Exactly 95% is paid out to the farmer profile after verification">
                <HelpCircle className="w-3.5 h-3.5 text-slate-300" />
              </span>
            </span>
            <span className="font-medium text-slate-600">
              {new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(amount * 0.95)}
            </span>
          </div>
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-slate-400 flex items-center gap-1">
              Platform Commission (5%)
              <span title="Our standard 5% platform service commission">
                <HelpCircle className="w-3.5 h-3.5 text-slate-300" />
              </span>
            </span>
            <span className="font-medium text-slate-600">
              {new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(amount * 0.05)}
            </span>
          </div>
        </div>
      </div>

      {paymentStatus === "SUCCESS" ? (
        <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
          <CheckCircle className="w-10 h-10 text-emerald-600 mb-2" />
          <h4 className="font-semibold text-emerald-800 text-sm">Escrow Funds Verified</h4>
          <p className="text-xs text-emerald-600 mt-1">Status changed to PAID. Order processing started.</p>
        </div>
      ) : paymentStatus === "FAILED" ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-100 text-red-700">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <div className="text-left">
              <h4 className="font-medium text-xs">Escrow Write Failed</h4>
              <p className="text-[10px] text-red-500">The gateway processed payment, but ledger updates failed.</p>
            </div>
          </div>
          <button
            id="retry-payment-button"
            onClick={handlePayNow}
            className="w-full py-3 px-4 rounded-xl bg-slate-900 text-white font-medium text-xs hover:bg-slate-800 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            Retry Verification Setup
          </button>
        </div>
      ) : (
        <button
          id="monnify-pay-button"
          disabled={!isSdkLoaded || isInitializing}
          onClick={handlePayNow}
          className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 text-white font-medium text-xs hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-sm shadow-emerald-600/10"
        >
          {isInitializing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Initializing Escrow Portal...
            </>
          ) : !isSdkLoaded ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading Payment Gateway...
            </>
          ) : (
            <>
              <CreditCard className="w-4 h-4" />
              Pay {formattedAmount} via Escrow
            </>
          )}
        </button>
      )}

      <div className="mt-4 flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
        <span>Secured Escrow Ledger. Released upon delivery.</span>
      </div>
    </div>
  );
};
