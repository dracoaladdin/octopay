import { ConnectedAccounts, Payment, Project, SavedPerson } from '../types';

const PAYMENTS_KEY = 'octopay_payments_v1';
const PROJECTS_KEY = 'octopay_projects_v1';
const ACCOUNTS_KEY = 'octopay_accounts_v1';
const PEOPLE_KEY = 'octopay_people_v1';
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

/**
 * One-time safe cleanup: strips previously seeded demo items from localStorage
 * while preserving 100% of any real payments, projects, or people the user added.
 */
function ensureDemoPurged() {
  try {
    if (localStorage.getItem(DEMO_PURGED_KEY) === 'true') return;

    const rawPay = localStorage.getItem(PAYMENTS_KEY);
    if (rawPay) {
      const parsed = JSON.parse(rawPay);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter((p: Payment) => !DEMO_PAYMENT_IDS.has(p.id));
        localStorage.setItem(PAYMENTS_KEY, JSON.stringify(cleaned));
      }
    }

    const rawProj = localStorage.getItem(PROJECTS_KEY);
    if (rawProj) {
      const parsed = JSON.parse(rawProj);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter((pr: Project) => !DEMO_PROJECT_IDS.has(pr.id));
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(cleaned));
      }
    }

    const rawPeople = localStorage.getItem(PEOPLE_KEY);
    if (rawPeople) {
      const parsed = JSON.parse(rawPeople);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter(
          (person: SavedPerson) =>
            !(person.cashtag && DEMO_PERSON_HANDLES.has(person.cashtag.toLowerCase()))
        );
        localStorage.setItem(PEOPLE_KEY, JSON.stringify(cleaned));
      }
    }

    localStorage.setItem(DEMO_PURGED_KEY, 'true');
  } catch {}
}

export function loadPayments(): Payment[] {
  ensureDemoPurged();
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
  ensureDemoPurged();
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
  ensureDemoPurged();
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
