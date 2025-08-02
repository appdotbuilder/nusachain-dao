
import { db } from '../db';
import { stakingTransactionsTable } from '../db/schema';
import { type UnstakeInput, type StakingTransaction } from '../schema';
import { eq, and, isNull } from 'drizzle-orm';

export const unstake = async (input: UnstakeInput): Promise<StakingTransaction> => {
  try {
    // First, find the staking transaction that matches the criteria
    const existingStaking = await db.select()
      .from(stakingTransactionsTable)
      .where(
        and(
          eq(stakingTransactionsTable.id, input.staking_id),
          eq(stakingTransactionsTable.staker_wallet_address, input.staker_wallet_address),
          isNull(stakingTransactionsTable.unstake_date)
        )
      )
      .execute();

    if (existingStaking.length === 0) {
      throw new Error('Staking transaction not found or already unstaked');
    }

    // Update the staking transaction with unstake_date
    const result = await db.update(stakingTransactionsTable)
      .set({
        unstake_date: new Date()
      })
      .where(eq(stakingTransactionsTable.id, input.staking_id))
      .returning()
      .execute();

    const updatedStaking = result[0];
    
    // Convert numeric field back to number
    return {
      ...updatedStaking,
      amount: parseFloat(updatedStaking.amount)
    };
  } catch (error) {
    console.error('Unstaking failed:', error);
    throw error;
  }
};
