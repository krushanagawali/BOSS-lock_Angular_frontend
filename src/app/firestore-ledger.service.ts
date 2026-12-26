// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   doc,
//   getDocs,
//   getFirestore,
//   orderBy,
//   query,
//   setDoc,
//   updateDoc,
//   increment,
// } from 'firebase/firestore';

// const firebaseConfig = {
//   apiKey: 'AIzaSyABHm2A7wEN5kObRoDqeH6w9lIO4-k86oE',
//   authDomain: 'cipherlock-1d1e6.firebaseapp.com',
//   projectId: 'cipherlock-1d1e6',
//   storageBucket: 'cipherlock-1d1e6.firebasestorage.app',
//   messagingSenderId: '300738173691',
//   appId: '1:300738173691:web:21861b5c83320002c6ae5e',
//   measurementId: 'G-GZGNG9HS3R',
// };

// export interface BurnReceipt {
//   capsule_id: string;
//   destroyed_at: string;
//   reason: string;
//   server_sig: string;
// }

// export interface RecordEntry {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   purpose_note: string;
//   status: string;
//   open_count: number;
//   blocked_attempts: number;
//   expires_at: string;
//   created_at?: string;
//   burn_receipt?: BurnReceipt;
// }

// @Injectable({ providedIn: 'root' })
// export class FirestoreLedgerService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);
//   private readonly COLLECTION = 'cipherlock_records';

//   // Save metadata ONLY (never Half B or ciphertext)
//   async saveRecord(record: RecordEntry): Promise<void> {
//     const ref = doc(this.db, this.COLLECTION, record.capsule_id);
//     await setDoc(ref, {
//       ...record,
//       created_at: record.created_at || new Date().toISOString(),
//     });
//   }

//   // Load full persistent ledger sorted newest-first
//   async loadAllRecords(): Promise<RecordEntry[]> {
//     const q = query(
//       collection(this.db, this.COLLECTION),
//       orderBy('created_at', 'desc')
//     );
//     const snap = await getDocs(q);
//     return snap.docs.map((d) => d.data() as RecordEntry);
//   }

//   // Mark capsule as Opened and increment open_count
//   async markOpened(capsuleId: string): Promise<void> {
//     const ref = doc(this.db, this.COLLECTION, capsuleId);
//     await updateDoc(ref, {
//       status: 'Opened',
//       open_count: increment(1),
//     });
//   }

//   // Save blocked unlock attempt
//   async incrementBlocked(capsuleId: string): Promise<void> {
//     const ref = doc(this.db, this.COLLECTION, capsuleId);
//     await updateDoc(ref, {
//       blocked_attempts: increment(1),
//     });
//   }

//   // Persist Ed25519 Burn Receipt & Revoked/Expired status
//   async saveBurnReceipt(
//     capsuleId: string,
//     status: 'Revoked' | 'Expired',
//     receipt: BurnReceipt
//   ): Promise<void> {
//     const ref = doc(this.db, this.COLLECTION, capsuleId);
//     await updateDoc(ref, {
//       status,
//       burn_receipt: receipt,
//     });
//   }
// }


// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   doc,
//   getDocs,
//   getFirestore,
//   increment,
//   orderBy,
//   query,
//   setDoc,
//   updateDoc,
//   arrayUnion,
// } from 'firebase/firestore';

// const firebaseConfig = {
//   apiKey: 'AIzaSyABHm2A7wEN5kObRoDqeH6w9lIO4-k86oE',
//   authDomain: 'cipherlock-1d1e6.firebaseapp.com',
//   projectId: 'cipherlock-1d1e6',
//   storageBucket: 'cipherlock-1d1e6.firebasestorage.app',
//   messagingSenderId: '300738173691',
//   appId: '1:300738173691:web:21861b5c83320002c6ae5e',
//   measurementId: 'G-GZGNG9HS3R',
// };

// export interface BurnReceipt {
//   capsule_id: string;
//   destroyed_at: string;
//   reason: string;
//   signature?: string;
// }

// export interface AuditEvent {
//   event: string;
//   timestamp: string;
//   detail?: string;
// }

// export interface RecordEntry {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   purpose_note: string;
//   status: 'Active' | 'Opened' | 'Revoked' | 'Expired';
//   open_count: number;
//   blocked_attempts: number;
//   one_time_view?: boolean;
//   expires_at: string;
//   created_at: string;
//   burn_receipt?: BurnReceipt;
//   audit_trail?: AuditEvent[];
// }

// @Injectable({ providedIn: 'root' })
// export class FirestoreLedgerService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);
//   private readonly COL = 'cipherlock_ledger';

//   async saveRecord(entry: RecordEntry): Promise<void> {
//     const ref = doc(this.db, this.COL, entry.capsule_id);
//     const initialTrail: AuditEvent[] = entry.audit_trail || [
//       {
//         event: 'Created',
//         timestamp: entry.created_at,
//         detail: `Locked for ${entry.recipient_name} (${entry.masked_mobile})`,
//       },
//     ];
//     await setDoc(ref, {
//       ...entry,
//       audit_trail: initialTrail,
//     });
//   }

//   async loadAllRecords(): Promise<RecordEntry[]> {
//     const q = query(collection(this.db, this.COL), orderBy('created_at', 'desc'));
//     const snap = await getDocs(q);
//     return snap.docs.map((d) => d.data() as RecordEntry);
//   }

//   async appendAuditEvent(capsuleId: string, event: string, detail?: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       audit_trail: arrayUnion({
//         event,
//         timestamp: new Date().toISOString(),
//         detail: detail || '',
//       }),
//     }).catch(() => {});
//   }

