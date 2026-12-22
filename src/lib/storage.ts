import { ConnectedAccounts, Payment, Project, SavedPerson } from '../types';

const LEGACY_PAYMENTS_KEY = 'octopay_payments_v1';
const LEGACY_PROJECTS_KEY = 'octopay_projects_v1';
const LEGACY_ACCOUNTS_KEY = 'octopay_accounts_v1';
const LEGACY_PEOPLE_KEY = 'octopay_people_v1';
const DEMO_PURGED_KEY = 'octopay_demo_purged_v1';

const DEMO_PAYMENT_IDS = new Set(['pay-1', 'pay-2', 'pay-3', 'pay-4', 'pay-5']);
const DEMO_PROJECT_IDS = new Set(['proj-1', 'proj-2']);
const DEMO_PERSON_HANDLES = new Set([
  '$kaibuilds',
  '$mayadraws',
  '$novaui',
  '$leorigs',
  '$alexvfx',
  '$samdev',
]);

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

export const INITIAL_PROJECTS: Project[] = [];
export const INITIAL_PAYMENTS: Payment[] = [];
export const INITIAL_PEOPLE: SavedPerson[] = [];

export const INITIAL_ACCOUNTS: ConnectedAccounts = {
  cashappTag: '',
  cashappConnected: false,
  robloxUsername: '',
  robloxConnected: false,
};

function ensureDemoPurged() {
  try {
    if (localStorage.getItem(DEMO_PURGED_KEY) === 'true') return;

    const rawPay = localStorage.getItem(LEGACY_PAYMENTS_KEY);
    if (rawPay) {
      const parsed = JSON.parse(rawPay);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter((p: Payment) => !DEMO_PAYMENT_IDS.has(p.id));
        localStorage.setItem(LEGACY_PAYMENTS_KEY, JSON.stringify(cleaned));
      }
    }

    const rawProj = localStorage.getItem(LEGACY_PROJECTS_KEY);
    if (rawProj) {
      const parsed = JSON.parse(rawProj);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter((pr: Project) => !DEMO_PROJECT_IDS.has(pr.id));
        localStorage.setItem(LEGACY_PROJECTS_KEY, JSON.stringify(cleaned));
      }
    }

    const rawPeople = localStorage.getItem(LEGACY_PEOPLE_KEY);
    if (rawPeople) {
      const parsed = JSON.parse(rawPeople);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter(
          (person: SavedPerson) =>
            !(person.cashtag && DEMO_PERSON_HANDLES.has(person.cashtag.toLowerCase()))
        );
        localStorage.setItem(LEGACY_PEOPLE_KEY, JSON.stringify(cleaned));
      }
    }

    localStorage.setItem(DEMO_PURGED_KEY, 'true');
  } catch {}
}

function keyFor(base: string, userId?: string): string {
  return userId ? `${base}__${userId}` : base;
}

/**
 * Migrates any pre-auth local data into the newly created Owner's scoped keys
 * so existing logged payments/projects are never lost.
 */
export function migrateLegacyDataToOwner(ownerId: string) {
  ensureDemoPurged();
  try {
    const pairs: [string, string][] = [
      [LEGACY_PAYMENTS_KEY, keyFor(LEGACY_PAYMENTS_KEY, ownerId)],
      [LEGACY_PROJECTS_KEY, keyFor(LEGACY_PROJECTS_KEY, ownerId)],
      [LEGACY_ACCOUNTS_KEY, keyFor(LEGACY_ACCOUNTS_KEY, ownerId)],
      [LEGACY_PEOPLE_KEY, keyFor(LEGACY_PEOPLE_KEY, ownerId)],
    ];
    for (const [oldK, newK] of pairs) {
      const existingNew = localStorage.getItem(newK);
      const existingOld = localStorage.getItem(oldK);
      if (!existingNew && existingOld) {
        localStorage.setItem(newK, existingOld);
      }
    }
  } catch {}
}

export function loadPayments(userId?: string): Payment[] {
  ensureDemoPurged();
  try {
    const raw = localStorage.getItem(keyFor(LEGACY_PAYMENTS_KEY, userId));
    if (!raw) return INITIAL_PAYMENTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_PAYMENTS;
  } catch {
    return INITIAL_PAYMENTS;
  }
}

export function savePayments(payments: Payment[], userId?: string) {
  try {
    localStorage.setItem(keyFor(LEGACY_PAYMENTS_KEY, userId), JSON.stringify(payments));
  } catch {}
}

export function loadProjects(userId?: string): Project[] {
  ensureDemoPurged();
  try {
    const raw = localStorage.getItem(keyFor(LEGACY_PROJECTS_KEY, userId));
    if (!raw) return INITIAL_PROJECTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_PROJECTS;
  } catch {
    return INITIAL_PROJECTS;
  }
}

export function saveProjects(projects: Project[], userId?: string) {
  try {
    localStorage.setItem(keyFor(LEGACY_PROJECTS_KEY, userId), JSON.stringify(projects));
  } catch {}
}

export function loadAccounts(userId?: string): ConnectedAccounts {
  try {
    const raw = localStorage.getItem(keyFor(LEGACY_ACCOUNTS_KEY, userId));
    if (!raw) return INITIAL_ACCOUNTS;
    return { ...INITIAL_ACCOUNTS, ...JSON.parse(raw) };
  } catch {
    return INITIAL_ACCOUNTS;
  }
}

export function saveAccounts(accounts: ConnectedAccounts, userId?: string) {
  try {
    localStorage.setItem(keyFor(LEGACY_ACCOUNTS_KEY, userId), JSON.stringify(accounts));
  } catch {}
}

export function loadPeople(userId?: string): SavedPerson[] {
  ensureDemoPurged();
  try {
    const raw = localStorage.getItem(keyFor(LEGACY_PEOPLE_KEY, userId));
    if (!raw) return INITIAL_PEOPLE;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_PEOPLE;
  } catch {
    return INITIAL_PEOPLE;
  }
}

export function savePeople(people: SavedPerson[], userId?: string) {
  try {
    localStorage.setItem(keyFor(LEGACY_PEOPLE_KEY, userId), JSON.stringify(people));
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
