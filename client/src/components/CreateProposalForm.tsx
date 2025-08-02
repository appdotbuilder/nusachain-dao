
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { trpc } from '@/utils/trpc';
import { useState } from 'react';
import type { CreateProposalInput, Proposal } from '../../../server/src/schema';

interface CreateProposalFormProps {
  onProposalCreated: (proposal: Proposal) => void;
  walletAddress: string;
}

export function CreateProposalForm({ onProposalCreated, walletAddress }: CreateProposalFormProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState<CreateProposalInput>({
    title: '',
    description: '',
    creator_wallet_address: '',
    start_date: new Date(),
    end_date: new Date()
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!walletAddress.trim()) {
      alert('Please connect your wallet first');
      return;
    }

    setIsCreating(true);
    try {
      const proposalData: CreateProposalInput = {
        ...formData,
        creator_wallet_address: walletAddress,
        start_date: new Date(formData.start_date),
        end_date: new Date(formData.end_date)
      };

      const response = await trpc.createProposal.mutate(proposalData);
      onProposalCreated(response);
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        creator_wallet_address: '',
        start_date: new Date(),
        end_date: new Date()
      });
      
      alert('Proposal created successfully! 🎉');
    } catch (error) {
      console.error('Failed to create proposal:', error);
      alert('Failed to create proposal. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  // Format date for input field
  const formatDateForInput = (date: Date) => {
    return date.toISOString().slice(0, 16);
  };

  return (
    <Card className="bg-white/10 backdrop-blur-sm border-white/20">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          ✍️ Create New Proposal
        </CardTitle>
        <CardDescription className="text-gray-300">
          Submit a new proposal for community voting
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Input
              placeholder="Proposal title"
              value={formData.title}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData((prev: CreateProposalInput) => ({ ...prev, title: e.target.value }))
              }
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
              required
            />
          </div>
          
          <div>
            <Textarea
              placeholder="Describe your proposal in detail..."
              value={formData.description}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setFormData((prev: CreateProposalInput) => ({ ...prev, description: e.target.value }))
              }
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 min-h-[100px]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-white text-sm mb-2 block">Start Date</label>
              <Input
                type="datetime-local"
                value={formatDateForInput(formData.start_date)}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData((prev: CreateProposalInput) => ({ 
                    ...prev, 
                    start_date: new Date(e.target.value) 
                  }))
                }
                className="bg-white/10 border-white/20 text-white"
                required
              />
            </div>
            
            <div>
              <label className="text-white text-sm mb-2 block">End Date</label>
              <Input
                type="datetime-local"
                value={formatDateForInput(formData.end_date)}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData((prev: CreateProposalInput) => ({ 
                    ...prev, 
                    end_date: new Date(e.target.value) 
                  }))
                }
                className="bg-white/10 border-white/20 text-white"
                required
              />
            </div>
          </div>

          <Button 
            type="submit" 
            disabled={isCreating || !walletAddress.trim()}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {isCreating ? 'Creating Proposal...' : 'Create Proposal'}
          </Button>
          
          {!walletAddress.trim() && (
            <p className="text-yellow-400 text-sm text-center">
              Connect your wallet to create proposals
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
