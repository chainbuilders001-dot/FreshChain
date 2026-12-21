import React, { Component, ErrorInfo, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { SignIn, SignUp } from '@clerk/clerk-react';
import { Leaf } from 'lucide-react';
import { LanguageToggle } from './ui/LanguageToggle';

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

// Robust fallback wrapper protecting the DOM from unpopulated Clerk attributes
class ClerkErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false
  };

  public static getDerivedStateFromError(_: Error): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Clerk Session Transition Error Boundary Caught:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center max-w-sm mx-auto shadow-sm my-4 transition-all">
          <div className="w-10 h-10 bg-amber-100 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center mx-auto mb-3">
            <Leaf className="w-5 h-5 animate-pulse" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-1">Identity Synchronization</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
            Your secure identity session is syncing. If this screen persists, please tap below to refresh the secure session.
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer"
          >
            Refresh Secure Session
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export function LoginPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md flex flex-col items-center">
        {/* Logo */}
        <div className="text-center mb-8">
          <button 
            type="button" 
            onClick={() => navigate('/')} 
            className="flex items-center justify-center gap-2.5 mb-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 rounded-xl p-1 text-left mx-auto"
            aria-label="Return to FreshChain home page"
          >
            <div className="w-10 h-10 bg-emerald-700 rounded-xl flex items-center justify-center shadow-sm">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">FreshChain</h1>
          </button>
          <p className="text-sm text-gray-500 dark:text-slate-400">Sign in to access your secure farm dashboard or marketplace</p>
        </div>

        {/* Clerk Sign In Component wrapped in Boundary */}
        <div className="w-full flex justify-center mb-6">
          <ClerkErrorBoundary>
            <SignIn 
              routing="path" 
              path="/login" 
              signUpUrl="/signup"
              forceRedirectUrl="/onboarding"
              fallbackRedirectUrl="/onboarding"
            />
          </ClerkErrorBoundary>
        </div>

        {/* Language Toggle */}
        <div className="mt-2 text-center flex items-center justify-center gap-3">
          <LanguageToggle />
        </div>
      </div>
    </div>
  );
}

export function SignUpPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4 py-8">
      <div className="w-full max-w-md flex flex-col items-center">
        {/* Logo */}
        <div className="text-center mb-6">
          <button 
            type="button" 
            onClick={() => navigate('/')} 
            className="flex items-center justify-center gap-2.5 mb-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 rounded-xl p-1 text-left mx-auto"
            aria-label="Return to FreshChain home page"
          >
            <div className="w-10 h-10 bg-emerald-700 rounded-xl flex items-center justify-center shadow-sm">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">FreshChain</h1>
          </button>
          <p className="text-sm text-gray-500 dark:text-slate-400">Create your secure decentralized identity</p>
        </div>

        {/* Clerk Sign Up Component wrapped in Boundary */}
        <div className="w-full flex justify-center mb-6">
          <ClerkErrorBoundary>
            <SignUp 
              routing="path" 
              path="/signup" 
              signInUrl="/login"
              forceRedirectUrl="/onboarding"
              fallbackRedirectUrl="/onboarding"
            />
          </ClerkErrorBoundary>
        </div>

        {/* Language Toggle */}
        <div className="mt-2 text-center flex items-center justify-center gap-3">
          <LanguageToggle />
        </div>
      </div>
    </div>
  );
}
