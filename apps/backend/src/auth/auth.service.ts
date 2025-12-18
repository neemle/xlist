import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Env } from '../config/env';
import { PasswordService } from '../common/password/password.service';
import { UsersService } from '../users/users.service';
import type { AuthResponse, JwtPayload } from './types';

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ConfigService<Env, true>,
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
  ) {}

  async register(emailInput: string, password: string): Promise<AuthResponse> {
    const email = emailInput.trim().toLowerCase();

    const existing = await this.usersService.findByEmail(email);
    if (existing) {
      throw new BadRequestException('Email already in use');
    }

    const { passwordHash, passwordSalt } = await this.passwordService.hashPassword(password);

    try {
      const user = await this.usersService.createUser({ email, passwordHash, passwordSalt });
      return this.buildAuthResponse(user.id, user.email);
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes('UNIQUE')) {
        throw new BadRequestException('Email already in use');
      }
      throw err;
    }
  }

  async login(emailInput: string, password: string): Promise<AuthResponse> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const ok = await this.passwordService.verifyPassword(password, user.passwordSalt, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.buildAuthResponse(user.id, user.email);
  }

  private async buildAuthResponse(userId: string, email: string): Promise<AuthResponse> {
    const payload: JwtPayload = { sub: userId, email };
    const accessToken = await this.jwtService.signAsync(payload);
    return { accessToken, user: { id: userId, email } };
  }

  getJwtExpiresIn(): string {
    return this.configService.get('JWT_EXPIRES_IN');
  }
}

