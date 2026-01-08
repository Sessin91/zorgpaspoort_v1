import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { Identity, IdentityType } from '../../database/entities/identity.entity';
import { DeviceSession } from '../../database/entities/device-session.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const MAX_SESSIONS = 3;
const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Identity)
    private readonly identityRepository: Repository<Identity>,
    @InjectRepository(DeviceSession)
    private readonly sessionRepository: Repository<DeviceSession>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto) {
    const existingUser = await this.identityRepository.findOne({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(registerDto.password, SALT_ROUNDS);

    const identity = this.identityRepository.create({
      email: registerDto.email,
      passwordHash,
      displayName: registerDto.displayName || registerDto.email.split('@')[0],
      type: IdentityType.PROFESSIONAL,
      contextJson: {},
    });

    await this.identityRepository.save(identity);

    return {
      message: 'Registration successful',
      userId: identity.id,
    };
  }

  async login(loginDto: LoginDto) {
    const identity = await this.identityRepository.findOne({
      where: { email: loginDto.email },
    });

    if (!identity) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      identity.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Enforce max 3 devices (FIFO)
    await this.enforceMaxSessions(identity.id);

    // Generate tokens
    const tokens = await this.generateTokens(identity);

    // Create session
    await this.createSession(
      identity.id,
      tokens.refreshToken,
      loginDto.deviceFingerprint,
      loginDto.deviceName,
    );

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: identity.id,
        email: identity.email,
        displayName: identity.displayName,
        type: identity.type,
      },
    };
  }

  async refreshToken(refreshToken: string) {
    const refreshTokenHash = await this.hashToken(refreshToken);

    const session = await this.sessionRepository.findOne({
      where: { refreshTokenHash },
      relations: ['identity'],
    });

    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Generate new tokens
    const tokens = await this.generateTokens(session.identity);

    // Update session with new refresh token
    session.refreshTokenHash = await this.hashToken(tokens.refreshToken);
    session.lastActiveAt = new Date();
    await this.sessionRepository.save(session);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async logout(userId: string, authHeader: string) {
    // Extract token and find session to delete
    // For simplicity, delete all sessions for this user from this request
    // In production, you'd want to identify the specific session
    const token = authHeader?.replace('Bearer ', '');

    // Delete the current session
    // In a full implementation, you'd identify the session by the refresh token
    await this.sessionRepository.delete({ identityId: userId });

    return { message: 'Logout successful' };
  }

  async generateReAuthToken(userId: string): Promise<{ reAuthToken: string; expiresIn: number }> {
    const payload = {
      sub: userId,
      type: 're-auth',
      iat: Math.floor(Date.now() / 1000),
    };

    const reAuthToken = this.jwtService.sign(payload, { expiresIn: '30s' });

    return {
      reAuthToken,
      expiresIn: 30,
    };
  }

  async validateReAuthToken(token: string): Promise<boolean> {
    try {
      const payload = this.jwtService.verify(token);
      return payload.type === 're-auth';
    } catch {
      return false;
    }
  }

  async requestPasswordReset(email: string) {
    const identity = await this.identityRepository.findOne({
      where: { email },
    });

    // Always return success to prevent email enumeration
    if (!identity) {
      return { message: 'If the email exists, a reset link has been sent' };
    }

    // In production, generate reset token and send email
    // const resetToken = uuidv4();
    // await this.emailService.sendPasswordResetEmail(email, resetToken);

    return { message: 'If the email exists, a reset link has been sent' };
  }

  private async generateTokens(identity: Identity) {
    const payload = {
      sub: identity.id,
      email: identity.email,
      type: identity.type,
    };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = uuidv4();

    return { accessToken, refreshToken };
  }

  private async hashToken(token: string): Promise<string> {
    return bcrypt.hash(token, SALT_ROUNDS);
  }

  private async createSession(
    identityId: string,
    refreshToken: string,
    deviceFingerprint?: string,
    deviceName?: string,
  ) {
    const session = this.sessionRepository.create({
      identityId,
      refreshTokenHash: await this.hashToken(refreshToken),
      deviceFingerprint,
      deviceName,
      lastActiveAt: new Date(),
    });

    await this.sessionRepository.save(session);
  }

  private async enforceMaxSessions(identityId: string) {
    const sessions = await this.sessionRepository.find({
      where: { identityId },
      order: { createdAt: 'ASC' },
    });

    if (sessions.length >= MAX_SESSIONS) {
      // Delete oldest session (FIFO)
      const oldestSession = sessions[0];
      await this.sessionRepository.delete(oldestSession.id);
    }
  }
}
