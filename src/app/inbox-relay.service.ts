// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   deleteDoc,
//   doc,
//   getDocs,
//   getFirestore,
//   orderBy,
//   query,
//   setDoc,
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

// export interface InboxItem {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   recipient_mobile_hash: string;
//   purpose_note: string;
//   total_chunks: number;
//   created_at: string;
//   expires_at: string;
// }

// @Injectable({ providedIn: 'root' })
// export class InboxRelayService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);

//   private readonly INBOX_COL = 'cipherlock_inbox';
//   private readonly CHUNKS_COL = 'cipherlock_inbox_chunks';
//   private readonly CHUNK_SIZE = 700_000; // ~700 KB per chunk (safely under Firestore's 1 MB doc limit)

//   // Sender pushes encrypted .cplock (Half A + ciphertext only) to recipient's mobile-hash inbox
//   async sendToInbox(
//     item: Omit<InboxItem, 'total_chunks' | 'created_at'>,
//     envelopeJson: string
//   ): Promise<void> {
//     const totalChunks = Math.ceil(envelopeJson.length / this.CHUNK_SIZE);

//     for (let i = 0; i < totalChunks; i++) {
//       const slice = envelopeJson.slice(i * this.CHUNK_SIZE, (i + 1) * this.CHUNK_SIZE);
//       const chunkRef = doc(this.db, this.CHUNKS_COL, `${item.capsule_id}_${i}`);
//       await setDoc(chunkRef, {
//         capsule_id: item.capsule_id,
//         index: i,
//         data: slice,
//       });
//     }

//     const metaRef = doc(this.db, this.INBOX_COL, item.capsule_id);
//     await setDoc(metaRef, {
//       ...item,
//       total_chunks: totalChunks,
//       created_at: new Date().toISOString(),
//     });
//   }

//   // Receiver lists all locked capsules addressed to their mobile hash
//   async getInboxForMobileHash(mobileHash: string): Promise<InboxItem[]> {
//     const q = query(
//       collection(this.db, this.INBOX_COL),
//       where('recipient_mobile_hash', '==', mobileHash),
//       orderBy('created_at', 'desc')
//     );
//     const snap = await getDocs(q);
//     return snap.docs.map((d) => d.data() as InboxItem);
//   }

//   // Reassemble encrypted .cplock blob in browser RAM
//   async fetchEnvelopeFromInbox(capsuleId: string, totalChunks: number): Promise<string> {
//     const parts: string[] = [];
//     for (let i = 0; i < totalChunks; i++) {
//       const q = query(
//         collection(this.db, this.CHUNKS_COL),
//         where('capsule_id', '==', capsuleId),
//         where('index', '==', i)
//       );
//       const snap = await getDocs(q);
//       if (snap.empty) {
//         throw new Error(`Missing encrypted chunk ${i + 1}/${totalChunks}.`);
//       }
//       parts.push(snap.docs[0].data()['data'] as string);
//     }
//     return parts.join('');
//   }

//   // Wipe inbox item & chunks on Revoke / Panic Revoke
//   async deleteFromInbox(capsuleId: string): Promise<void> {
//     const chunksQ = query(
//       collection(this.db, this.CHUNKS_COL),
//       where('capsule_id', '==', capsuleId)
//     );
//     const chunkSnap = await getDocs(chunksQ);
//     for (const d of chunkSnap.docs) {
//       await deleteDoc(d.ref).catch(() => {});
//     }
//     await deleteDoc(doc(this.db, this.INBOX_COL, capsuleId)).catch(() => {});
//   }
// }



// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   deleteDoc,
//   doc,
//   getDocs,
//   getFirestore,
//   query,
//   setDoc,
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

// export interface InboxItem {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   recipient_mobile_hash: string;
//   purpose_note: string;
//   total_chunks: number;
//   created_at: string;
//   expires_at: string;
// }

// @Injectable({ providedIn: 'root' })
// export class InboxRelayService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);

