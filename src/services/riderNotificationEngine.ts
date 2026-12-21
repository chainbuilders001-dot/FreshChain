export interface RiderNotificationPayload {
  id: string;
  type: 'SUCCESS' | 'WARNING' | 'URGENT' | string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export function evaluateRiderNotifications({
  verifiedAt,
  pushToNotificationCenter
}: {
  verifiedAt?: string | number | Date | null;
  pushToNotificationCenter: (notif: RiderNotificationPayload) => void;
}) {
  if (!verifiedAt) return;

  const lastVerified = new Date(verifiedAt);
  if (isNaN(lastVerified.getTime())) return;

  const now = new Date();

  // 180 Days = 6 Months Cycle
  const nextDue = new Date(lastVerified);
  nextDue.setDate(nextDue.getDate() + 180);

  // Grace Period Starts at Day 166 (Month 5.5)
  const gracePeriodStart = new Date(nextDue);
  gracePeriodStart.setDate(gracePeriodStart.getDate() - 14);

  const daysRemaining = Math.ceil((nextDue.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  // MONTH 0 TO 5.5: Silent / Active - Do not clog notification center
  if (now < gracePeriodStart) {
    return;
  } 
  // MONTH 5.5 TO 6: Warning Notification
  else if (now >= gracePeriodStart && now < nextDue) {
    pushToNotificationCenter({
      id: 'rider_compliance_warning',
      type: 'WARNING',
      title: 'Compliance Renewal Approaching',
      message: `Your rider compliance check is due in ${daysRemaining} days. Prepare updated vehicle papers or driver license.`,
      timestamp: new Date().toISOString(),
      read: false
    });
  } 
  // MONTH 6+: Critical Action
  else if (now >= nextDue) {
    pushToNotificationCenter({
      id: 'rider_compliance_expired',
      type: 'URGENT',
      title: 'Action Required: Renew Rider Compliance',
      message: 'Your 6-month compliance window has expired. Upload renewed document proofs to keep receiving high-priority route dispatches.',
      timestamp: new Date().toISOString(),
      read: false
    });
  }
}
