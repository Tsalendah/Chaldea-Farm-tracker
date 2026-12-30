export type DesktopUpdateState =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error'
  | 'dev';

export interface DesktopUpdateStatus {
  state: DesktopUpdateState;
  version?: string;
  releaseNotes?: string;
  percent?: number;
  bytesPerSecond?: number;
  transferred?: number;
  total?: number;
  message?: string;
  checkedAt?: string;
}

export interface DesktopAppInfo {
  version: string;
  isPackaged: boolean;
  platform: string;
}

export interface ChaldeaDesktopAPI {
  getInfo: () => Promise<DesktopAppInfo>;
  checkForUpdates: () => Promise<DesktopUpdateStatus>;
  downloadUpdate: () => Promise<DesktopUpdateStatus>;
  installUpdate: () => Promise<void>;
  onUpdateStatus: (listener: (status: DesktopUpdateStatus) => void) => () => void;
}

declare global {
  interface Window {
    chaldeaDesktop?: ChaldeaDesktopAPI;
  }
}
