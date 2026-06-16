import { Test, TestingModule } from '@nestjs/testing';
import { BetController } from '../bet.controller';
import { BetService } from '../bet.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

describe('BetController', () => {
  let controller: BetController;
  let betService: {
    create: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
    updateStatus: jest.Mock;
    delete: jest.Mock;
  };

  beforeEach(async () => {
    betService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      updateStatus: jest.fn(),
      delete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [BetController],
      providers: [{ provide: BetService, useValue: betService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<BetController>(BetController);
  });

  describe('create', () => {
    it('should create a bet', async () => {
      const userId = 'user-1';
      const dto = {
        amount: 100,
        odds: 2.5,
        category_id: 'cat-1',
        description: 'Champions League Final',
      };
      const mockBet = {
        id: 'bet-1',
        amount: 100,
        odds: 2.5,
        status: 'PENDING',
        netResult: 0,
        description: 'Champions League Final',
        categoryId: 'cat-1',
        userId,
        createdAt: new Date(),
      };

      betService.create.mockResolvedValue(mockBet);

      const result = await controller.create(userId, dto);

      expect(result).toEqual(mockBet);
      expect(betService.create).toHaveBeenCalledWith(userId, dto);
    });
  });

  describe('findAll', () => {
    it('should return paginated bets', async () => {
      const userId = 'user-1';
      const mockResult = {
        data: [
          { id: 'bet-1', userId, status: 'PENDING' },
          { id: 'bet-2', userId, status: 'WON' },
        ],
        total_count: 2,
        page: 1,
        limit: 20,
      };

      betService.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll(userId);

      expect(result).toEqual(mockResult);
      expect(betService.findAll).toHaveBeenCalledWith(userId, {
        category_id: undefined,
        status: undefined,
        from: undefined,
        to: undefined,
        page: undefined,
        limit: undefined,
      });
    });

    it('should pass filters to service', async () => {
      const userId = 'user-1';
      const mockResult = { data: [], total_count: 0, page: 1, limit: 10 };

      betService.findAll.mockResolvedValue(mockResult);

      await controller.findAll(
        userId,
        'cat-1',
        'WON',
        '2026-01-01',
        '2026-06-30',
        '2',
        '10',
      );

      expect(betService.findAll).toHaveBeenCalledWith(userId, {
        category_id: 'cat-1',
        status: 'WON',
        from: '2026-01-01',
        to: '2026-06-30',
        page: 2,
        limit: 10,
      });
    });
  });

  describe('findOne', () => {
    it('should return a bet by id', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';
      const mockBet = { id: betId, userId, status: 'PENDING' };

      betService.findOne.mockResolvedValue(mockBet);

      const result = await controller.findOne(userId, betId);

      expect(result).toEqual(mockBet);
      expect(betService.findOne).toHaveBeenCalledWith(userId, betId);
    });
  });

  describe('updateStatus', () => {
    it('should update bet status', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';
      const dto = { status: 'WON' as const };
      const mockBet = {
        id: betId,
        userId,
        status: 'WON',
        netResult: 150,
      };

      betService.updateStatus.mockResolvedValue(mockBet);

      const result = await controller.updateStatus(userId, betId, dto);

      expect(result).toEqual(mockBet);
      expect(betService.updateStatus).toHaveBeenCalledWith(userId, betId, dto);
    });
  });

  describe('delete', () => {
    it('should delete a pending bet', async () => {
      const userId = 'user-1';
      const betId = 'bet-1';

      betService.delete.mockResolvedValue(undefined);

      await controller.delete(userId, betId);

      expect(betService.delete).toHaveBeenCalledWith(userId, betId);
    });
  });
});