//   async markOpened(capsuleId: string, maskedMobile?: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       status: 'Opened',
//       open_count: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Opened',
//         timestamp: new Date().toISOString(),
//         detail: maskedMobile ? `Verified via OTP (${maskedMobile})` : 'Verified via OTP',
//       }),
//     });
//   }

//   async incrementBlocked(capsuleId: string, detail?: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       blocked_attempts: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Blocked Attempt',
//         timestamp: new Date().toISOString(),
//         detail: detail || 'Wrong mobile number or invalid OTP',
//       }),
//     });
//   }

//   async saveBurnReceipt(
//     capsuleId: string,
//     status: 'Revoked' | 'Expired',
//     receipt: BurnReceipt
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       status,
//       burn_receipt: receipt,
//       audit_trail: arrayUnion({
//         event: status === 'Revoked' ? 'Revoked / Burned' : 'Expired / Burned',
//         timestamp: new Date().toISOString(),
//         detail: receipt.reason || 'Half B wiped from volatile RAM',
//       }),
//     });
//   }
// }



// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   doc,
//   getDocs,
//   getFirestore,
//   increment,
//   orderBy,
//   query,
//   setDoc,
//   updateDoc,
//   arrayUnion,
// } from 'firebase/firestore';

// const firebaseConfig = {
//   apiKey: 'AIzaSyABHm2A7wEN5kObRoDqeH6w9lIO4-k86oE',
//   authDomain: 'cipherlock-1d1e6.firebaseapp.com',
//   projectId: 'cipherlock-1d1e6',
//   storageBucket: 'cipherlock-1d1e6.firebasestorage.app',
//   messagingSenderId: '300738173691',
//   appId: '1:300738173691:web:21861b5c83320002c6ae5e',
//   measurementId: 'G-GZGNG9HS3R',
// };

// export interface BurnReceipt {
//   capsule_id: string;
//   destroyed_at: string;
//   reason: string;
//   signature?: string;
// }

// export interface AuditEvent {
//   event: string;
//   timestamp: string;
//   detail?: string;
//   device_hint?: string;
// }

// export interface RecordEntry {
//   capsule_id: string;
//   doc_name: string;
//   file_count?: number;
//   sender_name?: string;
//   sender_mobile?: string;
//   recipient_name: string;
//   masked_mobile: string;
//   purpose_note: string;
//   status: 'Active' | 'Opened' | 'Revoked' | 'Expired';
//   delivery_stage?: 'queued' | 'pulled' | 'opened';
//   open_count: number;
//   blocked_attempts: number;
//   one_time_view?: boolean;
//   pin_protected?: boolean;
//   pin_hash?: string;
//   bound_device_id?: string;
//   expires_at: string;
//   created_at: string;
//   burn_receipt?: BurnReceipt;
//   audit_trail?: AuditEvent[];
// }

// @Injectable({ providedIn: 'root' })
// export class FirestoreLedgerService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);
//   private readonly COL = 'cipherlock_ledger';

//   async saveRecord(entry: RecordEntry): Promise<void> {
//     const ref = doc(this.db, this.COL, entry.capsule_id);
//     const initialTrail: AuditEvent[] = entry.audit_trail || [
//       {
//         event: 'Created',
//         timestamp: entry.created_at,
//         detail: `Locked for ${entry.recipient_name} (${entry.masked_mobile})${entry.pin_protected ? ' • 4-digit PIN enabled' : ''}`,
//       },
//     ];
//     await setDoc(ref, {
//       ...entry,
//       delivery_stage: entry.delivery_stage || 'queued',
//       audit_trail: initialTrail,
//     });
//   }

//   async loadAllRecords(): Promise<RecordEntry[]> {
//     const q = query(collection(this.db, this.COL), orderBy('created_at', 'desc'));
//     const snap = await getDocs(q);
//     return snap.docs.map((d) => d.data() as RecordEntry);
//   }

