
import { serial, text, pgTable, timestamp, numeric, integer, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const proposalStatusEnum = pgEnum('proposal_status', ['active', 'passed', 'rejected', 'expired']);
export const voteChoiceEnum = pgEnum('vote_choice', ['for', 'against']);
export const membershipTypeEnum = pgEnum('membership_type', ['bronze', 'silver', 'gold', 'platinum']);

// Proposals table
export const proposalsTable = pgTable('proposals', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  creator_wallet_address: text('creator_wallet_address').notNull(),
  start_date: timestamp('start_date').notNull(),
  end_date: timestamp('end_date').notNull(),
  status: proposalStatusEnum('status').notNull().default('active'),
  for_votes: integer('for_votes').notNull().default(0),
  against_votes: integer('against_votes').notNull().default(0),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Votes table
export const votesTable = pgTable('votes', {
  id: serial('id').primaryKey(),
  proposal_id: integer('proposal_id').notNull().references(() => proposalsTable.id),
  voter_wallet_address: text('voter_wallet_address').notNull(),
  vote_choice: voteChoiceEnum('vote_choice').notNull(),
  vote_weight: numeric('vote_weight', { precision: 18, scale: 8 }).notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

// Staking transactions table
export const stakingTransactionsTable = pgTable('staking_transactions', {
  id: serial('id').primaryKey(),
  staker_wallet_address: text('staker_wallet_address').notNull(),
  amount: numeric('amount', { precision: 18, scale: 8 }).notNull(),
  stake_date: timestamp('stake_date').defaultNow().notNull(),
  unstake_date: timestamp('unstake_date'),
  reward_claimed: boolean('reward_claimed').notNull().default(false),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// NFT Membership table
export const nftMembershipsTable = pgTable('nft_memberships', {
  id: serial('id').primaryKey(),
  owner_wallet_address: text('owner_wallet_address').notNull(),
  nft_id: text('nft_id').notNull(),
  membership_type: membershipTypeEnum('membership_type').notNull(),
  acquisition_date: timestamp('acquisition_date').defaultNow().notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Whitelisted addresses table
export const whitelistedAddressesTable = pgTable('whitelisted_addresses', {
  id: serial('id').primaryKey(),
  wallet_address: text('wallet_address').notNull().unique(),
  is_whitelisted: boolean('is_whitelisted').notNull().default(true),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const proposalsRelations = relations(proposalsTable, ({ many }) => ({
  votes: many(votesTable),
}));

export const votesRelations = relations(votesTable, ({ one }) => ({
  proposal: one(proposalsTable, {
    fields: [votesTable.proposal_id],
    references: [proposalsTable.id],
  }),
}));

// TypeScript types for the table schemas
export type Proposal = typeof proposalsTable.$inferSelect;
export type NewProposal = typeof proposalsTable.$inferInsert;
export type Vote = typeof votesTable.$inferSelect;
export type NewVote = typeof votesTable.$inferInsert;
export type StakingTransaction = typeof stakingTransactionsTable.$inferSelect;
export type NewStakingTransaction = typeof stakingTransactionsTable.$inferInsert;
export type NFTMembership = typeof nftMembershipsTable.$inferSelect;
export type NewNFTMembership = typeof nftMembershipsTable.$inferInsert;
export type WhitelistedAddress = typeof whitelistedAddressesTable.$inferSelect;
export type NewWhitelistedAddress = typeof whitelistedAddressesTable.$inferInsert;

// Export all tables and relations for proper query building
export const tables = {
  proposals: proposalsTable,
  votes: votesTable,
  stakingTransactions: stakingTransactionsTable,
  nftMemberships: nftMembershipsTable,
  whitelistedAddresses: whitelistedAddressesTable,
};
