import { Injectable } from '@angular/core';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  setDoc,
  updateDoc,
  increment,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyABHm2A7wEN5kObRoDqeH6w9lIO4-k86oE',
  authDomain: 'cipherlock-1d1e6.firebaseapp.com',
  projectId: 'cipherlock-1d1e6',
  storageBucket: 'cipherlock-1d1e6.firebasestorage.app',
  messagingSenderId: '300738173691',
  appId: '1:300738173691:web:21861b5c83320002c6ae5e',
  measurementId: 'G-GZGNG9HS3R',
};

export interface BurnReceipt {
  capsule_id: string;
  destroyed_at: string;
  reason: string;
  server_sig: string;
}

export interface RecordEntry {
  capsule_id: string;
  doc_name: string;
  recipient_name: string;
  masked_mobile: string;
  purpose_note: string;
  status: string;
  open_count: number;
  blocked_attempts: number;
  expires_at: string;
  created_at?: string;
  burn_receipt?: BurnReceipt;
}

@Injectable({ providedIn: 'root' })
export class FirestoreLedgerService {
  private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  private db = getFirestore(this.app);
  private readonly COLLECTION = 'cipherlock_records';

  // Save metadata ONLY (never Half B or ciphertext)
  async saveRecord(record: RecordEntry): Promise<void> {
    const ref = doc(this.db, this.COLLECTION, record.capsule_id);
    await setDoc(ref, {
      ...record,
      created_at: record.created_at || new Date().toISOString(),
    });
  }

  // Load full persistent ledger sorted newest-first
  async loadAllRecords(): Promise<RecordEntry[]> {
    const q = query(
      collection(this.db, this.COLLECTION),
      orderBy('created_at', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RecordEntry);
  }

  // Mark capsule as Opened and increment open_count
  async markOpened(capsuleId: string): Promise<void> {
    const ref = doc(this.db, this.COLLECTION, capsuleId);
    await updateDoc(ref, {
      status: 'Opened',
      open_count: increment(1),
    });
  }

  // Save blocked unlock attempt
  async incrementBlocked(capsuleId: string): Promise<void> {
    const ref = doc(this.db, this.COLLECTION, capsuleId);
    await updateDoc(ref, {
      blocked_attempts: increment(1),
    });
  }

  // Persist Ed25519 Burn Receipt & Revoked/Expired status
  async saveBurnReceipt(
    capsuleId: string,
    status: 'Revoked' | 'Expired',
    receipt: BurnReceipt
  ): Promise<void> {
    const ref = doc(this.db, this.COLLECTION, capsuleId);
    await updateDoc(ref, {
      status,
      burn_receipt: receipt,
    });
  }
}