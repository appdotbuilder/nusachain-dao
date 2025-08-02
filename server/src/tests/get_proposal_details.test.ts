
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { proposalsTable } from '../db/schema';
import { type GetProposalDetailsInput } from '../schema';
import { getProposalDetails } from '../handlers/get_proposal_details';

const testProposal = {
  title: 'Test Proposal',
  description: 'A proposal for testing',
  creator_wallet_address: '0x1234567890123456789012345678901234567890',
  start_date: new Date('2024-01-01T00:00:00Z'),
  end_date: new Date('2024-01-31T23:59:59Z'),
  status: 'active' as const,
  for_votes: 25,
  against_votes: 10
};

describe('getProposalDetails', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return proposal details when proposal exists', async () => {
    // Create test proposal
    const insertResult = await db.insert(proposalsTable)
      .values(testProposal)
      .returning()
      .execute();
    
    const createdProposal = insertResult[0];
    
    const input: GetProposalDetailsInput = {
      proposal_id: createdProposal.id
    };

    const result = await getProposalDetails(input);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdProposal.id);
    expect(result!.title).toEqual('Test Proposal');
    expect(result!.description).toEqual('A proposal for testing');
    expect(result!.creator_wallet_address).toEqual('0x1234567890123456789012345678901234567890');
    expect(result!.start_date).toEqual(new Date('2024-01-01T00:00:00Z'));
    expect(result!.end_date).toEqual(new Date('2024-01-31T23:59:59Z'));
    expect(result!.status).toEqual('active');
    expect(result!.for_votes).toEqual(25);
    expect(result!.against_votes).toEqual(10);
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should return null when proposal does not exist', async () => {
    const input: GetProposalDetailsInput = {
      proposal_id: 999999
    };

    const result = await getProposalDetails(input);

    expect(result).toBeNull();
  });

  it('should return proposal with different status values', async () => {
    // Test with different status
    const expiredProposal = {
      ...testProposal,
      status: 'expired' as const,
      title: 'Expired Proposal'
    };

    const insertResult = await db.insert(proposalsTable)
      .values(expiredProposal)
      .returning()
      .execute();
    
    const createdProposal = insertResult[0];

    const input: GetProposalDetailsInput = {
      proposal_id: createdProposal.id
    };

    const result = await getProposalDetails(input);

    expect(result).not.toBeNull();
    expect(result!.status).toEqual('expired');
    expect(result!.title).toEqual('Expired Proposal');
  });

  it('should return proposal with zero vote counts', async () => {
    // Test with zero votes
    const zeroVotesProposal = {
      ...testProposal,
      for_votes: 0,
      against_votes: 0,
      title: 'No Votes Proposal'
    };

    const insertResult = await db.insert(proposalsTable)
      .values(zeroVotesProposal)
      .returning()
      .execute();
    
    const createdProposal = insertResult[0];

    const input: GetProposalDetailsInput = {
      proposal_id: createdProposal.id
    };

    const result = await getProposalDetails(input);

    expect(result).not.toBeNull();
    expect(result!.for_votes).toEqual(0);
    expect(result!.against_votes).toEqual(0);
    expect(result!.title).toEqual('No Votes Proposal');
  });
});
