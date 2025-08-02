
import { db } from '../db';
import { whitelistedAddressesTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type CheckWhitelistInput, type WhitelistedAddress } from '../schema';

export const checkWhitelistStatus = async (input: CheckWhitelistInput): Promise<WhitelistedAddress | null> => {
  try {
    const result = await db.select()
      .from(whitelistedAddressesTable)
      .where(eq(whitelistedAddressesTable.wallet_address, input.wallet_address))
      .execute();

    if (result.length === 0) {
      return null;
    }

    return result[0];
  } catch (error) {
    console.error('Whitelist status check failed:', error);
    throw error;
  }
};
