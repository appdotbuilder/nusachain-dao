
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import { useState, useEffect, useCallback } from 'react';
import type { 
  Proposal, 
  StakingTransaction, 
  NFTMembership, 
  WhitelistedAddress
} from '../../server/src/schema';
import { ProposalCard } from '@/components/ProposalCard';
import { StakingPanel } from '@/components/StakingPanel';
import { CreateProposalForm } from '@/components/CreateProposalForm';

function App() {
  // State for proposals
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);
  
  // State for user data
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [stakingHistory, setStakingHistory] = useState<StakingTransaction[]>([]);
  const [nftMembership, setNftMembership] = useState<NFTMembership | null>(null);
  const [whitelistStatus, setWhitelistStatus] = useState<WhitelistedAddress | null>(null);
  
  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  // Load proposals
  const loadProposals = useCallback(async () => {
    try {
      const result = await trpc.getProposals.query();
      setProposals(result);
    } catch (error) {
      console.error('Failed to load proposals:', error);
    }
  }, []);

  // Load user data when wallet address changes
  const loadUserData = useCallback(async (address: string) => {
    if (!address.trim()) return;
    
    setIsLoading(true);
    try {
      const [stakingResult, nftResult, whitelistResult] = await Promise.all([
        trpc.getUserStakingHistory.query({ wallet_address: address }),
        trpc.checkNftMembership.query({ wallet_address: address }),
        trpc.checkWhitelistStatus.query({ wallet_address: address })
      ]);
      
      setStakingHistory(stakingResult);
      setNftMembership(nftResult);
      setWhitelistStatus(whitelistResult);
    } catch (error) {
      console.error('Failed to load user data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProposals();
  }, [loadProposals]);

  const handleProposalCreated = useCallback(async (proposal: Proposal) => {
    setProposals((prev: Proposal[]) => [proposal, ...prev]);
  }, []);

  const handleStakingCreated = useCallback(async () => {
    if (walletAddress) {
      await loadUserData(walletAddress);
    }
  }, [walletAddress, loadUserData]);

  const handleViewProposal = useCallback(async (proposalId: number) => {
    try {
      const proposal = await trpc.getProposalDetails.query({ proposal_id: proposalId });
      setSelectedProposal(proposal);
    } catch (error) {
      console.error('Failed to load proposal details:', error);
    }
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'passed': return 'bg-blue-500';
      case 'rejected': return 'bg-red-500';
      case 'expired': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getMembershipColor = (type: string) => {
    switch (type) {
      case 'bronze': return 'bg-orange-600';
      case 'silver': return 'bg-gray-400';
      case 'gold': return 'bg-yellow-500';
      case 'platinum': return 'bg-purple-600';
      default: return 'bg-gray-500';
    }
  };

  const totalStaked = stakingHistory
    .filter((tx: StakingTransaction) => !tx.unstake_date)
    .reduce((sum: number, tx: StakingTransaction) => sum + tx.amount, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            🚀 NusaChain DAO
          </h1>
          <p className="text-blue-200 text-lg">
            Platform Komunitas Blockchain Indonesia
          </p>
        </div>

        {/* Wallet Connection */}
        <Card className="mb-6 bg-white/10 backdrop-blur-sm border-white/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              💼 Wallet Connection
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <Input
                placeholder="Masukkan alamat wallet Anda..."
                value={walletAddress}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setWalletAddress(e.target.value)}
                className="bg-white/20 border-white/30 text-white placeholder:text-gray-300"
              />
              <Button 
                onClick={() => loadUserData(walletAddress)}
                disabled={!walletAddress.trim() || isLoading}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isLoading ? 'Loading...' : 'Connect'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-white/10 backdrop-blur-sm">
            <TabsTrigger value="dashboard" className="data-[state=active]:bg-white/20">
              🏠 Dashboard
            </TabsTrigger>
            <TabsTrigger value="governance" className="data-[state=active]:bg-white/20">
              🗳️ Governance
            </TabsTrigger>
            <TabsTrigger value="profile" className="data-[state=active]:bg-white/20">
              👤 Profile
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="mt-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {/* Proposal Overview */}
              <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    📋 Proposal Aktif
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {proposals.slice(0, 3).map((proposal: Proposal) => (
                      <div key={proposal.id} className="p-3 bg-white/10 rounded-lg">
                        <h4 className="text-white font-medium mb-1">{proposal.title}</h4>
                        <div className="flex justify-between items-center">
                          <Badge className={`${getStatusColor(proposal.status)} text-white`}>
                            {proposal.status}
                          </Badge>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewProposal(proposal.id)}
                            className="border-white/30 text-white hover:bg-white/20"
                          >
                            View
                          </Button>
                        </div>
                      </div>
                    ))}
                    {proposals.length === 0 && (
                      <p className="text-gray-300 text-center py-4">
                        Belum ada proposal
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Staking Overview */}
              <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    💰 Staking Info
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {walletAddress ? (
                    <div className="space-y-4">
                      <div>
                        <p className="text-gray-300 text-sm">Total Staked</p>
                        <p className="text-2xl font-bold text-white">
                          {totalStaked.toLocaleString()} NST
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-300 text-sm">Active Stakes</p>
                        <p className="text-lg text-white">
                          {stakingHistory.filter((tx: StakingTransaction) => !tx.unstake_date).length}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-300 text-center py-4">
                      Connect wallet untuk melihat staking info
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Status Overview */}
              <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    ✅ Status Check
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {walletAddress ? (
                    <div className="space-y-4">
                      <div>
                        <p className="text-gray-300 text-sm mb-2">NFT Membership</p>
                        {nftMembership ? (
                          <Badge className={`${getMembershipColor(nftMembership.membership_type)} text-white`}>
                            {nftMembership.membership_type.toUpperCase()}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="border-gray-300 text-gray-300">
                            No Membership
                          </Badge>
                        )}
                      </div>
                      <div>
                        <p className="text-gray-300 text-sm mb-2">Whitelist Status</p>
                        <Badge 
                          className={whitelistStatus?.is_whitelisted ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}
                        >
                          {whitelistStatus?.is_whitelisted ? 'Whitelisted' : 'Not Whitelisted'}
                        </Badge>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-300 text-center py-4">
                      Connect wallet untuk cek status
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Governance Tab */}
          <TabsContent value="governance" className="mt-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-6">
                <CreateProposalForm 
                  onProposalCreated={handleProposalCreated}
                  walletAddress={walletAddress}
                />
              </div>
              
              <div className="space-y-6">
                <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                  <CardHeader>
                    <CardTitle className="text-white">📜 Daftar Proposal</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 max-h-96 overflow-y-auto">
                    {proposals.map((proposal: Proposal) => (
                      <ProposalCard 
                        key={proposal.id} 
                        proposal={proposal}
                        walletAddress={walletAddress}
                        onViewDetails={() => handleViewProposal(proposal.id)}
                      />
                    ))}
                    {proposals.length === 0 && (
                      <p className="text-gray-300 text-center py-8">
                        Belum ada proposal yang dibuat
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Proposal Details Modal */}
            {selectedProposal && (
              <Card className="mt-6 bg-white/10 backdrop-blur-sm border-white/20">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-white">{selectedProposal.title}</CardTitle>
                      <CardDescription className="text-gray-300 mt-2">
                        Created by: {selectedProposal.creator_wallet_address}
                      </CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedProposal(null)}
                      className="border-white/30 text-white hover:bg-white/20"
                    >
                      ✕
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <p className="text-gray-200">{selectedProposal.description}</p>
                    <Separator className="bg-white/20" />
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-gray-300 text-sm">For Votes</p>
                        <p className="text-lg font-semibold text-green-400">
                          {selectedProposal.for_votes}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-300 text-sm">Against Votes</p>
                        <p className="text-lg font-semibold text-red-400">
                          {selectedProposal.against_votes}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-4">
                      <div>
                        <p className="text-gray-300 text-sm">Start Date</p>
                        <p className="text-white">{selectedProposal.start_date.toLocaleDateString()}</p>
                      </div>
                      <div>
                        <p className="text-gray-300 text-sm">End Date</p>
                        <p className="text-white">{selectedProposal.end_date.toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile" className="mt-6">
            {walletAddress ? (
              <div className="grid gap-6 lg:grid-cols-2">
                <StakingPanel 
                  walletAddress={walletAddress}
                  stakingHistory={stakingHistory}
                  onStakingUpdate={handleStakingCreated}
                />
                
                <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      👤 Profile Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-gray-300 text-sm">Wallet Address</p>
                      <p className="text-white font-mono text-sm break-all">
                        {walletAddress}
                      </p>
                    </div>
                    
                    {nftMembership && (
                      <div>
                        <p className="text-gray-300 text-sm">NFT Membership</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge className={`${getMembershipColor(nftMembership.membership_type)} text-white`}>
                            {nftMembership.membership_type.toUpperCase()}
                          </Badge>
                          <p className="text-gray-300 text-sm">
                            Since {nftMembership.acquisition_date.toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    )}
                    
                    <div>
                      <p className="text-gray-300 text-sm">Whitelist Status</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge 
                          className={whitelistStatus?.is_whitelisted ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}
                        >
                          {whitelistStatus?.is_whitelisted ? '✅ Whitelisted' : '❌ Not Whitelisted'}
                        </Badge>
                      </div>
                      {whitelistStatus?.notes && (
                        <p className="text-gray-400 text-sm mt-1">{whitelistStatus.notes}</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                <CardContent className="text-center py-12">
                  <p className="text-gray-300 text-lg mb-4">
                    🔗 Connect your wallet to view profile
                  </p>
                  <p className="text-gray-400">
                    Enter your wallet address above to access staking and profile features
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default App;
