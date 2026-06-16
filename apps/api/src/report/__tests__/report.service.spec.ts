import { Test, TestingModule } from '@nestjs/testing';
import { ReportService } from '../report.service';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '@prisma/client';

describe('ReportService', () => {
  let service: ReportService;
  let prisma: {
    bet: {
      findMany: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      bet: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<ReportService>(ReportService);
  });

  describe('findFiltered', () => {
    it('should return filtered bets with summary', async () => {
      const userId = 'user-1';
      const bets = [
        {
          id: 'bet-1',
          amount: new Prisma.Decimal(100),
          odds: new Prisma.Decimal(2.0),
          status: 'WON',
          netResult: new Prisma.Decimal(100),
          description: 'Test bet',
          createdAt: new Date('2026-01-15'),
          category: { id: 'cat-1', name: 'Fútbol' },
        },
      ];

      prisma.bet.findMany.mockResolvedValue(bets);

      const result = await service.findFiltered(userId, {});

      expect(result.data).toEqual(bets);
      expect(result.summary.total_bets).toBe(1);
      expect(result.summary.resolved_bets).toBe(1);
      expect(result.summary.total_profit).toBe(100);
      expect(result.summary.win_rate).toBe(100);
    });

    it('should apply month filter correctly', async () => {
      const userId = 'user-1';
      const bets = [
        {
          id: 'bet-1',
          amount: new Prisma.Decimal(100),
          odds: new Prisma.Decimal(2.0),
          status: 'WON',
          netResult: new Prisma.Decimal(100),
          description: 'Test bet',
          createdAt: new Date('2026-01-15'),
          category: { id: 'cat-1', name: 'Fútbol' },
        },
      ];

      prisma.bet.findMany.mockResolvedValue(bets);

      await service.findFiltered(userId, { month: '2026-01' });

      expect(prisma.bet.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId,
            createdAt: expect.objectContaining({
              gte: expect.any(Date),
              lte: expect.any(Date),
            }),
          }),
        }),
      );
    });

    it('should apply category filter correctly', async () => {
      const userId = 'user-1';
      prisma.bet.findMany.mockResolvedValue([]);

      await service.findFiltered(userId, { category_id: 'cat-1' });

      expect(prisma.bet.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId,
            categoryId: 'cat-1',
          }),
        }),
      );
    });

    it('should apply status filter correctly', async () => {
      const userId = 'user-1';
      prisma.bet.findMany.mockResolvedValue([]);

      await service.findFiltered(userId, { status: 'WON' });

      expect(prisma.bet.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId,
            status: 'WON',
          }),
        }),
      );
    });

    it('should handle empty results', async () => {
      const userId = 'user-1';
      prisma.bet.findMany.mockResolvedValue([]);

      const result = await service.findFiltered(userId, {
        month: '2099-01',
      });

      expect(result.data).toEqual([]);
      expect(result.summary.total_bets).toBe(0);
      expect(result.summary.total_profit).toBe(0);
      expect(result.summary.win_rate).toBe(0);
      expect(result.summary.average_odds).toBe(0);
      expect(result.summary.average_amount).toBe(0);
      expect(result.summary.best_bet).toBeNull();
      expect(result.summary.worst_bet).toBeNull();
    });
  });

  describe('computeSummary', () => {
    it('should compute summary with mixed bet statuses', () => {
      const bets = [
        {
          id: 'bet-1',
          amount: new Prisma.Decimal(100),
          odds: new Prisma.Decimal(2.0),
          status: 'WON',
          netResult: new Prisma.Decimal(100),
        },
        {
          id: 'bet-2',
          amount: new Prisma.Decimal(50),
          odds: new Prisma.Decimal(1.5),
          status: 'LOST',
          netResult: new Prisma.Decimal(-50),
        },
        {
          id: 'bet-3',
          amount: new Prisma.Decimal(200),
          odds: new Prisma.Decimal(3.0),
          status: 'PENDING',
          netResult: new Prisma.Decimal(0),
        },
      ];

      const summary = service.computeSummary(bets);

      expect(summary.total_bets).toBe(3);
      expect(summary.resolved_bets).toBe(2);
      expect(summary.total_profit).toBe(50); // 100 - 50
      expect(summary.win_rate).toBe(50); // 1 WON / 2 resolved
      expect(summary.average_odds).toBeCloseTo(2.167, 2); // (2.0 + 1.5 + 3.0) / 3
      expect(summary.average_amount).toBeCloseTo(116.67, 0); // (100 + 50 + 200) / 3
      expect(summary.best_bet).toEqual({
        id: 'bet-1',
        amount: 100,
        net_result: 100,
      });
      expect(summary.worst_bet).toEqual({
        id: 'bet-2',
        amount: 50,
        net_result: -50,
      });
    });

    it('should handle empty bets array', () => {
      const summary = service.computeSummary([]);

      expect(summary.total_bets).toBe(0);
      expect(summary.resolved_bets).toBe(0);
      expect(summary.total_profit).toBe(0);
      expect(summary.win_rate).toBe(0);
      expect(summary.average_odds).toBe(0);
      expect(summary.average_amount).toBe(0);
      expect(summary.best_bet).toBeNull();
      expect(summary.worst_bet).toBeNull();
    });

    it('should handle only pending bets', () => {
      const bets = [
        {
          id: 'bet-1',
          amount: new Prisma.Decimal(100),
          odds: new Prisma.Decimal(2.0),
          status: 'PENDING',
          netResult: new Prisma.Decimal(0),
        },
      ];

      const summary = service.computeSummary(bets);

      expect(summary.total_bets).toBe(1);
      expect(summary.resolved_bets).toBe(0);
      expect(summary.total_profit).toBe(0);
      expect(summary.win_rate).toBe(0);
      expect(summary.best_bet).toBeNull();
      expect(summary.worst_bet).toBeNull();
    });

    it('should correctly identify best and worst bets', () => {
      const bets = [
        {
          id: 'bet-1',
          amount: new Prisma.Decimal(100),
          odds: new Prisma.Decimal(2.0),
          status: 'WON',
          netResult: new Prisma.Decimal(100),
        },
        {
          id: 'bet-2',
          amount: new Prisma.Decimal(100),
          odds: new Prisma.Decimal(3.0),
          status: 'WON',
          netResult: new Prisma.Decimal(200),
        },
        {
          id: 'bet-3',
          amount: new Prisma.Decimal(100),
          odds: new Prisma.Decimal(2.0),
          status: 'LOST',
          netResult: new Prisma.Decimal(-100),
        },
        {
          id: 'bet-4',
          amount: new Prisma.Decimal(200),
          odds: new Prisma.Decimal(1.5),
          status: 'LOST',
          netResult: new Prisma.Decimal(-200),
        },
      ];

      const summary = service.computeSummary(bets);

      expect(summary.best_bet).toEqual({
        id: 'bet-2',
        amount: 100,
        net_result: 200,
      });
      expect(summary.worst_bet).toEqual({
        id: 'bet-4',
        amount: 200,
        net_result: -200,
      });
    });
  });
});
