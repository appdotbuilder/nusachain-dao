
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';

// Import schemas
import { 
  createProposalInputSchema,
  castVoteInputSchema,
  createStakingInputSchema,
  unstakeInputSchema,
  checkWhitelistInputSchema,
  checkNftMembershipInputSchema,
  getUserStakingHistoryInputSchema,
  getProposalDetailsInputSchema
} from './schema';

// Import handlers
import { createProposal } from './handlers/create_proposal';
import { getProposals } from './handlers/get_proposals';
import { getProposalDetails } from './handlers/get_proposal_details';
import { castVote } from './handlers/cast_vote';
import { createStaking } from './handlers/create_staking';
import { unstake } from './handlers/unstake';
import { getUserStakingHistory } from './handlers/get_user_staking_history';
import { checkWhitelistStatus } from './handlers/check_whitelist_status';
import { checkNftMembership } from './handlers/check_nft_membership';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Governance DAO endpoints
  createProposal: publicProcedure
    .input(createProposalInputSchema)
    .mutation(({ input }) => createProposal(input)),
  
  getProposals: publicProcedure
    .query(() => getProposals()),
  
  getProposalDetails: publicProcedure
    .input(getProposalDetailsInputSchema)
    .query(({ input }) => getProposalDetails(input)),
  
  castVote: publicProcedure
    .input(castVoteInputSchema)
    .mutation(({ input }) => castVote(input)),

  // Staking endpoints
  createStaking: publicProcedure
    .input(createStakingInputSchema)
    .mutation(({ input }) => createStaking(input)),
  
  unstake: publicProcedure
    .input(unstakeInputSchema)
    .mutation(({ input }) => unstake(input)),
  
  getUserStakingHistory: publicProcedure
    .input(getUserStakingHistoryInputSchema)
    .query(({ input }) => getUserStakingHistory(input)),

  // Whitelist endpoints
  checkWhitelistStatus: publicProcedure
    .input(checkWhitelistInputSchema)
    .query(({ input }) => checkWhitelistStatus(input)),

  // NFT Membership endpoints
  checkNftMembership: publicProcedure
    .input(checkNftMembershipInputSchema)
    .query(({ input }) => checkNftMembership(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`NusaChain DAO TRPC server listening at port: ${port}`);
}

start();