//   private readonly INBOX_COL = 'cipherlock_inbox';
//   private readonly CHUNKS_COL = 'cipherlock_inbox_chunks';
//   private readonly CHUNK_SIZE = 700_000; // ~700 KB per chunk

//   async sendToInbox(
//     item: Omit<InboxItem, 'total_chunks' | 'created_at'>,
//     envelopeJson: string
//   ): Promise<void> {
//     const totalChunks = Math.ceil(envelopeJson.length / this.CHUNK_SIZE);

//     for (let i = 0; i < totalChunks; i++) {
//       const slice = envelopeJson.slice(i * this.CHUNK_SIZE, (i + 1) * this.CHUNK_SIZE);
//       const chunkRef = doc(this.db, this.CHUNKS_COL, `${item.capsule_id}_${i}`);
//       await setDoc(chunkRef, {
//         capsule_id: item.capsule_id,
//         index: i,
//         data: slice,
//       });
//     }

//     const metaRef = doc(this.db, this.INBOX_COL, item.capsule_id);
//     await setDoc(metaRef, {
//       ...item,
//       total_chunks: totalChunks,
//       created_at: new Date().toISOString(),
//     });
//   }

//   // Client-side sorting avoids requiring a Firestore composite index
//   async getInboxForMobileHash(mobileHash: string): Promise<InboxItem[]> {
//     const q = query(
//       collection(this.db, this.INBOX_COL),
//       where('recipient_mobile_hash', '==', mobileHash)
//     );
//     const snap = await getDocs(q);
//     return snap.docs
//       .map((d) => d.data() as InboxItem)
//       .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
//   }

//   // Reassemble encrypted .cplock blob in browser RAM with live progress callback
//   async fetchEnvelopeFromInbox(
//     capsuleId: string,
//     totalChunks: number,
//     onProgress?: (loaded: number, total: number) => void
//   ): Promise<string> {
//     const parts: string[] = [];
//     for (let i = 0; i < totalChunks; i++) {
//       onProgress?.(i + 1, totalChunks);
//       const q = query(
//         collection(this.db, this.CHUNKS_COL),
//         where('capsule_id', '==', capsuleId),
//         where('index', '==', i)
//       );
//       const snap = await getDocs(q);
//       if (snap.empty) {
//         throw new Error(`Missing encrypted chunk ${i + 1}/${totalChunks}.`);
//       }
//       parts.push(snap.docs[0].data()['data'] as string);
//     }
//     return parts.join('');
//   }

//   // Wipe inbox item & chunks on Revoke / Panic Revoke
//   async deleteFromInbox(capsuleId: string): Promise<void> {
//     const chunksQ = query(
//       collection(this.db, this.CHUNKS_COL),
//       where('capsule_id', '==', capsuleId)
//     );
//     const chunkSnap = await getDocs(chunksQ);
//     for (const d of chunkSnap.docs) {
//       await deleteDoc(d.ref).catch(() => {});
//     }
//     await deleteDoc(doc(this.db, this.INBOX_COL, capsuleId)).catch(() => {});
//   }

//   // Auto-expiry cleanup sweep to keep free 1 GiB Firestore quota clean
//   async cleanupExpiredInbox(): Promise<number> {
//     let cleaned = 0;
//     const now = Date.now();
//     const snap = await getDocs(collection(this.db, this.INBOX_COL));
//     for (const d of snap.docs) {
//       const item = d.data() as InboxItem;
//       if (item.expires_at && new Date(item.expires_at).getTime() <= now) {
//         await this.deleteFromInbox(item.capsule_id);
//         cleaned++;
//       }
//     }
//     return cleaned;
//   }
// }


// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   deleteDoc,
//   doc,
//   getDocs,
//   getFirestore,
//   query,
//   setDoc,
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

// export interface InboxItem {
//   capsule_id: string;
//   doc_name: string;
//   file_count?: number;
//   sender_name?: string;
//   recipient_name: string;
//   masked_mobile: string;
//   recipient_mobile_hash: string;
//   purpose_note: string;
//   pin_protected?: boolean;
//   total_chunks: number;
//   created_at: string;
//   expires_at: string;
// }

