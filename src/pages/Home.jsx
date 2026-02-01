import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Folder, Trash2, Loader2, Shield, Globe, ChevronDown } from 'lucide-react';
import Success from '../components/Success';
import Icon3D from '../components/Icon3D';
import { cn } from '@/lib/utils';

const formatSize = (bytes) => {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + units[i];
};

function Home() {
  const [needsPermission, setNeedsPermission] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [successPage, setSuccessPage] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [lastDeletedSize, setLastDeletedSize] = useState(0);
  const [loading, setLoading] = useState(false);
  const [cacheData, setCacheData] = useState([]);
  const [lastScan, setLastScan] = useState(null);
  const [selected, setSelected] = useState({});
  const [sizeToDelete, setSizeToDelete] = useState(0);
  const [totalDeleted, setTotalDeleted] = useState(0);
  const [error, setError] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const totalData = await window.electronAPI.getTotalDeleted();
        setTotalDeleted(totalData.totalDeleted || 0);

        const history = await window.electronAPI.getScanHistory(10);
        setScanHistory(history.filter(h => h.type === 'cache' || h.type === 'cache-delete'));

        const last = await window.electronAPI.getLastCacheScan();
        if (last?.cacheData?.length && last.lastScan && last.selected) {
          setCacheData(last.cacheData);
          setLastScan(last.lastScan);
          setSelected(last.selected);
          setHasScanned(true);
          let total = 0;
          last.cacheData.forEach(item => {
            item.directories.forEach(dir => {
              if (last.selected[dir.path]) total += dir.size;
            });
          });
          setSizeToDelete(total);
        }
      } catch (err) {
        console.error('Error loading data:', err);
      }
    };
    loadData();
  }, []);

  const scan = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await window.electronAPI.scanCache();

      if (result.error === 'NO_PERMISSION') {
        setNeedsPermission(true);
        setError('Full Disk Access required to scan system directories');
        setLoading(false);
        return;
      }

      setNeedsPermission(false);
      setLastScan(result.lastScan);

      const filteredItems = result.items.map(item => ({
        ...item,
        directories: item.directories.filter(dir => dir.exists)
      }));

      setCacheData(filteredItems);

      const initialSelected = {};
      filteredItems.forEach(item => {
        item.directories.forEach(dir => {
          initialSelected[dir.path] = true;
        });
      });

      setSelected(initialSelected);
      calculateSize(initialSelected, filteredItems);

      await window.electronAPI.saveLastCacheScan({
        cacheData: filteredItems,
        lastScan: result.lastScan,
        selected: initialSelected
      });

      const history = await window.electronAPI.getScanHistory(10);
      setScanHistory(history.filter(h => h.type === 'cache' || h.type === 'cache-delete'));
    } catch (error) {
      console.error('Error scanning cache:', error);
    } finally {
      setLoading(false);
      setHasScanned(true);
    }
  };

  const calculateSize = (selection, items) => {
    let total = 0;
    items.forEach(item => {
      item.directories.forEach(dir => {
        if (selection[dir.path]) {
          total += dir.size;
        }
      });
    });
    setSizeToDelete(total);
  };

  const toggleSelection = (path) => {
    const newSelection = { ...selected, [path]: !selected[path] };
    setSelected(newSelection);
    calculateSize(newSelection, cacheData);
  };

  const handleConfirmDelete = () => {
    setShowConfirmation(true);
  };

  const handleDelete = async () => {
    setDeleteLoading(true);

    try {
      const itemsToDelete = [];
      cacheData.forEach(item => {
        item.directories.forEach(dir => {
          if (selected[dir.path]) {
            itemsToDelete.push({ path: dir.path, size: dir.size });
          }
        });
      });

      setLastDeletedSize(sizeToDelete);
      const result = await window.electronAPI.deleteCache(itemsToDelete);
      setTotalDeleted(result.totalDeleted);
      const history = await window.electronAPI.getScanHistory(10);
      setScanHistory(history.filter(h => h.type === 'cache' || h.type === 'cache-delete'));

      await new Promise(resolve => setTimeout(resolve, 500));

      setShowConfirmation(false);

      setSuccessPage(true);

      setCacheData([]);
      setSelected({});
      setSizeToDelete(0);
      setHasScanned(false);
    } catch (error) {
      console.error('Error deleting cache:', error);
      setError('Failed to delete cache files');
      setShowConfirmation(false);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleBackToScan = () => {
    setSuccessPage(false);
  };

  if (successPage) {
    return (
      <Success
        onBack={handleBackToScan}
        deletedSize={formatSize(lastDeletedSize)}
      />
    )
  }

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      <AlertDialog open={showConfirmation} onOpenChange={(open) => {
        if (!open && !deleteLoading) {
          setShowConfirmation(false);
        }
      }}>
        <AlertDialogContent className="macos-card max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-semibold text-[hsl(var(--macos-text-primary))]">
              {deleteLoading ? 'Deleting Cache...' : 'Confirm Deletion'}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="text-[hsl(var(--macos-text-secondary))]">
                {deleteLoading ? (
                  <div className="flex flex-col items-center justify-center py-6 space-y-5">
                    <div
                      className="inline-block"
                      style={{ perspective: '320px' }}
                    >
                      <div
                        className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 via-red-600 to-rose-700 flex items-center justify-center shadow-[0_12px_24px_-8px_rgba(0,0,0,0.35)] transition-transform duration-500 hover:scale-105"
                        style={{
                          transform: 'rotateY(-12deg) rotateX(6deg)',
                          transformStyle: 'preserve-3d',
                          boxShadow: '0 12px 24px -8px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.2)',
                        }}
                      >
                        <Trash2 className="h-10 w-10 text-white drop-shadow-sm" strokeWidth={2} />
                      </div>
                    </div>
                    <div className="text-center space-y-1">
                      <p className="text-base font-semibold text-[hsl(var(--macos-text-primary))]">
                        Deleting {formatSize(sizeToDelete)}
                      </p>
                      <p className="text-sm text-[hsl(var(--macos-text-tertiary))]">
                        Please wait...
                      </p>
                    </div>
                    <div className="flex gap-1.5 justify-center">
                      <span className="w-2 h-2 rounded-full bg-[hsl(var(--macos-red))] animate-pulse" />
                      <span className="w-2 h-2 rounded-full bg-[hsl(var(--macos-red))] animate-pulse" style={{ animationDelay: '0.15s' }} />
                      <span className="w-2 h-2 rounded-full bg-[hsl(var(--macos-red))] animate-pulse" style={{ animationDelay: '0.3s' }} />
                    </div>
                  </div>
                ) : (
                  <span>Are you sure you want to delete {formatSize(sizeToDelete)} of cache files? This action cannot be undone.</span>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          {!deleteLoading && (
            <AlertDialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => setShowConfirmation(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleDelete}
                className="flex-1 bg-[hsl(var(--macos-red))] hover:bg-[hsl(var(--macos-red))]/90 text-white"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            </AlertDialogFooter>
          )}
        </AlertDialogContent>
      </AlertDialog>

      <div className="space-y-4">
        <div>
          <h2 className="text-3xl font-semibold text-[hsl(var(--macos-text-primary))] tracking-tight">
            Cache Cleaner
          </h2>
          <p className="text-sm text-[hsl(var(--macos-text-secondary))] mt-1 max-w-xl">
            Cleans browser, dev tools, and system cache. Safe to remove—apps will recreate it when needed.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="macos-card p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-[hsl(var(--macos-text-secondary))]">
                  System cache
                </p>
                <p className="text-xs text-[hsl(var(--macos-text-tertiary))]">
                  Last scan: {lastScan ? new Date(lastScan).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }) : 'Never'}
                </p>
              </div>
              <Icon3D variant="accent" size="md">
                <Folder strokeWidth={2} />
              </Icon3D>
            </div>
            <Button
              onClick={scan}
              disabled={loading}
              className="w-full macos-button-primary"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  <Folder className="mr-2 h-4 w-4" />
                  Scan Cache
                </>
              )}
            </Button>
          </div>

          <div className="macos-card p-6 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-[hsl(var(--macos-text-secondary))]">
                  Total space saved
                </p>
                <p className="text-2xl font-semibold text-[hsl(var(--macos-green))]">
                  {formatSize(totalDeleted)}
                </p>
              </div>
              <Icon3D variant="green" size="sm">
                <Trash2 strokeWidth={2} />
              </Icon3D>
            </div>
          </div>
        </div>
      </div>

      {needsPermission && (
        <div className="macos-card p-6 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 border-[hsl(var(--macos-yellow))]">
          <div className="flex flex-col items-center space-y-4 text-center">
            <Icon3D variant="yellow" size="xl">
              <Shield strokeWidth={2} />
            </Icon3D>
            <div className="space-y-2">
              <h4 className="text-lg font-semibold text-[hsl(var(--macos-text-primary))]">
                Permission required
              </h4>
              <p className="text-sm text-[hsl(var(--macos-text-secondary))] max-w-md">
                Turn on Full Disk Access in System Settings (Privacy &amp; Security) so we can scan. Then run Scan Cache again.
              </p>
            </div>
            <Button
              variant="default"
              className="macos-button-primary"
              onClick={() => {
                window.electronAPI.openSecurityPreferences();
              }}
            >
              Open Security Settings
            </Button>
            <p className="text-xs text-[hsl(var(--macos-text-tertiary))]">
              After you allow access, hit Scan Cache again.
            </p>
          </div>
        </div>
      )
      }

      {
        hasScanned && !loading && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {cacheData.length === 0 ? (
              <div className="macos-card p-12 text-center">
                <div className="mx-auto mb-4 flex justify-center">
                  <Icon3D variant="accent" size="xl">
                    <Folder strokeWidth={2} />
                  </Icon3D>
                </div>
                <p className="text-[hsl(var(--macos-text-secondary))]">
                  No cache found. The scanned folders are empty or contain no cache data.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <Accordion type="multiple" className="space-y-3">
                  {cacheData.map((item) => (
                    <AccordionItem
                      key={item.id}
                      value={item.id}
                      className="macos-card border-0 overflow-hidden"
                    >
                      <AccordionTrigger className="px-6 py-4 no-underline hover:no-underline [&[data-state=open]>div>h3]:text-[hsl(var(--macos-accent))]">
                        <div className="flex items-center justify-between w-full pr-4">
                          <h3 className="font-semibold text-base text-[hsl(var(--macos-text-primary))] transition-colors">
                            {item.name}
                          </h3>
                          <div className="flex items-center gap-3">
                            <Separator orientation="vertical" className="h-6" />
                            <span className="text-sm text-[hsl(var(--macos-text-secondary))] font-medium">
                              {formatSize(item.directories.reduce((acc, dir) => acc + dir.size, 0))}
                            </span>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="px-6 pb-4 space-y-4">
                          <p className="text-sm text-[hsl(var(--macos-text-secondary))]">
                            {item.description}
                          </p>
                          {item.homepage && (
                            <div className="flex items-center gap-2">
                              <Globe className="h-4 w-4 text-[hsl(var(--macos-accent))]" />
                              <a
                                href={item.homepage}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-[hsl(var(--macos-accent))] hover:underline"
                              >
                                {item.homepage}
                              </a>
                            </div>
                          )}
                          <div className="space-y-2 rounded-lg bg-black/5 dark:bg-white/5 p-4">
                            {item.directories.map(dir => (
                              <div
                                key={dir.path}
                                className="flex items-start gap-3 p-3"
                              >
                                <Checkbox
                                  checked={!!selected[dir.path]}
                                  onCheckedChange={() => toggleSelection(dir.path)}
                                  className="mt-1"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm text-[hsl(var(--macos-text-primary))] break-all font-mono no-underline">
                                    {dir.path}
                                  </p>
                                  <p className="text-xs text-[hsl(var(--macos-text-tertiary))] mt-1">
                                    {formatSize(dir.size)}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>

                <div className="macos-card p-6 bg-gradient-to-br from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 border-[hsl(var(--macos-red))]">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h4 className="text-lg font-semibold text-[hsl(var(--macos-text-primary))]">
                        Summary
                      </h4>
                      <div className="text-right">
                        <p className="text-xs text-[hsl(var(--macos-text-tertiary))]">Selected</p>
                        <p className="text-xl font-semibold text-[hsl(var(--macos-red))]">
                          {formatSize(sizeToDelete)}
                        </p>
                      </div>
                    </div>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="destructive"
                          onClick={handleConfirmDelete}
                          disabled={sizeToDelete === 0}
                          className="w-full bg-[hsl(var(--macos-red))] hover:bg-[hsl(var(--macos-red))]/90 text-white"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete selected cache
                        </Button>
                      </TooltipTrigger>
                      {sizeToDelete === 0 && (
                        <TooltipContent>
                          <p>Select cache items to delete</p>
                        </TooltipContent>
                      )}
                    </Tooltip>
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      }

      {!hasScanned && !loading && (
        <div className="macos-card p-12 text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <Icon3D variant="accent" size="2xl">
              <Folder strokeWidth={2} />
            </Icon3D>
          </div>
          <h3 className="text-lg font-semibold text-[hsl(var(--macos-text-primary))] mb-2">
            Ready to scan
          </h3>
          <p className="text-sm text-[hsl(var(--macos-text-secondary))] max-w-sm mx-auto">
            Hit Scan Cache to see what’s there. Results stay when you switch tabs.
          </p>
        </div>
      )
      }
    </div >
  );
}

export default Home;
