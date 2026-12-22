import { useMemo } from 'react';

export interface VerificationStatusResult {
  isFullyActive: boolean;
  isDueSoon: boolean;
  isExpired: boolean;
  nextDueFormatted: string;
  daysRemaining: number;
  status: 'ACTIVE' | 'DUE_SOON' | 'EXPIRED' | 'UNVERIFIED';
}

export function useVerificationStatus(verifiedAt?: string | number | Date | null): VerificationStatusResult {
  return useMemo(() => {
    if (!verifiedAt) {
      return {
        isFullyActive: false,
        isDueSoon: false,
        isExpired: true,
        nextDueFormatted: 'Immediate',
        daysRemaining: 0,
        status: 'UNVERIFIED'
      };
    }

    const lastVerified = new Date(verifiedAt);
    if (isNaN(lastVerified.getTime())) {
      return {
        isFullyActive: false,
        isDueSoon: false,
        isExpired: true,
        nextDueFormatted: 'Immediate',
        daysRemaining: 0,
        status: 'UNVERIFIED'
      };
    }

    const now = new Date();

    // 6 months = approx 180 days
    const nextDue = new Date(lastVerified.getTime());
    nextDue.setDate(nextDue.getDate() + 180);

    // Grace period window (e.g., alert 14 days before expiration)
    const gracePeriodStart = new Date(nextDue.getTime());
    gracePeriodStart.setDate(gracePeriodStart.getDate() - 14);

    const isExpired = now >= nextDue;
    const isDueSoon = now >= gracePeriodStart && !isExpired;
    const isFullyActive = now < gracePeriodStart;

    const daysRemaining = Math.max(0, Math.ceil((nextDue.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

    return {
      isFullyActive,
      isDueSoon,
      isExpired,
      nextDueFormatted: nextDue.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      daysRemaining,
      status: isExpired ? 'EXPIRED' : isDueSoon ? 'DUE_SOON' : 'ACTIVE'
    };
  }, [verifiedAt]);
}

export default useVerificationStatus;