// @Injectable({ providedIn: 'root' })
// export class InboxRelayService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);

//   private readonly INBOX_COL = 'cipherlock_inbox';
//   private readonly CHUNKS_COL = 'cipherlock_inbox_chunks';
//   private readonly CHUNK_SIZE = 700_000;

//   async sendToInbox(
//     item: Omit<InboxItem, 'total_chunks' | 'created_at'>,
//     envelopeJson: string
//   ): Promise<void> {
//     const totalChunks = Math.ceil(envelopeJson.length / this.CHUNK_SIZE);

//     for (let i = 0; i < totalChunks; i++) {
//       const slice = envelopeJson.slice(i * this.CHUNK_SIZE, (i + 1) * this.CHUNK_SIZE);
//       const chunkRef = doc(this.db, this.CHUNKS_COL, `${item.capsule_id}_${i}`);
//       await setDoc(chunkRef, {
//         capsule_id: item.capsule_id,
//         index: i,
//         data: slice,
//       });
//     }

//     const metaRef = doc(this.db, this.INBOX_COL, item.capsule_id);
//     await setDoc(metaRef, {
//       ...item,
//       total_chunks: totalChunks,
//       created_at: new Date().toISOString(),
//     });
//   }

//   async getInboxForMobileHash(mobileHash: string): Promise<InboxItem[]> {
//     const q = query(
//       collection(this.db, this.INBOX_COL),
//       where('recipient_mobile_hash', '==', mobileHash)
//     );
//     const snap = await getDocs(q);
//     return snap.docs
//       .map((d) => d.data() as InboxItem)
//       .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
//   }

//   async fetchEnvelopeFromInbox(
//     capsuleId: string,
//     totalChunks: number,
//     onProgress?: (loaded: number, total: number) => void
//   ): Promise<string> {
//     const parts: string[] = [];
//     for (let i = 0; i < totalChunks; i++) {
//       onProgress?.(i + 1, totalChunks);
//       const q = query(
//         collection(this.db, this.CHUNKS_COL),
//         where('capsule_id', '==', capsuleId),
//         where('index', '==', i)
//       );
//       const snap = await getDocs(q);
//       if (snap.empty) {
//         throw new Error(`Missing encrypted chunk ${i + 1}/${totalChunks}.`);
//       }
//       parts.push(snap.docs[0].data()['data'] as string);
//     }
//     return parts.join('');
//   }

//   async deleteFromInbox(capsuleId: string): Promise<void> {
//     const chunksQ = query(
//       collection(this.db, this.CHUNKS_COL),
//       where('capsule_id', '==', capsuleId)
//     );
//     const chunkSnap = await getDocs(chunksQ);
//     for (const d of chunkSnap.docs) {
//       await deleteDoc(d.ref).catch(() => {});
//     }
//     await deleteDoc(doc(this.db, this.INBOX_COL, capsuleId)).catch(() => {});
//   }

//   async cleanupExpiredInbox(): Promise<number> {
//     let cleaned = 0;
//     const now = Date.now();
//     const snap = await getDocs(collection(this.db, this.INBOX_COL));
//     for (const d of snap.docs) {
//       const item = d.data() as InboxItem;
//       if (item.expires_at && new Date(item.expires_at).getTime() <= now) {
//         await this.deleteFromInbox(item.capsule_id);
//         cleaned++;
//       }
//     }
//     return cleaned;
//   }
// }




// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   deleteDoc,
//   doc,
//   getDocs,
//   getFirestore,
//   query,
//   setDoc,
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

// export interface InboxItem {
//   capsule_id: string;
//   doc_name: string;
//   file_count?: number;
//   sender_name?: string;
//   recipient_name: string;
//   masked_mobile: string;
//   recipient_mobile_hash: string;
//   purpose_note: string;
//   pin_protected?: boolean;
//   zk_inbox?: boolean;
//   total_chunks: number;
//   created_at: string;
//   expires_at: string;
// }

