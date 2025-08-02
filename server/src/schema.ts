
import { z } from 'zod';

// Proposal schema
export const proposalSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string(),
  creator_wallet_address: z.string(),
  start_date: z.coerce.date(),
  end_date: z.coerce.date(),
  status: z.enum(['active', 'passed', 'rejected', 'expired']),
  for_votes: z.number().int().nonnegative(),
  against_votes: z.number().int().nonnegative(),
  created_at: z.coerce.date()
});

export type Proposal = z.infer<typeof proposalSchema>;

// Vote schema
export const voteSchema = z.object({
  id: z.number(),
  proposal_id: z.number(),
  voter_wallet_address: z.string(),
  vote_choice: z.enum(['for', 'against']),
  vote_weight: z.number().nonnegative(),
  timestamp: z.coerce.date()
});

export type Vote = z.infer<typeof voteSchema>;

// Staking Transaction schema
export const stakingTransactionSchema = z.object({
  id: z.number(),
  staker_wallet_address: z.string(),
  amount: z.number().positive(),
  stake_date: z.coerce.date(),
  unstake_date: z.coerce.date().nullable(),
  reward_claimed: z.boolean(),
  created_at: z.coerce.date()
});

export type StakingTransaction = z.infer<typeof stakingTransactionSchema>;

// NFT Membership schema
export const nftMembershipSchema = z.object({
  id: z.number(),
  owner_wallet_address: z.string(),
  nft_id: z.string(),
  membership_type: z.enum(['bronze', 'silver', 'gold', 'platinum']),
  acquisition_date: z.coerce.date(),
  created_at: z.coerce.date()
});

export type NFTMembership = z.infer<typeof nftMembershipSchema>;

// Whitelisted Address schema
export const whitelistedAddressSchema = z.object({
  id: z.number(),
  wallet_address: z.string(),
  is_whitelisted: z.boolean(),
  notes: z.string().nullable(),
  created_at: z.coerce.date()
});

export type WhitelistedAddress = z.infer<typeof whitelistedAddressSchema>;

// Input schemas for creating/updating

// Create proposal input
export const createProposalInputSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  creator_wallet_address: z.string().min(1, "Creator wallet address is required"),
  start_date: z.coerce.date(),
  end_date: z.coerce.date()
});

export type CreateProposalInput = z.infer<typeof createProposalInputSchema>;

// Cast vote input
export const castVoteInputSchema = z.object({
  proposal_id: z.number(),
  voter_wallet_address: z.string().min(1, "Voter wallet address is required"),
  vote_choice: z.enum(['for', 'against']),
  vote_weight: z.number().positive()
});

export type CastVoteInput = z.infer<typeof castVoteInputSchema>;

// Create staking transaction input
export const createStakingInputSchema = z.object({
  staker_wallet_address: z.string().min(1, "Staker wallet address is required"),
  amount: z.number().positive()
});

export type CreateStakingInput = z.infer<typeof createStakingInputSchema>;

// Unstake input
export const unstakeInputSchema = z.object({
  staking_id: z.number(),
  staker_wallet_address: z.string().min(1, "Staker wallet address is required")
});

export type UnstakeInput = z.infer<typeof unstakeInputSchema>;

// Check whitelist input
export const checkWhitelistInputSchema = z.object({
  wallet_address: z.string().min(1, "Wallet address is required")
});

export type CheckWhitelistInput = z.infer<typeof checkWhitelistInputSchema>;

// Check NFT membership input
export const checkNftMembershipInputSchema = z.object({
  wallet_address: z.string().min(1, "Wallet address is required")
});

export type CheckNftMembershipInput = z.infer<typeof checkNftMembershipInputSchema>;

// Get user staking history input
export const getUserStakingHistoryInputSchema = z.object({
  wallet_address: z.string().min(1, "Wallet address is required")
});

export type GetUserStakingHistoryInput = z.infer<typeof getUserStakingHistoryInputSchema>;

// Get proposal details input
export const getProposalDetailsInputSchema = z.object({
  proposal_id: z.number()
});

export type GetProposalDetailsInput = z.infer<typeof getProposalDetailsInputSchema>;
