import { useMemo } from 'react';

export function useRiderComplianceExpiry(
  verifiedAt?: string | number | Date | null,
  simulatedStateOverride: 'EXPIRED' | 'ACTIVE' | null = null
) {
  return useMemo(() => {
    // If dev simulator button is active, let it override
    if (simulatedStateOverride === 'EXPIRED') return { isExpired: true };
    if (simulatedStateOverride === 'ACTIVE') return { isExpired: false };

    if (!verifiedAt) return { isExpired: true };

    const lastVerified = new Date(verifiedAt);
    if (isNaN(lastVerified.getTime())) return { isExpired: true };

    const now = new Date();

    const nextDue = new Date(lastVerified);
    nextDue.setDate(nextDue.getDate() + 180);

    return { isExpired: now >= nextDue };
  }, [verifiedAt, simulatedStateOverride]);
}

export default useRiderComplianceExpiry;
