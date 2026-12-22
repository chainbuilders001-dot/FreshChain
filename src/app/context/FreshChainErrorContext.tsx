import React, { createContext, useContext, useState, useCallback } from 'react';

export type ErrorLayer = 'consumer' | 'farmer' | 'rider' | 'system';
export type ErrorSeverity = 'error' | 'warning';

export interface StructuredFreshChainError {
  code?: string;
  title: string;
  reason: string;
  actionCta: string;
  secondaryCta?: string;
  layer: ErrorLayer;
  severity: ErrorSeverity;
  rawDetails?: string;
}

/**
 * Utility function that translates raw API, blockchain, database or network error codes
 * into user-friendly, structured UX error objects complying with FreshChain guidelines.
 */
export function formatFreshChainError(err: any, fallbackLayer: ErrorLayer = 'system'): StructuredFreshChainError {
  if (typeof err === 'object' && err !== null && 'title' in err && 'reason' in err && 'actionCta' in err) {
    return {
      layer: fallbackLayer,
      severity: 'error',
      ...err,
    };
  }

  const rawMsg = String(err?.message || err?.code || err || '').toUpperCase();

  // 1. Consumer Layer Mappings
  if (
    rawMsg.includes('PAYMENT') ||
    rawMsg.includes('ESCROW') ||
    rawMsg.includes('CARD') ||
    rawMsg.includes('DECLINED') ||
    rawMsg.includes('INSUFFICIENT_FUNDS')
  ) {
    return {
      code: 'ERR_CONSUMER_ESCROW_PAYMENT',
      title: 'Payment Authorization Failed',
      reason: 'Your bank or card provider declined the transaction. No funds have left your escrow wallet.',
      actionCta: 'Try Another Payment Method',
      secondaryCta: 'Top Up Wallet',
      layer: 'consumer',
      severity: 'error',
      rawDetails: String(err?.message || err),
    };
  }

  if (
    rawMsg.includes('FILE_TOO_LARGE') ||
    rawMsg.includes('DISPUTE') ||
    rawMsg.includes('EVIDENCE') ||
    rawMsg.includes('UPLOAD') ||
    rawMsg.includes('5MB')
  ) {
    return {
      code: 'ERR_CONSUMER_QUALITY_DISPUTE_UPLOAD',
      title: 'Evidence Upload Failed',
      reason: 'The photo of the produce exceeds the 5MB file limit or connection was interrupted.',
      actionCta: 'Compress & Re-upload Photo',
      layer: 'consumer',
      severity: 'error',
      rawDetails: String(err?.message || err),
    };
  }

  // 2. Farmer Layer Mappings
  if (
    rawMsg.includes('INVENTORY') ||
    rawMsg.includes('HARVEST') ||
    rawMsg.includes('SYNC') ||
    rawMsg.includes('OFFLINE_SIGNAL') ||
    rawMsg.includes('LISTING_SYNC')
  ) {
    return {
      code: 'ERR_FARMER_LISTING_SYNC',
      title: 'Listing Synchronization Failed',
      reason: 'Unable to update harvest inventory due to low offline signal or network timeout.',
      actionCta: 'Retry Sync',
      secondaryCta: 'Save to Offline Drafts',
      layer: 'farmer',
      severity: 'error',
      rawDetails: String(err?.message || err),
    };
  }

  if (
    rawMsg.includes('SETTLEMENT') ||
    rawMsg.includes('PAYOUT') ||
    rawMsg.includes('BANK') ||
    rawMsg.includes('VERIFICATION') ||
    rawMsg.includes('GATEWAY')
  ) {
    return {
      code: 'ERR_FARMER_SETTLEMENT_PAYOUT',
      title: 'Settlement Payout Pending',
      reason: 'Bank account details could not be verified by the payout gateway.',
      actionCta: 'Update Bank Account Information',
      layer: 'farmer',
      severity: 'warning',
      rawDetails: String(err?.message || err),
    };
  }

  // 3. Rider / Logistics Layer Mappings
  if (
    rawMsg.includes('QR') ||
    rawMsg.includes('PROVENANCE') ||
    rawMsg.includes('SCAN') ||
    rawMsg.includes('UNRECOGNIZED_HASH') ||
    rawMsg.includes('BATCH')
  ) {
    return {
      code: 'ERR_RIDER_QR_PROVENANCE_SCAN',
      title: 'Unrecognized FreshChain QR Code',
      reason: 'This QR code hash does not match any active batch registered in the immutable ledger.',
      actionCta: 'Rescan QR Code',
      secondaryCta: 'Report Missing Batch',
      layer: 'rider',
      severity: 'error',
      rawDetails: String(err?.message || err),
    };
  }

  if (
    rawMsg.includes('IOT') ||
    rawMsg.includes('TELEMETRY') ||
    rawMsg.includes('SENSOR') ||
    rawMsg.includes('BLUETOOTH') ||
    rawMsg.includes('LOGGER')
  ) {
    return {
      code: 'ERR_RIDER_IOT_TELEMETRY_DISCONNECT',
      title: 'Sensor Sync Disconnected',
      reason: 'Bluetooth/IoT temperature logger connection lost during transit.',
      actionCta: 'Reconnect IoT Sensor',
      layer: 'rider',
      severity: 'warning',
      rawDetails: String(err?.message || err),
    };
  }

  // Fallback default system error
  return {
    code: 'ERR_SYSTEM_GENERAL',
    title: 'Operation Temporarily Unavailable',
    reason: 'FreshChain node network experienced a brief timeout. Your saved state remains secure.',
    actionCta: 'Retry Operation',
    layer: fallbackLayer,
    severity: 'error',
    rawDetails: String(err?.message || err),
  };
}

