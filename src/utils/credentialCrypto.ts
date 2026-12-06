import type { Language, UserAccount } from '../types/skiSchool';

export const HASH_PREFIX = 's256v1$';
const HASH_ITERATIONS = 1000;
const LOCKOUT_STORAGE_KEY = 'stefsola_auth_guard_v1';
const MAX_FAILED_ATTEMPTS = 5;

const WEAK_PINS = new Set([
  '0000', '1111', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999',
  '1234', '4321', '0123', '3210', '1212', '2121', '1122', '2211', '2580', '0852',
  '1004', '2000', '2020', '2024', '2025', '2026', '2027', '1357', '2468', '6969',
  '000000', '111111', '222222', '333333', '444444', '555555', '666666', '777777',
  '888888', '999999', '123456', '654321', '012345', '123123', '112233',
]);

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

function generateRandomHex(byteLen = 16): string {
  const buf = new Uint8Array(byteLen);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isHashedCredential(value: string | undefined | null): boolean {
  return typeof value === 'string' && value.startsWith(HASH_PREFIX);
}

/**
 * Produces a salted, iterated SHA-256 hash ("s256v1$<iter>$<saltHex>$<digestHex>")
 * that matches Google Apps Script's Utilities.computeDigest(SHA_256, ...) byte-for-byte.
 */
export async function hashCredential(
  secret: string,
  saltHex?: string,
  iterations = HASH_ITERATIONS,
): Promise<string> {
  const clean = secret.trim();
  if (!clean) return '';
  if (isHashedCredential(clean)) return clean;
  const salt = saltHex || generateRandomHex(16);
  let current = await sha256Hex(`${salt}:${clean}`);
  for (let i = 1; i < iterations; i++) {
    current = await sha256Hex(`${current}:${salt}`);
  }
  return `${HASH_PREFIX}${iterations}$${salt}$${current}`;
}

export async function verifyCredential(
  candidate: string,
  storedHashOrLegacy: string | undefined | null,
): Promise<boolean> {
  const cleanCandidate = candidate.trim();
  const cleanStored = (storedHashOrLegacy || '').trim();
  if (!cleanCandidate || !cleanStored) return false;

  if (isHashedCredential(cleanStored)) {
    const parts = cleanStored.split('$');
    if (parts.length !== 4) return false;
    const iterations = Math.min(Math.max(Number(parts[1]) || HASH_ITERATIONS, 1), 20_000);
    const salt = parts[2];
    const expected = parts[3];
    const computedFull = await hashCredential(cleanCandidate, salt, iterations);
    const computedDigest = computedFull.split('$')[3] || '';
    return timingSafeEqual(computedDigest, expected);
  }

  // Legacy plaintext compatibility (e.g. demo seed users or pre-migration rows)
  return timingSafeEqual(cleanCandidate, cleanStored);
}

export type PasswordStrength = 'weak' | 'medium' | 'strong';

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const p = password.trim();
  if (p.length < 8) return 'weak';
  const hasLower = /[a-z]/.test(p);
  const hasUpper = /[A-Z]/.test(p);
  const hasDigit = /\d/.test(p);
  const hasSymbol = /[^A-Za-z0-9]/.test(p);
  const score = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;
  if (p.length >= 10 && score >= 3) return 'strong';
  if (score >= 2) return 'medium';
  return 'weak';
}

export function validateStrongPassword(password: string, lang: Language): string | null {
  const p = password.trim();
  if (p.length < 8) {
    return lang === 'sl'
      ? 'Geslo mora imeti najmanj 8 znakov.'
      : 'Password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) {
    return lang === 'sl'
      ? 'Geslo mora vsebovati vsaj eno črko in vsaj eno številko.'
      : 'Password must include at least one letter and one number.';
  }
  return null;
}

