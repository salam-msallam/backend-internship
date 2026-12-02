import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 64;
const HASH_PREFIX = 'scrypt';

function deriveKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, (error, key) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(key);
    });
  });
}

@Injectable()
export class PasswordService {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const key = await deriveKey(password, salt);

    return `${HASH_PREFIX}:${salt}:${key.toString('hex')}`;
  }

  async verify(password: string, storedHash: string): Promise<boolean> {
    const [prefix, salt, encodedKey, ...extraParts] = storedHash.split(':');

    if (
      prefix !== HASH_PREFIX ||
      !salt ||
      !encodedKey ||
      extraParts.length > 0
    ) {
      return false;
    }

    const storedKey = Buffer.from(encodedKey, 'hex');

    if (storedKey.length !== KEY_LENGTH) {
      return false;
    }

    const suppliedKey = await deriveKey(password, salt);

    return timingSafeEqual(storedKey, suppliedKey);
  }
}
