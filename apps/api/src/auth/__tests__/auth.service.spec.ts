import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };
  let jwtService: {
    sign: jest.Mock;
  };
  let configService: {
    get: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };
    jwtService = { sign: jest.fn() };
    configService = { get: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('should register a new user with default categories', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'user-1',
        email: 'alice@example.com',
        name: 'Alice',
        createdAt: new Date(),
      });

      const result = await service.register({
        email: 'alice@example.com',
        password: 'securePass123',
        name: 'Alice',
      });

      expect(result).toEqual({
        id: 'user-1',
        email: 'alice@example.com',
        name: 'Alice',
        createdAt: expect.any(Date),
      });
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'alice@example.com' },
      });
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          email: 'alice@example.com',
          password: expect.any(String),
          name: 'Alice',
          categories: {
            create: [
              { name: 'Fútbol', icon: '⚽', color: '#4CAF50' },
              { name: 'Básquet', icon: '🏀', color: '#FF9800' },
            ],
          },
        },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
        },
      });
    });

    it('should throw ConflictException for duplicate email', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'existing-user' });

      await expect(
        service.register({
          email: 'alice@example.com',
          password: 'securePass123',
          name: 'Alice',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('should return tokens for valid credentials', async () => {
      const hashedPassword = await bcrypt.hash('securePass123', 4);
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'alice@example.com',
        password: hashedPassword,
      });
      jwtService.sign.mockReturnValue('mock-token');
      configService.get.mockImplementation((key: string) => {
        if (key === 'JWT_REFRESH_SECRET') return 'refresh-secret';
        if (key === 'JWT_REFRESH_EXPIRATION') return '7d';
        return '15m';
      });

      const result = await service.login({
        email: 'alice@example.com',
        password: 'securePass123',
      });

      expect(result).toEqual({
        access_token: 'mock-token',
        refresh_token: 'mock-token',
        token_type: 'Bearer',
      });
    });

    it('should throw UnauthorizedException for non-existent email', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'nonexistent@example.com',
          password: 'password',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for wrong password', async () => {
      const hashedPassword = await bcrypt.hash('securePass123', 4);
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'alice@example.com',
        password: hashedPassword,
      });

      await expect(
        service.login({
          email: 'alice@example.com',
          password: 'wrongpassword',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
