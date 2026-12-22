export type PaymentMethod = 'cashapp' | 'roblox' | 'other';

export type CurrencyType = 'usd' | 'robux';

export type WorkspaceMode = 'outgoing' | 'incoming';

export interface ShareEntry {
  id: string;
  name: string;
  percentage: number; // 0 - 100
  color?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: number;
}

export interface Payment {
  id: string;
  title: string;
  projectId?: string;
  method: PaymentMethod;
  currency: CurrencyType;
  direction?: WorkspaceMode; // 'outgoing' (sending out) | 'incoming' (getting paid); defaults to 'outgoing'
  amount: number; // USD amount if currency === 'usd', or Robux amount if currency === 'robux'
  date: string; // YYYY-MM-DD
  shares: ShareEntry[];
  recipientHandle?: string; // e.g. $cashtag or Roblox username
  gamepassUrl?: string; // Roblox gamepass link
  notes?: string;
  status: 'paid' | 'pending';
  createdAt: number;
}

export interface SavedPerson {
  name: string;
  cashtag?: string;
  robloxUser?: string;
  color: string;
}

export interface ConnectedAccounts {
  cashappTag: string; // user's own $cashtag
  cashappConnected: boolean;
  robloxUsername: string;
  robloxConnected: boolean;
}

export type MascotMood =
  | 'idle'
  | 'happy'
  | 'thinking'
  | 'excited'
  | 'wink'
  | 'sad'
  | 'surprised';
