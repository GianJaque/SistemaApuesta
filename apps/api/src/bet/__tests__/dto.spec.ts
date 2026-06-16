import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateBetDto } from '../dto/create-bet.dto';
import { UpdateBetStatusDto } from '../dto/update-bet-status.dto';

describe('CreateBetDto', () => {
  it('should pass validation with valid data', async () => {
    const dto = plainToInstance(CreateBetDto, {
      amount: 100,
      odds: 2.5,
      category_id: '550e8400-e29b-41d4-a716-446655440000',
      description: 'Champions League Final',
    });

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should pass validation without optional description', async () => {
    const dto = plainToInstance(CreateBetDto, {
      amount: 50,
      odds: 1.5,
      category_id: '550e8400-e29b-41d4-a716-446655440000',
    });

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail with zero amount', async () => {
    const dto = plainToInstance(CreateBetDto, {
      amount: 0,
      odds: 2.0,
      category_id: '550e8400-e29b-41d4-a716-446655440000',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].property).toBe('amount');
  });

  it('should fail with negative amount', async () => {
    const dto = plainToInstance(CreateBetDto, {
      amount: -10,
      odds: 2.0,
      category_id: '550e8400-e29b-41d4-a716-446655440000',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].property).toBe('amount');
  });

  it('should fail with odds less than 1.0', async () => {
    const dto = plainToInstance(CreateBetDto, {
      amount: 100,
      odds: 0.5,
      category_id: '550e8400-e29b-41d4-a716-446655440000',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].property).toBe('odds');
  });

  it('should fail with invalid UUID for category_id', async () => {
    const dto = plainToInstance(CreateBetDto, {
      amount: 100,
      odds: 2.0,
      category_id: 'not-a-uuid',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].property).toBe('category_id');
  });

  it('should fail with missing required fields', async () => {
    const dto = plainToInstance(CreateBetDto, {});

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});

describe('UpdateBetStatusDto', () => {
  it('should pass validation with WON', async () => {
    const dto = plainToInstance(UpdateBetStatusDto, { status: 'WON' });

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should pass validation with LOST', async () => {
    const dto = plainToInstance(UpdateBetStatusDto, { status: 'LOST' });

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail with PENDING status', async () => {
    const dto = plainToInstance(UpdateBetStatusDto, { status: 'PENDING' });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].property).toBe('status');
  });

  it('should fail with invalid status string', async () => {
    const dto = plainToInstance(UpdateBetStatusDto, { status: 'INVALID' });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
