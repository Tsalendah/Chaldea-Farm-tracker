'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  RefreshCw,
  Download,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import type { DesktopUpdateStatus } from '@/types/desktop';

const subscribeNoop = () => () => {};
const getIsDesktopClient = () =>
  typeof window !== 'undefined' && Boolean(window.chaldeaDesktop);
const getIsDesktopServer = () => false;

function formatSpeed(bytesPerSecond?: number): string {
  if (!bytesPerSecond || bytesPerSecond <= 0) return '';
  if (bytesPerSecond >= 1_048_576) {
    return `${(bytesPerSecond / 1_048_576).toFixed(1)} MB/s`;
  }
  return `${Math.round(bytesPerSecond / 1024)} KB/s`;
}

export function UpdateControl() {
  const isDesktop = useSyncExternalStore(
    subscribeNoop,
    getIsDesktopClient,
    getIsDesktopServer
  );
  const [open, setOpen] = useState(false);
  const [appVersion, setAppVersion] = useState<string>('');
  const [isPackaged, setIsPackaged] = useState<boolean>(false);
  const [status, setStatus] = useState<DesktopUpdateStatus>({ state: 'idle' });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDesktop || !window.chaldeaDesktop) return;
    let active = true;

    window.chaldeaDesktop.getInfo().then((info) => {
      if (!active) return;
      setAppVersion(info.version);
      setIsPackaged(info.isPackaged);
      if (!info.isPackaged) {
        setStatus({
          state: 'dev',
          message: 'In-app updates run inside the packaged desktop app.',
        });
      }
    });

    const unsubscribe = window.chaldeaDesktop.onUpdateStatus((next) => {
      if (!active) return;
      setStatus(next);
      if (next.state === 'available' || next.state === 'downloaded') {
        setOpen(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [isDesktop]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!isDesktop) {
    return null;
  }

  const isChecking = status.state === 'checking';
  const isDownloading = status.state === 'downloading';
  const hasUpdate = status.state === 'available';
  const isReadyToInstall = status.state === 'downloaded';

  const triggerTone = isReadyToInstall
    ? 'border-ok/50 text-ok hover:border-ok'
    : hasUpdate
      ? 'border-gold/55 text-gold hover:border-gold'
      : 'border-hairline text-ink-secondary hover:border-hairline-strong hover:text-white';

  const handleCheck = () => {
    window.chaldeaDesktop?.checkForUpdates();
  };

  const handleDownload = () => {
    window.chaldeaDesktop?.downloadUpdate();
  };

  const handleInstall = () => {
    window.chaldeaDesktop?.installUpdate();
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Desktop app updates"
        className={`inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-[34px] px-2.5 sm:px-3 rounded-md border bg-surface text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${triggerTone}`}
      >
        {isChecking || isDownloading ? (
          <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
        ) : isReadyToInstall ? (
          <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : hasUpdate ? (
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span className="hidden lg:inline tabular-nums">
          {isReadyToInstall
            ? 'Restart'
            : hasUpdate && status.version
              ? `v${status.version}`
              : isDownloading
                ? `${status.percent ?? 0}%`
                : appVersion
                  ? `v${appVersion}`
                  : 'Updates'}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Application updates"
          className="absolute right-0 top-full mt-2 z-50 w-72 sm:w-80 rounded-[10px] border border-hairline-strong bg-surface p-4 shadow-[0_12px_32px_rgba(0,0,0,0.85)] space-y-3"
        >
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-hairline">
            <div>
              <h2 className="text-sm font-semibold text-white">App Updates</h2>
              <p className="text-[11px] font-mono text-ink-muted tabular-nums mt-0.5">
                Installed: v{appVersion || '0.0.0'}
                {!isPackaged ? ' (unpacked dev)' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex items-center justify-center min-w-[28px] min-h-[28px] rounded text-ink-muted hover:text-white transition-colors"
              aria-label="Close update panel"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-2 text-xs">
            {status.state === 'idle' && (
              <p className="text-ink-secondary leading-relaxed">
                Check GitHub Releases to download and install the latest version.
              </p>
            )}

            {status.state === 'dev' && (
              <p className="text-ink-secondary leading-relaxed">
                {status.message ?? 'In-app updates run inside the packaged desktop app.'}
              </p>
            )}

            {status.state === 'checking' && (
              <p className="flex items-center gap-2 text-ink-secondary">
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                {status.message ?? 'Checking for updates...'}
              </p>
            )}

            {status.state === 'not-available' && (
              <p className="flex items-center gap-2 text-ok">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {status.message ?? 'You are on the latest version.'}
              </p>
            )}

            {status.state === 'available' && (
              <div className="space-y-1.5">
                <p className="font-medium text-gold">
                  Update v{status.version} available
                </p>
                {status.releaseNotes && (
                  <p className="text-ink-secondary leading-relaxed line-clamp-4">
                    {status.releaseNotes}
                  </p>
                )}
              </div>
            )}

            {status.state === 'downloading' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-ink-secondary">
                  <span>Downloading {status.percent ?? 0}%</span>
                  <span>{formatSpeed(status.bytesPerSecond)}</span>
                </div>
                <div className="h-[2px] w-full bg-hairline-strong overflow-hidden">
                  <div
                    className="h-full bg-gold transition-all duration-150"
                    style={{ width: `${Math.max(2, status.percent ?? 0)}%` }}
                  />
                </div>
              </div>
            )}

            {status.state === 'downloaded' && (
              <p className="flex items-center gap-2 text-ok">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {status.message ?? `Version ${status.version} ready to install.`}
              </p>
            )}

            {status.state === 'error' && (
              <p className="flex items-start gap-2 text-warn leading-relaxed">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{status.message ?? 'Update check failed.'}</span>
              </p>
            )}
          </div>

          <div className="pt-2 border-t border-hairline flex items-center justify-end gap-2">
            {hasUpdate ? (
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[34px] rounded-full bg-white px-4 text-xs font-semibold text-black hover:bg-[#e6e6e6] transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download Update
              </button>
            ) : isReadyToInstall ? (
              <button
                type="button"
                onClick={handleInstall}
                className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[34px] rounded-full bg-ok px-4 text-xs font-semibold text-black hover:opacity-90 transition-opacity"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Restart & Install
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCheck}
                disabled={isChecking || isDownloading}
                className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[34px] rounded-full border border-hairline-strong bg-black px-4 text-xs font-medium text-white hover:bg-hover transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Check for Updates
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
