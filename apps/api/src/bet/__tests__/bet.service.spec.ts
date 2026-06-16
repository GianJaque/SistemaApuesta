import { Test, TestingModule } from '@nestjs/testing';
import { BetService } from '../bet.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

describe('BetService', () => {
  let service: BetService;
  let prisma: {
    bet: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      count: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    category: {
      findUnique: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      bet: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      category: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BetService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<BetService>(BetService);
  });

  describe('create', () => {
    it('should create a bet for a user', async () => {
      const userId = 'user-1';
      const dto = {
        amount: 100,
        odds: 2.5,
        category_id: 'cat-1',
        description: 'Champions League Final',
      };
      const mockCategory = { id: 'cat-1', userId };
      const expectedBet = {
        id: 'bet-1',
        amount: new Prisma.Decimal(100),
        odds: new Prisma.Decimal(2.5),
        status: 'PENDING',
        netResult: new Prisma.Decimal(0),
        description: 'Champions League Final',
        categoryId: 'cat-1',
        userId,
        createdAt: new Date(),
        category: { id: 'cat-1', name: 'Fútbol' },
      };

      prisma.category.findUnique.mockResolvedValue(mockCategory);
      prisma.bet.create.mockResolvedValue(expectedBet);

      const result = await service.create(userId, dto);

      expect(result).toEqual(expectedBet);
      expect(prisma.category.findUnique).toHaveBeenCalledWith({
        where: { id: 'cat-1' },
      });
      expect(prisma.bet.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException for non-existent category', async () => {
      const userId = 'user-1';
      const dto = {
        amount: 100,
        odds: 2.5,
        category_id: 'nonexistent',
      };

      prisma.category.findUnique.mockResolvedValue(null);

      await expect(service.create(userId, dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for category belonging to another user', async () => {
      const userId = 'user-1';
      const dto = {
        amount: 100,
        odds: 2.5,
        category_id: 'cat-1',
      };
      const mockCategory = { id: 'cat-1', userId: 'user-2' };

      prisma.category.findUnique.mockResolvedValue(mockCategory);

      await expect(service.create(userId, dto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated bets for user', async () => {
      const userId = 'user-1';
      const bets = [
        { id: 'bet-1', userId, status: 'PENDING' },
        { id: 'bet-2', userId, status: 'WON' },
      ];

      prisma.bet.findMany.mockResolvedValue(bets);
      prisma.bet.count.mockResolvedValue(2);

      const result = await service.findAll(userId, {});

      expect(result.data).toEqual(bets);
      expect(result.total_count).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });

    it('should filter by status', async () => {
      const userId = 'user-1';
      const bets = [{ id: 'bet-1', userId, status: 'WON' }];

      prisma.bet.findMany.mockResolvedValue(bets);
      prisma.bet.count.mockResolvedValue(1);

      const result = await service.findAll(userId, { status: 'WON' });

      expect(result.data).toEqual(bets);
      expect(prisma.bet.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'WON' }),
        }),
      );
    });

    it('should filter by category_id', async () => {
      const userId = 'user-1';
      const bets = [{ id: 'bet-1', userId, categoryId: 'cat-1' }];

      prisma.bet.findMany.mockResolvedValue(bets);
      prisma.bet.count.mockResolvedValue(1);

      const result = await service.findAll(userId, { category_id: 'cat-1' });

      expect(result.data).toEqual(bets);
      expect(prisma.bet.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ categoryId: 'cat-1' }),
        }),
      );
    });

    it('should paginate correctly', async () => {
      const userId = 'user-1';
      const bets = [{ id: 'bet-21', userId }];

      prisma.bet.findMany.mockResolvedValue(bets);
      prisma.bet.count.mockResolvedValue(50);

      const result = await service.findAll(userId, { page: 2, limit: 20 });

      expect(result.page).toBe(2);
      expect(result.limit).toBe(20);
      expect(prisma.bet.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 20 }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a bet by id', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';
      const bet = { id: betId, userId, status: 'PENDING' };

      prisma.bet.findUnique.mockResolvedValue(bet);

      const result = await service.findOne(userId, betId);

      expect(result).toEqual(bet);
    });

    it('should throw NotFoundException if bet not found', async () => {
      const userId = 'user-1';
      const betId = 'nonexistent';

      prisma.bet.findUnique.mockResolvedValue(null);

      await expect(service.findOne(userId, betId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if bet belongs to another user', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';
      const bet = { id: betId, userId: 'user-2' };

      prisma.bet.findUnique.mockResolvedValue(bet);

      await expect(service.findOne(userId, betId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateStatus', () => {
    it('should resolve bet as WON with correct net_result', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';
      const bet = {
        id: betId,
        userId,
        status: 'PENDING',
        amount: new Prisma.Decimal(100),
        odds: new Prisma.Decimal(2.5),
      };
      const updatedBet = {
        ...bet,
        status: 'WON',
        netResult: new Prisma.Decimal(150),
      };

      prisma.bet.findUnique.mockResolvedValue(bet);
      prisma.bet.update.mockResolvedValue(updatedBet);

      const result = await service.updateStatus(userId, betId, {
        status: 'WON',
      });

      expect(result.status).toBe('WON');
      expect(result.netResult).toEqual(new Prisma.Decimal(150));
    });

    it('should resolve bet as LOST with correct net_result', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';
      const bet = {
        id: betId,
        userId,
        status: 'PENDING',
        amount: new Prisma.Decimal(100),
        odds: new Prisma.Decimal(2.0),
      };
      const updatedBet = {
        ...bet,
        status: 'LOST',
        netResult: new Prisma.Decimal(-100),
      };

      prisma.bet.findUnique.mockResolvedValue(bet);
      prisma.bet.update.mockResolvedValue(updatedBet);

      const result = await service.updateStatus(userId, betId, {
        status: 'LOST',
      });

      expect(result.status).toBe('LOST');
      expect(result.netResult).toEqual(new Prisma.Decimal(-100));
    });

    it('should throw ConflictException if bet already resolved', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';
      const bet = {
        id: betId,
        userId,
        status: 'WON',
        amount: new Prisma.Decimal(100),
        odds: new Prisma.Decimal(2.0),
      };

      prisma.bet.findUnique.mockResolvedValue(bet);

      await expect(
        service.updateStatus(userId, betId, { status: 'LOST' }),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException if bet not found', async () => {
      const userId = 'user-1';
      const betId = 'nonexistent';

      prisma.bet.findUnique.mockResolvedValue(null);

      await expect(
        service.updateStatus(userId, betId, { status: 'WON' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if bet belongs to another user', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';
      const bet = {
        id: betId,
        userId: 'user-2',
        status: 'PENDING',
        amount: new Prisma.Decimal(100),
        odds: new Prisma.Decimal(2.0),
      };

      prisma.bet.findUnique.mockResolvedValue(bet);

      await expect(
        service.updateStatus(userId, betId, { status: 'WON' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('should delete a pending bet', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';
      const bet = { id: betId, userId, status: 'PENDING' };

      prisma.bet.findUnique.mockResolvedValue(bet);
      prisma.bet.delete.mockResolvedValue(bet);

      await service.delete(userId, betId);

      expect(prisma.bet.delete).toHaveBeenCalledWith({
        where: { id: betId },
      });
    });

    it('should throw ConflictException if bet is resolved', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';
      const bet = { id: betId, userId, status: 'WON' };

      prisma.bet.findUnique.mockResolvedValue(bet);

      await expect(service.delete(userId, betId)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw NotFoundException if bet not found', async () => {
      const userId = 'user-1';
      const betId = 'nonexistent';

      prisma.bet.findUnique.mockResolvedValue(null);

      await expect(service.delete(userId, betId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if bet belongs to another user', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';
      const bet = { id: betId, userId: 'user-2', status: 'PENDING' };

      prisma.bet.findUnique.mockResolvedValue(bet);

      await expect(service.delete(userId, betId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
