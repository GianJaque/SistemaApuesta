import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from '../auth.controller';
import { AuthService } from '../auth.service';
import { JwtRefreshGuard } from '../../common/guards/jwt-refresh.guard';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    register: jest.Mock;
    login: jest.Mock;
    refresh: jest.Mock;
  };

  beforeEach(async () => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
      refresh: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    })
      .overrideGuard(JwtRefreshGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AuthController>(AuthController);
  });

  describe('register', () => {
    it('should return created user', async () => {
      const mockUser = {
        id: 'user-1',
        email: 'alice@example.com',
        name: 'Alice',
        createdAt: new Date(),
      };
      authService.register.mockResolvedValue(mockUser);

      const result = await controller.register({
        email: 'alice@example.com',
        password: 'securePass123',
        name: 'Alice',
      });

      expect(result).toEqual(mockUser);
      expect(authService.register).toHaveBeenCalledWith({
        email: 'alice@example.com',
        password: 'securePass123',
        name: 'Alice',
      });
    });
  });

  describe('login', () => {
    it('should return access token and set cookie', async () => {
      const mockTokens = {
        access_token: 'mock-access-token',
        refresh_token: 'mock-refresh-token',
        token_type: 'Bearer' as const,
      };
      authService.login.mockResolvedValue(mockTokens);

      const mockRes = {
        cookie: jest.fn(),
      } as any;

      const result = await controller.login(
        { email: 'alice@example.com', password: 'securePass123' },
        mockRes,
      );

      expect(result).toEqual({
        access_token: 'mock-access-token',
        token_type: 'Bearer',
      });
      expect(mockRes.cookie).toHaveBeenCalledWith(
        'refresh_token',
        'mock-refresh-token',
        expect.objectContaining({
          httpOnly: true,
          sameSite: 'strict',
        }),
      );
    });
  });

  describe('refresh', () => {
    it('should return new access token and rotate refresh token', async () => {
      const mockTokens = {
        access_token: 'new-access-token',
        refresh_token: 'new-refresh-token',
      };
      authService.refresh.mockReturnValue(mockTokens);

      const mockRes = {
        cookie: jest.fn(),
      } as any;

      const result = await controller.refresh('user-1', 'alice@example.com', mockRes);

      expect(result).toEqual({
        access_token: 'new-access-token',
      });
      expect(mockRes.cookie).toHaveBeenCalledWith(
        'refresh_token',
        'new-refresh-token',
        expect.objectContaining({
          httpOnly: true,
          sameSite: 'strict',
        }),
      );
    });
  });
});
