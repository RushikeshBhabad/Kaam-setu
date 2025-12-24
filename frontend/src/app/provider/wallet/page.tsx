'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { 
  Wallet, ArrowUpRight, ArrowDownLeft, IndianRupee, Clock,
  ArrowLeft, Loader2, CheckCircle, AlertCircle, RefreshCw
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { paymentApi } from '@/lib/api';

const TRANSACTION_ICONS: Record<string, any> = {
  CREDIT: ArrowDownLeft,
  DEBIT: ArrowUpRight,
};

export default function ProviderWalletPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, _hasHydrated } = useAuthStore();
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    } else if (_hasHydrated && user?.role !== 'PROVIDER') {
      router.push('/dashboard');
    }
  }, [isAuthenticated, _hasHydrated, user, router]);

  const { data: walletData, isLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => paymentApi.getWallet(),
    enabled: isAuthenticated && user?.role === 'PROVIDER',
  });

  const { data: transactionsData } = useQuery({
    queryKey: ['walletTransactions'],
    queryFn: () => paymentApi.getHistory({ type: 'wallet' }),
    enabled: isAuthenticated && user?.role === 'PROVIDER',
  });

  const withdrawMutation = useMutation({
    mutationFn: (amount: number) => paymentApi.withdraw(amount),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['walletTransactions'] });
      toast.success('Withdrawal request submitted!');
      setShowWithdrawModal(false);
      setWithdrawAmount('');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Withdrawal failed');
    },
  });

  const wallet = walletData?.data?.data;
  const transactions = transactionsData?.data?.data || [];

  const handleWithdraw = () => {
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    if (amount > (wallet?.balance || 0)) {
      toast.error('Insufficient balance');
      return;
    }
    if (amount < 100) {
      toast.error('Minimum withdrawal amount is ₹100');
      return;
    }
    withdrawMutation.mutate(amount);
  };

  if (!isAuthenticated || user?.role !== 'PROVIDER') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin h-8 w-8 text-primary-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-4">
          <div className="flex items-center h-16">
            <button onClick={() => router.back()} className="mr-4 p-2 hover:bg-secondary-100 rounded-lg">
              <ArrowLeft size={24} />
            </button>
            <h1 className="font-semibold text-lg">My Wallet</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin h-10 w-10 text-primary-600" />
          </div>
        ) : (
          <>
            {/* Balance Card */}
            <div className="card p-8 mb-8 bg-gradient-to-r from-primary-600 to-primary-700 text-white">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-primary-100 mb-1">Available Balance</p>
                  <div className="text-4xl font-bold flex items-center gap-2">
                    <IndianRupee size={32} />
                    {(wallet?.balance || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <Wallet size={48} className="text-primary-200" />
              </div>
              
              <div className="mt-6 flex gap-4">
                <button 
                  onClick={() => setShowWithdrawModal(true)}
                  className="btn bg-white text-primary-600 hover:bg-primary-50 flex items-center gap-2"
                  disabled={!wallet?.balance || wallet.balance < 100}
                >
                  <ArrowUpRight size={18} />
                  Withdraw
                </button>
                <button 
                  onClick={() => queryClient.invalidateQueries({ queryKey: ['wallet'] })}
                  className="btn bg-primary-500 text-white hover:bg-primary-400 flex items-center gap-2"
                >
                  <RefreshCw size={18} />
                  Refresh
                </button>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid md:grid-cols-3 gap-4 mb-8">
              <div className="card p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <ArrowDownLeft className="text-green-600" size={20} />
                  </div>
                  <div>
                    <div className="text-lg font-bold text-green-600">
                      ₹{(wallet?.totalEarnings || 0).toLocaleString('en-IN')}
                    </div>
                    <div className="text-sm text-secondary-600">Total Earnings</div>
                  </div>
                </div>
              </div>
              <div className="card p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Clock className="text-yellow-600" size={20} />
                  </div>
                  <div>
                    <div className="text-lg font-bold text-yellow-600">
                      ₹{(wallet?.pendingAmount || 0).toLocaleString('en-IN')}
                    </div>
                    <div className="text-sm text-secondary-600">Pending (Escrow)</div>
                  </div>
                </div>
              </div>
              <div className="card p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <ArrowUpRight className="text-blue-600" size={20} />
                  </div>
                  <div>
                    <div className="text-lg font-bold text-blue-600">
                      ₹{(wallet?.totalWithdrawn || 0).toLocaleString('en-IN')}
                    </div>
                    <div className="text-sm text-secondary-600">Total Withdrawn</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Transactions */}
            <div className="card p-6">
              <h2 className="font-bold text-lg mb-4">Transaction History</h2>
              
              {transactions.length > 0 ? (
                <div className="space-y-3">
                  {transactions.map((txn: any) => {
                    const Icon = TRANSACTION_ICONS[txn.type] || ArrowDownLeft;
                    const isCredit = txn.type === 'CREDIT';
                    return (
                      <div key={txn.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-secondary-50">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          isCredit ? 'bg-green-100' : 'bg-red-100'
                        }`}>
                          <Icon size={20} className={isCredit ? 'text-green-600' : 'text-red-600'} />
                        </div>
                        <div className="flex-1">
                          <div className="font-medium">{txn.description}</div>
                          <div className="text-sm text-secondary-500">
                            {new Date(txn.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        </div>
                        <div className={`font-bold ${isCredit ? 'text-green-600' : 'text-red-600'}`}>
                          {isCredit ? '+' : '-'}₹{txn.amount.toLocaleString('en-IN')}
                        </div>
                        <div className={`text-xs px-2 py-1 rounded-full ${
                          txn.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                          txn.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {txn.status}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-4xl mb-3">💰</div>
                  <p className="text-secondary-500">No transactions yet</p>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* Withdraw Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-4">Withdraw Funds</h2>
            
            <div className="mb-4">
              <p className="text-secondary-600 mb-2">Available Balance</p>
              <p className="text-2xl font-bold text-primary-600">
                ₹{(wallet?.balance || 0).toLocaleString('en-IN')}
              </p>
            </div>

            <div className="mb-4">
              <label className="label">Amount to Withdraw</label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400">₹</span>
                <input
                  type="number"
                  className="input pl-8 w-full"
                  placeholder="Enter amount"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  min={100}
                  max={wallet?.balance || 0}
                />
              </div>
              <p className="text-xs text-secondary-500 mt-1">Minimum withdrawal: ₹100</p>
            </div>

            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg mb-4 text-sm">
              <div className="flex items-start gap-2">
                <AlertCircle size={18} className="text-yellow-600 mt-0.5" />
                <div>
                  <p className="font-medium text-yellow-800">Mock Withdrawal</p>
                  <p className="text-yellow-700">
                    This is a demo. In production, funds would be transferred to your linked bank account.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => {
                  setShowWithdrawModal(false);
                  setWithdrawAmount('');
                }}
                className="btn btn-outline flex-1"
              >
                Cancel
              </button>
              <button 
                onClick={handleWithdraw}
                disabled={withdrawMutation.isPending}
                className="btn btn-primary flex-1"
              >
                {withdrawMutation.isPending ? 'Processing...' : 'Withdraw'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