// @Injectable({ providedIn: 'root' })
// export class InboxRelayService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);

//   private readonly INBOX_COL = 'cipherlock_inbox';
//   private readonly CHUNKS_COL = 'cipherlock_inbox_chunks';
//   private readonly CHUNK_SIZE = 700_000;
//   private readonly encoder = new TextEncoder();
//   private readonly decoder = new TextDecoder();

//   // Derive a 256-bit AES-GCM key from the recipient's mobile hash (so only the recipient can read inbox labels)
//   private async deriveInboxKey(mobileHash: string): Promise<CryptoKey> {
//     const raw = this.encoder.encode(mobileHash);
//     const digest = await crypto.subtle.digest('SHA-256', raw);
//     return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
//   }

//   private async encryptField(text: string, key: CryptoKey): Promise<string> {
//     if (!text) return text;
//     const iv = crypto.getRandomValues(new Uint8Array(12));
//     const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, this.encoder.encode(text));
//     return `zk:${this.toB64(iv)}:${this.toB64(new Uint8Array(ct))}`;
//   }

//   private async decryptField(value: string, key: CryptoKey): Promise<string> {
//     if (!value || !value.startsWith('zk:')) return value;
//     try {
//       const [, ivB64, ctB64] = value.split(':');
//       const pt = await crypto.subtle.decrypt(
//         { name: 'AES-GCM', iv: this.fromB64(ivB64) },
//         key,
//         this.fromB64(ctB64)
//       );
//       return this.decoder.decode(pt);
//     } catch {
//       return '[Encrypted Capsule]';
//     }
//   }

//   private toB64(bytes: Uint8Array): string {
//     let bin = '';
//     for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
//     return btoa(bin);
//   }

//   private fromB64(b64: string): Uint8Array<ArrayBuffer> {
//     const bin = atob(b64);
//     const buf = new ArrayBuffer(bin.length);
//     const out = new Uint8Array(buf);
//     for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
//     return out;
//   }

//   async sendToInbox(
//     item: Omit<InboxItem, 'total_chunks' | 'created_at' | 'zk_inbox'>,
//     envelopeJson: string
//   ): Promise<void> {
//     const totalChunks = Math.ceil(envelopeJson.length / this.CHUNK_SIZE);

//     for (let i = 0; i < totalChunks; i++) {
//       const slice = envelopeJson.slice(i * this.CHUNK_SIZE, (i + 1) * this.CHUNK_SIZE);
//       const chunkRef = doc(this.db, this.CHUNKS_COL, `${item.capsule_id}_${i}`);
//       await setDoc(chunkRef, {
//         capsule_id: item.capsule_id,
//         index: i,
//         data: slice,
//       });
//     }

//     // Encrypt inbox metadata so Firestore never stores plaintext filenames or names
//     const key = await this.deriveInboxKey(item.recipient_mobile_hash);
//     const encDocName = await this.encryptField(item.doc_name, key);
//     const encSender = await this.encryptField(item.sender_name || 'Verified Sender', key);
//     const encRecipient = await this.encryptField(item.recipient_name, key);
//     const encPurpose = await this.encryptField(item.purpose_note, key);

//     const metaRef = doc(this.db, this.INBOX_COL, item.capsule_id);
//     await setDoc(metaRef, {
//       ...item,
//       doc_name: encDocName,
//       sender_name: encSender,
//       recipient_name: encRecipient,
//       purpose_note: encPurpose,
//       zk_inbox: true,
//       total_chunks: totalChunks,
//       created_at: new Date().toISOString(),
//     });
//   }

//   async getInboxForMobileHash(mobileHash: string): Promise<InboxItem[]> {
//     const q = query(
//       collection(this.db, this.INBOX_COL),
//       where('recipient_mobile_hash', '==', mobileHash)
//     );
//     const snap = await getDocs(q);
//     const key = await this.deriveInboxKey(mobileHash);

