
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { whitelistedAddressesTable } from '../db/schema';
import { type CheckWhitelistInput } from '../schema';
import { checkWhitelistStatus } from '../handlers/check_whitelist_status';

const testInput: CheckWhitelistInput = {
  wallet_address: '0x1234567890abcdef1234567890abcdef12345678'
};

describe('checkWhitelistStatus', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return whitelist record when address exists', async () => {
    // Insert test whitelist record
    await db.insert(whitelistedAddressesTable)
      .values({
        wallet_address: testInput.wallet_address,
        is_whitelisted: true,
        notes: 'Test user'
      })
      .execute();

    const result = await checkWhitelistStatus(testInput);

    expect(result).not.toBeNull();
    expect(result!.wallet_address).toEqual(testInput.wallet_address);
    expect(result!.is_whitelisted).toBe(true);
    expect(result!.notes).toEqual('Test user');
    expect(result!.id).toBeDefined();
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should return null when address does not exist', async () => {
    const result = await checkWhitelistStatus(testInput);

    expect(result).toBeNull();
  });

  it('should return record even when is_whitelisted is false', async () => {
    // Insert record with is_whitelisted = false
    await db.insert(whitelistedAddressesTable)
      .values({
        wallet_address: testInput.wallet_address,
        is_whitelisted: false,
        notes: 'Previously whitelisted'
      })
      .execute();

    const result = await checkWhitelistStatus(testInput);

    expect(result).not.toBeNull();
    expect(result!.wallet_address).toEqual(testInput.wallet_address);
    expect(result!.is_whitelisted).toBe(false);
    expect(result!.notes).toEqual('Previously whitelisted');
  });

  it('should handle address with null notes', async () => {
    // Insert record with null notes
    await db.insert(whitelistedAddressesTable)
      .values({
        wallet_address: testInput.wallet_address,
        is_whitelisted: true,
        notes: null
      })
      .execute();

    const result = await checkWhitelistStatus(testInput);

    expect(result).not.toBeNull();
    expect(result!.notes).toBeNull();
    expect(result!.is_whitelisted).toBe(true);
  });

  it('should be case sensitive for wallet addresses', async () => {
    const uppercaseAddress = testInput.wallet_address.toUpperCase();
    
    // Insert record with lowercase address
    await db.insert(whitelistedAddressesTable)
      .values({
        wallet_address: testInput.wallet_address,
        is_whitelisted: true
      })
      .execute();

    // Search with uppercase address should return null
    const result = await checkWhitelistStatus({ wallet_address: uppercaseAddress });
    expect(result).toBeNull();

    // Search with original lowercase address should find record
    const result2 = await checkWhitelistStatus(testInput);
    expect(result2).not.toBeNull();
  });
});
