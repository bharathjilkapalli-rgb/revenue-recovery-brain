import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, SALT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string): boolean {
  try {
    return bcrypt.compareSync(plain, hash);
  } catch {
    return false;
  }
}

/** Rejects passwords that are too short or too long before hashing. */
export function isPasswordAcceptable(plain: string): boolean {
  return plain.length >= 8 && plain.length <= 128;
}
