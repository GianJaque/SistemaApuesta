import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateCategoryDto) {
    try {
      return await this.prisma.category.create({
        data: {
          name: dto.name,
          icon: dto.icon,
          color: dto.color,
          userId,
        },
      });
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('Category name already exists');
        }
      }
      throw error;
    }
  }

  async findAll(userId: string) {
    return this.prisma.category.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    });
  }

  async update(userId: string, categoryId: string, dto: UpdateCategoryDto) {
    // First check if category exists and belongs to user
    const existing = await this.prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!existing || existing.userId !== userId) {
      throw new NotFoundException('Category not found');
    }

    try {
      return await this.prisma.category.update({
        where: { id: categoryId },
        data: {
          name: dto.name,
          icon: dto.icon,
          color: dto.color,
        },
      });
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('Category name already exists');
        }
      }
      throw error;
    }
  }

  async delete(userId: string, categoryId: string) {
    // First check if category exists and belongs to user
    const existing = await this.prisma.category.findUnique({
      where: { id: categoryId },
      include: { _count: { select: { bets: true } } },
    });

    if (!existing || existing.userId !== userId) {
      throw new NotFoundException('Category not found');
    }

    if (existing._count.bets > 0) {
      throw new ConflictException('Cannot delete category with associated bets');
    }

    return this.prisma.category.delete({
      where: { id: categoryId },
    });
  }
}
