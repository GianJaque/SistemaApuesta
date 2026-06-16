import { Test, TestingModule } from '@nestjs/testing';
import { CategoryController } from '../category.controller';
import { CategoryService } from '../category.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

describe('CategoryController', () => {
  let controller: CategoryController;
  let categoryService: {
    create: jest.Mock;
    findAll: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };

  beforeEach(async () => {
    categoryService = {
      create: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoryController],
      providers: [{ provide: CategoryService, useValue: categoryService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<CategoryController>(CategoryController);
  });

  describe('create', () => {
    it('should create a category', async () => {
      const userId = 'user-1';
      const dto = { name: 'Tenis', icon: '🎾', color: '#4CAF50' };
      const mockCategory = {
        id: 'cat-1',
        name: 'Tenis',
        icon: '🎾',
        color: '#4CAF50',
        userId,
        createdAt: new Date(),
      };

      categoryService.create.mockResolvedValue(mockCategory);

      const result = await controller.create(userId, dto);

      expect(result).toEqual(mockCategory);
      expect(categoryService.create).toHaveBeenCalledWith(userId, dto);
    });
  });

  describe('findAll', () => {
    it('should return categories for user', async () => {
      const userId = 'user-1';
      const mockCategories = [
        { id: 'cat-1', name: 'Básquet' },
        { id: 'cat-2', name: 'Fútbol' },
      ];

      categoryService.findAll.mockResolvedValue(mockCategories);

      const result = await controller.findAll(userId);

      expect(result).toEqual(mockCategories);
      expect(categoryService.findAll).toHaveBeenCalledWith(userId);
    });
  });

  describe('update', () => {
    it('should update a category', async () => {
      const userId = 'user-1';
      const categoryId = 'cat-1';
      const dto = { name: 'Fútbol ⚽' };
      const mockCategory = { id: categoryId, name: 'Fútbol ⚽', userId };

      categoryService.update.mockResolvedValue(mockCategory);

      const result = await controller.update(userId, categoryId, dto);

      expect(result).toEqual(mockCategory);
      expect(categoryService.update).toHaveBeenCalledWith(userId, categoryId, dto);
    });
  });

  describe('delete', () => {
    it('should delete a category', async () => {
      const userId = 'user-1';
      const categoryId = 'cat-1';

      categoryService.delete.mockResolvedValue(undefined);

      await controller.delete(userId, categoryId);

      expect(categoryService.delete).toHaveBeenCalledWith(userId, categoryId);
    });
  });
});
