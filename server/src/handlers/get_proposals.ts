
import { db } from '../db';
import { proposalsTable } from '../db/schema';
import { type Proposal } from '../schema';
import { desc } from 'drizzle-orm';

export const getProposals = async (): Promise<Proposal[]> => {
  try {
    const results = await db.select()
      .from(proposalsTable)
      .orderBy(desc(proposalsTable.created_at))
      .execute();

    // Convert numeric fields back to numbers and ensure proper date handling
    return results.map(proposal => ({
      ...proposal,
      for_votes: proposal.for_votes, // Already integer, no conversion needed
      against_votes: proposal.against_votes, // Already integer, no conversion needed
      start_date: proposal.start_date, // Already Date object
      end_date: proposal.end_date, // Already Date object
      created_at: proposal.created_at // Already Date object
    }));
  } catch (error) {
    console.error('Failed to fetch proposals:', error);
    throw error;
  }
};
