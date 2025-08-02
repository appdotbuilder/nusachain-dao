
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { proposalsTable, votesTable } from '../db/schema';
import { type CastVoteInput } from '../schema';
import { castVote } from '../handlers/cast_vote';
import { eq, and } from 'drizzle-orm';

// Test proposal data
const testProposal = {
  title: 'Test Proposal',
  description: 'A proposal for testing voting',
  creator_wallet_address: '0x123creator',
  start_date: new Date('2024-01-01'),
  end_date: new Date('2024-12-31')
};

// Test vote input
const testVoteInput: CastVoteInput = {
  proposal_id: 1, // Will be set after creating proposal
  voter_wallet_address: '0x456voter',
  vote_choice: 'for',
  vote_weight: 10.5
};

describe('castVote', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should cast a vote successfully', async () => {
    // Create a test proposal first
    const proposalResult = await db.insert(proposalsTable)
      .values(testProposal)
      .returning()
      .execute();
    
    const proposal = proposalResult[0];
    const voteInput = { ...testVoteInput, proposal_id: proposal.id };

    const result = await castVote(voteInput);

    // Verify vote properties
    expect(result.id).toBeDefined();
    expect(result.proposal_id).toEqual(proposal.id);
    expect(result.voter_wallet_address).toEqual('0x456voter');
    expect(result.vote_choice).toEqual('for');
    expect(result.vote_weight).toEqual(10.5);
    expect(result.timestamp).toBeInstanceOf(Date);
  });

  it('should save vote to database', async () => {
    // Create a test proposal first
    const proposalResult = await db.insert(proposalsTable)
      .values(testProposal)
      .returning()
      .execute();
    
    const proposal = proposalResult[0];
    const voteInput = { ...testVoteInput, proposal_id: proposal.id };

    const result = await castVote(voteInput);

    // Query the vote from database
    const votes = await db.select()
      .from(votesTable)
      .where(eq(votesTable.id, result.id))
      .execute();

    expect(votes).toHaveLength(1);
    expect(votes[0].proposal_id).toEqual(proposal.id);
    expect(votes[0].voter_wallet_address).toEqual('0x456voter');
    expect(votes[0].vote_choice).toEqual('for');
    expect(parseFloat(votes[0].vote_weight)).toEqual(10.5);
    expect(votes[0].timestamp).toBeInstanceOf(Date);
  });

  it('should update proposal vote counts for "for" vote', async () => {
    // Create a test proposal first
    const proposalResult = await db.insert(proposalsTable)
      .values(testProposal)
      .returning()
      .execute();
    
    const proposal = proposalResult[0];
    const voteInput = { ...testVoteInput, proposal_id: proposal.id, vote_choice: 'for' as const };

    await castVote(voteInput);

    // Check updated proposal vote counts
    const updatedProposals = await db.select()
      .from(proposalsTable)
      .where(eq(proposalsTable.id, proposal.id))
      .execute();

    expect(updatedProposals[0].for_votes).toEqual(1);
    expect(updatedProposals[0].against_votes).toEqual(0);
  });

  it('should update proposal vote counts for "against" vote', async () => {
    // Create a test proposal first
    const proposalResult = await db.insert(proposalsTable)
      .values(testProposal)
      .returning()
      .execute();
    
    const proposal = proposalResult[0];
    const voteInput = { ...testVoteInput, proposal_id: proposal.id, vote_choice: 'against' as const };

    await castVote(voteInput);

    // Check updated proposal vote counts
    const updatedProposals = await db.select()
      .from(proposalsTable)
      .where(eq(proposalsTable.id, proposal.id))
      .execute();

    expect(updatedProposals[0].for_votes).toEqual(0);
    expect(updatedProposals[0].against_votes).toEqual(1);
  });

  it('should throw error when proposal does not exist', async () => {
    const voteInput = { ...testVoteInput, proposal_id: 999 };

    expect(castVote(voteInput)).rejects.toThrow(/proposal not found/i);
  });

  it('should throw error when proposal is not active', async () => {
    // Create an inactive proposal
    const inactiveProposal = await db.insert(proposalsTable)
      .values({ ...testProposal, status: 'expired' })
      .returning()
      .execute();
    
    const proposal = inactiveProposal[0];
    const voteInput = { ...testVoteInput, proposal_id: proposal.id };

    expect(castVote(voteInput)).rejects.toThrow(/proposal is not active/i);
  });

  it('should throw error when voter has already voted', async () => {
    // Create a test proposal
    const proposalResult = await db.insert(proposalsTable)
      .values(testProposal)
      .returning()
      .execute();
    
    const proposal = proposalResult[0];
    const voteInput = { ...testVoteInput, proposal_id: proposal.id };

    // Cast first vote
    await castVote(voteInput);

    // Try to cast second vote with same voter
    expect(castVote(voteInput)).rejects.toThrow(/voter has already voted/i);
  });

  it('should allow different voters to vote on same proposal', async () => {
    // Create a test proposal
    const proposalResult = await db.insert(proposalsTable)
      .values(testProposal)
      .returning()
      .execute();
    
    const proposal = proposalResult[0];

    // First voter votes "for"
    const firstVoteInput = { ...testVoteInput, proposal_id: proposal.id, vote_choice: 'for' as const };
    await castVote(firstVoteInput);

    // Second voter votes "against"
    const secondVoteInput = { ...testVoteInput, proposal_id: proposal.id, voter_wallet_address: '0x789voter2', vote_choice: 'against' as const };
    await castVote(secondVoteInput);

    // Check final vote counts
    const updatedProposal = await db.select()
      .from(proposalsTable)
      .where(eq(proposalsTable.id, proposal.id))
      .execute();

    expect(updatedProposal[0].for_votes).toEqual(1);
    expect(updatedProposal[0].against_votes).toEqual(1);

    // Verify both votes exist in database
    const allVotes = await db.select()
      .from(votesTable)
      .where(eq(votesTable.proposal_id, proposal.id))
      .execute();

    expect(allVotes).toHaveLength(2);
  });
});
