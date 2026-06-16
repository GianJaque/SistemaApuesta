import { Test, TestingModule } from '@nestjs/testing';
import { CategoryService } from '../category.service';
import { PrismaService } from '../../prisma/prisma.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

describe('CategoryService', () => {
  let service: CategoryService;
  let prisma: {
    category: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      category: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoryService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CategoryService>(CategoryService);
  });

  describe('create', () => {
    it('should create a category for a user', async () => {
      const userId = 'user-1';
      const dto = { name: 'Tenis', icon: '🎾', color: '#4CAF50' };
      const expectedCategory = {
        id: 'cat-1',
        name: 'Tenis',
        icon: '🎾',
        color: '#4CAF50',
        userId,
        createdAt: new Date(),
      };

      prisma.category.create.mockResolvedValue(expectedCategory);

      const result = await service.create(userId, dto);

      expect(result).toEqual(expectedCategory);
      expect(prisma.category.create).toHaveBeenCalledWith({
        data: {
          name: 'Tenis',
          icon: '🎾',
          color: '#4CAF50',
          userId,
        },
      });
    });

    it('should throw ConflictException for duplicate name per user', async () => {
      const userId = 'user-1';
      const dto = { name: 'Tenis' };

      const prismaError = new PrismaClientKnownRequestError(
        'Unique constraint failed',
        { code: 'P2002', clientVersion: '5.0.0' },
      );
      prisma.category.create.mockRejectedValue(prismaError);

      await expect(service.create(userId, dto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('should return categories ordered by name', async () => {
      const userId = 'user-1';
      const categories = [
        { id: 'cat-1', name: 'Básquet' },
        { id: 'cat-2', name: 'Fútbol' },
        { id: 'cat-3', name: 'Tenis' },
      ];

      prisma.category.findMany.mockResolvedValue(categories);

      const result = await service.findAll(userId);

      expect(result).toEqual(categories);
      expect(prisma.category.findMany).toHaveBeenCalledWith({
        where: { userId },
        orderBy: { name: 'asc' },
      });
    });
  });

  describe('update', () => {
    it('should update a category', async () => {
      const userId = 'user-1';
      const categoryId = 'cat-1';
      const dto = { name: 'Fútbol ⚽' };
      const existingCategory = { id: categoryId, userId };
      const updatedCategory = { id: categoryId, name: 'Fútbol ⚽', userId };

      prisma.category.findUnique.mockResolvedValue(existingCategory);
      prisma.category.update.mockResolvedValue(updatedCategory);

      const result = await service.update(userId, categoryId, dto);

      expect(result).toEqual(updatedCategory);
      expect(prisma.category.findUnique).toHaveBeenCalledWith({
        where: { id: categoryId },
      });
      expect(prisma.category.update).toHaveBeenCalledWith({
        where: { id: categoryId },
        data: { name: 'Fútbol ⚽', icon: undefined, color: undefined },
      });
    });

    it('should throw NotFoundException if category not found', async () => {
      const userId = 'user-1';
      const categoryId = 'nonexistent';
      const dto = { name: 'Test' };

      prisma.category.findUnique.mockResolvedValue(null);

      await expect(service.update(userId, categoryId, dto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if category belongs to another user', async () => {
      const userId = 'user-1';
      const categoryId = 'cat-1';
      const dto = { name: 'Test' };
      const existingCategory = { id: categoryId, userId: 'user-2' };

      prisma.category.findUnique.mockResolvedValue(existingCategory);

      await expect(service.update(userId, categoryId, dto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException for duplicate name on update', async () => {
      const userId = 'user-1';
      const categoryId = 'cat-1';
      const dto = { name: 'Tenis' };
      const existingCategory = { id: categoryId, userId };

      prisma.category.findUnique.mockResolvedValue(existingCategory);

      const prismaError = new PrismaClientKnownRequestError(
        'Unique constraint failed',
        { code: 'P2002', clientVersion: '5.0.0' },
      );
      prisma.category.update.mockRejectedValue(prismaError);

      await expect(service.update(userId, categoryId, dto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('delete', () => {
    it('should delete a category with no bets', async () => {
      const userId = 'user-1';
      const categoryId = 'cat-1';
      const existingCategory = {
        id: categoryId,
        userId,
        _count: { bets: 0 },
      };

      prisma.category.findUnique.mockResolvedValue(existingCategory);
      prisma.category.delete.mockResolvedValue({ id: categoryId });

      await service.delete(userId, categoryId);

      expect(prisma.category.delete).toHaveBeenCalledWith({
        where: { id: categoryId },
      });
    });

    it('should throw NotFoundException if category not found', async () => {
      const userId = 'user-1';
      const categoryId = 'nonexistent';

      prisma.category.findUnique.mockResolvedValue(null);

      await expect(service.delete(userId, categoryId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if category belongs to another user', async () => {
      const userId = 'user-1';
      const categoryId = 'cat-1';
      const existingCategory = {
        id: categoryId,
        userId: 'user-2',
        _count: { bets: 0 },
      };

      prisma.category.findUnique.mockResolvedValue(existingCategory);

      await expect(service.delete(userId, categoryId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException if category has bets', async () => {
      const userId = 'user-1';
      const categoryId = 'cat-1';
      const existingCategory = {
        id: categoryId,
        userId,
        _count: { bets: 5 },
      };

      prisma.category.findUnique.mockResolvedValue(existingCategory);

      await expect(service.delete(userId, categoryId)).rejects.toThrow(
        ConflictException,
      );
    });
  });
});
