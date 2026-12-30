'use client';

import { useRef } from 'react';
import { Coins, Download, Upload } from 'lucide-react';
import { Region } from '@/types/fgo';
import { formatQP } from '@/lib/atlas';
import { UpdateControl } from './UpdateControl';

interface HeaderProps {
  region: Region;
  onRegionChange: (region: Region) => void;
  totalQpNeeded: number;
  ownedQp: number;
  qpDeficit: number;
  onExport: () => void;
  onImport: (file: File) => void;
}

export function Header({
  region,
  onRegionChange,
  totalQpNeeded,
  ownedQp,
  qpDeficit,
  onExport,
  onImport,
}: HeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImport(file);
    }
    e.target.value = '';
  };

  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-black/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 min-h-[60px] py-2 flex items-center justify-between gap-3">
        {/* Typographic wordmark with simple geometric mark */}
        <div className="flex items-center gap-3 min-w-0">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            className="shrink-0 text-gold"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="3.5" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" strokeWidth="1.25" />
          </svg>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold tracking-[-0.02em] text-white whitespace-nowrap">
              <span className="sm:hidden">Chaldea Tracker</span>
              <span className="hidden sm:inline">Chaldea Farm Tracker</span>
            </h1>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* QP Deficit Telemetry (visible on sm+, mirrored inside main summary on mobile) */}
          <div
            className="hidden sm:flex items-center gap-2 border-r border-hairline pr-3 text-xs"
            title={`QP Needed: ${totalQpNeeded.toLocaleString()} | Owned: ${ownedQp.toLocaleString()} | Deficit: ${qpDeficit.toLocaleString()}`}
          >
            <Coins
              className={`w-3.5 h-3.5 shrink-0 ${qpDeficit === 0 && totalQpNeeded > 0 ? 'text-ok' : 'text-gold'}`}
              aria-hidden="true"
            />
            <span className="text-ink-muted">QP</span>
            <span
              className={`font-mono font-semibold tabular-nums whitespace-nowrap ${
                qpDeficit === 0 && totalQpNeeded > 0 ? 'text-ok' : 'text-gold'
              }`}
            >
              {qpDeficit === 0 && totalQpNeeded > 0 ? 'OK' : formatQP(qpDeficit)}
            </span>
          </div>

          {/* Region Segmented Pill */}
          <div
            className="flex items-center rounded-full border border-hairline bg-surface p-0.5"
            role="group"
            aria-label="Server region selector"
          >
            {(['NA', 'JP'] as Region[]).map((srv) => {
              const active = region === srv;
              return (
                <button
                  key={srv}
                  type="button"
                  onClick={() => onRegionChange(srv)}
                  aria-pressed={active}
                  className={`min-h-[36px] sm:min-h-[30px] px-3 rounded-full text-xs font-mono font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-black font-semibold'
                      : 'text-ink-secondary hover:text-white'
                  }`}
                >
                  {srv}
                </button>
              );
            })}
          </div>

          {/* Export / Import */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onExport}
              className="inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-[34px] sm:px-3 rounded-md border border-hairline bg-surface text-xs font-medium text-ink-secondary hover:border-hairline-strong hover:text-white active:bg-hover transition-colors whitespace-nowrap shrink-0"
              aria-label="Export JSON backup"
              title="Download JSON backup"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Export</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-[34px] sm:px-3 rounded-md border border-hairline bg-surface text-xs font-medium text-ink-secondary hover:border-hairline-strong hover:text-white active:bg-hover transition-colors whitespace-nowrap shrink-0"
              aria-label="Import JSON backup"
              title="Restore JSON backup"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Import</span>
            </button>
            <UpdateControl />
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Import backup JSON file"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
