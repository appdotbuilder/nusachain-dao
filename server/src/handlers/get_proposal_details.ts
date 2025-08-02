
import { db } from '../db';
import { proposalsTable } from '../db/schema';
import { type GetProposalDetailsInput, type Proposal } from '../schema';
import { eq } from 'drizzle-orm';

export const getProposalDetails = async (input: GetProposalDetailsInput): Promise<Proposal | null> => {
  try {
    const result = await db.select()
      .from(proposalsTable)
      .where(eq(proposalsTable.id, input.proposal_id))
      .execute();

    if (result.length === 0) {
      return null;
    }

    const proposal = result[0];
    return {
      ...proposal,
      // No numeric conversions needed - all fields are already correct types
      // (integers stay as integers, timestamps are Date objects)
    };
  } catch (error) {
    console.error('Failed to get proposal details:', error);
    throw error;
  }
};
