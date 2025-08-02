
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { nftMembershipsTable } from '../db/schema';
import { type CheckNftMembershipInput } from '../schema';
import { checkNftMembership } from '../handlers/check_nft_membership';

const testInput: CheckNftMembershipInput = {
  wallet_address: '0x1234567890abcdef1234567890abcdef12345678'
};

describe('checkNftMembership', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return null when no NFT membership exists', async () => {
    const result = await checkNftMembership(testInput);
    expect(result).toBeNull();
  });

  it('should return single NFT membership when one exists', async () => {
    // Create test NFT membership
    await db.insert(nftMembershipsTable)
      .values({
        owner_wallet_address: testInput.wallet_address,
        nft_id: 'nft-123',
        membership_type: 'silver'
      })
      .execute();

    const result = await checkNftMembership(testInput);

    expect(result).not.toBeNull();
    expect(result!.owner_wallet_address).toEqual(testInput.wallet_address);
    expect(result!.nft_id).toEqual('nft-123');
    expect(result!.membership_type).toEqual('silver');
    expect(result!.id).toBeDefined();
    expect(result!.acquisition_date).toBeInstanceOf(Date);
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should return highest tier membership when multiple exist', async () => {
    const baseDate = new Date('2024-01-01');
    
    // Create multiple NFT memberships with different tiers
    await db.insert(nftMembershipsTable)
      .values([
        {
          owner_wallet_address: testInput.wallet_address,
          nft_id: 'nft-bronze',
          membership_type: 'bronze',
          acquisition_date: new Date(baseDate.getTime() + 1000)
        },
        {
          owner_wallet_address: testInput.wallet_address,
          nft_id: 'nft-platinum',
          membership_type: 'platinum',
          acquisition_date: new Date(baseDate.getTime() + 2000)
        },
        {
          owner_wallet_address: testInput.wallet_address,
          nft_id: 'nft-silver',
          membership_type: 'silver',
          acquisition_date: new Date(baseDate.getTime() + 3000)
        }
      ])
      .execute();

    const result = await checkNftMembership(testInput);

    expect(result).not.toBeNull();
    expect(result!.membership_type).toEqual('platinum');
    expect(result!.nft_id).toEqual('nft-platinum');
    expect(result!.owner_wallet_address).toEqual(testInput.wallet_address);
  });

  it('should return gold membership when gold and lower tiers exist', async () => {
    // Create multiple NFT memberships without platinum
    await db.insert(nftMembershipsTable)
      .values([
        {
          owner_wallet_address: testInput.wallet_address,
          nft_id: 'nft-bronze',
          membership_type: 'bronze'
        },
        {
          owner_wallet_address: testInput.wallet_address,
          nft_id: 'nft-gold',
          membership_type: 'gold'
        },
        {
          owner_wallet_address: testInput.wallet_address,
          nft_id: 'nft-silver',
          membership_type: 'silver'
        }
      ])
      .execute();

    const result = await checkNftMembership(testInput);

    expect(result).not.toBeNull();
    expect(result!.membership_type).toEqual('gold');
    expect(result!.nft_id).toEqual('nft-gold');
  });

  it('should not return memberships for different wallet addresses', async () => {
    // Create NFT membership for different wallet
    await db.insert(nftMembershipsTable)
      .values({
        owner_wallet_address: '0xdifferentaddress',
        nft_id: 'nft-456',
        membership_type: 'platinum'
      })
      .execute();

    const result = await checkNftMembership(testInput);
    expect(result).toBeNull();
  });

  it('should handle all membership types correctly', async () => {
    const membershipTypes = ['bronze', 'silver', 'gold', 'platinum'] as const;
    
    for (const membershipType of membershipTypes) {
      // Clear previous data
      await db.delete(nftMembershipsTable).execute();
      
      // Create single membership of this type
      await db.insert(nftMembershipsTable)
        .values({
          owner_wallet_address: testInput.wallet_address,
          nft_id: `nft-${membershipType}`,
          membership_type: membershipType
        })
        .execute();

      const result = await checkNftMembership(testInput);

      expect(result).not.toBeNull();
      expect(result!.membership_type).toEqual(membershipType);
      expect(result!.nft_id).toEqual(`nft-${membershipType}`);
    }
  });
});
