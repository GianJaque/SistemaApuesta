import { Test, TestingModule } from '@nestjs/testing';
import { BankrollController } from '../bankroll.controller';
import { BankrollService } from '../bankroll.service';

describe('BankrollController', () => {
  let controller: BankrollController;
  let service: {
    getConfig: jest.Mock;
    upsertConfig: jest.Mock;
    computeDashboard: jest.Mock;
  };

  beforeEach(async () => {
    service = {
      getConfig: jest.fn(),
      upsertConfig: jest.fn(),
      computeDashboard: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [BankrollController],
      providers: [{ provide: BankrollService, useValue: service }],
    }).compile();

    controller = module.get<BankrollController>(BankrollController);
  });

  describe('upsertConfig', () => {
    it('should upsert bankroll config', async () => {
      const userId = 'user-1';
      const dto = { initial_amount: 5000 };
      const config = {
        id: 'config-1',
        initialAmount: 5000,
        userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      service.upsertConfig.mockResolvedValue(config);

      const result = await controller.upsertConfig(userId, dto);

      expect(result).toEqual(config);
      expect(service.upsertConfig).toHaveBeenCalledWith(userId, dto);
    });
  });

  describe('getDashboard', () => {
    it('should return dashboard data', async () => {
      const userId = 'user-1';
      const dashboard = {
        total_balance: 1050,
        total_profit: 50,
        total_bets: 3,
        resolved_bets: 2,
        win_rate: 50,
        best_win: 200,
        worst_loss: -150,
        monthly_data: [],
      };

      service.computeDashboard.mockResolvedValue(dashboard);

      const result = await controller.getDashboard(userId);

      expect(result).toEqual(dashboard);
      expect(service.computeDashboard).toHaveBeenCalledWith(userId);
    });
  });
});