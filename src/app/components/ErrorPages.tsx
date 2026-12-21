import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  Sprout,
  RefreshCw,
  Home,
  ShoppingBag,
  Truck,
  Tractor,
  WifiOff,
  AlertTriangle,
  ChevronRight,
  LifeBuoy,
  ArrowLeft,
  Search,
  CheckCircle2,
  Terminal,
} from "lucide-react";
import { Button } from "./ui/button";
import { LanguageToggle } from "./ui/LanguageToggle";

// ---------------------------------------------------------------------------
// 404 NOT FOUND PAGE
// ---------------------------------------------------------------------------
export function NotFoundPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/consumer?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-emerald-500 selection:text-slate-950 relative overflow-hidden font-sans">
      {/* Background Ambient Glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -right-40 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-emerald-700/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-slate-800/60 bg-slate-900/40 backdrop-blur-md relative z-10">
        <div
          onClick={() => navigate("/")}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 p-0.5 shadow-lg shadow-emerald-900/30 group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Sprout className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <span className="font-extrabold text-lg text-white tracking-tight">
            Fresh<span className="text-emerald-400">Chain</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <LanguageToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12 text-center relative z-10 max-w-3xl mx-auto w-full">
        {/* Animated Sprout Soil Illustration */}
        <div className="relative mb-8 group">
          <motion.div
            animate={{ y: [0, -12, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-gradient-to-b from-emerald-500/20 via-slate-900 to-slate-950 border border-emerald-500/30 flex items-center justify-center shadow-2xl shadow-emerald-500/10 relative z-10"
          >
            <div className="relative">
              {/* Floating Leaf Sparkles */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute -inset-4 rounded-full border border-dashed border-emerald-400/20 pointer-events-none"
              />
              <Sprout className="w-16 h-16 md:w-20 md:h-20 text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.5)]" />
            </div>
          </motion.div>

          {/* Soil Ground Line Animation */}
          <div className="w-48 md:w-56 h-3 mx-auto mt-3 bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent rounded-full blur-xs" />
          <motion.div
            animate={{ opacity: [0.3, 0.8, 0.3], scaleX: [0.8, 1.1, 0.8] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="w-36 md:w-44 h-1.5 mx-auto bg-emerald-400/60 rounded-full shadow-[0_0_12px_#34d399]"
          />
        </div>

        {/* Text Content */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-950/50 text-emerald-400 text-xs font-bold tracking-wider uppercase mb-4 shadow-sm">
          <AlertTriangle className="w-3.5 h-3.5" /> 404 - FIELD NOT FOUND
        </div>

        <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-3">
          This crop isn't in our inventory
        </h1>
        <p className="text-slate-400 text-sm md:text-base max-w-lg mb-8 leading-relaxed">
          The link or page you are looking for might have been harvested, moved to a new route, or never planted in the first place.
        </p>

        {/* Quick Search Bar */}
        <form onSubmit={handleSearch} className="w-full max-w-md mb-8 relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search produce, farm listings, or tools..."
            className="w-full bg-slate-900/80 border border-slate-700/80 focus:border-emerald-500 text-white placeholder-slate-500 pl-11 pr-24 py-3 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all shadow-inner"
          />
          <Button
            type="submit"
            variant="accent"
            size="sm"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-xl"
          >
            Search
          </Button>
        </form>

        {/* Role-Aware Nav Buttons */}
        <div className="w-full max-w-lg space-y-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
            Where would you like to go?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Button
              variant="outline"
              onClick={() => navigate("/farmer")}
              className="w-full justify-start gap-2.5 bg-slate-900/60 border-slate-800 hover:border-emerald-500/40 hover:bg-slate-800/80 text-slate-200"
            >
              <Tractor className="w-4 h-4 text-emerald-400" />
              <div className="text-left">
                <div className="font-bold text-xs">Farmer Hub</div>
                <div className="text-[10px] text-slate-500">Listings & AI</div>
              </div>
            </Button>

            <Button
              variant="outline"
              onClick={() => navigate("/consumer")}
              className="w-full justify-start gap-2.5 bg-slate-900/60 border-slate-800 hover:border-emerald-500/40 hover:bg-slate-800/80 text-slate-200"
            >
              <ShoppingBag className="w-4 h-4 text-emerald-400" />
              <div className="text-left">
                <div className="font-bold text-xs">Marketplace</div>
                <div className="text-[10px] text-slate-500">Buy Fresh Produce</div>
              </div>
            </Button>

            <Button
              variant="outline"
              onClick={() => navigate("/rider")}
              className="w-full justify-start gap-2.5 bg-slate-900/60 border-slate-800 hover:border-emerald-500/40 hover:bg-slate-800/80 text-slate-200"
            >
              <Truck className="w-4 h-4 text-emerald-400" />
              <div className="text-left">
                <div className="font-bold text-xs">Rider Dispatch</div>
                <div className="text-[10px] text-slate-500">Live Logistics</div>
              </div>
            </Button>
          </div>

          <div className="pt-4 flex items-center justify-center gap-4">
            <Button
              variant="link"
              onClick={() => navigate("/")}
              className="text-slate-400 hover:text-white text-xs flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
            </Button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 text-center border-t border-slate-800/60 text-xs text-slate-400 relative z-10">
        FreshChain Nigeria • Direct Farm-to-Table Supply Network
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 500 SERVER / SYSTEM ERROR PAGE
// ---------------------------------------------------------------------------
interface ServerErrorPageProps {
  error?: Error;
  resetError?: () => void;
}

export function ServerErrorPage({ error, resetError }: ServerErrorPageProps) {
  const navigate = useNavigate();
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  const handleRefresh = () => {
    if (resetError) {
      resetError();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-red-500 selection:text-white relative overflow-hidden font-sans">
      {/* Background Ambient Glows */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -left-40 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-slate-800/60 bg-slate-900/40 backdrop-blur-md relative z-10">
        <div
          onClick={() => navigate("/")}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 p-0.5 shadow-lg shadow-emerald-900/30">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Sprout className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <span className="font-extrabold text-lg text-white tracking-tight">
            Fresh<span className="text-emerald-400">Chain</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12 text-center relative z-10 max-w-2xl mx-auto w-full">
        {/* Animated Gears & Pipeline Node Graphic */}
        <div className="relative mb-8">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
            className="w-32 h-32 md:w-36 md:h-36 rounded-full bg-gradient-to-b from-red-500/15 via-slate-900 to-slate-950 border border-red-500/30 flex items-center justify-center shadow-2xl shadow-red-500/10"
          >
            <RefreshCw className="w-14 h-14 text-red-400" />
          </motion.div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border border-dashed border-red-500/20 rounded-full pointer-events-none animate-pulse" />
        </div>

        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-red-500/30 bg-red-950/40 text-red-400 text-xs font-bold tracking-wider uppercase mb-4 shadow-sm">
          <AlertTriangle className="w-3.5 h-3.5" /> 500 - SYSTEM DISRUPTION
        </div>

        <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight mb-3">
          Glitch in the Harvest Pipeline
        </h1>
        <p className="text-slate-400 text-sm md:text-base max-w-md mb-8 leading-relaxed">
          Our real-time servers encountered an unexpected glitch while syncing supply network state. Our engineering automated system is recovering the connection.
        </p>

        {/* Primary Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md justify-center mb-6">
          <Button
            variant="accent"
            size="lg"
            onClick={handleRefresh}
            className="flex-1 justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Try Refreshing Hub
          </Button>

          <Button
            variant="outline"
            size="lg"
            onClick={() => navigate("/")}
            className="flex-1 justify-center gap-2 bg-slate-900/80 border-slate-700 hover:bg-slate-800 text-slate-200"
          >
            <Home className="w-4 h-4" /> Return to Safety
          </Button>
        </div>

        {/* Support & Tech details toggle */}
        <div className="w-full max-w-md space-y-3">
          <button
            onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
            className="text-xs text-slate-400 hover:text-slate-300 flex items-center justify-center gap-1.5 mx-auto transition-colors cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5" />
            {showTechnicalDetails ? "Hide Error Log" : "View Technical Diagnostics"}
          </button>

          {showTechnicalDetails && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-left text-xs font-mono text-slate-300 overflow-x-auto max-h-48 shadow-inner"
            >
              <p className="text-red-400 font-bold mb-1">
                {error?.name || "UnhandledSystemException"}:
              </p>
              <p className="text-slate-300 mb-2">{error?.message || "Internal rendering or network state pipeline error."}</p>
              {error?.stack && (
                <pre className="text-[10px] text-slate-400 whitespace-pre-wrap leading-tight">
                  {error.stack.slice(0, 300)}...
                </pre>
              )}
            </motion.div>
          )}

          <div className="pt-2 flex items-center justify-center gap-2 text-xs text-slate-400">
            <LifeBuoy className="w-3.5 h-3.5 text-emerald-400" />
            <span>Need assistance? Contact village agent at support@freshchain.ng</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 text-center border-t border-slate-800/60 text-xs text-slate-400 relative z-10">
        FreshChain Nigeria • Automated System Self-Healing Active
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// OFFLINE / NETWORK DISCONNECTED PAGE
// ---------------------------------------------------------------------------
export function OfflineErrorPage() {
  const navigate = useNavigate();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleTestConnection = () => {
    setChecking(true);
    setTimeout(() => {
      setIsOnline(navigator.onLine);
      setChecking(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-amber-500 selection:text-slate-950 relative overflow-hidden font-sans">
      {/* Background Ambient Glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-slate-800/60 bg-slate-900/40 backdrop-blur-md relative z-10">
        <div onClick={() => navigate("/")} className="flex items-center gap-2.5 cursor-pointer">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 p-0.5">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Sprout className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <span className="font-extrabold text-lg text-white tracking-tight">
            Fresh<span className="text-emerald-400">Chain</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12 text-center relative z-10 max-w-lg mx-auto w-full">
        {/* Animated Wi-Fi Signal Pulse */}
        <div className="relative mb-8">
          <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            className="w-32 h-32 rounded-full bg-gradient-to-b from-amber-500/15 via-slate-900 to-slate-950 border border-amber-500/30 flex items-center justify-center shadow-2xl shadow-amber-500/10"
          >
            <WifiOff className="w-14 h-14 text-amber-400" />
          </motion.div>
          <div className="absolute -inset-2 rounded-full border border-dashed border-amber-500/30 animate-pulse pointer-events-none" />
        </div>

        {/* Status Badge */}
        <div
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold tracking-wider uppercase mb-4 shadow-sm ${
            isOnline
              ? "border-emerald-500/40 bg-emerald-950/60 text-emerald-400"
              : "border-amber-500/40 bg-amber-950/60 text-amber-400"
          }`}
        >
          {isOnline ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" /> CONNECTION RESTORED
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5" /> OFFLINE IN THE FIELD
            </>
          )}
        </div>

        <h1 className="text-3xl font-black text-white tracking-tight mb-3">
          {isOnline ? "Back Online!" : "You're currently offline"}
        </h1>
        <p className="text-slate-400 text-sm max-w-md mb-8 leading-relaxed">
          {isOnline
            ? "Your internet connection is active. You can sync your harvest orders and marketplace updates now."
            : "No internet connection detected. Don't worry — your offline farm logs and dispatch receipts remain safely cached locally."}
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
          <Button
            variant={isOnline ? "accent" : "default"}
            size="lg"
            onClick={isOnline ? () => navigate(-1) : handleTestConnection}
            disabled={checking}
            className="flex-1 justify-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
            {isOnline
              ? "Return to Previous Screen"
              : checking
              ? "Testing Network..."
              : "Check Connection"}
          </Button>

          <Button
            variant="outline"
            size="lg"
            onClick={() => navigate("/farmer")}
            className="flex-1 justify-center gap-2 bg-slate-900/80 border-slate-700 text-slate-200"
          >
            <Tractor className="w-4 h-4 text-emerald-400" /> View Offline Cache
          </Button>
        </div>
      </main>

      <footer className="px-6 py-4 text-center border-t border-slate-800/60 text-xs text-slate-400 relative z-10">
        FreshChain Offline Storage Engine Active
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// REACT GLOBAL ERROR BOUNDARY COMPONENT
// ---------------------------------------------------------------------------
interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class GlobalErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("FreshChain Global Error Boundary Caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <ServerErrorPage
          error={this.state.error}
          resetError={() => this.setState({ hasError: false, error: undefined })}
        />
      );
    }

    return this.props.children;
  }
}
