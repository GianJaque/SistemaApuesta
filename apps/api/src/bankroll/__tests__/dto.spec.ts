import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { BankrollConfigDto } from '../dto/bankroll-config.dto';

describe('BankrollConfigDto', () => {
  it('should validate valid initial amount', async () => {
    const dto = plainToInstance(BankrollConfigDto, { initial_amount: 1000 });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should reject initial amount of 0', async () => {
    const dto = plainToInstance(BankrollConfigDto, { initial_amount: 0 });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].constraints).toHaveProperty('min');
  });

  it('should reject negative initial amount', async () => {
    const dto = plainToInstance(BankrollConfigDto, { initial_amount: -100 });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].constraints).toHaveProperty('min');
  });

  it('should reject non-numeric initial amount', async () => {
    const dto = plainToInstance(BankrollConfigDto, {
      initial_amount: 'invalid',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].constraints).toHaveProperty('isNumber');
  });

  it('should accept decimal initial amount', async () => {
    const dto = plainToInstance(BankrollConfigDto, { initial_amount: 1000.5 });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });
});