import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt, timingSafeEqual } from 'crypto';

export interface PasswordHashResult {
  passwordHash: string;
  passwordSalt: string;
}

@Injectable()
export class PasswordService {
  private static readonly keyLength = 64;

  async hashPassword(password: string): Promise<PasswordHashResult> {
    const salt = randomBytes(16);
    const derivedKey = await this.scryptAsync(password, salt, PasswordService.keyLength);

    return {
      passwordHash: derivedKey.toString('base64'),
      passwordSalt: salt.toString('base64'),
    };
  }

  async verifyPassword(password: string, passwordSalt: string, passwordHash: string): Promise<boolean> {
    const salt = Buffer.from(passwordSalt, 'base64');
    const storedHash = Buffer.from(passwordHash, 'base64');
    const derivedKey = await this.scryptAsync(password, salt, storedHash.length);

    if (storedHash.length !== derivedKey.length) {
      return false;
    }

    return timingSafeEqual(storedHash, derivedKey);
  }

  private scryptAsync(password: string, salt: Buffer, keyLength: number): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      scrypt(password, salt, keyLength, (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(derivedKey);
      });
    });
  }
}

