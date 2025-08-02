
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { stakingTransactionsTable } from '../db/schema';
import { type GetUserStakingHistoryInput } from '../schema';
import { getUserStakingHistory } from '../handlers/get_user_staking_history';

const testWalletAddress = '0x1234567890abcdef1234567890abcdef12345678';
const otherWalletAddress = '0xabcdef1234567890abcdef1234567890abcdef12';

const testInput: GetUserStakingHistoryInput = {
  wallet_address: testWalletAddress
};

describe('getUserStakingHistory', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no staking transactions exist', async () => {
    const result = await getUserStakingHistory(testInput);
    expect(result).toEqual([]);
  });

  it('should return staking transactions for specific wallet address', async () => {
    // Create test staking transactions
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    await db.insert(stakingTransactionsTable)
      .values([
        {
          staker_wallet_address: testWalletAddress,
          amount: '100.50',
          stake_date: yesterday,
          unstake_date: null,
          reward_claimed: false
        },
        {
          staker_wallet_address: testWalletAddress,
          amount: '250.75',
          stake_date: now,
          unstake_date: null,
          reward_claimed: false
        },
        {
          staker_wallet_address: otherWalletAddress,
          amount: '500.00',
          stake_date: now,
          unstake_date: null,
          reward_claimed: false
        }
      ])
      .execute();

    const result = await getUserStakingHistory(testInput);

    expect(result).toHaveLength(2);
    
    // Check numeric conversion
    expect(typeof result[0].amount).toBe('number');
    expect(typeof result[1].amount).toBe('number');
    
    // Verify wallet address filtering
    result.forEach(transaction => {
      expect(transaction.staker_wallet_address).toEqual(testWalletAddress);
    });
    
    // Check amounts are converted correctly
    expect(result.map(t => t.amount).sort()).toEqual([100.50, 250.75]);
  });

  it('should return transactions ordered by stake date (newest first)', async () => {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);
    
    await db.insert(stakingTransactionsTable)
      .values([
        {
          staker_wallet_address: testWalletAddress,
          amount: '100.00',
          stake_date: twoDaysAgo,
          unstake_date: null,
          reward_claimed: false
        },
        {
          staker_wallet_address: testWalletAddress,
          amount: '200.00',
          stake_date: now,
          unstake_date: null,
          reward_claimed: false
        },
        {
          staker_wallet_address: testWalletAddress,
          amount: '150.00',
          stake_date: yesterday,
          unstake_date: null,
          reward_claimed: false
        }
      ])
      .execute();

    const result = await getUserStakingHistory(testInput);

    expect(result).toHaveLength(3);
    
    // Verify ordering (newest first)
    expect(result[0].amount).toEqual(200.00); // today
    expect(result[1].amount).toEqual(150.00); // yesterday
    expect(result[2].amount).toEqual(100.00); // two days ago
    
    // Verify dates are in descending order
    for (let i = 0; i < result.length - 1; i++) {
      expect(result[i].stake_date >= result[i + 1].stake_date).toBe(true);
    }
  });

  it('should include both active and completed stakings', async () => {
    const now = new Date();
    const unstakeDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    
    await db.insert(stakingTransactionsTable)
      .values([
        {
          staker_wallet_address: testWalletAddress,
          amount: '100.00',
          stake_date: now,
          unstake_date: null, // Active staking
          reward_claimed: false
        },
        {
          staker_wallet_address: testWalletAddress,
          amount: '200.00',
          stake_date: now,
          unstake_date: unstakeDate, // Completed staking
          reward_claimed: true
        }
      ])
      .execute();

    const result = await getUserStakingHistory(testInput);

    expect(result).toHaveLength(2);
    
    // Find active and completed transactions
    const activeStaking = result.find(t => t.unstake_date === null);
    const completedStaking = result.find(t => t.unstake_date !== null);
    
    expect(activeStaking).toBeDefined();
    expect(completedStaking).toBeDefined();
    expect(activeStaking!.amount).toEqual(100.00);
    expect(completedStaking!.amount).toEqual(200.00);
    expect(completedStaking!.reward_claimed).toBe(true);
  });

  it('should return all required fields with correct types', async () => {
    await db.insert(stakingTransactionsTable)
      .values({
        staker_wallet_address: testWalletAddress,
        amount: '123.45',
        stake_date: new Date(),
        unstake_date: null,
        reward_claimed: false
      })
      .execute();

    const result = await getUserStakingHistory(testInput);

    expect(result).toHaveLength(1);
    const transaction = result[0];

    expect(transaction.id).toBeDefined();
    expect(typeof transaction.id).toBe('number');
    expect(transaction.staker_wallet_address).toEqual(testWalletAddress);
    expect(typeof transaction.amount).toBe('number');
    expect(transaction.amount).toEqual(123.45);
    expect(transaction.stake_date).toBeInstanceOf(Date);
    expect(transaction.unstake_date).toBeNull();
    expect(typeof transaction.reward_claimed).toBe('boolean');
    expect(transaction.created_at).toBeInstanceOf(Date);
  });
});