//     const results: InboxItem[] = [];
//     for (const d of snap.docs) {
//       const raw = d.data() as InboxItem;
//       results.push({
//         ...raw,
//         doc_name: await this.decryptField(raw.doc_name, key),
//         sender_name: await this.decryptField(raw.sender_name || '', key),
//         recipient_name: await this.decryptField(raw.recipient_name, key),
//         purpose_note: await this.decryptField(raw.purpose_note, key),
//       });
//     }

//     return results.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
//   }

//   async fetchEnvelopeFromInbox(
//     capsuleId: string,
//     totalChunks: number,
//     onProgress?: (loaded: number, total: number) => void
//   ): Promise<string> {
//     const parts: string[] = [];
//     for (let i = 0; i < totalChunks; i++) {
//       onProgress?.(i + 1, totalChunks);
//       const q = query(
//         collection(this.db, this.CHUNKS_COL),
//         where('capsule_id', '==', capsuleId),
//         where('index', '==', i)
//       );
//       const snap = await getDocs(q);
//       if (snap.empty) {
//         throw new Error(`Missing encrypted chunk ${i + 1}/${totalChunks}.`);
//       }
//       parts.push(snap.docs[0].data()['data'] as string);
//     }
//     return parts.join('');
//   }

//   async deleteFromInbox(capsuleId: string): Promise<void> {
//     const chunksQ = query(
//       collection(this.db, this.CHUNKS_COL),
//       where('capsule_id', '==', capsuleId)
//     );
//     const chunkSnap = await getDocs(chunksQ);
//     for (const d of chunkSnap.docs) {
//       await deleteDoc(d.ref).catch(() => {});
//     }
//     await deleteDoc(doc(this.db, this.INBOX_COL, capsuleId)).catch(() => {});
//   }

//   async cleanupExpiredInbox(): Promise<number> {
//     let cleaned = 0;
//     const now = Date.now();
//     const snap = await getDocs(collection(this.db, this.INBOX_COL));
//     for (const d of snap.docs) {
//       const item = d.data() as InboxItem;
//       if (item.expires_at && new Date(item.expires_at).getTime() <= now) {
//         await this.deleteFromInbox(item.capsule_id);
//         cleaned++;
//       }
//     }
//     return cleaned;
//   }
// }



// import { Injectable } from '@angular/core';
// import { getApp, getApps, initializeApp } from 'firebase/app';
// import {
//   collection,
//   deleteDoc,
//   doc,
//   getDocs,
//   getFirestore,
//   query,
//   setDoc,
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

// export interface InboxItem {
//   capsule_id: string;
//   doc_name: string;
//   file_count?: number;
//   sender_name?: string;
//   recipient_name: string;
//   masked_mobile: string;
//   recipient_mobile_hash: string;
//   purpose_note: string;
//   pin_protected?: boolean;
//   zk_inbox?: boolean;
//   total_chunks: number;
//   created_at: string;
//   expires_at: string;
// }

// @Injectable({ providedIn: 'root' })
// export class InboxRelayService {
//   private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
//   private db = getFirestore(this.app);

//   private readonly INBOX_COL = 'cipherlock_inbox';
//   private readonly CHUNKS_COL = 'cipherlock_inbox_chunks';
//   private readonly CHUNK_SIZE = 700_000;
//   private readonly encoder = new TextEncoder();
//   private readonly decoder = new TextDecoder();

//   // PBKDF2-derived per-capsule key salted with capsule_id (resists offline brute force)
//   private async deriveInboxKey(mobileHash: string, capsuleId: string): Promise<CryptoKey> {
//     const baseKey = await crypto.subtle.importKey(
//       'raw',
//       this.encoder.encode(mobileHash),
//       'PBKDF2',
//       false,
//       ['deriveKey']
//     );
//     return crypto.subtle.deriveKey(
//       {
//         name: 'PBKDF2',
//         salt: this.encoder.encode(`CipherLock-Inbox-v2|${capsuleId}`),
//         iterations: 100_000,
//         hash: 'SHA-256',
//       },
//       baseKey,
//       { name: 'AES-GCM', length: 256 },
//       false,
//       ['encrypt', 'decrypt']
//     );
//   }

