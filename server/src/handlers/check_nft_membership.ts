
import { db } from '../db';
import { nftMembershipsTable } from '../db/schema';
import { type CheckNftMembershipInput, type NFTMembership } from '../schema';
import { eq, desc } from 'drizzle-orm';

const membershipPriority = {
  'platinum': 4,
  'gold': 3,
  'silver': 2,
  'bronze': 1
};

export const checkNftMembership = async (input: CheckNftMembershipInput): Promise<NFTMembership | null> => {
  try {
    // Query for all NFT memberships for the wallet address, ordered by priority
    const memberships = await db.select()
      .from(nftMembershipsTable)
      .where(eq(nftMembershipsTable.owner_wallet_address, input.wallet_address))
      .orderBy(desc(nftMembershipsTable.acquisition_date))
      .execute();

    if (memberships.length === 0) {
      return null;
    }

    // Find the highest tier membership
    let highestMembership = memberships[0];
    let highestPriority = membershipPriority[highestMembership.membership_type];

    for (const membership of memberships) {
      const priority = membershipPriority[membership.membership_type];
      if (priority > highestPriority) {
        highestMembership = membership;
        highestPriority = priority;
      }
    }

    return highestMembership;
  } catch (error) {
    console.error('NFT membership check failed:', error);
    throw error;
  }
};
