import React from 'react';
import { FarmerDashboardSkeleton } from './FarmerDashboardSkeleton';
import { MarketplaceGridSkeleton } from './MarketplaceGridSkeleton';
import { RiderDispatchSkeleton } from './RiderDispatchSkeleton';
import { CropScannerSkeleton } from './CropScannerSkeleton';
import { FarmerWalletSkeleton } from './FarmerWalletSkeleton';
import { ColdStorageSkeleton } from './ColdStorageSkeleton';
import { TraceabilityPassportSkeleton } from './TraceabilityPassportSkeleton';
import { RescueFoodSkeleton } from './RescueFoodSkeleton';
import { HealthLayerSkeleton } from './HealthLayerSkeleton';
import { USSDSyncSkeleton } from './USSDSyncSkeleton';

export interface FreshChainSkeletonProps {
  userRole?: 'FARMER' | 'RIDER' | 'CONSUMER' | 'AGRO_AGENT' | 'LOGISTICS' | string;
  viewMode?: 'dashboard' | 'scanner' | 'wallet' | 'marketplace' | 'dispatch' | 'coldstorage' | 'rescue' | 'traceability' | 'health' | 'ussd' | string;
}

export const FreshChainSkeletonView: React.FC<FreshChainSkeletonProps> = ({
  userRole = 'FARMER',
  viewMode,
}) => {
  if (viewMode) {
    switch (viewMode.toLowerCase()) {
      case 'scanner':
        return <CropScannerSkeleton />;
      case 'wallet':
        return <FarmerWalletSkeleton />;
      case 'dispatch':
        return <RiderDispatchSkeleton />;
      case 'coldstorage':
        return <ColdStorageSkeleton />;
      case 'marketplace':
        return <MarketplaceGridSkeleton />;
      case 'traceability':
        return <TraceabilityPassportSkeleton />;
      case 'rescue':
        return <RescueFoodSkeleton />;
      case 'health':
        return <HealthLayerSkeleton />;
      case 'ussd':
        return <USSDSyncSkeleton />;
      case 'dashboard':
      default:
        break;
    }
  }

  // Fallback by role
  switch (userRole.toUpperCase()) {
    case 'RIDER':
    case 'LOGISTICS':
      return <RiderDispatchSkeleton />;
    case 'CONSUMER':
      return <MarketplaceGridSkeleton />;
    case 'FARMER':
    case 'AGRO_AGENT':
    default:
      return <FarmerDashboardSkeleton />;
  }
};

export default FreshChainSkeletonView;
