import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ClerkProvider } from "@clerk/clerk-react";
import { Key, ShieldAlert, ArrowRight, ExternalLink } from "lucide-react";
import './index.css';

// Handle and ignore benign platform WebSocket/HMR rejection warnings safely
if (typeof window !== 'undefined') {
  (window as any).gm_authFailure = () => {
    console.warn("Google Maps API authentication/activation failed (ApiNotActivatedMapError). Triggering simulated map mode.");
    (window as any).__google_maps_auth_failed = true;
    window.dispatchEvent(new CustomEvent('google-maps-auth-failure'));
  };

  window.addEventListener('unhandledrejection', (event) => {
    const reasonStr = event.reason ? String(event.reason.message || event.reason) : '';
    if (
      reasonStr.includes('WebSocket') || 
      reasonStr.includes('websocket') || 
      reasonStr.includes('HMR') ||
      reasonStr.includes('clerk') ||
      reasonStr.includes('Clerk') ||
      reasonStr.includes('Google Maps') ||
      reasonStr.includes('ApiNotActivatedMapError')
    ) {
      event.preventDefault();
    }
  });

  window.addEventListener('error', (event) => {
    const msg = event.message || '';
    if (
      msg === 'Script error.' || 
      msg.includes('WebSocket') || 
      msg.includes('websocket') || 
      msg.includes('HMR') ||
      msg.includes('clerk') ||
      msg.includes('Clerk') ||
      msg.includes('ApiNotActivatedMapError') ||
      msg.includes('Google Maps') ||
      !event.filename
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
}

const PUBLISHABLE_KEY = (import.meta as any).env.VITE_CLERK_PUBLISHABLE_KEY;

const isKeyValid = PUBLISHABLE_KEY && PUBLISHABLE_KEY !== "" && !PUBLISHABLE_KEY.includes("xxxxxxxx");

function ClerkSetupGuide() {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-lg bg-slate-850 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-amber-500"></div>
        
        <div className="flex items-center gap-3.5 mb-6">
          <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-center text-amber-500 flex-shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Clerk Integration Required</h1>
            <p className="text-xs text-slate-400 mt-0.5">VITE_CLERK_PUBLISHABLE_KEY variable is missing or placeholder</p>
          </div>
        </div>

        <div className="space-y-5 text-sm text-slate-300 leading-relaxed">
          <p>
            The FreshChain platform is now integrated with **Clerk Authentication** for identity management. To use the app, you must add your publishable key.
          </p>

          <div className="bg-slate-950 rounded-xl p-4 border border-slate-800/80 font-mono text-xs text-amber-400">
            VITE_CLERK_PUBLISHABLE_KEY="pk_test_..."
          </div>

          <div className="border-t border-slate-800/60 pt-5 space-y-4">
            <h3 className="font-bold text-slate-200 flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-slate-800 text-xs text-slate-400 font-bold">1</span>
              Get your Key from Clerk Dashboard
            </h3>
            <p className="text-xs text-slate-400 pl-7">
              Go to your Clerk Dashboard, copy your **Publishable key** from the API Keys section.
            </p>

            <h3 className="font-bold text-slate-200 flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-slate-800 text-xs text-slate-400 font-bold">2</span>
              Set in AI Studio Settings
            </h3>
            <p className="text-xs text-slate-400 pl-7">
              Click on **Settings** (or the secrets config) in the top-right menu of your AI Studio interface, then add a secret/variable named <code className="bg-slate-800 px-1.5 py-0.5 rounded text-white">VITE_CLERK_PUBLISHABLE_KEY</code> and paste your key.
            </p>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row gap-3">
            <a 
              href="https://dashboard.clerk.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-xs text-center border border-slate-700 transition flex items-center justify-center gap-2"
            >
              <span>Go to Clerk Dashboard</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button 
              onClick={() => window.location.reload()} 
              className="flex-1 py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Verify & Reload</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Service worker registration for offline app shell caching
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        console.log('FreshChain Service Worker registered successfully:', reg.scope);
      })
      .catch((err) => {
        console.log('FreshChain Service Worker registration failed:', err);
      });
  });
}

import { BrowserRouter as Router } from 'react-router-dom';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isKeyValid ? (
      <Router>
        <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
          <App />
        </ClerkProvider>
      </Router>
    ) : (
      <ClerkSetupGuide />
    )}
  </StrictMode>
);
