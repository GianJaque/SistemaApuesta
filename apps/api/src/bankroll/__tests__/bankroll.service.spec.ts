import { Test, TestingModule } from '@nestjs/testing';
import { BankrollService } from '../bankroll.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

describe('BankrollService', () => {
  let service: BankrollService;
  let prisma: {
    bankrollConfig: {
      findUnique: jest.Mock;
      upsert: jest.Mock;
    };
    bet: {
      findMany: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      bankrollConfig: {
        findUnique: jest.fn(),
        upsert: jest.fn(),
      },
      bet: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BankrollService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<BankrollService>(BankrollService);
  });

  describe('getConfig', () => {
    it('should return bankroll config for user', async () => {
      const userId = 'user-1';
      const config = {
        id: 'config-1',
        initialAmount: new Prisma.Decimal(1000),
        userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      prisma.bankrollConfig.findUnique.mockResolvedValue(config);

      const result = await service.getConfig(userId);

      expect(result).toEqual(config);
      expect(prisma.bankrollConfig.findUnique).toHaveBeenCalledWith({
        where: { userId },
      });
    });

    it('should throw NotFoundException if config not found', async () => {
      const userId = 'user-1';

      prisma.bankrollConfig.findUnique.mockResolvedValue(null);

      await expect(service.getConfig(userId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('upsertConfig', () => {
    it('should create new bankroll config', async () => {
      const userId = 'user-1';
      const dto = { initial_amount: 5000 };
      const config = {
        id: 'config-1',
        initialAmount: new Prisma.Decimal(5000),
        userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      prisma.bankrollConfig.upsert.mockResolvedValue(config);

      const result = await service.upsertConfig(userId, dto);

      expect(result).toEqual(config);
      expect(prisma.bankrollConfig.upsert).toHaveBeenCalledWith({
        where: { userId },
        update: { initialAmount: new Prisma.Decimal(5000) },
        create: { initialAmount: new Prisma.Decimal(5000), userId },
      });
    });

    it('should update existing bankroll config', async () => {
      const userId = 'user-1';
      const dto = { initial_amount: 10000 };
      const config = {
        id: 'config-1',
        initialAmount: new Prisma.Decimal(10000),
        userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      prisma.bankrollConfig.upsert.mockResolvedValue(config);

      const result = await service.upsertConfig(userId, dto);

      expect(result).toEqual(config);
      expect(prisma.bankrollConfig.upsert).toHaveBeenCalled();
    });
  });

  describe('computeDashboard', () => {
    it('should compute dashboard with mixed bet statuses', async () => {
      const userId = 'user-1';
      const config = {
        id: 'config-1',
        initialAmount: new Prisma.Decimal(1000),
        userId,
      };
      const bets = [
        {
          status: 'WON',
          netResult: new Prisma.Decimal(200),
          createdAt: new Date('2026-01-15'),
        },
        {
          status: 'LOST',
          netResult: new Prisma.Decimal(-150),
          createdAt: new Date('2026-01-20'),
        },
        {
          status: 'PENDING',
          netResult: new Prisma.Decimal(0),
          createdAt: new Date('2026-01-25'),
        },
      ];

      prisma.bankrollConfig.findUnique.mockResolvedValue(config);
      prisma.bet.findMany.mockResolvedValue(bets);

      const result = await service.computeDashboard(userId);

      expect(result.total_balance).toBe(1050); // 1000 + 200 - 150
      expect(result.total_profit).toBe(50); // 200 - 150
      expect(result.total_bets).toBe(3);
      expect(result.resolved_bets).toBe(2);
      expect(result.win_rate).toBe(50); // 1 WON / 2 resolved
      expect(result.best_win).toBe(200);
      expect(result.worst_loss).toBe(-150);
      expect(result.monthly_data).toHaveLength(12);
    });

    it('should compute dashboard with no resolved bets', async () => {
      const userId = 'user-1';
      const config = {
        id: 'config-1',
        initialAmount: new Prisma.Decimal(1000),
        userId,
      };
      const bets = [
        {
          status: 'PENDING',
          netResult: new Prisma.Decimal(0),
          createdAt: new Date(),
        },
      ];

      prisma.bankrollConfig.findUnique.mockResolvedValue(config);
      prisma.bet.findMany.mockResolvedValue(bets);

      const result = await service.computeDashboard(userId);

      expect(result.total_balance).toBe(1000);
      expect(result.total_profit).toBe(0);
      expect(result.total_bets).toBe(1);
      expect(result.resolved_bets).toBe(0);
      expect(result.win_rate).toBe(0);
      expect(result.best_win).toBeNull();
      expect(result.worst_loss).toBeNull();
    });

    it('should compute dashboard with no bets', async () => {
      const userId = 'user-1';
      const config = {
        id: 'config-1',
        initialAmount: new Prisma.Decimal(1000),
        userId,
      };

      prisma.bankrollConfig.findUnique.mockResolvedValue(config);
      prisma.bet.findMany.mockResolvedValue([]);

      const result = await service.computeDashboard(userId);

      expect(result.total_balance).toBe(1000);
      expect(result.total_profit).toBe(0);
      expect(result.total_bets).toBe(0);
      expect(result.resolved_bets).toBe(0);
      expect(result.win_rate).toBe(0);
      expect(result.best_win).toBeNull();
      expect(result.worst_loss).toBeNull();
    });

    it('should throw NotFoundException if bankroll not configured', async () => {
      const userId = 'user-1';

      prisma.bankrollConfig.findUnique.mockResolvedValue(null);

      await expect(service.computeDashboard(userId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should aggregate monthly data correctly', async () => {
      const userId = 'user-1';
      const config = {
        id: 'config-1',
        initialAmount: new Prisma.Decimal(1000),
        userId,
      };
      const bets = [
        {
          status: 'WON',
          netResult: new Prisma.Decimal(100),
          createdAt: new Date('2026-01-10'),
        },
        {
          status: 'WON',
          netResult: new Prisma.Decimal(200),
          createdAt: new Date('2026-01-20'),
        },
        {
          status: 'LOST',
          netResult: new Prisma.Decimal(-50),
          createdAt: new Date('2026-03-15'),
        },
      ];

      prisma.bankrollConfig.findUnique.mockResolvedValue(config);
      prisma.bet.findMany.mockResolvedValue(bets);

      const result = await service.computeDashboard(userId);

      // Find January and March in monthly data
      const january = result.monthly_data.find((m) => m.month === '2026-01');
      const march = result.monthly_data.find((m) => m.month === '2026-03');

      expect(january).toBeDefined();
      expect(january!.profit).toBe(300); // 100 + 200
      expect(january!.bets).toBe(2);

      expect(march).toBeDefined();
      expect(march!.profit).toBe(-50);
      expect(march!.bets).toBe(1);
    });
  });
});