export function validateSafePin(pin: string, lang: Language): string | null {
  const clean = pin.trim();
  if (!/^\d{4,6}$/.test(clean)) {
    return lang === 'sl'
      ? 'PIN koda mora vsebovati od 4 do 6 števk (priporočeno 6).'
      : 'PIN must be 4 to 6 digits (6 recommended).';
  }
  if (WEAK_PINS.has(clean) || /^(\d)\1+$/.test(clean)) {
    return lang === 'sl'
      ? 'Ta PIN je preveč predvidljiv (npr. 1234 ali ponavljajoče števke). Izberite varnejši PIN.'
      : 'This PIN is too easy to guess. Please choose a stronger PIN.';
  }
  return null;
}

export function generateSafePin(length = 6): string {
  const digits = Math.min(Math.max(length, 4), 6);
  for (let attempt = 0; attempt < 20; attempt++) {
    const buf = new Uint8Array(digits);
    crypto.getRandomValues(buf);
    const pin = Array.from(buf, (b) => String(b % 10)).join('');
    if (!WEAK_PINS.has(pin) && !/^(\d)\1+$/.test(pin)) {
      return pin;
    }
  }
  return '739482'.slice(0, digits);
}

export function generateStrongPassword(length = 12): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const nums = '23456789';
  const symbols = '!@#$%&*';
  const all = upper + lower + nums + symbols;
  const pick = (charset: string) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return charset[arr[0] % charset.length];
  };
  const chars = [pick(upper), pick(lower), pick(nums), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }
  // Fisher-Yates shuffle with CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function stripUserSecretsForSession(user: UserAccount): UserAccount {
  return {
    ...user,
    password: '',
    pin: '',
    passwordHash: undefined,
    pinHash: undefined,
  };
}

export async function secureUserAccount(user: UserAccount): Promise<UserAccount> {
  let passwordHash = user.passwordHash;
  if (user.password && user.password.trim()) {
    passwordHash = await hashCredential(user.password);
  }
  let pinHash = user.pinHash;
  if (user.pin && user.pin.trim()) {
    pinHash = await hashCredential(user.pin);
  }
  return {
    ...user,
    password: '',
    pin: '',
    passwordHash,
    pinHash,
  };
}

interface AuthGuardState {
  failedCount: number;
  lockoutStage: number;
  lockedUntil: number;
}

function readAuthGuard(): AuthGuardState {
  try {
    const raw = localStorage.getItem(LOCKOUT_STORAGE_KEY);
    if (!raw) return { failedCount: 0, lockoutStage: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<AuthGuardState>;
    return {
      failedCount: Number(parsed.failedCount) || 0,
      lockoutStage: Number(parsed.lockoutStage) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
    };
  } catch {
    return { failedCount: 0, lockoutStage: 0, lockedUntil: 0 };
  }
}

function writeAuthGuard(state: AuthGuardState): void {
  try {
    localStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function getLoginLockoutRemainingSec(): number {
  const state = readAuthGuard();
  const remainingMs = state.lockedUntil - Date.now();
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

export function recordFailedLoginAttempt(): {
  lockedSeconds: number;
  attemptsLeft: number;
} {
  const state = readAuthGuard();
  const now = Date.now();
  if (state.lockedUntil > now) {
    return {
      lockedSeconds: Math.ceil((state.lockedUntil - now) / 1000),
      attemptsLeft: 0,
    };
  }
  const nextFailed = state.failedCount + 1;
  if (nextFailed >= MAX_FAILED_ATTEMPTS) {
    const nextStage = state.lockoutStage + 1;
    // Progressive cooldown: 30s -> 120s -> 300s
    const cooldownSec = nextStage === 1 ? 30 : nextStage === 2 ? 120 : 300;
    writeAuthGuard({
      failedCount: 0,
      lockoutStage: nextStage,
      lockedUntil: now + cooldownSec * 1000,
    });
    return { lockedSeconds: cooldownSec, attemptsLeft: 0 };
  }
  writeAuthGuard({
    failedCount: nextFailed,
    lockoutStage: state.lockoutStage,
    lockedUntil: 0,
  });
  return {
    lockedSeconds: 0,
    attemptsLeft: MAX_FAILED_ATTEMPTS - nextFailed,
  };
}

export function clearFailedLoginAttempts(): void {
  try {
    localStorage.removeItem(LOCKOUT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
