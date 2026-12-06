import React from 'react';
import { WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { Button } from '../ui/Button';

interface OfflineSyncBannerProps {
  isOnline: boolean;
  pendingCount: number;
  onManualSync: () => void;
  isSyncing: boolean;
}

export const OfflineSyncBanner: React.FC<OfflineSyncBannerProps> = ({
  isOnline,
  pendingCount,
  onManualSync,
  isSyncing,
}) => {
  if (isOnline && pendingCount === 0) return null;

  return (
    <div className={`w-full px-4 sm:px-6 lg:px-8 py-2.5 text-xs font-medium border-b flex items-center justify-between transition-colors shrink-0 ${
      !isOnline
        ? 'bg-amber-500/15 border-amber-200 text-amber-900'
        : 'bg-emerald-500/15 border-emerald-200 text-emerald-900'
    }`}>
      <div className="flex items-center gap-2">
        {!isOnline ? (
          <WifiOff className="w-4 h-4 text-amber-600 animate-pulse shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        )}
        <span>
          {!isOnline
            ? `Offline Mode Active — You can continue recording attendance, grades, and drafts locally. (${pendingCount} changes queued)`
            : `Internet connection restored. ${pendingCount} pending local updates queued for synchronization.`}
        </span>
      </div>

      {pendingCount > 0 && isOnline && (
        <Button
          size="xs"
          variant="primary"
          onClick={onManualSync}
          isLoading={isSyncing}
          leftIcon={<RefreshCw className="w-3 h-3" />}
          className="ml-3 shrink-0"
        >
          Sync Now ({pendingCount})
        </Button>
      )}
    </div>
  );
};