//   async appendAuditEvent(
//     capsuleId: string,
//     event: string,
//     detail?: string,
//     deviceHint?: string
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       audit_trail: arrayUnion({
//         event,
//         timestamp: new Date().toISOString(),
//         detail: detail || '',
//         device_hint: deviceHint || '',
//       }),
//     }).catch(() => {});
//   }

//   async markPulledIntoRam(capsuleId: string, deviceHint: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       delivery_stage: 'pulled',
//       audit_trail: arrayUnion({
//         event: 'Pulled into Receiver RAM',
//         timestamp: new Date().toISOString(),
//         detail: 'Encrypted chunks fetched into volatile browser memory',
//         device_hint: deviceHint,
//       }),
//     }).catch(() => {});
//   }

//   async markOpened(
//     capsuleId: string,
//     maskedMobile?: string,
//     deviceHint?: string,
//     boundDeviceId?: string
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     const payload: Record<string, any> = {
//       status: 'Opened',
//       delivery_stage: 'opened',
//       open_count: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Opened',
//         timestamp: new Date().toISOString(),
//         detail: maskedMobile ? `Verified via OTP (${maskedMobile})` : 'Verified via OTP',
//         device_hint: deviceHint || '',
//       }),
//     };
//     if (boundDeviceId) {
//       payload['bound_device_id'] = boundDeviceId;
//     }
//     await updateDoc(ref, payload);
//   }

//   async incrementBlocked(capsuleId: string, detail?: string, deviceHint?: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       blocked_attempts: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Blocked Attempt',
//         timestamp: new Date().toISOString(),
//         detail: detail || 'Wrong mobile number, PIN, or invalid OTP',
//         device_hint: deviceHint || '',
//       }),
//     });
//   }

//   async extendExpiry(capsuleId: string, newExpiresAt: string, addedMinutes: number): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       expires_at: newExpiresAt,
//       audit_trail: arrayUnion({
//         event: 'Timer Extended',
//         timestamp: new Date().toISOString(),
//         detail: `Extended auto-destroy timer by +${addedMinutes} min`,
//       }),
//     });
//   }

//   async saveBurnReceipt(
//     capsuleId: string,
//     status: 'Revoked' | 'Expired',
//     receipt: BurnReceipt
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       status,
//       delivery_stage: 'opened',
//       burn_receipt: receipt,
//       audit_trail: arrayUnion({
//         event: status === 'Revoked' ? 'Revoked / Burned' : 'Expired / Burned',
//         timestamp: new Date().toISOString(),
//         detail: receipt.reason || 'Half B wiped from volatile RAM',
//       }),
//     });
//   }
// }


// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   doc,
//   getDocs,
//   getFirestore,
//   increment,
//   orderBy,
//   query,
//   setDoc,
//   updateDoc,
//   arrayUnion,

//   where,
// } from 'firebase/firestore';

// const firebaseConfig = {
//   apiKey: 'AIzaSyABHm2A7wEN5kObRoDqeH6w9lIO4-k86oE',
//   authDomain: 'cipherlock-1d1e6.firebaseapp.com',
//   projectId: 'cipherlock-1d1e6',
//   storageBucket: 'cipherlock-1d1e6.firebasestorage.app',
//   messagingSenderId: '300738173691',
//   appId: '1:300738173691:web:21861b5c83320002c6ae5e',
//   measurementId: 'G-GZGNG9HS3R',
// };

// export interface BurnReceipt {
//   capsule_id: string;
//   destroyed_at: string;
//   reason: string;
//   signature?: string;
// }

// export interface AuditEvent {
//   event: string;
//   timestamp: string;
//   detail?: string;
//   device_hint?: string;
// }

// export interface RecordEntry {
//   capsule_id: string;
//   doc_name: string;
//   zk_encrypted?: boolean;
//   file_count?: number;
//   sender_name?: string;
//   sender_mobile?: string;
//   team_workspace?: string;
//   recipient_name: string;
//   masked_mobile: string;
//   purpose_note: string;
//   status: 'Active' | 'Opened' | 'Revoked' | 'Expired';
//   delivery_stage?: 'queued' | 'pulled' | 'opened';
//   open_count: number;
//   blocked_attempts: number;
//   one_time_view?: boolean;
//   pin_protected?: boolean;
//   pin_hash?: string;
//   bound_device_id?: string;
//   pq_hybrid_tag?: string;
//   reading_timer_secs?: number;
//   time_window_start?: string;
//   time_window_end?: string;
//   quorum_required?: number;
//   quorum_approvals?: number;
//   expires_at: string;
//   created_at: string;
//   burn_receipt?: BurnReceipt;
//   audit_trail?: AuditEvent[];

//   owner_device_id?: string;
// }

// @Injectable({ providedIn: 'root' })
// export class FirestoreLedgerService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);
//   private readonly COL = 'cipherlock_ledger';

//   async saveRecord(entry: RecordEntry): Promise<void> {
//     const ref = doc(this.db, this.COL, entry.capsule_id);
//     const initialTrail: AuditEvent[] = entry.audit_trail || [
//       {
//         event: 'Created',
//         timestamp: entry.created_at,
//         detail: `Locked (${entry.pq_hybrid_tag ? 'ML-KEM-768+X25519' : 'AES-256-GCM'})${entry.pin_protected ? ' • PIN' : ''}${entry.quorum_required && entry.quorum_required > 1 ? ` • ${entry.quorum_required}-party quorum` : ''}`,
//       },
//     ];
//     await setDoc(ref, {
//       ...entry,
//       delivery_stage: entry.delivery_stage || 'queued',
//       audit_trail: initialTrail,
//     });
//   }

//   // async loadAllRecords(): Promise<RecordEntry[]> {
//   //   const q = query(collection(this.db, this.COL), orderBy('created_at', 'desc'));
//   //   const snap = await getDocs(q);
//   //   return snap.docs.map((d) => d.data() as RecordEntry);
//   // }

//   async loadAllRecords(ownerDeviceId?: string): Promise<RecordEntry[]> {
//     const colRef = collection(this.db, this.COL);
//     const q = ownerDeviceId
//       ? query(colRef, where('owner_device_id', '==', ownerDeviceId), orderBy('created_at', 'desc'))
//       : query(colRef, orderBy('created_at', 'desc'));
//     const snap = await getDocs(q);
//     return snap.docs.map((d) => d.data() as RecordEntry);
//   }

//   async appendAuditEvent(
//     capsuleId: string,
//     event: string,
//     detail?: string,
//     deviceHint?: string
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       audit_trail: arrayUnion({
//         event,
//         timestamp: new Date().toISOString(),
//         detail: detail || '',
//         device_hint: deviceHint || '',
//       }),
//     }).catch(() => {});
//   }

//   async markPulledIntoRam(capsuleId: string, deviceHint: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       delivery_stage: 'pulled',
//       audit_trail: arrayUnion({
//         event: 'Pulled into Receiver RAM',
//         timestamp: new Date().toISOString(),
//         detail: 'Encrypted chunks fetched into volatile browser memory',
//         device_hint: deviceHint,
//       }),
//     }).catch(() => {});
//   }

//   async addQuorumApproval(capsuleId: string, deviceHint: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       quorum_approvals: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Quorum Approval',
//         timestamp: new Date().toISOString(),
//         detail: 'Approver verified SMS OTP toward M-of-N threshold',
//         device_hint: deviceHint,
//       }),
//     }).catch(() => {});
//   }

//   async markOpened(
//     capsuleId: string,
//     maskedMobile?: string,
//     deviceHint?: string,
//     boundDeviceId?: string
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     const payload: Record<string, any> = {
//       status: 'Opened',
//       delivery_stage: 'opened',
//       open_count: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Opened',
//         timestamp: new Date().toISOString(),
//         detail: maskedMobile ? `Verified via OTP (${maskedMobile})` : 'Verified via OTP',
//         device_hint: deviceHint || '',
//       }),
//     };
//     if (boundDeviceId) {
//       payload['bound_device_id'] = boundDeviceId;
//     }
//     await updateDoc(ref, payload);
//   }

//   async incrementBlocked(capsuleId: string, detail?: string, deviceHint?: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       blocked_attempts: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Blocked Attempt',
//         timestamp: new Date().toISOString(),
//         detail: detail || 'Wrong mobile number, PIN, time window, or invalid OTP',
//         device_hint: deviceHint || '',
//       }),
//     });
//   }

//   async extendExpiry(capsuleId: string, newExpiresAt: string, addedMinutes: number): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       expires_at: newExpiresAt,
//       audit_trail: arrayUnion({
//         event: 'Timer Extended',
//         timestamp: new Date().toISOString(),
//         detail: `Extended auto-destroy timer by +${addedMinutes} min`,
//       }),
//     });
//   }

//   async saveBurnReceipt(
//     capsuleId: string,
//     status: 'Revoked' | 'Expired',
//     receipt: BurnReceipt
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       status,
//       delivery_stage: 'opened',
//       burn_receipt: receipt,
//       audit_trail: arrayUnion({
//         event: status === 'Revoked' ? 'Revoked / Burned' : 'Expired / Burned',
//         timestamp: new Date().toISOString(),
//         detail: receipt.reason || 'Half B wiped from volatile RAM',
//       }),
//     });
//   }
// }



// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   doc,
//   getDocs,
//   getFirestore,
//   increment,
//   orderBy,
//   query,
//   setDoc,
//   updateDoc,
//   arrayUnion,
// } from 'firebase/firestore';

// const firebaseConfig = {
//   apiKey: 'AIzaSyABHm2A7wEN5kObRoDqeH6w9lIO4-k86oE',
//   authDomain: 'cipherlock-1d1e6.firebaseapp.com',
//   projectId: 'cipherlock-1d1e6',
//   storageBucket: 'cipherlock-1d1e6.firebasestorage.app',
//   messagingSenderId: '300738173691',
//   appId: '1:300738173691:web:21861b5c83320002c6ae5e',
//   measurementId: 'G-GZGNG9HS3R',
// };

// export interface BurnReceipt {
//   capsule_id: string;
//   destroyed_at: string;
//   reason: string;
//   signature?: string;
// }

// export interface AuditEvent {
//   event: string;
//   timestamp: string;
//   detail?: string;
//   device_hint?: string;
// }

// export interface RecordEntry {
//   capsule_id: string;
//   owner_device_id?: string;
//   doc_name: string;
//   zk_encrypted?: boolean;
//   file_count?: number;
//   sender_name?: string;
//   sender_mobile?: string;
//   team_workspace?: string;
//   recipient_name: string;
//   masked_mobile: string;
//   purpose_note: string;
//   status: 'Active' | 'Opened' | 'Revoked' | 'Expired';
//   delivery_stage?: 'queued' | 'pulled' | 'opened';
//   open_count: number;
//   blocked_attempts: number;
//   one_time_view?: boolean;
//   pin_protected?: boolean;
//   pin_hash?: string;
//   bound_device_id?: string;
//   pq_hybrid_tag?: string;
//   reading_timer_secs?: number;
//   time_window_start?: string;
//   time_window_end?: string;
//   quorum_required?: number;
//   quorum_approvals?: number;
//   expires_at: string;
//   created_at: string;
//   burn_receipt?: BurnReceipt;
//   audit_trail?: AuditEvent[];
// }

// @Injectable({ providedIn: 'root' })
// export class FirestoreLedgerService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);
//   private readonly COL = 'cipherlock_ledger';

//   async saveRecord(entry: RecordEntry): Promise<void> {
//     const ref = doc(this.db, this.COL, entry.capsule_id);
//     const initialTrail: AuditEvent[] = entry.audit_trail || [
//       {
//         event: 'Created',
//         timestamp: entry.created_at,
//         detail: `Locked (${entry.pq_hybrid_tag ? 'ML-KEM-768+X25519' : 'AES-256-GCM'})${entry.pin_protected ? ' • PIN' : ''}${entry.quorum_required && entry.quorum_required > 1 ? ` • ${entry.quorum_required}-party quorum` : ''}`,
//       },
//     ];
//     await setDoc(ref, {
//       ...entry,
//       delivery_stage: entry.delivery_stage || 'queued',
//       audit_trail: initialTrail,
//     });
//   }

//   // Returns ONLY records belonging to the calling device (no Firestore composite index required)
//   async loadAllRecords(ownerDeviceId?: string): Promise<RecordEntry[]> {
//     const q = query(collection(this.db, this.COL), orderBy('created_at', 'desc'));
//     const snap = await getDocs(q);
//     const all = snap.docs.map((d) => d.data() as RecordEntry);
//     return ownerDeviceId ? all.filter((r) => r.owner_device_id === ownerDeviceId) : all;
//   }

//   async appendAuditEvent(
//     capsuleId: string,
//     event: string,
//     detail?: string,
//     deviceHint?: string
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       audit_trail: arrayUnion({
//         event,
//         timestamp: new Date().toISOString(),
//         detail: detail || '',
//         device_hint: deviceHint || '',
//       }),
//     }).catch(() => {});
//   }

//   async markPulledIntoRam(capsuleId: string, deviceHint: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       delivery_stage: 'pulled',
//       audit_trail: arrayUnion({
//         event: 'Pulled into Receiver RAM',
//         timestamp: new Date().toISOString(),
//         detail: 'Encrypted chunks fetched into volatile browser memory',
//         device_hint: deviceHint,
//       }),
//     }).catch(() => {});
//   }

//   async addQuorumApproval(capsuleId: string, deviceHint: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       quorum_approvals: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Quorum Approval',
//         timestamp: new Date().toISOString(),
//         detail: 'Approver verified SMS OTP toward M-of-N threshold',
//         device_hint: deviceHint,
//       }),
//     }).catch(() => {});
//   }

//   async markOpened(
//     capsuleId: string,
//     maskedMobile?: string,
//     deviceHint?: string,
//     boundDeviceId?: string
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     const payload: Record<string, any> = {
//       status: 'Opened',
//       delivery_stage: 'opened',
//       open_count: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Opened',
//         timestamp: new Date().toISOString(),
//         detail: maskedMobile ? `Verified via OTP (${maskedMobile})` : 'Verified via OTP',
//         device_hint: deviceHint || '',
//       }),
//     };
//     if (boundDeviceId) {
//       payload['bound_device_id'] = boundDeviceId;
//     }
//     await updateDoc(ref, payload);
//   }

//   async incrementBlocked(capsuleId: string, detail?: string, deviceHint?: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       blocked_attempts: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Blocked Attempt',
//         timestamp: new Date().toISOString(),
//         detail: detail || 'Wrong mobile number, PIN, time window, or invalid OTP',
//         device_hint: deviceHint || '',
//       }),
//     });
//   }

//   async extendExpiry(capsuleId: string, newExpiresAt: string, addedMinutes: number): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       expires_at: newExpiresAt,
//       audit_trail: arrayUnion({
//         event: 'Timer Extended',
//         timestamp: new Date().toISOString(),
//         detail: `Extended auto-destroy timer by +${addedMinutes} min`,
//       }),
//     });
//   }

//   async saveBurnReceipt(
//     capsuleId: string,
//     status: 'Revoked' | 'Expired',
//     receipt: BurnReceipt
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       status,
//       delivery_stage: 'opened',
//       burn_receipt: receipt,
//       audit_trail: arrayUnion({
//         event: status === 'Revoked' ? 'Revoked / Burned' : 'Expired / Burned',
//         timestamp: new Date().toISOString(),
//         detail: receipt.reason || 'Half B wiped from volatile RAM',
//       }),
//     });
//   }
// }




// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   doc,
//   getDoc,
//   getDocs,
//   getFirestore,
//   increment,
//   orderBy,
//   query,
//   setDoc,
//   updateDoc,
//   arrayUnion,
// } from 'firebase/firestore';

// const firebaseConfig = {
//   apiKey: 'AIzaSyABHm2A7wEN5kObRoDqeH6w9lIO4-k86oE',
//   authDomain: 'cipherlock-1d1e6.firebaseapp.com',
//   projectId: 'cipherlock-1d1e6',
//   storageBucket: 'cipherlock-1d1e6.firebasestorage.app',
//   messagingSenderId: '300738173691',
//   appId: '1:300738173691:web:21861b5c83320002c6ae5e',
//   measurementId: 'G-GZGNG9HS3R',
// };

// export interface BurnReceipt {
//   capsule_id: string;
//   destroyed_at: string;
//   reason: string;
//   signature?: string;
// }

// export interface AuditEvent {
//   event: string;
//   timestamp: string;
//   detail?: string;
//   device_hint?: string;
// }

// export interface RecordEntry {
//   capsule_id: string;
//   owner_device_id?: string;
//   doc_name: string;
//   zk_encrypted?: boolean;
//   file_count?: number;
//   sender_name?: string;
//   sender_mobile?: string;
//   team_workspace?: string;
//   recipient_name: string;
//   masked_mobile: string;
//   purpose_note: string;
//   status: 'Active' | 'Opened' | 'Revoked' | 'Expired';
//   delivery_stage?: 'queued' | 'pulled' | 'opened';
//   open_count: number;
//   blocked_attempts: number;
//   one_time_view?: boolean;
//   pin_protected?: boolean;
//   pin_hash?: string;
//   bound_device_id?: string;
//   pq_hybrid_tag?: string;
//   reading_timer_secs?: number;
//   time_window_start?: string;
//   time_window_end?: string;
//   quorum_required?: number;
//   quorum_approvals?: number;
//   expires_at: string;
//   created_at: string;
//   burn_receipt?: BurnReceipt;
//   audit_trail?: AuditEvent[];
// }

// @Injectable({ providedIn: 'root' })
// export class FirestoreLedgerService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);
//   private readonly COL = 'cipherlock_ledger';

//   async saveRecord(entry: RecordEntry): Promise<void> {
//     const ref = doc(this.db, this.COL, entry.capsule_id);
//     const initialTrail: AuditEvent[] = entry.audit_trail || [
//       {
//         event: 'Created',
//         timestamp: entry.created_at,
//         detail: `Locked (${entry.pq_hybrid_tag ? 'ML-KEM-768+X25519' : 'AES-256-GCM'})${entry.pin_protected ? ' • PIN' : ''}${entry.quorum_required && entry.quorum_required > 1 ? ` • ${entry.quorum_required}-party quorum` : ''}`,
//       },
//     ];
//     await setDoc(ref, {
//       ...entry,
//       delivery_stage: entry.delivery_stage || 'queued',
//       audit_trail: initialTrail,
//     });
//   }

//   // Fetches a single capsule's security policy directly (for Receiver-side checks across devices)
//   async getRecordById(capsuleId: string): Promise<RecordEntry | null> {
//     if (!capsuleId) return null;
//     try {
//       const snap = await getDoc(doc(this.db, this.COL, capsuleId));
//       return snap.exists() ? (snap.data() as RecordEntry) : null;
//     } catch {
//       return null;
//     }
//   }

//   // Returns ONLY records belonging to the calling device (no Firestore composite index required)
//   async loadAllRecords(ownerDeviceId?: string): Promise<RecordEntry[]> {
//     const q = query(collection(this.db, this.COL), orderBy('created_at', 'desc'));
//     const snap = await getDocs(q);
//     const all = snap.docs.map((d) => d.data() as RecordEntry);
//     return ownerDeviceId ? all.filter((r) => r.owner_device_id === ownerDeviceId) : all;
//   }

//   async appendAuditEvent(
//     capsuleId: string,
//     event: string,
//     detail?: string,
//     deviceHint?: string
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       audit_trail: arrayUnion({
//         event,
//         timestamp: new Date().toISOString(),
//         detail: detail || '',
//         device_hint: deviceHint || '',
//       }),
//     }).catch(() => {});
//   }

//   async markPulledIntoRam(capsuleId: string, deviceHint: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       delivery_stage: 'pulled',
//       audit_trail: arrayUnion({
//         event: 'Pulled into Receiver RAM',
//         timestamp: new Date().toISOString(),
//         detail: 'Encrypted chunks fetched into volatile browser memory',
//         device_hint: deviceHint,
//       }),
//     }).catch(() => {});
//   }

//   async addQuorumApproval(capsuleId: string, deviceHint: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       quorum_approvals: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Quorum Approval',
//         timestamp: new Date().toISOString(),
//         detail: 'Approver verified SMS OTP toward M-of-N threshold',
//         device_hint: deviceHint,
//       }),
//     }).catch(() => {});
//   }

//   async markOpened(
//     capsuleId: string,
//     maskedMobile?: string,
//     deviceHint?: string,
//     boundDeviceId?: string
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     const payload: Record<string, any> = {
//       status: 'Opened',
//       delivery_stage: 'opened',
//       open_count: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Opened',
//         timestamp: new Date().toISOString(),
//         detail: maskedMobile ? `Verified via OTP (${maskedMobile})` : 'Verified via OTP',
//         device_hint: deviceHint || '',
//       }),
//     };
//     if (boundDeviceId) {
//       payload['bound_device_id'] = boundDeviceId;
//     }
//     await updateDoc(ref, payload);
//   }

//   async incrementBlocked(capsuleId: string, detail?: string, deviceHint?: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       blocked_attempts: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Blocked Attempt',
//         timestamp: new Date().toISOString(),
//         detail: detail || 'Wrong mobile number, PIN, time window, or invalid OTP',
//         device_hint: deviceHint || '',
//       }),
//     });
//   }

//   async extendExpiry(capsuleId: string, newExpiresAt: string, addedMinutes: number): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       expires_at: newExpiresAt,
//       audit_trail: arrayUnion({
//         event: 'Timer Extended',
//         timestamp: new Date().toISOString(),
//         detail: `Extended auto-destroy timer by +${addedMinutes} min`,
//       }),
//     });
//   }

//   async saveBurnReceipt(
//     capsuleId: string,
//     status: 'Revoked' | 'Expired',
//     receipt: BurnReceipt
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       status,
//       delivery_stage: 'opened',
//       burn_receipt: receipt,
//       audit_trail: arrayUnion({
//         event: status === 'Revoked' ? 'Revoked / Burned' : 'Expired / Burned',
//         timestamp: new Date().toISOString(),
//         detail: receipt.reason || 'Half B wiped from volatile RAM',
//       }),
//     });
//   }
// }




// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   deleteField,
//   doc,
//   getDoc,
//   getDocs,
//   getFirestore,
//   increment,
//   orderBy,
//   query,
//   setDoc,
//   updateDoc,
//   arrayUnion,
// } from 'firebase/firestore';

// const firebaseConfig = {
//   apiKey: 'AIzaSyABHm2A7wEN5kObRoDqeH6w9lIO4-k86oE',
//   authDomain: 'cipherlock-1d1e6.firebaseapp.com',
//   projectId: 'cipherlock-1d1e6',
//   storageBucket: 'cipherlock-1d1e6.firebasestorage.app',
//   messagingSenderId: '300738173691',
//   appId: '1:300738173691:web:21861b5c83320002c6ae5e',
//   measurementId: 'G-GZGNG9HS3R',
// };

// export interface BurnReceipt {
//   capsule_id: string;
//   destroyed_at: string;
//   reason: string;
//   signature?: string;
// }

// export interface AuditEvent {
//   event: string;
//   timestamp: string;
//   detail?: string;
//   device_hint?: string;
// }

// export interface RecordEntry {
//   capsule_id: string;
//   owner_device_id?: string;
//   doc_name: string;
//   zk_encrypted?: boolean;
//   file_count?: number;
//   sender_name?: string;
//   sender_mobile?: string;
//   team_workspace?: string;
//   recipient_name: string;
//   masked_mobile: string;
//   purpose_note: string;
//   status: 'Active' | 'Opened' | 'Revoked' | 'Expired';
//   delivery_stage?: 'queued' | 'pulled' | 'opened';
//   open_count: number;
//   blocked_attempts: number;
//   one_time_view?: boolean;
//   pin_protected?: boolean;
//   pin_hash?: string;
//   bound_device_id?: string;
//   pq_hybrid_tag?: string;
//   half_b_backup?: string; // Automatically purged on revoke/expire
//   reading_timer_secs?: number;
//   time_window_start?: string;
//   time_window_end?: string;
//   quorum_required?: number;
//   quorum_approvals?: number;
//   expires_at: string;
//   created_at: string;
//   burn_receipt?: BurnReceipt;
//   audit_trail?: AuditEvent[];
// }

// @Injectable({ providedIn: 'root' })
// export class FirestoreLedgerService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);
//   private readonly COL = 'cipherlock_ledger';

//   async saveRecord(entry: RecordEntry): Promise<void> {
//     const ref = doc(this.db, this.COL, entry.capsule_id);
//     const initialTrail: AuditEvent[] = entry.audit_trail || [
//       {
//         event: 'Created',
//         timestamp: entry.created_at,
//         detail: `Locked (${entry.pq_hybrid_tag ? 'ML-KEM-768+X25519' : 'AES-256-GCM'})${entry.pin_protected ? ' • PIN' : ''}${entry.quorum_required && entry.quorum_required > 1 ? ` • ${entry.quorum_required}-party quorum` : ''}`,
//       },
//     ];
//     await setDoc(ref, {
//       ...entry,
//       delivery_stage: entry.delivery_stage || 'queued',
//       audit_trail: initialTrail,
//     });
//   }

//   async getRecordById(capsuleId: string): Promise<RecordEntry | null> {
//     if (!capsuleId) return null;
//     try {
//       const snap = await getDoc(doc(this.db, this.COL, capsuleId));
//       return snap.exists() ? (snap.data() as RecordEntry) : null;
//     } catch {
//       return null;
//     }
//   }

//   async loadAllRecords(ownerDeviceId?: string): Promise<RecordEntry[]> {
//     const q = query(collection(this.db, this.COL), orderBy('created_at', 'desc'));
//     const snap = await getDocs(q);
//     const all = snap.docs.map((d) => d.data() as RecordEntry);
//     return ownerDeviceId ? all.filter((r) => r.owner_device_id === ownerDeviceId) : all;
//   }

//   async appendAuditEvent(
//     capsuleId: string,
//     event: string,
//     detail?: string,
//     deviceHint?: string
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       audit_trail: arrayUnion({
//         event,
//         timestamp: new Date().toISOString(),
//         detail: detail || '',
//         device_hint: deviceHint || '',
//       }),
//     }).catch(() => {});
//   }

//   async markPulledIntoRam(capsuleId: string, deviceHint: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       delivery_stage: 'pulled',
//       audit_trail: arrayUnion({
//         event: 'Pulled into Receiver RAM',
//         timestamp: new Date().toISOString(),
//         detail: 'Encrypted chunks fetched into volatile browser memory',
//         device_hint: deviceHint,
//       }),
//     }).catch(() => {});
//   }

//   async addQuorumApproval(capsuleId: string, deviceHint: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       quorum_approvals: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Quorum Approval',
//         timestamp: new Date().toISOString(),
//         detail: 'Approver verified SMS OTP toward M-of-N threshold',
//         device_hint: deviceHint,
//       }),
//     }).catch(() => {});
//   }

//   async markOpened(
//     capsuleId: string,
//     maskedMobile?: string,
//     deviceHint?: string,
//     boundDeviceId?: string
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     const payload: Record<string, any> = {
//       status: 'Opened',
//       delivery_stage: 'opened',
//       open_count: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Opened',
//         timestamp: new Date().toISOString(),
//         detail: maskedMobile ? `Verified via OTP (${maskedMobile})` : 'Verified via OTP',
//         device_hint: deviceHint || '',
//       }),
//     };
//     if (boundDeviceId) {
//       payload['bound_device_id'] = boundDeviceId;
//     }
//     await updateDoc(ref, payload);
//   }

//   async incrementBlocked(capsuleId: string, detail?: string, deviceHint?: string): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       blocked_attempts: increment(1),
//       audit_trail: arrayUnion({
//         event: 'Blocked Attempt',
//         timestamp: new Date().toISOString(),
//         detail: detail || 'Wrong mobile number, PIN, time window, or invalid OTP',
//         device_hint: deviceHint || '',
//       }),
//     });
//   }

//   async extendExpiry(capsuleId: string, newExpiresAt: string, addedMinutes: number): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       expires_at: newExpiresAt,
//       audit_trail: arrayUnion({
//         event: 'Timer Extended',
//         timestamp: new Date().toISOString(),
//         detail: `Extended auto-destroy timer by +${addedMinutes} min`,
//       }),
//     });
//   }

//   async saveBurnReceipt(
//     capsuleId: string,
//     status: 'Revoked' | 'Expired',
//     receipt: BurnReceipt
//   ): Promise<void> {
//     const ref = doc(this.db, this.COL, capsuleId);
//     await updateDoc(ref, {
//       status,
//       delivery_stage: 'opened',
//       half_b_backup: deleteField(), // Wipe encrypted Half B backup permanently
//       burn_receipt: receipt,
//       audit_trail: arrayUnion({
//         event: status === 'Revoked' ? 'Revoked / Burned' : 'Expired / Burned',
//         timestamp: new Date().toISOString(),
//         detail: receipt.reason || 'Half B wiped from RAM & backup purged',
//       }),
//     });
//   }
// }




import { Injectable } from '@angular/core';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  query,
  setDoc,
  updateDoc,
  where,
  arrayUnion,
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
  signature?: string;
}

export interface AuditEvent {
  event: string;
  timestamp: string;
  detail?: string;
  device_hint?: string;
}

export interface RecordEntry {
  capsule_id: string;
  owner_device_id?: string;
  doc_name: string;
  zk_encrypted?: boolean;
  file_count?: number;
  sender_name?: string;
  sender_mobile?: string;
  team_workspace?: string;
  recipient_name: string;
  masked_mobile: string;
  purpose_note: string;
  status: 'Active' | 'Opened' | 'Revoked' | 'Expired';
  delivery_stage?: 'queued' | 'pulled' | 'opened';
  open_count: number;
  blocked_attempts: number;
  one_time_view?: boolean;
  pin_protected?: boolean;
  pin_hash?: string;
  bound_device_id?: string;
  pq_hybrid_tag?: string;
  half_b_backup?: string;
  reading_timer_secs?: number;
  time_window_start?: string;
  time_window_end?: string;
  quorum_required?: number;
  quorum_approvals?: number;
  expires_at: string;
  created_at: string;
  burn_receipt?: BurnReceipt;
  audit_trail?: AuditEvent[];
}

@Injectable({ providedIn: 'root' })
export class FirestoreLedgerService {
  private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  private db = getFirestore(this.app);
  private readonly COL = 'cipherlock_ledger';

  async saveRecord(entry: RecordEntry): Promise<void> {
    const ref = doc(this.db, this.COL, entry.capsule_id);
    const initialTrail: AuditEvent[] = entry.audit_trail || [
      {
        event: 'Created',
        timestamp: entry.created_at,
        detail: `Locked (AES-256-GCM${entry.pin_protected ? ' • PIN' : ''}${entry.quorum_required && entry.quorum_required > 1 ? ` • ${entry.quorum_required}-party quorum` : ''})`,
      },
    ];
    await setDoc(ref, {
      ...entry,
      delivery_stage: entry.delivery_stage || 'queued',
      audit_trail: initialTrail,
    });
  }

  async getRecordById(capsuleId: string): Promise<RecordEntry | null> {
    if (!capsuleId) return null;
    try {
      const snap = await getDoc(doc(this.db, this.COL, capsuleId));
      return snap.exists() ? (snap.data() as RecordEntry) : null;
    } catch {
      return null;
    }
  }

  // Server-side filtered query (no composite index required because we sort client-side)
  async loadAllRecords(ownerDeviceId?: string): Promise<RecordEntry[]> {
    if (!ownerDeviceId) return [];
    const q = query(
      collection(this.db, this.COL),
      where('owner_device_id', '==', ownerDeviceId)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as RecordEntry)
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  }

  async appendAuditEvent(
    capsuleId: string,
    event: string,
    detail?: string,
    deviceHint?: string
  ): Promise<void> {
    const ref = doc(this.db, this.COL, capsuleId);
    await updateDoc(ref, {
      audit_trail: arrayUnion({
        event,
        timestamp: new Date().toISOString(),
        detail: detail || '',
        device_hint: deviceHint || '',
      }),
    }).catch(() => {});
  }

  async markPulledIntoRam(capsuleId: string, deviceHint: string): Promise<void> {
    const ref = doc(this.db, this.COL, capsuleId);
    await updateDoc(ref, {
      delivery_stage: 'pulled',
      audit_trail: arrayUnion({
        event: 'Pulled into Receiver RAM',
        timestamp: new Date().toISOString(),
        detail: 'Encrypted chunks fetched into volatile browser memory',
        device_hint: deviceHint,
      }),
    }).catch(() => {});
  }

  async addQuorumApproval(capsuleId: string, deviceHint: string): Promise<void> {
    const ref = doc(this.db, this.COL, capsuleId);
    await updateDoc(ref, {
      quorum_approvals: increment(1),
      audit_trail: arrayUnion({
        event: 'Quorum Approval',
        timestamp: new Date().toISOString(),
        detail: 'Approver verified SMS OTP toward M-of-N threshold',
        device_hint: deviceHint,
      }),
    }).catch(() => {});
  }

  async markOpened(
    capsuleId: string,
    maskedMobile?: string,
    deviceHint?: string,
    boundDeviceId?: string
  ): Promise<void> {
    const ref = doc(this.db, this.COL, capsuleId);
    const payload: Record<string, any> = {
      status: 'Opened',
      delivery_stage: 'opened',
      open_count: increment(1),
      audit_trail: arrayUnion({
        event: 'Opened',
        timestamp: new Date().toISOString(),
        detail: maskedMobile ? `Verified via OTP (${maskedMobile})` : 'Verified via OTP',
        device_hint: deviceHint || '',
      }),
    };
    if (boundDeviceId) {
      payload['bound_device_id'] = boundDeviceId;
    }
    await updateDoc(ref, payload);
  }

  async incrementBlocked(capsuleId: string, detail?: string, deviceHint?: string): Promise<void> {
    const ref = doc(this.db, this.COL, capsuleId);
    await updateDoc(ref, {
      blocked_attempts: increment(1),
      audit_trail: arrayUnion({
        event: 'Blocked Attempt',
        timestamp: new Date().toISOString(),
        detail: detail || 'Wrong mobile number, PIN, time window, or invalid OTP',
        device_hint: deviceHint || '',
      }),
    });
  }

  async extendExpiry(capsuleId: string, newExpiresAt: string, addedMinutes: number): Promise<void> {
    const ref = doc(this.db, this.COL, capsuleId);
    await updateDoc(ref, {
      expires_at: newExpiresAt,
      audit_trail: arrayUnion({
        event: 'Timer Extended',
        timestamp: new Date().toISOString(),
        detail: `Extended auto-destroy timer by +${addedMinutes} min`,
      }),
    });
  }

  async saveBurnReceipt(
    capsuleId: string,
    status: 'Revoked' | 'Expired',
    receipt: BurnReceipt
  ): Promise<void> {
    const ref = doc(this.db, this.COL, capsuleId);
    await updateDoc(ref, {
      status,
      delivery_stage: 'opened',
      half_b_backup: deleteField(),
      burn_receipt: receipt,
      audit_trail: arrayUnion({
        event: status === 'Revoked' ? 'Revoked / Burned' : 'Expired / Burned',
        timestamp: new Date().toISOString(),
        detail: receipt.reason || 'Half B wiped from RAM & backup purged',
      }),
    });
  }
}