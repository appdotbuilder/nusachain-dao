
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { proposalsTable } from '../db/schema';
import { getProposals } from '../handlers/get_proposals';

describe('getProposals', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no proposals exist', async () => {
    const result = await getProposals();
    expect(result).toEqual([]);
  });

  it('should return all proposals ordered by creation date (newest first)', async () => {
    // Create test proposals with different creation times
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

    await db.insert(proposalsTable).values([
      {
        title: 'Oldest Proposal',
        description: 'First proposal created',
        creator_wallet_address: '0x123',
        start_date: twoHoursAgo,
        end_date: new Date(twoHoursAgo.getTime() + 24 * 60 * 60 * 1000),
        status: 'active',
        for_votes: 5,
        against_votes: 2,
        created_at: twoHoursAgo
      },
      {
        title: 'Newest Proposal',
        description: 'Most recent proposal',
        creator_wallet_address: '0x456',
        start_date: now,
        end_date: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        status: 'active',
        for_votes: 10,
        against_votes: 3,
        created_at: now
      },
      {
        title: 'Middle Proposal',
        description: 'Second proposal created',
        creator_wallet_address: '0x789',
        start_date: oneHourAgo,
        end_date: new Date(oneHourAgo.getTime() + 24 * 60 * 60 * 1000),
        status: 'passed',
        for_votes: 15,
        against_votes: 1,
        created_at: oneHourAgo
      }
    ]).execute();

    const result = await getProposals();

    expect(result).toHaveLength(3);
    
    // Verify ordering - newest first
    expect(result[0].title).toEqual('Newest Proposal');
    expect(result[1].title).toEqual('Middle Proposal');
    expect(result[2].title).toEqual('Oldest Proposal');

    // Verify all fields are properly returned
    expect(result[0].id).toBeDefined();
    expect(result[0].description).toEqual('Most recent proposal');
    expect(result[0].creator_wallet_address).toEqual('0x456');
    expect(result[0].start_date).toBeInstanceOf(Date);
    expect(result[0].end_date).toBeInstanceOf(Date);
    expect(result[0].status).toEqual('active');
    expect(result[0].for_votes).toEqual(10);
    expect(result[0].against_votes).toEqual(3);
    expect(result[0].created_at).toBeInstanceOf(Date);
  });

  it('should include vote counts and current status', async () => {
    // Create proposal with specific vote counts and status
    await db.insert(proposalsTable).values({
      title: 'Test Proposal with Votes',
      description: 'Testing vote counts and status',
      creator_wallet_address: '0xtest',
      start_date: new Date(),
      end_date: new Date(Date.now() + 24 * 60 * 60 * 1000),
      status: 'rejected',
      for_votes: 25,
      against_votes: 30,
    }).execute();

    const result = await getProposals();

    expect(result).toHaveLength(1);
    expect(result[0].for_votes).toEqual(25);
    expect(result[0].against_votes).toEqual(30);
    expect(result[0].status).toEqual('rejected');
    expect(typeof result[0].for_votes).toBe('number');
    expect(typeof result[0].against_votes).toBe('number');
  });

  it('should handle different proposal statuses', async () => {
    // Create proposals with different statuses
    await db.insert(proposalsTable).values([
      {
        title: 'Active Proposal',
        description: 'Currently active',
        creator_wallet_address: '0x1',
        start_date: new Date(),
        end_date: new Date(Date.now() + 24 * 60 * 60 * 1000),
        status: 'active'
      },
      {
        title: 'Passed Proposal',
        description: 'Successfully passed',
        creator_wallet_address: '0x2',
        start_date: new Date(),
        end_date: new Date(Date.now() + 24 * 60 * 60 * 1000),
        status: 'passed'
      },
      {
        title: 'Expired Proposal',
        description: 'Has expired',
        creator_wallet_address: '0x3',
        start_date: new Date(),
        end_date: new Date(Date.now() + 24 * 60 * 60 * 1000),
        status: 'expired'
      }
    ]).execute();

    const result = await getProposals();

    expect(result).toHaveLength(3);
    
    const statuses = result.map(p => p.status);
    expect(statuses).toContain('active');
    expect(statuses).toContain('passed');
    expect(statuses).toContain('expired');
  });
});
