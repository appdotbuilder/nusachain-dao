
import { db } from '../db';
import { stakingTransactionsTable } from '../db/schema';
import { type GetUserStakingHistoryInput, type StakingTransaction } from '../schema';
import { eq, desc } from 'drizzle-orm';

export const getUserStakingHistory = async (input: GetUserStakingHistoryInput): Promise<StakingTransaction[]> => {
  try {
    const results = await db.select()
      .from(stakingTransactionsTable)
      .where(eq(stakingTransactionsTable.staker_wallet_address, input.wallet_address))
      .orderBy(desc(stakingTransactionsTable.stake_date))
      .execute();

    // Convert numeric fields back to numbers before returning
    return results.map(transaction => ({
      ...transaction,
      amount: parseFloat(transaction.amount)
    }));
  } catch (error) {
    console.error('Get user staking history failed:', error);
    throw error;
  }
};
