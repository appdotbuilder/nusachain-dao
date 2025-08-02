
import { db } from '../db';
import { stakingTransactionsTable } from '../db/schema';
import { type CreateStakingInput, type StakingTransaction } from '../schema';

export const createStaking = async (input: CreateStakingInput): Promise<StakingTransaction> => {
  try {
    // Insert staking transaction record
    const result = await db.insert(stakingTransactionsTable)
      .values({
        staker_wallet_address: input.staker_wallet_address,
        amount: input.amount.toString(), // Convert number to string for numeric column
        // stake_date, reward_claimed, and created_at use defaults from schema
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const stakingTransaction = result[0];
    return {
      ...stakingTransaction,
      amount: parseFloat(stakingTransaction.amount) // Convert string back to number
    };
  } catch (error) {
    console.error('Staking transaction creation failed:', error);
    throw error;
  }
};
