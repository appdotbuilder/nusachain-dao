
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { stakingTransactionsTable } from '../db/schema';
import { type CreateStakingInput } from '../schema';
import { createStaking } from '../handlers/create_staking';
import { eq } from 'drizzle-orm';

// Simple test input
const testInput: CreateStakingInput = {
  staker_wallet_address: '0x1234567890abcdef1234567890abcdef12345678',
  amount: 100.5
};

describe('createStaking', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a staking transaction', async () => {
    const result = await createStaking(testInput);

    // Basic field validation
    expect(result.staker_wallet_address).toEqual('0x1234567890abcdef1234567890abcdef12345678');
    expect(result.amount).toEqual(100.5);
    expect(typeof result.amount).toBe('number');
    expect(result.unstake_date).toBeNull();
    expect(result.reward_claimed).toBe(false);
    expect(result.id).toBeDefined();
    expect(result.stake_date).toBeInstanceOf(Date);
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save staking transaction to database', async () => {
    const result = await createStaking(testInput);

    // Query using proper drizzle syntax
    const stakingTransactions = await db.select()
      .from(stakingTransactionsTable)
      .where(eq(stakingTransactionsTable.id, result.id))
      .execute();

    expect(stakingTransactions).toHaveLength(1);
    expect(stakingTransactions[0].staker_wallet_address).toEqual('0x1234567890abcdef1234567890abcdef12345678');
    expect(parseFloat(stakingTransactions[0].amount)).toEqual(100.5);
    expect(stakingTransactions[0].unstake_date).toBeNull();
    expect(stakingTransactions[0].reward_claimed).toBe(false);
    expect(stakingTransactions[0].stake_date).toBeInstanceOf(Date);
    expect(stakingTransactions[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle different staking amounts correctly', async () => {
    const smallAmountInput: CreateStakingInput = {
      staker_wallet_address: '0xabcdef1234567890abcdef1234567890abcdef12',
      amount: 0.001
    };

    const result = await createStaking(smallAmountInput);

    expect(result.amount).toEqual(0.001);
    expect(typeof result.amount).toBe('number');

    // Verify in database
    const stakingTransactions = await db.select()
      .from(stakingTransactionsTable)
      .where(eq(stakingTransactionsTable.id, result.id))
      .execute();

    expect(parseFloat(stakingTransactions[0].amount)).toEqual(0.001);
  });

  it('should set default values correctly', async () => {
    const result = await createStaking(testInput);

    // Check that defaults are applied
    expect(result.unstake_date).toBeNull();
    expect(result.reward_claimed).toBe(false);
    expect(result.stake_date).toBeInstanceOf(Date);
    expect(result.created_at).toBeInstanceOf(Date);

    // Verify stake_date is recent (within last minute)
    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60000);
    expect(result.stake_date.getTime()).toBeGreaterThan(oneMinuteAgo.getTime());
    expect(result.stake_date.getTime()).toBeLessThanOrEqual(now.getTime());
  });
});
