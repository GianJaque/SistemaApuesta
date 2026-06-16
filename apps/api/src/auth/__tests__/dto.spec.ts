import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';

describe('RegisterDto', () => {
  it('should pass validation with valid data', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'alice@example.com',
      password: 'securePass123',
      name: 'Alice',
    });

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail with invalid email', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'not-an-email',
      password: 'securePass123',
      name: 'Alice',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].property).toBe('email');
  });

  it('should fail with short password', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'alice@example.com',
      password: 'short',
      name: 'Alice',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].property).toBe('password');
  });

  it('should fail with missing name', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'alice@example.com',
      password: 'securePass123',
      name: '',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});

describe('LoginDto', () => {
  it('should pass validation with valid data', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'alice@example.com',
      password: 'securePass123',
    });

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail with invalid email', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'not-an-email',
      password: 'password',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
