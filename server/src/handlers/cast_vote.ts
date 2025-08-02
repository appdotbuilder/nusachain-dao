
import { db } from '../db';
import { proposalsTable, votesTable } from '../db/schema';
import { type CastVoteInput, type Vote } from '../schema';
import { eq, and } from 'drizzle-orm';

export const castVote = async (input: CastVoteInput): Promise<Vote> => {
  try {
    // Validate that the proposal exists and is active
    const proposalResults = await db.select()
      .from(proposalsTable)
      .where(eq(proposalsTable.id, input.proposal_id))
      .execute();

    if (proposalResults.length === 0) {
      throw new Error('Proposal not found');
    }

    const proposal = proposalResults[0];
    if (proposal.status !== 'active') {
      throw new Error('Proposal is not active');
    }

    // Check if voter has already voted on this proposal
    const existingVotes = await db.select()
      .from(votesTable)
      .where(and(
        eq(votesTable.proposal_id, input.proposal_id),
        eq(votesTable.voter_wallet_address, input.voter_wallet_address)
      ))
      .execute();

    if (existingVotes.length > 0) {
      throw new Error('Voter has already voted on this proposal');
    }

    // Insert the vote
    const voteResult = await db.insert(votesTable)
      .values({
        proposal_id: input.proposal_id,
        voter_wallet_address: input.voter_wallet_address,
        vote_choice: input.vote_choice,
        vote_weight: input.vote_weight.toString() // Convert number to string for numeric column
      })
      .returning()
      .execute();

    // Update the proposal vote counts
    const voteCountUpdate = input.vote_choice === 'for' 
      ? { for_votes: proposal.for_votes + 1 }
      : { against_votes: proposal.against_votes + 1 };

    await db.update(proposalsTable)
      .set(voteCountUpdate)
      .where(eq(proposalsTable.id, input.proposal_id))
      .execute();

    // Convert numeric field back to number before returning
    const vote = voteResult[0];
    return {
      ...vote,
      vote_weight: parseFloat(vote.vote_weight) // Convert string back to number
    };
  } catch (error) {
    console.error('Vote casting failed:', error);
    throw error;
  }
};