//   private async encryptField(text: string, key: CryptoKey): Promise<string> {
//     if (!text) return text;
//     const iv = crypto.getRandomValues(new Uint8Array(12));
//     const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, this.encoder.encode(text));
//     return `zk:${this.toB64(iv)}:${this.toB64(new Uint8Array(ct))}`;
//   }

//   private async decryptField(value: string, key: CryptoKey): Promise<string> {
//     if (!value || !value.startsWith('zk:')) return value;
//     try {
//       const [, ivB64, ctB64] = value.split(':');
//       const pt = await crypto.subtle.decrypt(
//         { name: 'AES-GCM', iv: this.fromB64(ivB64) },
//         key,
//         this.fromB64(ctB64)
//       );
//       return this.decoder.decode(pt);
//     } catch {
//       return '[Encrypted Capsule]';
//     }
//   }

//   private toB64(bytes: Uint8Array): string {
//     let bin = '';
//     for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
//     return btoa(bin);
//   }

//   private fromB64(b64: string): Uint8Array<ArrayBuffer> {
//     const bin = atob(b64);
//     const buf = new ArrayBuffer(bin.length);
//     const out = new Uint8Array(buf);
//     for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
//     return out;
//   }

//   async sendToInbox(
//     item: Omit<InboxItem, 'total_chunks' | 'created_at' | 'zk_inbox'>,
//     envelopeJson: string
//   ): Promise<void> {
//     const totalChunks = Math.ceil(envelopeJson.length / this.CHUNK_SIZE);

//     for (let i = 0; i < totalChunks; i++) {
//       const slice = envelopeJson.slice(i * this.CHUNK_SIZE, (i + 1) * this.CHUNK_SIZE);
//       const chunkRef = doc(this.db, this.CHUNKS_COL, `${item.capsule_id}_${i}`);
//       await setDoc(chunkRef, {
//         capsule_id: item.capsule_id,
//         index: i,
//         data: slice,
//       });
//     }

//     const key = await this.deriveInboxKey(item.recipient_mobile_hash, item.capsule_id);
//     const metaRef = doc(this.db, this.INBOX_COL, item.capsule_id);
//     await setDoc(metaRef, {
//       ...item,
//       doc_name: await this.encryptField(item.doc_name, key),
//       sender_name: await this.encryptField(item.sender_name || 'Verified Sender', key),
//       recipient_name: await this.encryptField(item.recipient_name, key),
//       purpose_note: await this.encryptField(item.purpose_note, key),
//       zk_inbox: true,
//       total_chunks: totalChunks,
//       created_at: new Date().toISOString(),
//     });
//   }

//   async getInboxForMobileHash(mobileHash: string): Promise<InboxItem[]> {
//     const q = query(
//       collection(this.db, this.INBOX_COL),
//       where('recipient_mobile_hash', '==', mobileHash)
//     );
//     const snap = await getDocs(q);

//     const results: InboxItem[] = [];
//     for (const d of snap.docs) {
//       const raw = d.data() as InboxItem;
//       const key = await this.deriveInboxKey(mobileHash, raw.capsule_id);
//       results.push({
//         ...raw,
//         doc_name: await this.decryptField(raw.doc_name, key),
//         sender_name: await this.decryptField(raw.sender_name || '', key),
//         recipient_name: await this.decryptField(raw.recipient_name, key),
//         purpose_note: await this.decryptField(raw.purpose_note, key),
//       });
//     }

//     return results.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
//   }

