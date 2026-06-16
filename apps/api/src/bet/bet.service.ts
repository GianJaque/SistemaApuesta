import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBetDto } from './dto/create-bet.dto';
import { UpdateBetStatusDto } from './dto/update-bet-status.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class BetService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBetDto) {
    // Validate category exists and belongs to user
    const category = await this.prisma.category.findUnique({
      where: { id: dto.category_id },
    });

    if (!category || category.userId !== userId) {
      throw new BadRequestException('Category not found');
    }

    return this.prisma.bet.create({
      data: {
        amount: new Prisma.Decimal(dto.amount),
        odds: new Prisma.Decimal(dto.odds),
        status: 'PENDING',
        netResult: new Prisma.Decimal(0),
        description: dto.description,
        categoryId: dto.category_id,
        userId,
      },
      include: { category: { select: { id: true, name: true } } },
    });
  }

  async findAll(
    userId: string,
    filters: {
      category_id?: string;
      status?: string;
      from?: string;
      to?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const { category_id, status, from, to, page = 1, limit = 20 } = filters;
    const skip = (page - 1) * limit;

    const where: Prisma.BetWhereInput = {
      userId,
      ...(category_id && { categoryId: category_id }),
      ...(status && { status: status as any }),
      ...(from || to
        ? {
            createdAt: {
              ...(from && { gte: new Date(from) }),
              ...(to && { lte: new Date(to) }),
            },
          }
        : {}),
    };

    const [data, total_count] = await Promise.all([
      this.prisma.bet.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { category: { select: { id: true, name: true } } },
      }),
      this.prisma.bet.count({ where }),
    ]);

    return { data, total_count, page, limit };
  }

  async findOne(userId: string, betId: string) {
    const bet = await this.prisma.bet.findUnique({
      where: { id: betId },
      include: { category: { select: { id: true, name: true } } },
    });

    if (!bet || bet.userId !== userId) {
      throw new NotFoundException('Bet not found');
    }

    return bet;
  }

  async updateStatus(userId: string, betId: string, dto: UpdateBetStatusDto) {
    const bet = await this.prisma.bet.findUnique({
      where: { id: betId },
    });

    if (!bet || bet.userId !== userId) {
      throw new NotFoundException('Bet not found');
    }

    if (bet.status !== 'PENDING') {
      throw new ConflictException('Bet already resolved');
    }

    // Compute net_result
    const amount = bet.amount;
    const odds = bet.odds;
    let netResult: Prisma.Decimal;

    if (dto.status === 'WON') {
      // net_result = (amount * odds) - amount
      netResult = new Prisma.Decimal(amount.toString())
        .mul(new Prisma.Decimal(odds.toString()))
        .sub(new Prisma.Decimal(amount.toString()));
    } else {
      // LOST: net_result = -amount
      netResult = new Prisma.Decimal(amount.toString()).neg();
    }

    return this.prisma.bet.update({
      where: { id: betId },
      data: {
        status: dto.status,
        netResult,
      },
      include: { category: { select: { id: true, name: true } } },
    });
  }

  async delete(userId: string, betId: string) {
    const bet = await this.prisma.bet.findUnique({
      where: { id: betId },
    });

    if (!bet || bet.userId !== userId) {
      throw new NotFoundException('Bet not found');
    }

    if (bet.status !== 'PENDING') {
      throw new ConflictException('Cannot delete resolved bet');
    }

    await this.prisma.bet.delete({
      where: { id: betId },
    });
  }
}
