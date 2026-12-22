import { WorkspaceMode } from '../types';

export type UserRole = 'owner' | 'member';

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  email: string;
  role: UserRole;
  status: 'active' | 'suspended';
  defaultMode?: WorkspaceMode;
  passwordHash: string;
  passwordSalt: string;
  createdAt: number;
  lastLoginAt: number;
}

const USERS_KEY = 'octopay_users_v1';
const SESSION_KEY = 'octopay_session_uid_v1';
const SESSION_MODE_KEY = 'octopay_session_mode_v1';
const REMEMBERED_ID_KEY = 'octopay_remembered_id_v1';

function randomHex(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder().encode(`${salt}:${password}`);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function loadUsers(): UserAccount[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUsers(users: UserAccount[]) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {}
}

export function getSessionUserId(): string | null {
  try {
    return sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setSessionUserId(uid: string | null, remember = false) {
  try {
    if (!uid) {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    sessionStorage.setItem(SESSION_KEY, uid);
    if (remember) {
      localStorage.setItem(SESSION_KEY, uid);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {}
}

export function getRememberedIdentifier(): string {
  try {
    return localStorage.getItem(REMEMBERED_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function setRememberedIdentifier(id: string | null) {
  try {
    if (id) localStorage.setItem(REMEMBERED_ID_KEY, id);
    else localStorage.removeItem(REMEMBERED_ID_KEY);
  } catch {}
}

export function getSessionMode(fallback: WorkspaceMode = 'outgoing'): WorkspaceMode {
  try {
    const val = sessionStorage.getItem(SESSION_MODE_KEY) || localStorage.getItem(SESSION_MODE_KEY);
    if (val === 'incoming' || val === 'outgoing') return val;
    return fallback;
  } catch {
    return fallback;
  }
}

export function setSessionMode(mode: WorkspaceMode, remember = false) {
  try {
    sessionStorage.setItem(SESSION_MODE_KEY, mode);
    if (remember) localStorage.setItem(SESSION_MODE_KEY, mode);
  } catch {}
}

export function getCurrentUser(): UserAccount | null {
  const uid = getSessionUserId();
  if (!uid) return null;
  const users = loadUsers();
  const found = users.find((u) => u.id === uid && u.status === 'active');
  return found || null;
}

export async function registerAccount(params: {
  username: string;
  displayName: string;
  email: string;
  password: string;
  mode?: WorkspaceMode;
  remember?: boolean;
}): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const username = params.username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  const displayName = params.displayName.trim() || username;
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (username.length < 3) {
    return { ok: false, error: 'Username must be at least 3 characters (letters, numbers, _ . -).' };
  }
  if (!email.includes('@') || email.length < 5) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const users = loadUsers();
  if (users.some((u) => u.username === username)) {
    return { ok: false, error: 'That username is already taken.' };
  }
  if (users.some((u) => u.email === email)) {
    return { ok: false, error: 'An account with that email already exists.' };
  }

  const salt = randomHex(16);
  const passwordHash = await hashPassword(password, salt);
  const now = Date.now();

  // First account created becomes the Owner automatically
  const role: UserRole = users.length === 0 ? 'owner' : 'member';

  const newUser: UserAccount = {
    id: `usr-${now}-${randomHex(4)}`,
    username,
    displayName,
    email,
    role,
    status: 'active',
    defaultMode: params.mode || 'outgoing',
    passwordHash,
    passwordSalt: salt,
    createdAt: now,
    lastLoginAt: now,
  };

  saveUsers([...users, newUser]);
  const remember = Boolean(params.remember);
  setSessionUserId(newUser.id, remember);
  setSessionMode(newUser.defaultMode || 'outgoing', remember);
  if (remember) setRememberedIdentifier(username);
  else setRememberedIdentifier(null);
  return { ok: true, user: newUser };
}

export async function loginAccount(
  identifier: string,
  password: string,
  options?: { remember?: boolean; mode?: WorkspaceMode }
): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const idClean = identifier.trim().toLowerCase();
  if (!idClean || !password) {
    return { ok: false, error: 'Enter your username/email and password.' };
  }

  const users = loadUsers();
  const user = users.find((u) => u.username === idClean || u.email === idClean);
  if (!user) {
    return { ok: false, error: 'No account found with that username or email.' };
  }
  if (user.status === 'suspended') {
    return { ok: false, error: 'This account has been suspended by the owner.' };
  }

  const attemptHash = await hashPassword(password, user.passwordSalt);
  if (attemptHash !== user.passwordHash) {
    return { ok: false, error: 'Incorrect password.' };
  }

  const chosenMode = options?.mode || user.defaultMode || 'outgoing';
  const remember = Boolean(options?.remember);
  const updated = users.map((u) =>
    u.id === user.id ? { ...u, lastLoginAt: Date.now(), defaultMode: chosenMode } : u
  );
  saveUsers(updated);
  setSessionUserId(user.id, remember);
  setSessionMode(chosenMode, remember);
  if (remember) setRememberedIdentifier(user.username);
  else setRememberedIdentifier(null);
  const freshUser = updated.find((u) => u.id === user.id)!;
  return { ok: true, user: freshUser };
}

export function logoutAccount() {
  setSessionUserId(null);
}

export async function ownerResetPassword(userId: string, newPassword: string): Promise<boolean> {
  if (newPassword.length < 6) return false;
  const users = loadUsers();
  const salt = randomHex(16);
  const passwordHash = await hashPassword(newPassword, salt);
  const next = users.map((u) =>
    u.id === userId ? { ...u, passwordSalt: salt, passwordHash } : u
  );
  saveUsers(next);
  return true;
}

export function ownerUpdateUser(
  userId: string,
  patch: Partial<Pick<UserAccount, 'role' | 'status'>>
): UserAccount[] {
  const users = loadUsers();
  const next = users.map((u) => (u.id === userId ? { ...u, ...patch } : u));
  saveUsers(next);
  return next;
}

export function ownerDeleteUser(userId: string): UserAccount[] {
  const users = loadUsers().filter((u) => u.id !== userId);
  saveUsers(users);
  if (getSessionUserId() === userId) {
    setSessionUserId(null);
  }
  return users;
}
