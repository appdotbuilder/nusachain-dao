
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { stakingTransactionsTable } from '../db/schema';
import { type UnstakeInput } from '../schema';
import { unstake } from '../handlers/unstake';
import { eq } from 'drizzle-orm';

describe('unstake', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should unstake a valid staking transaction', async () => {
    // Create a staking transaction directly in database for testing
    const stakingResult = await db.insert(stakingTransactionsTable)
      .values({
        staker_wallet_address: '0x1234567890abcdef',
        amount: '100.0'
      })
      .returning()
      .execute();
    
    const createdStaking = stakingResult[0];
    
    const unstakeInput: UnstakeInput = {
      staking_id: createdStaking.id,
      staker_wallet_address: '0x1234567890abcdef'
    };

    const result = await unstake(unstakeInput);

    // Verify the result
    expect(result.id).toEqual(createdStaking.id);
    expect(result.staker_wallet_address).toEqual('0x1234567890abcdef');
    expect(result.amount).toEqual(100.0);
    expect(typeof result.amount).toBe('number');
    expect(result.unstake_date).toBeInstanceOf(Date);
    expect(result.unstake_date).not.toBeNull();
    expect(result.stake_date).toBeInstanceOf(Date);
    expect(result.reward_claimed).toBe(false);
  });

  it('should update unstake_date in database', async () => {
    // Create a staking transaction directly in database for testing
    const stakingResult = await db.insert(stakingTransactionsTable)
      .values({
        staker_wallet_address: '0x1234567890abcdef',
        amount: '50.0'
      })
      .returning()
      .execute();
    
    const createdStaking = stakingResult[0];
    
    const unstakeInput: UnstakeInput = {
      staking_id: createdStaking.id,
      staker_wallet_address: '0x1234567890abcdef'
    };

    await unstake(unstakeInput);

    // Verify in database
    const stakingRecord = await db.select()
      .from(stakingTransactionsTable)
      .where(eq(stakingTransactionsTable.id, createdStaking.id))
      .execute();

    expect(stakingRecord).toHaveLength(1);
    expect(stakingRecord[0].unstake_date).toBeInstanceOf(Date);
    expect(stakingRecord[0].unstake_date).not.toBeNull();
    expect(parseFloat(stakingRecord[0].amount)).toEqual(50.0);
  });

  it('should throw error if staking transaction does not exist', async () => {
    const unstakeInput: UnstakeInput = {
      staking_id: 999,
      staker_wallet_address: '0x1234567890abcdef'
    };

    expect(unstake(unstakeInput)).rejects.toThrow(/not found or already unstaked/i);
  });

  it('should throw error if wallet address does not match', async () => {
    // Create a staking transaction with one address
    const stakingResult = await db.insert(stakingTransactionsTable)
      .values({
        staker_wallet_address: '0x1234567890abcdef',
        amount: '75.0'
      })
      .returning()
      .execute();
    
    const createdStaking = stakingResult[0];
    
    // Try to unstake with different address
    const unstakeInput: UnstakeInput = {
      staking_id: createdStaking.id,
      staker_wallet_address: '0xdifferentaddress'
    };

    expect(unstake(unstakeInput)).rejects.toThrow(/not found or already unstaked/i);
  });

  it('should throw error if already unstaked', async () => {
    // Create a staking transaction
    const stakingResult = await db.insert(stakingTransactionsTable)
      .values({
        staker_wallet_address: '0x1234567890abcdef',
        amount: '200.0'
      })
      .returning()
      .execute();
    
    const createdStaking = stakingResult[0];
    
    const unstakeInput: UnstakeInput = {
      staking_id: createdStaking.id,
      staker_wallet_address: '0x1234567890abcdef'
    };

    // First unstake should succeed
    await unstake(unstakeInput);

    // Second unstake should fail
    expect(unstake(unstakeInput)).rejects.toThrow(/not found or already unstaked/i);
  });
});
