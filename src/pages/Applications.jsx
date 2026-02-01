import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { RefreshCw, Grid3x3, Folder, Loader2, Trash2, Info, HardDrive, Search, X, CheckCircle2, ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import Icon3D from '@/components/Icon3D';
import { cn } from '@/lib/utils';

const formatSize = (bytes) => {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + units[i];
};

const STORAGE_KEY = 'nebula_applications_data';

function Applications() {
  const [loading, setLoading] = useState(false);
  const [applications, setApplications] = useState([]);
  const [totalSize, setTotalSize] = useState(0);
  const [totalBundleSize, setTotalBundleSize] = useState(0);
  const [totalDataSize, setTotalDataSize] = useState(0);
  const [error, setError] = useState(null);
  const [lastScan, setLastScan] = useState(null);
  const [selectedApp, setSelectedApp] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteResult, setDeleteResult] = useState(null);
  const [detailError, setDetailError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [totalDeleted, setTotalDeleted] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const savedData = localStorage.getItem(STORAGE_KEY);
        if (savedData) {
          const parsed = JSON.parse(savedData);
          if (parsed.applications && Array.isArray(parsed.applications)) {
            setApplications(parsed.applications);
            setTotalSize(parsed.totalSize || 0);
            setTotalBundleSize(parsed.totalBundleSize || 0);
            setTotalDataSize(parsed.totalDataSize || 0);
            setLastScan(parsed.lastScan || null);
          }
        }
        const totalData = await window.electronAPI.getTotalDeleted();
        setTotalDeleted(totalData.totalDeleted || 0);
      } catch (err) {
        console.error('Error loading saved applications data:', err);
      }
    };
    loadData();
  }, []);

  const scanApplications = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await window.electronAPI.scanApplications();

      if (!result.success) {
        setError(result.error || 'Failed to scan applications');
        return;
      }

      const scanTime = result.lastScan || new Date().toISOString();
      setApplications(result.applications);
      setTotalSize(result.totalSize || 0);
      setTotalBundleSize(result.totalBundleSize || 0);
      setTotalDataSize(result.totalDataSize || 0);
      setLastScan(scanTime);
      const totalData = await window.electronAPI.getTotalDeleted();
      setTotalDeleted(totalData.totalDeleted || 0);
      try {
        const dataToSave = {
          applications: result.applications,
          totalSize: result.totalSize || 0,
          totalBundleSize: result.totalBundleSize || 0,
          totalDataSize: result.totalDataSize || 0,
          lastScan: scanTime
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
      } catch (err) {
        console.error('Error saving applications data:', err);
      }
    } catch (error) {
      console.error('Error scanning applications:', error);
      setError('Failed to scan applications');
    } finally {
      setLoading(false);
    }
  };

  const openDetails = (app) => {
    setSelectedApp(app);
    setDeleteResult(null);
    setDetailError(null);
    setDetailOpen(true);
  };

  const closeDetails = () => {
    if (deleteLoading) return;
    setDetailOpen(false);
    setSelectedApp(null);
    setDeleteResult(null);
    setDetailError(null);
  };

  const handleDeleteAppData = async () => {
    if (!selectedApp) return;

    try {
      setDeleteLoading(true);
      setDetailError(null);

      const result = await window.electronAPI.deleteApplicationData({
        name: selectedApp.name,
        bundleId: selectedApp.bundleId,
      });

      if (!result.success) {
        setDetailError(result.error || 'Failed to delete application data');
        setDeleteLoading(false);
        return;
      }

      setDeleteResult(result);
      setTotalDeleted(result.totalDeleted || 0);
      try {
        const savedData = localStorage.getItem(STORAGE_KEY);
        if (savedData) {
          const parsed = JSON.parse(savedData);
          const updatedApplications = parsed.applications.map(app => {
            if (app.path === selectedApp.path ||
              (app.bundleId && app.bundleId === selectedApp.bundleId) ||
              (app.name === selectedApp.name && !app.bundleId && !selectedApp.bundleId)) {
              return {
                ...app,
                dataSize: 0,
                totalSize: app.bundleSize || app.size || 0,
                dataBreakdown: {
                  applicationSupport: 0,
                  caches: 0,
                  containers: 0,
                  preferences: 0,
                  logs: 0,
                  savedState: 0,
                  groupContainers: 0
                }
              };
            }
            return app;
          });

          const newTotalDataSize = updatedApplications.reduce((sum, app) => sum + (app.dataSize || 0), 0);
          const newTotalSize = updatedApplications.reduce((sum, app) => sum + (app.totalSize || app.size || 0), 0);

          const dataToSave = {
            applications: updatedApplications,
            totalSize: newTotalSize,
            totalBundleSize: parsed.totalBundleSize || 0,
            totalDataSize: newTotalDataSize,
            lastScan: parsed.lastScan
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));

          setApplications(updatedApplications);
          setTotalDataSize(newTotalDataSize);
          setTotalSize(newTotalSize);
        }
      } catch (err) {
        console.error('Error updating saved data after deletion:', err);
      }
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        closeDetails();
      }, 2000);
    } catch (err) {
      console.error('Error deleting application data:', err);
      setDetailError('Failed to delete application data');
    } finally {
      setDeleteLoading(false);
    }
  };


  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <Dialog open={detailOpen && !!selectedApp} onOpenChange={(open) => {
        if (!open && !deleteLoading) closeDetails();
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedApp ? selectedApp.name : 'Application Details'}
            </DialogTitle>
            <DialogDescription asChild>
              <div>
                {selectedApp?.bundleId && <span className="font-mono text-xs block mb-1">{selectedApp.bundleId}</span>}
                <span>See where space is used and optionally clear this app’s caches and support files. The app stays installed.</span>
              </div>
            </DialogDescription>
          </DialogHeader>

          {selectedApp && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant="default">
                  Bundle: {formatSize(selectedApp.bundleSize || selectedApp.size || 0)}
                </Badge>
                <Badge variant="outline" className="border-orange-500 text-orange-600">
                  Data: {formatSize(selectedApp.dataSize || 0)}
                </Badge>
                <Badge variant="destructive">
                  Total: {formatSize(selectedApp.totalSize || selectedApp.size || 0)}
                </Badge>
              </div>

              <Separator />

              <div>
                <h4 className="text-sm font-bold mb-2">Data breakdown</h4>
                <p className="text-xs text-[hsl(var(--macos-text-tertiary))] mb-2">
                  Sizes for Library folders used by this app. Deleting frees space; the app may recreate data when used again.
                </p>
                <div className="space-y-2">
                  {[
                    { label: 'Application Support', key: 'applicationSupport', hint: 'Support files and app data' },
                    { label: 'Caches', key: 'caches', hint: 'Temporary cache files' },
                    { label: 'Containers', key: 'containers', hint: 'Sandboxed app data' },
                    { label: 'Preferences', key: 'preferences', hint: 'Plist preference files' },
                    { label: 'Logs', key: 'logs', hint: 'Log files' },
                    { label: 'Saved Application State', key: 'savedState', hint: 'Window/state restore' },
                    { label: 'Group Containers', key: 'groupContainers', hint: 'Shared container data' },
                  ].map((item) => (
                    <div key={item.key} className="flex justify-between items-center text-sm py-1.5 px-2" title={item.hint}>
                      <span className="text-[hsl(var(--macos-text-primary))]">{item.label}</span>
                      <span className="text-[hsl(var(--macos-text-tertiary))] font-mono text-xs">
                        {formatSize(selectedApp.dataBreakdown?.[item.key] ?? 0)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {detailError && (
                <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20">
                  <p className="text-sm text-destructive">{detailError}</p>
                </div>
              )}

              {showSuccess && deleteResult && (
                <div className="p-3 rounded-md bg-green-50 border border-green-200">
                  <p className="text-sm font-semibold text-green-700">
                    ✓ Successfully deleted {formatSize(deleteResult.totalDeletedData || 0)}
                  </p>
                </div>
              )}

              {deleteResult && !showSuccess && (
                <div className="p-3 rounded-md bg-green-50 border border-green-200">
                  <p className="text-sm text-green-700">
                    Deleted data: {formatSize(deleteResult.totalDeletedData || 0)}
                  </p>
                </div>
              )}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={closeDetails}
                  disabled={deleteLoading || showSuccess}
                >
                  {showSuccess ? 'Closing...' : 'Close'}
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeleteAppData}
                  disabled={deleteLoading || showSuccess}
                  className="bg-[hsl(var(--macos-red))] hover:bg-[hsl(var(--macos-red))]/90 text-white"
                >
                  {deleteLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Deleting...
                    </>
                  ) : showSuccess ? (
                    <>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Deleted
                    </>
                  ) : (
                    <>
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete App Data
                    </>
                  )}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {error && (
        <div className="macos-card p-4 border-[hsl(var(--macos-red))] bg-red-50 dark:bg-red-900/20">
          <p className="text-sm text-[hsl(var(--macos-red))]">{error}</p>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <h2 className="text-3xl font-semibold text-[hsl(var(--macos-text-primary))] tracking-tight">
            Applications
          </h2>
          <p className="text-sm text-[hsl(var(--macos-text-secondary))] mt-1 max-w-xl">
            Lists apps from /Applications and your user Applications. Shows bundle + user data size; you can clear an app’s data without uninstalling it.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="macos-card p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[hsl(var(--macos-text-secondary))]">
                  Installed apps
                </p>
                <p className="text-2xl font-bold text-[hsl(var(--macos-text-primary))]">
                  {applications.length}
                </p>
                <p className="text-xs text-[hsl(var(--macos-text-tertiary))]">
                  {applications.length > 0
                    ? `Last scan: ${lastScan ? new Date(lastScan).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}`
                    : 'Run a scan to see apps and sizes'}
                </p>
              </div>
              <Icon3D variant="accent" size="lg">
                <Grid3x3 strokeWidth={2} />
              </Icon3D>
            </div>
            <Button
              onClick={scanApplications}
              disabled={loading}
              className="w-full macos-button-primary text-base py-6"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-5 w-5" />
                  {applications.length > 0 ? 'Refresh Scan' : 'Scan Applications'}
                </>
              )}
            </Button>
          </div>

          <div className="macos-card p-6 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-[hsl(var(--macos-text-secondary))]">
                  Storage summary
                </p>
                <p className="text-3xl font-bold text-[hsl(var(--macos-text-primary))]">
                  {formatSize(totalSize)}
                </p>
                <p className="text-xs text-[hsl(var(--macos-text-tertiary))]">
                  Combined size of all scanned apps
                </p>
              </div>
              <Icon3D variant="blue" size="lg">
                <HardDrive strokeWidth={2} />
              </Icon3D>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[hsl(var(--macos-text-secondary))]" title="App binaries and frameworks">Application Support</span>
                <span className="font-semibold text-[hsl(var(--macos-text-primary))]">{formatSize(totalBundleSize)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[hsl(var(--macos-text-secondary))]" title="Caches, containers, logs, saved state">User data & cache</span>
                <span className="font-semibold text-orange-600 dark:text-orange-400">{formatSize(totalDataSize)}</span>
              </div>
              <div className="pt-2 mt-2 border-t border-[hsl(var(--macos-separator))] flex items-center justify-between text-sm font-medium">
                <span className="text-[hsl(var(--macos-text-secondary))]" title="Total freed by deletions in Nebula">Total space freed</span>
                <span className="font-bold text-[hsl(var(--macos-green))]">{formatSize(totalDeleted)}</span>
              </div>
            </div>
          </div>
        </div>

        {applications.length > 0 && !loading && (
          <div className="macos-card p-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-[hsl(var(--macos-text-tertiary))]" />
              <Input
                type="text"
                placeholder="Search by app name or bundle ID (e.g. com.apple.Safari)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-9 border-none bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-7 w-7 p-0"
                  onClick={() => setSearchQuery('')}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        )}

        {!loading && applications.length > 0 && (() => {
          const filteredApplications = applications.filter(app => {
            if (!searchQuery.trim()) return true;
            const query = searchQuery.toLowerCase().trim();
            const name = (app.name || '').toLowerCase();
            const bundleId = (app.bundleId || '').toLowerCase();
            return name.includes(query) || bundleId.includes(query);
          });

          return (
            <div className="space-y-4">
              {searchQuery && (
                <div className="text-sm text-[hsl(var(--macos-text-secondary))]">
                  Showing {filteredApplications.length} of {applications.length} applications
                  {filteredApplications.length === 0 && ' — try a different search term'}
                </div>
              )}

              {filteredApplications.length > 0 ? (
                <Accordion type="multiple" className="space-y-3">
                  {filteredApplications.map((app) => (
                    <AccordionItem
                      key={app.path}
                      value={app.path}
                      className="macos-card border-0 overflow-hidden"
                    >
                      <AccordionTrigger className="px-6 py-4 no-underline hover:no-underline [&[data-state=open]>div>h3]:text-[hsl(var(--macos-accent))]">
                        <div className="flex items-center justify-between w-full pr-4">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="flex-shrink-0">
                              <div
                                  className="w-8 h-8 rounded-xl bg-gradient-to-br from-[hsl(var(--macos-accent))] to-blue-600 flex items-center justify-center text-white font-semibold text-sm select-none"
                                  style={{
                                    boxShadow: '0 2px 8px -2px rgba(0,0,0,0.2)',
                                  }}
                                >
                                  {(app.name || '?').charAt(0).toUpperCase()}
                                </div>
                            </div>

                            <div className="flex-1 min-w-0 text-left">
                              <h3 className="font-semibold text-base text-[hsl(var(--macos-text-primary))] transition-colors truncate">
                                {app.name}
                              </h3>
                              {app.bundleId && (
                                <p className="text-xs text-[hsl(var(--macos-text-tertiary))] mt-0.5 truncate">
                                  {app.bundleId}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 ml-4">
                            <Separator orientation="vertical" className="h-6" />
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-sm font-semibold text-[hsl(var(--macos-text-primary))] transition-colors">
                                {formatSize(app.totalSize || app.size || 0)}
                              </span>
                              {app.version && (
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 whitespace-nowrap">
                                  v{app.version}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-6 pb-6 pt-2">
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-[hsl(var(--macos-text-tertiary))]">
                              Size breakdown — expand to see where space is used
                            </p>
                            <div className="grid grid-cols-3 gap-3">
                              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800">
                                <p className="text-xs text-[hsl(var(--macos-text-tertiary))] mb-1" title="App binary and frameworks">Bundle</p>
                                <p className="text-sm font-semibold text-blue-700 dark:text-blue-300 truncate">
                                  {formatSize(app.bundleSize || app.size || 0)}
                                </p>
                              </div>
                              <div className="p-3 rounded-lg bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800">
                                <p className="text-xs text-[hsl(var(--macos-text-tertiary))] mb-1" title="Caches, support, logs, containers">Data</p>
                                <p className="text-sm font-semibold text-orange-700 dark:text-orange-300 truncate">
                                  {formatSize(app.dataSize || 0)}
                                </p>
                              </div>
                              <div className="p-3 rounded-lg bg-purple-50 dark:bg-purple-900/10 border border-purple-200 dark:border-purple-800">
                                <p className="text-xs text-[hsl(var(--macos-text-tertiary))] mb-1">Total</p>
                                <p className="text-sm font-semibold text-purple-700 dark:text-purple-300 truncate">
                                  {formatSize(app.totalSize || app.size || 0)}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2 pt-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openDetails(app)}
                              className="flex-1"
                            >
                              <Info className="mr-2 h-4 w-4" />
                              View Details
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openDetails(app)}
                              className="flex-1 border-[hsl(var(--macos-red))] text-[hsl(var(--macos-red))] hover:bg-[hsl(var(--macos-red))]/10"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete Data
                            </Button>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              ) : (
                <div className="macos-card p-12 text-center">
                  <p className="text-[hsl(var(--macos-text-secondary))]">
                    No applications match &quot;{searchQuery}&quot;. Try a shorter name or part of the bundle ID.
                  </p>
                </div>
              )}
            </div>
          );
        })()}

        {!loading && applications.length === 0 && (
          <div className="macos-card p-16 text-center">
            <div className="mx-auto mb-6 flex justify-center">
              <Icon3D variant="accent" size="2xl">
                <Grid3x3 strokeWidth={2} />
              </Icon3D>
            </div>
            <h3 className="text-xl font-semibold text-[hsl(var(--macos-text-primary))] mb-2">
              No applications scanned yet
            </h3>
            <p className="text-sm text-[hsl(var(--macos-text-secondary))] mb-6 max-w-md mx-auto">
              Run a scan to see apps and how much space they use. You can clear an app’s data without uninstalling it.
            </p>
            <Button onClick={scanApplications} className="macos-button-primary px-8 py-6 text-base">
              <RefreshCw className="mr-2 h-5 w-5" />
              Scan Applications
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Applications;