//   async fetchEnvelopeFromInbox(
//     capsuleId: string,
//     totalChunks: number,
//     onProgress?: (loaded: number, total: number) => void
//   ): Promise<string> {
//     const parts: string[] = [];
//     for (let i = 0; i < totalChunks; i++) {
//       onProgress?.(i + 1, totalChunks);
//       const q = query(
//         collection(this.db, this.CHUNKS_COL),
//         where('capsule_id', '==', capsuleId),
//         where('index', '==', i)
//       );
//       const snap = await getDocs(q);
//       if (snap.empty) {
//         throw new Error(`Missing encrypted chunk ${i + 1}/${totalChunks}.`);
//       }
//       parts.push(snap.docs[0].data()['data'] as string);
//     }
//     return parts.join('');
//   }

//   async deleteFromInbox(capsuleId: string): Promise<void> {
//     const chunksQ = query(
//       collection(this.db, this.CHUNKS_COL),
//       where('capsule_id', '==', capsuleId)
//     );
//     const chunkSnap = await getDocs(chunksQ);
//     for (const d of chunkSnap.docs) {
//       await deleteDoc(d.ref).catch(() => {});
//     }
//     await deleteDoc(doc(this.db, this.INBOX_COL, capsuleId)).catch(() => {});
//   }

//   async cleanupExpiredInbox(): Promise<number> {
//     let cleaned = 0;
//     const now = Date.now();
//     const snap = await getDocs(collection(this.db, this.INBOX_COL));
//     for (const d of snap.docs) {
//       const item = d.data() as InboxItem;
//       if (item.expires_at && new Date(item.expires_at).getTime() <= now) {
//         await this.deleteFromInbox(item.capsule_id);
//         cleaned++;
//       }
//     }
//     return cleaned;
//   }
// }




import { Injectable } from '@angular/core';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  where,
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

export interface InboxItem {
  capsule_id: string;
  doc_name: string;
  file_count?: number;
  sender_name?: string;
  recipient_name: string;
  masked_mobile: string;
  recipient_mobile_hash: string;
  purpose_note: string;
  pin_protected?: boolean;
  zk_inbox?: boolean;
  total_chunks: number;
  created_at: string;
  expires_at: string;
}

@Injectable({ providedIn: 'root' })
export class InboxRelayService {
  private app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  private db = getFirestore(this.app);

  private readonly INBOX_COL = 'cipherlock_inbox';
  private readonly CHUNKS_COL = 'cipherlock_inbox_chunks';
  private readonly CHUNK_SIZE = 700_000;
  private readonly encoder = new TextEncoder();
  private readonly decoder = new TextDecoder();

