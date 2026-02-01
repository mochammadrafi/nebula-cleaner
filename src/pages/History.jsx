import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  History as HistoryIcon,
  Folder,
  Grid3x3,
  Trash2,
  RefreshCw,
  Calendar,
  HardDrive,
  Loader2
} from 'lucide-react';
import Icon3D from '@/components/Icon3D';
import { cn } from '@/lib/utils';

const formatSize = (bytes) => {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + units[i];
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

function History() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [totalDeleted, setTotalDeleted] = useState(0);
  const [filter, setFilter] = useState('all'); // 'all', 'cache', 'applications', 'deletes'

  useEffect(() => {
    loadHistory(false);
  }, []);

  const loadHistory = async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      }
      setError(null);

      const historyData = await window.electronAPI.getScanHistory(100);
      setHistory(historyData);

      const totalData = await window.electronAPI.getTotalDeleted();
      setTotalDeleted(totalData.totalDeleted || 0);
    } catch (err) {
      console.error('Error loading history:', err);
      setError('Failed to load history');
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'cache':
        return (
          <Icon3D variant="accent" size="sm">
            <Folder strokeWidth={2} />
          </Icon3D>
        );
      case 'applications':
        return (
          <Icon3D variant="blue" size="sm">
            <Grid3x3 strokeWidth={2} />
          </Icon3D>
        );
      case 'cache-delete':
      case 'applications-delete':
        return (
          <Icon3D variant="red" size="sm">
            <Trash2 strokeWidth={2} />
          </Icon3D>
        );
      default:
        return (
          <Icon3D variant="accent" size="sm">
            <HistoryIcon strokeWidth={2} />
          </Icon3D>
        );
    }
  };

  const getTypeLabel = (type) => {
    switch (type) {
      case 'cache':
        return 'Cache scan';
      case 'applications':
        return 'Applications scan';
      case 'cache-delete':
        return 'Cache deletion';
      case 'applications-delete':
        return 'App data deletion';
      default:
        return type;
    }
  };

  const filteredHistory = history.filter(item => {
    if (filter === 'all') return true;
    if (filter === 'scans') return item.type === 'cache' || item.type === 'applications';
    if (filter === 'deletes') return item.type === 'cache-delete' || item.type === 'applications-delete';
    return item.type === filter;
  });

  const stats = {
    totalScans: history.filter(h => h.type === 'cache' || h.type === 'applications').length,
    totalDeletes: history.filter(h => h.type === 'cache-delete' || h.type === 'applications-delete').length,
    cacheScans: history.filter(h => h.type === 'cache').length,
    appScans: history.filter(h => h.type === 'applications').length,
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <div className="space-y-4">
        <div>
          <h2 className="text-3xl font-semibold text-[hsl(var(--macos-text-primary))] tracking-tight">
            Activity History
          </h2>
          <p className="text-sm text-[hsl(var(--macos-text-secondary))] mt-1 max-w-xl">
            Past scans and deletions with date and size. Use the filters to show only scans or only deletions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="macos-card p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[hsl(var(--macos-text-secondary))] mb-1">
                  Activity overview
                </p>
                <p className="text-xs text-[hsl(var(--macos-text-tertiary))] mb-2">
                  Count of scan and delete actions
                </p>
                <div className="flex gap-6">
                  <div>
                    <p className="text-2xl font-bold text-[hsl(var(--macos-text-primary))]">
                      {stats.totalScans}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--macos-text-tertiary))] font-bold" title="Cache scans + application scans">
                      Scans
                    </p>
                  </div>
                  <div className="w-px h-8 bg-[hsl(var(--macos-separator))] self-center"></div>
                  <div>
                    <p className="text-2xl font-bold text-[hsl(var(--macos-red))]">
                      {stats.totalDeletes}
                    </p>
                    <p className="text-[10px] uppercase tracking-wider text-[hsl(var(--macos-text-tertiary))] font-bold" title="Cache or app data deletions">
                      Deletes
                    </p>
                  </div>
                </div>
              </div>
              <Icon3D variant="accent" size="lg">
                <HistoryIcon strokeWidth={2} />
              </Icon3D>
            </div>

            <Button
              onClick={() => loadHistory(true)}
              disabled={loading}
              className="w-full macos-button-primary text-base py-6"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-5 w-5" />
                  Refresh history
                </>
              )}
            </Button>
          </div>

          <div className="macos-card p-6 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 flex flex-col justify-between">
            <div className="flex items-start justify-between mb-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-[hsl(var(--macos-text-secondary))]">
                  Disk space reclaimed
                </p>
                <p className="text-3xl font-bold text-[hsl(var(--macos-green))]">
                  {formatSize(totalDeleted)}
                </p>
                <p className="text-xs text-[hsl(var(--macos-text-tertiary))]">
                  Total freed by all deletions in Nebula
                </p>
              </div>
              <Icon3D variant="green" size="lg">
                <HardDrive strokeWidth={2} />
              </Icon3D>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-[hsl(var(--macos-text-secondary))]" title="Cache Cleaner scans">Cache scans</span>
                <span className="font-semibold text-[hsl(var(--macos-text-primary))]">{stats.cacheScans} sessions</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[hsl(var(--macos-text-secondary))]" title="Applications page scans">App scans</span>
                <span className="font-semibold text-[hsl(var(--macos-text-primary))]">{stats.appScans} sessions</span>
              </div>
              <div className="pt-2 border-t border-[hsl(var(--macos-separator))] flex justify-between text-xs font-medium text-[hsl(var(--macos-text-tertiary))]">
                <span>Sum of all deletions over time</span>
                <span>All sessions</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="macos-card p-4 border-[hsl(var(--macos-red))] bg-red-50 dark:bg-red-900/20">
          <p className="text-sm text-[hsl(var(--macos-red))]">{error}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[hsl(var(--macos-text-tertiary))] mr-1">Filter:</span>
        <Button
          variant={filter === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('all')}
          className={cn(
            filter === 'all' ? 'macos-button-primary' : 'macos-button-secondary'
          )}
          title="Show all entries"
        >
          All
        </Button>
        <Button
          variant={filter === 'scans' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('scans')}
          className={cn(
            filter === 'scans' ? 'macos-button-primary' : 'macos-button-secondary'
          )}
          title="Cache scans and application scans only"
        >
          <HistoryIcon className="mr-1.5 h-3.5 w-3.5" />
          Scans
        </Button>
        <Button
          variant={filter === 'deletes' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('deletes')}
          className={cn(
            filter === 'deletes' ? 'macos-button-primary' : 'macos-button-secondary'
          )}
          title="Cache and app data deletions only"
        >
          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
          Deletions
        </Button>
      </div>

      {filteredHistory.length === 0 ? (
        <div className="macos-card p-16 text-center">
          <div className="mx-auto mb-6 flex justify-center">
            <Icon3D variant="accent" size="2xl">
              <HistoryIcon strokeWidth={2} />
            </Icon3D>
          </div>
          <h3 className="text-xl font-semibold text-[hsl(var(--macos-text-primary))] mb-2">
            No history yet
          </h3>
          <p className="text-sm text-[hsl(var(--macos-text-secondary))] max-w-md mx-auto">
            {filter === 'all'
              ? 'Run a cache scan (Cache Cleaner) or an application scan (Applications) to see entries here. Each scan and each deletion is recorded with date and size.'
              : filter === 'scans'
                ? 'No scan entries yet. Use Cache Cleaner or Applications to run a scan.'
                : 'No deletion entries yet. Delete cache or app data to see them here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredHistory.map((item) => (
              <div key={item.id} className="macos-card p-5">
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-center">
                    {getTypeIcon(item.type)}
                  </div>

                  <div className="flex-1 min-w-0 pt-1">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <h4 className="font-semibold text-base text-[hsl(var(--macos-text-primary))] mb-1">
                          {getTypeLabel(item.type)}
                        </h4>
                        <p className="text-xs text-[hsl(var(--macos-text-tertiary))] flex items-center gap-1.5">
                          <Calendar className="h-3 w-3" />
                          {formatDate(item.timestamp)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {item.type === 'cache' && item.data && (
                        <div className="flex flex-wrap gap-3 text-sm">
                          <span className="text-[hsl(var(--macos-text-secondary))]">
                            {item.data.itemsCount || 0} items found
                          </span>
                          {item.data.totalSize > 0 && (
                            <span className="font-semibold text-[hsl(var(--macos-accent))]">
                              {formatSize(item.data.totalSize)}
                            </span>
                          )}
                        </div>
                      )}
                      {item.type === 'applications' && item.data && (
                        <div className="flex flex-wrap gap-3 text-sm">
                          <span className="text-[hsl(var(--macos-text-secondary))]">
                            {item.data.applicationsCount || 0} applications
                          </span>
                          {item.data.totalSize > 0 && (
                            <span className="font-semibold text-[hsl(var(--macos-accent))]">
                              Total: {formatSize(item.data.totalSize)}
                            </span>
                          )}
                        </div>
                      )}
                      {(item.type === 'cache-delete' || item.type === 'applications-delete') && item.data && (
                        <div className="flex flex-wrap gap-3 text-sm">
                          <span className="font-semibold text-[hsl(var(--macos-red))] flex items-center gap-1.5">
                            <Trash2 className="h-3.5 w-3.5" />
                            Deleted: {formatSize(item.data.deletedSize || 0)}
                          </span>
                          {item.data.appName && (
                            <span className="text-[hsl(var(--macos-text-secondary))]">
                              App: {item.data.appName}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default History;