interface FreshChainErrorContextType {
  currentError: StructuredFreshChainError | null;
  currentBanner: StructuredFreshChainError | null;
  triggerError: (err: any, actionCallback?: () => void, layer?: ErrorLayer) => void;
  triggerWarning: (err: any, actionCallback?: () => void, layer?: ErrorLayer) => void;
  clearError: () => void;
  clearBanner: () => void;
  onActionClick: () => void;
  onSecondaryActionClick?: () => void;
}

const FreshChainErrorContext = createContext<FreshChainErrorContextType>({
  currentError: null,
  currentBanner: null,
  triggerError: () => {},
  triggerWarning: () => {},
  clearError: () => {},
  clearBanner: () => {},
  onActionClick: () => {},
});

export const useFreshChainError = () => useContext(FreshChainErrorContext);

interface ProviderProps {
  children: React.ReactNode;
}

export const FreshChainErrorProvider: React.FC<ProviderProps> = ({ children }) => {
  const [currentError, setCurrentError] = useState<StructuredFreshChainError | null>(null);
  const [currentBanner, setCurrentBanner] = useState<StructuredFreshChainError | null>(null);
  const [actionCallback, setActionCallback] = useState<(() => void) | null>(null);

  const triggerError = useCallback((err: any, onAction?: () => void, layer: ErrorLayer = 'system') => {
    const formatted = formatFreshChainError(err, layer);
    formatted.severity = 'error';
    setCurrentError(formatted);
    if (onAction) setActionCallback(() => onAction);
  }, []);

  const triggerWarning = useCallback((err: any, onAction?: () => void, layer: ErrorLayer = 'system') => {
    const formatted = formatFreshChainError(err, layer);
    formatted.severity = 'warning';
    setCurrentBanner(formatted);
    if (onAction) setActionCallback(() => onAction);
  }, []);

  const clearError = useCallback(() => {
    setCurrentError(null);
    setActionCallback(null);
  }, []);

  const clearBanner = useCallback(() => {
    setCurrentBanner(null);
  }, []);

  const handleActionClick = useCallback(() => {
    if (actionCallback) {
      actionCallback();
    }
    clearError();
    clearBanner();
  }, [actionCallback, clearError, clearBanner]);

  return (
    <FreshChainErrorContext.Provider
      value={{
        currentError,
        currentBanner,
        triggerError,
        triggerWarning,
        clearError,
        clearBanner,
        onActionClick: handleActionClick,
      }}
    >
      {children}
    </FreshChainErrorContext.Provider>
  );
};
