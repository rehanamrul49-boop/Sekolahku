import {AppUser} from './types';

// Standard deterministic SHA-256 hex digest (works uniformly over HTTP and HTTPS)
function rightRotate(value: number, amount: number): number {
  return (value >>> amount) | (value << (32 - amount));
}

export function sha256Hex(ascii: string): string {
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let i: number;
  let j: number;
  let result = '';

  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, number> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  let padded = ascii + '\x80';
  while ((padded.length % 64) - 56) padded += '\x00';
  for (i = 0; i < padded.length; i++) {
    j = padded.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    for (j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export function generateSalt(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hashPasscode(passcode: string, salt: string): string {
  // Encode UTF-8 safely before SHA-256
  const input = unescape(encodeURIComponent(`${salt}:${passcode}`));
  return sha256Hex(input);
}

export function verifyPasscode(user: AppUser, passcode: string): boolean {
  return hashPasscode(passcode, user.salt) === user.passwordHash;
}

export function createDefaultUsers(): AppUser[] {
  const now = new Date().toISOString();
  const make = (
    id: string,
    username: string,
    displayName: string,
    role: AppUser['role'],
    passcode: string,
    salt: string,
  ): AppUser => ({
    id,
    username,
    displayName,
    role,
    salt,
    passwordHash: hashPasscode(passcode, salt),
    isActive: true,
    createdAt: now,
  });

  return [
    make('u-admin', 'admin', 'Administrator Sekolah', 'Admin', 'admin123', 'nb_salt_admin_26'),
    make('u-kepsek', 'kepsek', 'Drs. Hendra Wijaya, M.Pd.', 'Kepala Sekolah', 'kepsek123', 'nb_salt_kepsek_26'),
    make('u-tu', 'tu', 'Yulia Wulandari, S.E.', 'Tata Usaha', 'tu12345', 'nb_salt_tu_26'),
    make('u-guru', 'guru', 'Budi Santoso, S.Pd.', 'Guru', 'guru123', 'nb_salt_guru_26'),
  ];
}
