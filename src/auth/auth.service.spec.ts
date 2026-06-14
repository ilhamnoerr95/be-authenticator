import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { LoginUser } from './dto/login-auth';
import { RegisterUser } from './dto/register-auth';

type MockUserDelegate = {
  findUnique: jest.Mock;
  create: jest.Mock;
};

describe('AuthService', () => {
  let service: AuthService;
  let prisma: { user: MockUserDelegate };

  beforeEach(async () => {
    prisma = { user: { findUnique: jest.fn(), create: jest.fn() } };

    const module: TestingModule = await Test.createTestingModule({
      providers: [AuthService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('hashes the password (never stores plaintext) and returns a token + sanitized user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'u1',
          email: data.email,
          password: data.password,
          createdAt: new Date('2026-01-01T00:00:00Z'),
        }),
      );

      const res = await service.create(
        new RegisterUser('a@b.com', 'Secret@123'),
      );

      const storedPassword = prisma.user.create.mock.calls[0][0].data.password;
      expect(storedPassword).not.toBe('Secret@123');
      // scrypt format: "<16-byte salt hex>:<64-byte hash hex>"
      expect(storedPassword).toMatch(/^[a-f0-9]{32}:[a-f0-9]{128}$/);

      expect(res.token).toEqual(expect.any(String));
      expect(res.user).toEqual({
        id: 'u1',
        email: 'a@b.com',
        createdAt: expect.any(Date),
      });
      expect(res.user).not.toHaveProperty('password');
    });

    it('rejects a duplicate email with ConflictException', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'x',
        email: 'a@b.com',
        password: 'hash',
      });

      await expect(
        service.create(new RegisterUser('a@b.com', 'Secret@123')),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    // produce a real stored hash via the create() path so we exercise the roundtrip
    async function makeStoredHash(password: string): Promise<string> {
      prisma.user.findUnique.mockResolvedValueOnce(null);
      let hash = '';
      prisma.user.create.mockImplementationOnce(({ data }) => {
        hash = data.password;
        return Promise.resolve({
          id: 'u1',
          email: data.email,
          password: data.password,
          createdAt: new Date(),
        });
      });
      await service.create(new RegisterUser('a@b.com', password));
      return hash;
    }

    it('returns a token when the password matches', async () => {
      const password = 'Secret@123';
      const stored = await makeStoredHash(password);

      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        password: stored,
        createdAt: new Date(),
      });

      const res = await service.login(new LoginUser('a@b.com', password));
      expect(res.token).toEqual(expect.any(String));
      expect(res.user.email).toBe('a@b.com');
      expect(res.user).not.toHaveProperty('password');
    });

    it('rejects a wrong password with UnauthorizedException', async () => {
      const stored = await makeStoredHash('Secret@123');
      prisma.user.findUnique.mockResolvedValue({
        id: 'u1',
        email: 'a@b.com',
        password: stored,
        createdAt: new Date(),
      });

      await expect(
        service.login(new LoginUser('a@b.com', 'Wrong@123')),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects an unknown user with UnauthorizedException', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login(new LoginUser('nobody@b.com', 'Secret@123')),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
