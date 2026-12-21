import React from 'react';
import { AlertTriangle, ShieldAlert, CreditCard, RefreshCw, XCircle, ArrowLeft, LifeBuoy } from 'lucide-react';

export type ErrorType = 'PAYMENT_FAILED' | 'ESCROW_DISPUTE' | 'WALLET_ERROR' | 'ORDER_CANCEL_FAILED' | 'GENERIC_CRITICAL';

export interface ActionErrorModalProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  errorType?: ErrorType;
  errorCode?: string;
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  onClose?: () => void;
  supportLink?: string;
}

export const ActionErrorModal: React.FC<ActionErrorModalProps> = ({
  isOpen,
  title,
  message,
  errorType = 'GENERIC_CRITICAL',
  errorCode,
  primaryActionLabel,
  secondaryActionLabel = 'Dismiss',
  onPrimaryAction,
  onSecondaryAction,
  onClose,
}) => {
  if (!isOpen) return null;

  const handleSecondary = () => {
    if (onSecondaryAction) {
      onSecondaryAction();
    } else if (onClose) {
      onClose();
    }
  };

  const getErrorDetails = () => {
    switch (errorType) {
      case 'PAYMENT_FAILED':
        return {
          icon: <CreditCard className="w-8 h-8 text-rose-600 dark:text-rose-400" />,
          bgColor: 'bg-rose-100 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/60',
          defaultTitle: 'Payment Authorization Failed',
          defaultMessage: 'We were unable to process your payment. Your bank card or wallet was not charged. Please check your funds or retry with an alternative payment method.',
          defaultPrimaryLabel: 'Try Payment Again',
        };
      case 'ESCROW_DISPUTE':
        return {
          icon: <ShieldAlert className="w-8 h-8 text-amber-600 dark:text-amber-400" />,
          bgColor: 'bg-amber-100 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/60',
          defaultTitle: 'Escrow Lock & Conflict Detected',
          defaultMessage: 'The escrow release for this batch was halted due to a compliance verification lock or farmer delivery mismatch. Action is required before funds can be settled.',
          defaultPrimaryLabel: 'Open Dispute Resolution',
        };
      case 'WALLET_ERROR':
        return {
          icon: <XCircle className="w-8 h-8 text-red-600 dark:text-red-400" />,
          bgColor: 'bg-red-100 dark:bg-red-950/60 border-red-200 dark:border-red-800/60',
          defaultTitle: 'Wallet Settlement Failure',
          defaultMessage: 'Your transaction could not be authorized by the FreshChain Smart Contract wallet. Please verify your ledger balance or contact support.',
          defaultPrimaryLabel: 'Retry Transaction',
        };
      case 'ORDER_CANCEL_FAILED':
        return {
          icon: <AlertTriangle className="w-8 h-8 text-orange-600 dark:text-orange-400" />,
          bgColor: 'bg-orange-100 dark:bg-orange-950/60 border-orange-200 dark:border-orange-800/60',
          defaultTitle: 'Order Cancellation Halted',
          defaultMessage: 'This produce dispatch has already been assigned to an active transit rider and cannot be automatically revoked. Direct arbitration is required.',
          defaultPrimaryLabel: 'Contact Logistics Desk',
        };
      default:
        return {
          icon: <AlertTriangle className="w-8 h-8 text-rose-600 dark:text-rose-400" />,
          bgColor: 'bg-rose-100 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/60',
          defaultTitle: 'Critical System Action Error',
          defaultMessage: 'An unexpected failure occurred while processing your request. Please review the details below before proceeding.',
          defaultPrimaryLabel: 'Try Again',
        };
    }
  };

  const details = getErrorDetails();
  const displayTitle = title || details.defaultTitle;
  const displayMessage = message || details.defaultMessage;
  const displayPrimaryLabel = primaryActionLabel || details.defaultPrimaryLabel;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden transform transition-all animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header Visual Bar */}
        <div className="p-6 sm:p-8 text-center flex flex-col items-center">
          <div className={`p-4 rounded-2xl border mb-4 flex items-center justify-center ${details.bgColor} shadow-xs`}>
            {details.icon}
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mb-2">
            {displayTitle}
          </h2>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm mb-4">
            {displayMessage}
          </p>

          {errorCode && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-2">
              <span>Error Code:</span>
              <strong className="text-slate-700 dark:text-slate-200">{errorCode}</strong>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="p-6 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
          {onPrimaryAction && (
            <button
              onClick={onPrimaryAction}
              type="button"
              className="w-full py-3 px-4 bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-rose-600/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{displayPrimaryLabel}</span>
            </button>
          )}

          <button
            onClick={handleSecondary}
            type="button"
            className="w-full py-3 px-4 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/80 active:scale-[0.98] text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl border border-slate-200 dark:border-slate-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-slate-400" />
            <span>{secondaryActionLabel}</span>
          </button>

          <div className="mt-1 text-center">
            <button 
              type="button"
              onClick={() => alert('FreshChain Support Desk: support@freshchain.ng')}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
            >
              <LifeBuoy className="w-3 h-3" /> Need help? Contact FreshChain Dispute Desk
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
