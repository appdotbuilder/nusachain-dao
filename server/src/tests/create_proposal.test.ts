
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { proposalsTable } from '../db/schema';
import { type CreateProposalInput } from '../schema';
import { createProposal } from '../handlers/create_proposal';
import { eq } from 'drizzle-orm';

// Test input with valid dates
const testInput: CreateProposalInput = {
  title: 'Test Proposal',
  description: 'A proposal for testing governance functionality',
  creator_wallet_address: '0x1234567890abcdef1234567890abcdef12345678',
  start_date: new Date('2024-01-01T00:00:00Z'),
  end_date: new Date('2024-01-31T23:59:59Z')
};

describe('createProposal', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a proposal with correct fields', async () => {
    const result = await createProposal(testInput);

    // Basic field validation
    expect(result.title).toEqual('Test Proposal');
    expect(result.description).toEqual(testInput.description);
    expect(result.creator_wallet_address).toEqual(testInput.creator_wallet_address);
    expect(result.start_date).toEqual(testInput.start_date);
    expect(result.end_date).toEqual(testInput.end_date);
    expect(result.status).toEqual('active');
    expect(result.for_votes).toEqual(0);
    expect(result.against_votes).toEqual(0);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save proposal to database', async () => {
    const result = await createProposal(testInput);

    // Query database to verify persistence
    const proposals = await db.select()
      .from(proposalsTable)
      .where(eq(proposalsTable.id, result.id))
      .execute();

    expect(proposals).toHaveLength(1);
    expect(proposals[0].title).toEqual('Test Proposal');
    expect(proposals[0].description).toEqual(testInput.description);
    expect(proposals[0].creator_wallet_address).toEqual(testInput.creator_wallet_address);
    expect(proposals[0].status).toEqual('active');
    expect(proposals[0].for_votes).toEqual(0);
    expect(proposals[0].against_votes).toEqual(0);
    expect(proposals[0].created_at).toBeInstanceOf(Date);
  });

  it('should reject proposal with end_date before start_date', async () => {
    const invalidInput: CreateProposalInput = {
      ...testInput,
      start_date: new Date('2024-01-31T00:00:00Z'),
      end_date: new Date('2024-01-01T00:00:00Z') // End before start
    };

    await expect(createProposal(invalidInput)).rejects.toThrow(/end date must be after start date/i);
  });

  it('should reject proposal with equal start_date and end_date', async () => {
    const sameDate = new Date('2024-01-15T12:00:00Z');
    const invalidInput: CreateProposalInput = {
      ...testInput,
      start_date: sameDate,
      end_date: sameDate
    };

    await expect(createProposal(invalidInput)).rejects.toThrow(/end date must be after start date/i);
  });

  it('should handle proposal with minimal time difference', async () => {
    const startDate = new Date('2024-01-15T12:00:00Z');
    const endDate = new Date('2024-01-15T12:00:01Z'); // 1 second later

    const validInput: CreateProposalInput = {
      ...testInput,
      start_date: startDate,
      end_date: endDate
    };

    const result = await createProposal(validInput);

    expect(result.start_date).toEqual(startDate);
    expect(result.end_date).toEqual(endDate);
    expect(result.status).toEqual('active');
  });
});
