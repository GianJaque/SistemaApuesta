import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BankrollConfigDto } from './dto/bankroll-config.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class BankrollService {
  constructor(private readonly prisma: PrismaService) {}

  async getConfig(userId: string) {
    const config = await this.prisma.bankrollConfig.findUnique({
      where: { userId },
    });

    if (!config) {
      throw new NotFoundException('Bankroll not configured');
    }

    return config;
  }

  async upsertConfig(userId: string, dto: BankrollConfigDto) {
    const config = await this.prisma.bankrollConfig.upsert({
      where: { userId },
      update: {
        initialAmount: new Prisma.Decimal(dto.initial_amount),
      },
      create: {
        initialAmount: new Prisma.Decimal(dto.initial_amount),
        userId,
      },
    });

    return config;
  }

  async computeDashboard(userId: string) {
    // Get bankroll config
    const config = await this.getConfig(userId);

    // Get all bets for the user
    const bets = await this.prisma.bet.findMany({
      where: { userId },
      select: {
        status: true,
        netResult: true,
        createdAt: true,
      },
    });

    // Calculate KPIs
    const resolvedBets = bets.filter(
      (bet) => bet.status === 'WON' || bet.status === 'LOST',
    );
    const wonBets = bets.filter((bet) => bet.status === 'WON');

    const totalBets = bets.length;
    const resolvedBetsCount = resolvedBets.length;
    const winRate =
      resolvedBetsCount > 0 ? (wonBets.length / resolvedBetsCount) * 100 : 0;

    // Calculate total profit (sum of net_result for resolved bets)
    const totalProfit = resolvedBets.reduce((sum, bet) => {
      return sum + Number(bet.netResult);
    }, 0);

    // Calculate total balance (initial_amount + total_profit)
    const totalBalance = Number(config.initialAmount) + totalProfit;

    // Calculate best win and worst loss
    const wonNetResults = wonBets.map((bet) => Number(bet.netResult));
    const lostBets = bets.filter((bet) => bet.status === 'LOST');
    const lostNetResults = lostBets.map((bet) => Number(bet.netResult));

    const bestWin = wonNetResults.length > 0 ? Math.max(...wonNetResults) : null;
    const worstLoss =
      lostNetResults.length > 0 ? Math.min(...lostNetResults) : null;

    // Calculate monthly data (last 12 months)
    const monthlyData = this.calculateMonthlyData(resolvedBets);

    return {
      total_balance: totalBalance,
      total_profit: totalProfit,
      total_bets: totalBets,
      resolved_bets: resolvedBetsCount,
      win_rate: winRate,
      best_win: bestWin,
      worst_loss: worstLoss,
      monthly_data: monthlyData,
    };
  }

  private calculateMonthlyData(
    bets: { netResult: Prisma.Decimal; createdAt: Date }[],
  ) {
    const now = new Date();
    const months: { month: string; profit: number; bets: number }[] = [];

    // Generate last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        month: monthKey,
        profit: 0,
        bets: 0,
      });
    }

    // Aggregate bets by month
    bets.forEach((bet) => {
      const betDate = new Date(bet.createdAt);
      const monthKey = `${betDate.getFullYear()}-${String(betDate.getMonth() + 1).padStart(2, '0')}`;
      const monthEntry = months.find((m) => m.month === monthKey);
      if (monthEntry) {
        monthEntry.profit += Number(bet.netResult);
        monthEntry.bets += 1;
      }
    });

    return months;
  }
}