
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { trpc } from '@/utils/trpc';
import { useState } from 'react';
import type { Proposal, CastVoteInput } from '../../../server/src/schema';

interface ProposalCardProps {
  proposal: Proposal;
  walletAddress: string;
  onViewDetails: () => void;
}

export function ProposalCard({ proposal, walletAddress, onViewDetails }: ProposalCardProps) {
  const [isVoting, setIsVoting] = useState(false);
  const [voteChoice, setVoteChoice] = useState<'for' | 'against'>('for');
  const [voteWeight, setVoteWeight] = useState<number>(1);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'passed': return 'bg-blue-500';
      case 'rejected': return 'bg-red-500';
      case 'expired': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const handleVote = async () => {
    if (!walletAddress.trim()) {
      alert('Please connect your wallet first');
      return;
    }

    setIsVoting(true);
    try {
      const voteData: CastVoteInput = {
        proposal_id: proposal.id,
        voter_wallet_address: walletAddress,
        vote_choice: voteChoice,
        vote_weight: voteWeight
      };

      await trpc.castVote.mutate(voteData);
      alert('Vote cast successfully! 🗳️');
      // In a real app, you'd refresh the proposal data here
    } catch (error) {
      console.error('Failed to cast vote:', error);
      alert('Failed to cast vote. Please try again.');
    } finally {
      setIsVoting(false);
    }
  };

  const totalVotes = proposal.for_votes + proposal.against_votes;
  const forPercentage = totalVotes > 0 ? (proposal.for_votes / totalVotes) * 100 : 0;

  return (
    <Card className="bg-white/5 backdrop-blur-sm border-white/10">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <CardTitle className="text-white text-lg mb-2">{proposal.title}</CardTitle>
            <CardDescription className="text-gray-300">
              {proposal.description.length > 100 
                ? `${proposal.description.substring(0, 100)}...` 
                : proposal.description
              }
            </CardDescription>
          </div>
          <Badge className={`${getStatusColor(proposal.status)} text-white ml-4`}>
            {proposal.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Vote Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-green-400">For: {proposal.for_votes}</span>
            <span className="text-red-400">Against: {proposal.against_votes}</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2">
            <div 
              className="bg-green-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${forPercentage}%` }}
            />
          </div>
        </div>

        {/* Voting Section */}
        {proposal.status === 'active' && walletAddress && (
          <div className="space-y-3 p-3 bg-white/5 rounded-lg">
            <p className="text-white text-sm font-medium">Cast Your Vote</p>
            <div className="flex gap-2">
              <Select value={voteChoice} onValueChange={(value: 'for' | 'against') => setVoteChoice(value)}>
                <SelectTrigger className="bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="for">👍 For</SelectItem>
                  <SelectItem value="against">👎 Against</SelectItem>
                </SelectContent>
              </Select>
              <Input
                type="number"
                min="1"
                value={voteWeight}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => 
                  setVoteWeight(parseInt(e.target.value) || 1)
                }
                className="w-20 bg-white/10 border-white/20 text-white"
                placeholder="Weight"
              />
              <Button 
                onClick={handleVote}
                disabled={isVoting}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isVoting ? 'Voting...' : 'Vote'}
              </Button>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onViewDetails}
            className="border-white/30 text-white hover:bg-white/20"
          >
            View Details
          </Button>
          <div className="text-xs text-gray-400 flex items-center">
            Created: {proposal.created_at.toLocaleDateString()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
