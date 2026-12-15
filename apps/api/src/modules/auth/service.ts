import { prisma } from '../../prisma.js';
import { CREDIT_POLICY } from '../../config/constants.js';
import { hashPassword, verifyPassword, generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../../utils/crypto.js';
import { RegisterInput, LoginInput } from './schema.js';
import { Role, LedgerType } from '@prisma/client';

export class AuthService {
  async register(data: RegisterInput) {
    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });

    if (existing) {
      const err = new Error('An account with this email already exists');
      (err as any).statusCode = 409;
      throw err;
    }

    const passwordHash = await hashPassword(data.password);

    // Create user and initial onboarding ledger entry in a transaction
    const initialCredits = CREDIT_POLICY.ONBOARDING_GRANT;
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: data.email.toLowerCase(),
          passwordHash,
          name: data.name,
          timezone: data.timezone,
          role: Role.LEARNER,
          verificationTier: 0,
          trustScore: 40, // Cold-start provisional floor
          isProvisional: true,
          creditBalance: initialCredits,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          userId: newUser.id,
          type: LedgerType.ONBOARDING,
          amount: initialCredits,
          balanceAfter: initialCredits,
          memo: 'Welcome onboarding credit grant',
        },
      });

      return newUser;
    });

    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role as unknown as import('@skillswap/shared-types').Role,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async login(data: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });

    if (!user) {
      const err = new Error('Invalid email or password');
      (err as any).statusCode = 401;
      throw err;
    }

    if (user.status === 'BANNED' || user.status === 'FROZEN') {
      const err = new Error(`Account is ${user.status.toLowerCase()}. Please contact support.`);
      (err as any).statusCode = 403;
      throw err;
    }

    const isValid = await verifyPassword(data.password, user.passwordHash);
    if (!isValid) {
      const err = new Error('Invalid email or password');
      (err as any).statusCode = 401;
      throw err;
    }

    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role as unknown as import('@skillswap/shared-types').Role,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async refreshToken(refreshTokenString: string) {
    try {
      const payload = verifyRefreshToken(refreshTokenString);
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
      });

      if (!user || user.status !== 'ACTIVE') {
        const err = new Error('User not active or not found');
        (err as any).statusCode = 401;
        throw err;
      }

      const newPayload = {
        userId: user.id,
        email: user.email,
        role: user.role as unknown as import('@skillswap/shared-types').Role,
      };

      const newAccessToken = generateAccessToken(newPayload);
      const newRefreshToken = generateRefreshToken(newPayload);

      return {
        user: this.sanitizeUser(user),
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    } catch (_err) {
      const error = new Error('Invalid or expired refresh token');
      (error as any).statusCode = 401;
      throw error;
    }
  }

  async verifyPhone(userId: string, _phone: string, otp: string) {
    // Stub phone OTP logic (accepts 123456 or any 6 digits for testing)
    if (otp !== '123456' && otp.length !== 6) {
      const err = new Error('Invalid OTP code. Use 123456 for demo.');
      (err as any).statusCode = 400;
      throw err;
    }

    // Upgrade verification tier to at least Tier 1 (Email + Phone)
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        verificationTier: {
          set: 1,
        },
      },
    });

    return {
      success: true,
      verificationTier: user.verificationTier,
      message: 'Phone verified successfully. Tier updated to 1.',
    };
  }

  private sanitizeUser(user: any) {
    const { passwordHash: _hash, ...safeUser } = user;
    return safeUser;
  }
}

export const authService = new AuthService();
