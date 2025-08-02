
import { db } from '../db';
import { proposalsTable } from '../db/schema';
import { type CreateProposalInput, type Proposal } from '../schema';

export const createProposal = async (input: CreateProposalInput): Promise<Proposal> => {
  try {
    // Validate that end_date is after start_date
    if (input.end_date <= input.start_date) {
      throw new Error('End date must be after start date');
    }

    // Insert proposal record
    const result = await db.insert(proposalsTable)
      .values({
        title: input.title,
        description: input.description,
        creator_wallet_address: input.creator_wallet_address,
        start_date: input.start_date,
        end_date: input.end_date,
        status: 'active',
        for_votes: 0,
        against_votes: 0
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Proposal creation failed:', error);
    throw error;
  }
};
