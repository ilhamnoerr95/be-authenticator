import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes, scrypt as _scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import * as jwt from 'jsonwebtoken';
import { RegisterUser } from './dto/register-auth';
import { LoginUser } from './dto/login-auth';
import { PrismaService } from '../prisma/prisma.service';

const scrypt = promisify(_scrypt);

@Injectable()
export class AuthService {
  constructor(private prismaServe: PrismaService) {}

  // hash a plaintext password -> "salt:hash" (scrypt, no native deps required)
  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const derived = (await scrypt(password, salt, 64)) as Buffer;
    return `${salt}:${derived.toString('hex')}`;
  }

  // constant-time compare of a plaintext password against a stored "salt:hash"
  private async verifyPassword(
    password: string,
    stored: string,
  ): Promise<boolean> {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    const derived = (await scrypt(password, salt, 64)) as Buffer;
    const hashBuf = Buffer.from(hash, 'hex');
    if (hashBuf.length !== derived.length) return false;
    return timingSafeEqual(hashBuf, derived);
  }

  private signToken(user: { id: string; email: string }): string {
    const secret = process.env.JWT_SECRET ?? 'dev-secret-change-me';
    return jwt.sign({ sub: user.id, email: user.email }, secret, {
      expiresIn: '7d',
    });
  }

  async create(createAuthDto: RegisterUser) {
    const existing = await this.prismaServe.user.findUnique({
      where: { email: createAuthDto.email },
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const user = await this.prismaServe.user.create({
      data: {
        email: createAuthDto.email,
        password: await this.hashPassword(createAuthDto.password),
      },
    });

    return {
      token: this.signToken(user),
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
    };
  }

  async login(loginDto: LoginUser) {
    const user = await this.prismaServe.user.findUnique({
      where: { email: loginDto.email },
    });

    const valid =
      user && (await this.verifyPassword(loginDto.password, user.password));
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      token: this.signToken(user),
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
    };
  }

  findAll() {
    return `This action returns all auth`;
  }

  findOne(id: number) {
    return `This action returns a #${id} auth`;
  }

  remove(id: number) {
    return `This action removes a #${id} auth`;
  }
}
