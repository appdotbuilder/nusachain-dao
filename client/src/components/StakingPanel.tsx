
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import { useState } from 'react';
import type { StakingTransaction, CreateStakingInput } from '../../../server/src/schema';

interface StakingPanelProps {
  walletAddress: string;
  stakingHistory: StakingTransaction[];
  onStakingUpdate: () => void;
}

export function StakingPanel({ walletAddress, stakingHistory, onStakingUpdate }: StakingPanelProps) {
  const [isStaking, setIsStaking] = useState(false);
  const [isUnstaking, setIsUnstaking] = useState(false);
  const [stakeAmount, setStakeAmount] = useState<number>(0);

  const activeStakes = stakingHistory.filter((tx: StakingTransaction) => !tx.unstake_date);
  const totalStaked = activeStakes.reduce((sum: number, tx: StakingTransaction) => sum + tx.amount, 0);

  const handleStake = async () => {
    if (stakeAmount <= 0) {
      alert('Please enter a valid stake amount');
      return;
    }

    setIsStaking(true);
    try {
      const stakeData: CreateStakingInput = {
        staker_wallet_address: walletAddress,
        amount: stakeAmount
      };

      await trpc.createStaking.mutate(stakeData);
      setStakeAmount(0);
      onStakingUpdate();
      alert('Staking successful! 💰');
    } catch (error) {
      console.error('Failed to stake:', error);
      alert('Failed to stake. Please try again.');
    } finally {
      setIsStaking(false);
    }
  };

  const handleUnstake = async (stakingId: number) => {
    setIsUnstaking(true);
    try {
      await trpc.unstake.mutate({
        staking_id: stakingId,
        staker_wallet_address: walletAddress
      });
      onStakingUpdate();
      alert('Unstaking successful! 🎉');
    } catch (error) {
      console.error('Failed to unstake:', error);
      alert('Failed to unstake. Please try again.');
    } finally {
      setIsUnstaking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Staking Overview */}
      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            💰 Staking Overview
          </CardTitle>
          <CardDescription className="text-gray-300">
            Manage your NST token staking
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <p className="text-gray-300 text-sm">Total Staked</p>
              <p className="text-2xl font-bold text-white">
                {totalStaked.toLocaleString()} NST
              </p>
            </div>
            <div className="text-center">
              <p className="text-gray-300 text-sm">Active Stakes</p>
              <p className="text-2xl font-bold text-white">
                {activeStakes.length}
              </p>
            </div>
          </div>

          <Separator className="bg-white/20" />

          {/* Stake New Tokens */}
          <div className="space-y-3">
            <p className="text-white font-medium">Stake New Tokens</p>
            <div className="flex gap-2">
              <Input
                type="number"
                placeholder="Amount to stake"
                value={stakeAmount || ''}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setStakeAmount(parseFloat(e.target.value) || 0)
                }
                className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                min="0"
                step="0.01"
              />
              <Button 
                onClick={handleStake}
                disabled={isStaking || stakeAmount <= 0}
                className="bg-green-600 hover:bg-green-700"
              >
                {isStaking ? 'Staking...' : 'Stake'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Staking History */}
      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
        <CardHeader>
          <CardTitle className="text-white">📊 Staking History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {stakingHistory.length > 0 ? (
              stakingHistory.map((transaction: StakingTransaction) => (
                <div key={transaction.id} className="p-3 bg-white/5 rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-white font-medium">
                        {transaction.amount.toLocaleString()} NST
                      </p>
                      <p className="text-gray-400 text-sm">
                        Staked: {transaction.stake_date.toLocaleDateString()}
                      </p>
                      {transaction.unstake_date && (
                        <p className="text-gray-400 text-sm">
                          Unstaked: {transaction.unstake_date.toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {transaction.unstake_date ? (
                        <Badge variant="outline" className="border-gray-400 text-gray-400">
                          Completed
                        </Badge>
                      ) : (
                        <>
                          <Badge className="bg-green-500 text-white">
                            Active
                          </Badge>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleUnstake(transaction.id)}
                            disabled={isUnstaking}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Unstake
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  {transaction.reward_claimed && (
                    <Badge className="bg-yellow-500 text-white mt-2">
                      Reward Claimed
                    </Badge>
                  )}
                </div>
              ))
            ) : (
              <p className="text-gray-300 text-center py-4">
                No staking history yet. Start staking to earn rewards! 🚀
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
