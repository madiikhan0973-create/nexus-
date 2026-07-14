export type Role = 'investor' | 'entrepreneur';

export interface Profile {
  bio?: string;
  organization?: string;
  location?: string;
  website?: string;
  startupHistory?: string;
  investmentHistory?: string;
  preferences?: string;
  sectors?: string[];
  ticketSize?: string;
}

export interface User {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  role: Role;
  isTwoFactorEnabled?: boolean;
  profile?: Profile;
}

export interface Meeting {
  _id: string;
  title: string;
  host: User;
  participant: User;
  start: string;
  end: string;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  agenda?: string;
  roomId: string;
}

export interface NexusDocument {
  _id: string;
  title: string;
  uploadedBy: User;
  originalName: string;
  mimeType: string;
  size: number;
  version: number;
  status: 'draft' | 'review' | 'signed' | 'archived';
  signatures: { signer: User; signatureData: string; signedAt: string }[];
  createdAt: string;
}

export interface Transaction {
  _id: string;
  type: 'deposit' | 'withdraw' | 'transfer';
  amount: number;
  currency: string;
  provider: 'stripe_sandbox' | 'paypal_sandbox';
  status: 'pending' | 'completed' | 'failed';
  reference: string;
  note?: string;
  createdAt: string;
}
