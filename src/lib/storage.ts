import { ConnectedAccounts, Payment, Project, SavedPerson } from '../types';

const PAYMENTS_KEY = 'octopay_payments_v1';
const PROJECTS_KEY = 'octopay_projects_v1';
const ACCOUNTS_KEY = 'octopay_accounts_v1';
const PEOPLE_KEY = 'octopay_people_v1';

export const PERSON_PALETTE = [
  '#6366f1', // indigo
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#8b5cf6', // violet
  '#f97316', // orange
  '#14b8a6', // teal
];

export function getPersonColor(name: string, savedPeople?: SavedPerson[]): string {
  const existing = savedPeople?.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (existing?.color) return existing.color;
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PERSON_PALETTE[Math.abs(hash) % PERSON_PALETTE.length];
}

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    name: 'Blade Arena',
    description: 'Main Roblox combat game — maps, UI, VFX & animations',
    color: '#6366f1',
    createdAt: Date.now() - 86400000 * 30,
  },
  {
    id: 'proj-2',
    name: 'Skyline Lobby',
    description: 'Hub world & branding artwork commissions',
    color: '#10b981',
    createdAt: Date.now() - 86400000 * 24,
  },
];

export const INITIAL_PAYMENTS: Payment[] = [
  {
    id: 'pay-1',
    title: 'Map Build & Lighting Commission',
    projectId: 'proj-2',
    method: 'cashapp',
    currency: 'usd',
    amount: 240,
    date: '2026-12-18',
    recipientHandle: '$kaiBuilds',
    status: 'paid',
    notes: 'Final milestone for lobby + lighting pass',
    createdAt: Date.now() - 86400000 * 3,
    shares: [
      { id: 's-1', name: 'Kai', percentage: 60 },
      { id: 's-2', name: 'Maya', percentage: 40 },
    ],
  },
  {
    id: 'pay-2',
    title: 'Custom UI Pack Gamepass',
    projectId: 'proj-1',
    method: 'roblox',
    currency: 'robux',
    amount: 4500,
    date: '2026-12-16',
    recipientHandle: 'NovaUI_Dev',
    gamepassUrl: 'https://www.roblox.com/game-pass/84920144/UI-Commission-Pass',
    status: 'paid',
    notes: 'Paid via Roblox Gamepass (30% marketplace fee covered)',
    createdAt: Date.now() - 86400000 * 5,
    shares: [
      { id: 's-3', name: 'Nova', percentage: 70 },
      { id: 's-4', name: 'Sam', percentage: 30 },
    ],
  },
  {
    id: 'pay-3',
    title: 'Character Rigging + Animations',
    projectId: 'proj-1',
    method: 'cashapp',
    currency: 'usd',
    amount: 160,
    date: '2026-12-11',
    recipientHandle: '$leoRigs',
    status: 'paid',
    notes: 'Idle, walk, and emote animation set',
    createdAt: Date.now() - 86400000 * 10,
    shares: [
      { id: 's-5', name: 'Leo', percentage: 50 },
      { id: 's-6', name: 'Maya', percentage: 25 },
      { id: 's-7', name: 'Alex', percentage: 25 },
    ],
  },
  {
    id: 'pay-4',
    title: 'VFX Pack & Sword Trails',
    projectId: 'proj-1',
    method: 'roblox',
    currency: 'robux',
    amount: 2800,
    date: '2026-12-06',
    recipientHandle: 'AlexVFX',
    gamepassUrl: 'https://www.roblox.com/game-pass/91204811/VFX-Commission',
    status: 'paid',
    notes: '6 combat VFX presets delivered',
    createdAt: Date.now() - 86400000 * 15,
    shares: [{ id: 's-8', name: 'Alex', percentage: 100 }],
  },
  {
    id: 'pay-5',
    title: 'Thumbnail & Icon Art',
    projectId: 'proj-2',
    method: 'cashapp',
    currency: 'usd',
    amount: 95,
    date: '2026-11-28',
    recipientHandle: '$mayaDraws',
    status: 'paid',
    notes: 'Game icon + 2 wide thumbnails',
    createdAt: Date.now() - 86400000 * 23,
    shares: [
      { id: 's-9', name: 'Maya', percentage: 80 },
      { id: 's-10', name: 'Kai', percentage: 20 },
    ],
  },
];

export const INITIAL_ACCOUNTS: ConnectedAccounts = {
  cashappTag: '',
  cashappConnected: false,
  robloxUsername: '',
  robloxConnected: false,
};

export const INITIAL_PEOPLE: SavedPerson[] = [
  { name: 'Kai', cashtag: '$kaiBuilds', robloxUser: 'KaiBuilds', color: '#6366f1' },
  { name: 'Maya', cashtag: '$mayaDraws', robloxUser: 'MayaArtz', color: '#ec4899' },
  { name: 'Nova', cashtag: '$novaUI', robloxUser: 'NovaUI_Dev', color: '#10b981' },
  { name: 'Leo', cashtag: '$leoRigs', robloxUser: 'LeoRigs', color: '#f59e0b' },
  { name: 'Alex', cashtag: '$alexVFX', robloxUser: 'AlexVFX', color: '#06b6d4' },
  { name: 'Sam', cashtag: '$samDev', robloxUser: 'SamScripts', color: '#8b5cf6' },
];

export function loadPayments(): Payment[] {
  try {
    const raw = localStorage.getItem(PAYMENTS_KEY);
    if (!raw) return INITIAL_PAYMENTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_PAYMENTS;
  } catch {
    return INITIAL_PAYMENTS;
  }
}

export function savePayments(payments: Payment[]) {
  try {
    localStorage.setItem(PAYMENTS_KEY, JSON.stringify(payments));
  } catch {}
}

export function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return INITIAL_PROJECTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_PROJECTS;
  } catch {
    return INITIAL_PROJECTS;
  }
}

export function saveProjects(projects: Project[]) {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {}
}

export function loadAccounts(): ConnectedAccounts {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return INITIAL_ACCOUNTS;
    return { ...INITIAL_ACCOUNTS, ...JSON.parse(raw) };
  } catch {
    return INITIAL_ACCOUNTS;
  }
}

export function saveAccounts(accounts: ConnectedAccounts) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {}
}

export function loadPeople(): SavedPerson[] {
  try {
    const raw = localStorage.getItem(PEOPLE_KEY);
    if (!raw) return INITIAL_PEOPLE;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_PEOPLE;
  } catch {
    return INITIAL_PEOPLE;
  }
}

export function savePeople(people: SavedPerson[]) {
  try {
    localStorage.setItem(PEOPLE_KEY, JSON.stringify(people));
  } catch {}
}

export function formatUSD(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatRobux(amount: number): string {
  return `R$ ${Math.round(amount).toLocaleString('en-US')}`;
}

export function parseRobloxGamepassId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/game-pass\/(\d+)/i) || url.match(/gamepass\/(\d+)/i);
  return match ? match[1] : null;
}

export function buildCashAppUrl(cashtag: string, amount?: number): string {
  const clean = cashtag.trim().replace(/^\$/, '');
  if (!clean) return 'https://cash.app/';
  if (amount && amount > 0) {
    return `https://cash.app/$${encodeURIComponent(clean)}/${amount}`;
  }
  return `https://cash.app/$${encodeURIComponent(clean)}`;
}
