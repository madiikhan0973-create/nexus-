import { FormEvent, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CreditCard, WalletCards } from 'lucide-react';
import { format } from 'date-fns';
import { api, apiMessage } from '../api';
import type { Transaction } from '../types';

export function PaymentPanel() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [type, setType] = useState<'deposit' | 'withdraw' | 'transfer'>('deposit');
  const [amount, setAmount] = useState(25000);
  const [provider, setProvider] = useState<'stripe_sandbox' | 'paypal_sandbox'>('stripe_sandbox');
  const [note, setNote] = useState('Escrow movement');

  async function load() {
    const { data } = await api.get('/payments/transactions');
    setTransactions(data.transactions);
  }

  useEffect(() => {
    load().catch((error) => toast.error(apiMessage(error)));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post(`/payments/${type}`, { amount, provider, note, currency: 'USD' });
      toast.success('Transaction recorded');
      await load();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  }

  const total = transactions
    .filter((tx) => tx.status === 'completed')
    .reduce((sum, tx) => sum + (tx.type === 'withdraw' ? -tx.amount : tx.amount), 0);

  return (
    <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
      <form onSubmit={submit} className="glass holo-card p-6">
        <span className="badge">
          <WalletCards size={14} /> payments
        </span>
        <h2 className="mt-3 text-3xl font-black tracking-[-0.04em]">Payment simulation</h2>
        <p className="mb-5 text-[var(--muted)]">Record deposits, withdrawals, transfers, and transaction status.</p>
        <label className="mb-2 block text-sm text-[var(--muted)]">Transaction type</label>
        <select className="field mb-4" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
          <option value="deposit">Deposit</option>
          <option value="withdraw">Withdraw</option>
          <option value="transfer">Transfer</option>
        </select>
        <label className="mb-2 block text-sm text-[var(--muted)]">Provider</label>
        <select className="field mb-4" value={provider} onChange={(e) => setProvider(e.target.value as typeof provider)}>
          <option value="stripe_sandbox">Stripe test mode</option>
          <option value="paypal_sandbox">PayPal test mode</option>
        </select>
        <label className="mb-2 block text-sm text-[var(--muted)]">Amount</label>
        <input className="field mb-4" type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        <label className="mb-2 block text-sm text-[var(--muted)]">Note</label>
        <textarea className="field mb-5 min-h-24" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn-primary w-full">Create transaction</button>
      </form>

      <section className="glass holo-card p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <span className="badge">
              <CreditCard size={14} /> ledger
            </span>
            <h3 className="mt-3 text-2xl font-black">Balance projection: ${total.toLocaleString()}</h3>
          </div>
        </div>
        <div className="grid gap-3">
          {transactions.map((tx) => (
            <article key={tx._id} className="tilt rounded-3xl border border-white/10 bg-black/25 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <strong className="capitalize">{tx.type}</strong>
                <span className="badge">{tx.status}</span>
              </div>
              <p className="mt-2 text-2xl font-black">
                {tx.currency} {tx.amount.toLocaleString()}
              </p>
              <p className="text-sm text-[var(--muted)]">
                {tx.provider} · {tx.reference} · {format(new Date(tx.createdAt), 'PPp')}
              </p>
            </article>
          ))}
          {!transactions.length && <p className="text-[var(--muted)]">No transactions yet.</p>}
        </div>
      </section>
    </div>
  );
}
