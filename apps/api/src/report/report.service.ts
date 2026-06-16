import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

export interface ReportFilters {
  month?: string;
  category_id?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
}

export interface ReportSummary {
  total_bets: number;
  resolved_bets: number;
  total_profit: number;
  win_rate: number;
  average_odds: number;
  average_amount: number;
  best_bet: { id: string; amount: number; net_result: number } | null;
  worst_bet: { id: string; amount: number; net_result: number } | null;
}

export interface ReportResponse {
  data: any[];
  summary: ReportSummary;
}

@Injectable()
export class ReportService {
  constructor(private readonly prisma: PrismaService) {}

  async findFiltered(userId: string, filters: ReportFilters): Promise<ReportResponse> {
    const where = this.buildWhereClause(userId, filters);

    const bets = await this.prisma.bet.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { category: { select: { id: true, name: true } } },
    });

    const summary = this.computeSummary(bets);

    return { data: bets, summary };
  }

  private buildWhereClause(userId: string, filters: ReportFilters): Prisma.BetWhereInput {
    const where: Prisma.BetWhereInput = {
      userId,
    };

    // Filter by month (YYYY-MM)
    if (filters.month) {
      const [year, month] = filters.month.split('-').map(Number);
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0, 23, 59, 59, 999);
      where.createdAt = {
        gte: startDate,
        lte: endDate,
      };
    }

    // Filter by category
    if (filters.category_id) {
      where.categoryId = filters.category_id;
    }

    // Filter by status
    if (filters.status) {
      where.status = filters.status as any;
    }

    // Filter by date range (overrides month filter if both provided)
    if (filters.date_from || filters.date_to) {
      where.createdAt = {
        ...(filters.date_from && { gte: new Date(filters.date_from) }),
        ...(filters.date_to && { lte: new Date(filters.date_to) }),
      };
    }

    return where;
  }

  computeSummary(bets: any[]): ReportSummary {
    const totalBets = bets.length;
    const resolvedBets = bets.filter(
      (bet) => bet.status === 'WON' || bet.status === 'LOST',
    );
    const resolvedCount = resolvedBets.length;

    // Total profit
    const totalProfit = resolvedBets.reduce(
      (sum, bet) => sum + Number(bet.netResult),
      0,
    );

    // Win rate
    const wonBets = resolvedBets.filter((bet) => bet.status === 'WON');
    const winRate = resolvedCount > 0 ? (wonBets.length / resolvedCount) * 100 : 0;

    // Average odds
    const totalOdds = bets.reduce((sum, bet) => sum + Number(bet.odds), 0);
    const averageOdds = totalBets > 0 ? totalOdds / totalBets : 0;

    // Average amount
    const totalAmount = bets.reduce((sum, bet) => sum + Number(bet.amount), 0);
    const averageAmount = totalBets > 0 ? totalAmount / totalBets : 0;

    // Best bet (highest net_result)
    const bestBet =
      resolvedBets.length > 0
        ? resolvedBets.reduce((best, bet) =>
            Number(bet.netResult) > Number(best.netResult) ? bet : best,
          )
        : null;

    // Worst bet (lowest net_result)
    const worstBet =
      resolvedBets.length > 0
        ? resolvedBets.reduce((worst, bet) =>
            Number(bet.netResult) < Number(worst.netResult) ? bet : worst,
          )
        : null;

    return {
      total_bets: totalBets,
      resolved_bets: resolvedCount,
      total_profit: totalProfit,
      win_rate: winRate,
      average_odds: averageOdds,
      average_amount: averageAmount,
      best_bet: bestBet
        ? {
            id: bestBet.id,
            amount: Number(bestBet.amount),
            net_result: Number(bestBet.netResult),
          }
        : null,
      worst_bet: worstBet
        ? {
            id: worstBet.id,
            amount: Number(worstBet.amount),
            net_result: Number(worstBet.netResult),
          }
        : null,
    };
  }
}