  // PBKDF2-derived per-capsule key salted with capsule_id (resists offline brute force)
  private async deriveInboxKey(mobileHash: string, capsuleId: string): Promise<CryptoKey> {
    const baseKey = await crypto.subtle.importKey(
      'raw',
      this.encoder.encode(mobileHash),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: this.encoder.encode(`CipherLock-Inbox-v2|${capsuleId}`),
        iterations: 100_000,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  private async encryptField(text: string, key: CryptoKey): Promise<string> {
    if (!text) return text;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, this.encoder.encode(text));
    return `zk:${this.toB64(iv)}:${this.toB64(new Uint8Array(ct))}`;
  }

  private async decryptField(value: string, key: CryptoKey): Promise<string> {
    if (!value || !value.startsWith('zk:')) return value;
    try {
      const [, ivB64, ctB64] = value.split(':');
      const pt = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: this.fromB64(ivB64) },
        key,
        this.fromB64(ctB64)
      );
      return this.decoder.decode(pt);
    } catch {
      return '[Encrypted Capsule]';
    }
  }

  private toB64(bytes: Uint8Array): string {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  private fromB64(b64: string): Uint8Array<ArrayBuffer> {
    const bin = atob(b64);
    const buf = new ArrayBuffer(bin.length);
    const out = new Uint8Array(buf);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async sendToInbox(
    item: Omit<InboxItem, 'total_chunks' | 'created_at' | 'zk_inbox'>,
    envelopeJson: string
  ): Promise<void> {
    const totalChunks = Math.ceil(envelopeJson.length / this.CHUNK_SIZE);

    for (let i = 0; i < totalChunks; i++) {
      const slice = envelopeJson.slice(i * this.CHUNK_SIZE, (i + 1) * this.CHUNK_SIZE);
      const chunkRef = doc(this.db, this.CHUNKS_COL, `${item.capsule_id}_${i}`);
      await setDoc(chunkRef, {
        capsule_id: item.capsule_id,
        index: i,
        data: slice,
      });
    }

    const key = await this.deriveInboxKey(item.recipient_mobile_hash, item.capsule_id);
    // Unique inbox doc ID per recipient so 2-of-N Dual OTP never overwrites Approver #1
    const inboxDocId = `${item.capsule_id}_${item.recipient_mobile_hash.slice(0, 10)}`;
    const metaRef = doc(this.db, this.INBOX_COL, inboxDocId);

    await setDoc(metaRef, {
      ...item,
      doc_name: await this.encryptField(item.doc_name, key),
      sender_name: await this.encryptField(item.sender_name || 'Verified Sender', key),
      recipient_name: await this.encryptField(item.recipient_name, key),
      purpose_note: await this.encryptField(item.purpose_note, key),
      zk_inbox: true,
      total_chunks: totalChunks,
      created_at: new Date().toISOString(),
    });
  }

  async getInboxForMobileHash(mobileHash: string): Promise<InboxItem[]> {
    const q = query(
      collection(this.db, this.INBOX_COL),
      where('recipient_mobile_hash', '==', mobileHash)
    );
    const snap = await getDocs(q);

    const results: InboxItem[] = [];
    for (const d of snap.docs) {
      const raw = d.data() as InboxItem;
      const key = await this.deriveInboxKey(mobileHash, raw.capsule_id);
      results.push({
        ...raw,
        doc_name: await this.decryptField(raw.doc_name, key),
        sender_name: await this.decryptField(raw.sender_name || '', key),
        recipient_name: await this.decryptField(raw.recipient_name, key),
        purpose_note: await this.decryptField(raw.purpose_note, key),
      });
    }

    return results.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  }

  async fetchEnvelopeFromInbox(
    capsuleId: string,
    totalChunks: number,
    onProgress?: (loaded: number, total: number) => void
  ): Promise<string> {
    const parts: string[] = [];
    for (let i = 0; i < totalChunks; i++) {
      onProgress?.(i + 1, totalChunks);
      const q = query(
        collection(this.db, this.CHUNKS_COL),
        where('capsule_id', '==', capsuleId),
        where('index', '==', i)
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        throw new Error(`Missing encrypted chunk ${i + 1}/${totalChunks}.`);
      }
      parts.push(snap.docs[0].data()['data'] as string);
    }
    return parts.join('');
  }

  async deleteFromInbox(capsuleId: string): Promise<void> {
    const chunksQ = query(
      collection(this.db, this.CHUNKS_COL),
      where('capsule_id', '==', capsuleId)
    );
    const chunkSnap = await getDocs(chunksQ);
    for (const d of chunkSnap.docs) {
      await deleteDoc(d.ref).catch(() => {});
    }

    // Delete all inbox entries for this capsule (handles both 1-of-1 and 2-of-N approvers)
    const metaQ = query(
      collection(this.db, this.INBOX_COL),
      where('capsule_id', '==', capsuleId)
    );
    const metaSnap = await getDocs(metaQ);
    for (const d of metaSnap.docs) {
      await deleteDoc(d.ref).catch(() => {});
    }
  }

  async cleanupExpiredInbox(): Promise<number> {
    let cleaned = 0;
    const now = Date.now();
    const snap = await getDocs(collection(this.db, this.INBOX_COL));
    for (const d of snap.docs) {
      const item = d.data() as InboxItem;
      if (item.expires_at && new Date(item.expires_at).getTime() <= now) {
        await this.deleteFromInbox(item.capsule_id);
        cleaned++;
      }
    }
    return cleaned;
  }
}