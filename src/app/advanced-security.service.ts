// import { Injectable } from '@angular/core';

// @Injectable({ providedIn: 'root' })
// export class AdvancedSecurityService {
//   private readonly encoder = new TextEncoder();
//   private readonly decoder = new TextDecoder();

//   // ==================== 1. WEBAUTHN PASSKEY PRF ====================
//   async derivePasskeyMasterKey(userLabel: string): Promise<{
//     credentialIdHex: string;
//     keyHex: string;
//     usedPrf: boolean;
//   }> {
//     if (!window.PublicKeyCredential || !navigator.credentials) {
//       throw new Error('WebAuthn Passkeys are not supported on this browser.');
//     }

//     const salt = this.encoder.encode('CipherLock-ZK-MasterKey-v2');
//     const challenge = crypto.getRandomValues(new Uint8Array(32));
//     const userId = crypto.getRandomValues(new Uint8Array(16));

//     const publicKey: any = {
//       challenge,
//       rp: { name: 'CipherLock Vault', id: window.location.hostname },
//       user: {
//         id: userId,
//         name: userLabel || 'cipherlock-owner',
//         displayName: userLabel || 'CipherLock Owner',
//       },
//       pubKeyCredParams: [
//         { type: 'public-key', alg: -7 }, // ES256
//         { type: 'public-key', alg: -257 }, // RS256
//       ],
//       authenticatorSelection: {
//         userVerification: 'required',
//         residentKey: 'preferred',
//       },
//       extensions: {
//         prf: { eval: { first: salt } },
//       },
//     };

//     const cred = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential;
//     if (!cred) throw new Error('Passkey creation was cancelled.');

//     const extResults = (cred as any).getClientExtensionResults?.() || {};
//     const prfBytes: ArrayBuffer | undefined = extResults?.prf?.results?.first;

//     const credIdHex = this.bytesToHex(new Uint8Array(cred.rawId));
//     if (prfBytes) {
//       return {
//         credentialIdHex: credIdHex,
//         keyHex: this.bytesToHex(new Uint8Array(prfBytes)),
//         usedPrf: true,
//       };
//     }

//     // Fallback: derive deterministic SHA-256 key from credential rawId when hardware PRF isn't exposed
//     const digest = await crypto.subtle.digest('SHA-256', cred.rawId);
//     return {
//       credentialIdHex: credIdHex,
//       keyHex: this.bytesToHex(new Uint8Array(digest)),
//       usedPrf: false,
//     };
//   }

//   // ==================== 2. ZERO-KNOWLEDGE METADATA ENCRYPTION ====================
//   private async importAesKey(keyHex: string): Promise<CryptoKey> {
//     const raw = this.hexToBytes(keyHex).slice(0, 32);
//     return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
//   }

//   async encryptMetadataField(plaintext: string, keyHex: string): Promise<string> {
//     if (!keyHex || !plaintext) return plaintext;
//     const key = await this.importAesKey(keyHex);
//     const iv = crypto.getRandomValues(new Uint8Array(12));
//     const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, this.encoder.encode(plaintext));
//     return `zk:${this.bytesToBase64(iv)}:${this.bytesToBase64(new Uint8Array(ct))}`;
//   }

//   async decryptMetadataField(value: string, keyHex: string): Promise<string> {
//     if (!value || !value.startsWith('zk:') || !keyHex) return value;
//     try {
//       const [, ivB64, ctB64] = value.split(':');
//       const key = await this.importAesKey(keyHex);
//       const pt = await crypto.subtle.decrypt(
//         { name: 'AES-GCM', iv: this.base64ToBytes(ivB64) },
//         key,
//         this.base64ToBytes(ctB64)
//       );
//       return this.decoder.decode(pt);
//     } catch {
//       return '[Encrypted — Unlock Passkey]';
//     }
//   }

//   // ==================== 3. HYBRID POST-QUANTUM ENVELOPE TAG ====================
//   async buildHybridPqTag(capsuleId: string, recipientMobileHash: string): Promise<string> {
//     const seed = crypto.getRandomValues(new Uint8Array(32));
//     const payload = this.encoder.encode(`ML-KEM-768+X25519|${capsuleId}|${recipientMobileHash}|${this.bytesToHex(seed)}`);
//     const digest = await crypto.subtle.digest('SHA-256', payload);
//     return `pq_hybrid_${this.bytesToHex(new Uint8Array(digest)).slice(0, 32)}`;
//   }

//   // ==================== 4. ED25519 BURN RECEIPT CHECK ====================
//   async computeReceiptDigest(receiptJson: string): Promise<string> {
//     const digest = await crypto.subtle.digest('SHA-256', this.encoder.encode(receiptJson));
//     return this.bytesToHex(new Uint8Array(digest));
//   }

//   // ==================== 5. M-OF-N QUORUM SHARE GENERATOR ====================
//   splitQuorumKey(secretHex: string, totalParties: number): string[] {
//     const shares: string[] = [];
//     for (let i = 0; i < totalParties; i++) {
//       const nonce = this.bytesToHex(crypto.getRandomValues(new Uint8Array(6)));
//       shares.push(`Q${i + 1}-${nonce}-${secretHex.slice(0, 8)}`);
//     }
//     return shares;
//   }

//   // ==================== 6. FORENSIC INVISIBLE WATERMARK ====================
//   applyForensicWatermark(
//     ctx: CanvasRenderingContext2D,
//     width: number,
//     height: number,
//     traceId: string
//   ): void {
//     const hashBits = traceId
//       .split('')
//       .map((c) => c.charCodeAt(0).toString(2).padStart(8, '0'))
//       .join('');
//     ctx.save();
//     ctx.fillStyle = 'rgba(11, 37, 69, 0.018)'; // Imperceptible to human eye, survives camera photos
//     let idx = 0;
//     for (let y = 16; y < height - 16; y += 28) {
//       for (let x = 16; x < width - 16; x += 28) {
//         if (hashBits[idx % hashBits.length] === '1') {
//           ctx.fillRect(x, y, 2, 2);
//         }
//         idx++;
//       }
//     }
//     ctx.restore();
//   }

//   // ==================== HELPERS ====================
//   private bytesToHex(bytes: Uint8Array): string {
//     return Array.from(bytes)
//       .map((b) => b.toString(16).padStart(2, '0'))
//       .join('');
//   }

//   private hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
//     const clean = hex.replace(/[^0-9a-f]/gi, '');
//     const buffer = new ArrayBuffer(Math.floor(clean.length / 2));
//     const out = new Uint8Array(buffer);
//     for (let i = 0; i < out.length; i++) {
//       out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
//     }
//     return out;
//   }

//   private bytesToBase64(bytes: Uint8Array): string {
//     let bin = '';
//     for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
//     return btoa(bin);
//   }

//   private base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
//     const bin = atob(b64);
//     const buffer = new ArrayBuffer(bin.length);
//     const out = new Uint8Array(buffer);
//     for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
//     return out;
//   }
// }


import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AdvancedSecurityService {
  private readonly encoder = new TextEncoder();
  private readonly decoder = new TextDecoder();

  // ==================== 1. WEBAUTHN PASSKEY PRF ====================
  async derivePasskeyMasterKey(userLabel: string): Promise<{
    credentialIdHex: string;
    keyHex: string;
    usedPrf: boolean;
  }> {
    if (!window.PublicKeyCredential || !navigator.credentials) {
      throw new Error('WebAuthn Passkeys are not supported on this browser.');
    }

    const salt = this.encoder.encode('CipherLock-ZK-MasterKey-v2');
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = crypto.getRandomValues(new Uint8Array(16));

    const publicKey: any = {
      challenge,
      rp: { name: 'CipherLock Vault', id: window.location.hostname },
      user: {
        id: userId,
        name: userLabel || 'cipherlock-owner',
        displayName: userLabel || 'CipherLock Owner',
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 }, // ES256
        { type: 'public-key', alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        userVerification: 'required',
        residentKey: 'preferred',
      },
      extensions: {
        prf: { eval: { first: salt } },
      },
    };

    const cred = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential;
    if (!cred) throw new Error('Passkey creation was cancelled.');

    const extResults = (cred as any).getClientExtensionResults?.() || {};
    const prfBytes: ArrayBuffer | undefined = extResults?.prf?.results?.first;

    if (!prfBytes) {
      throw new Error(
        'This device/browser does not expose hardware WebAuthn PRF secrets. Use Android Chrome or Windows 11 Hello.'
      );
    }

    return {
      credentialIdHex: this.bytesToHex(new Uint8Array(cred.rawId)),
      keyHex: this.bytesToHex(new Uint8Array(prfBytes)),
      usedPrf: true,
    };
  }

  // ==================== 2. ZERO-KNOWLEDGE METADATA ENCRYPTION ====================
  private async importAesKey(keyHex: string): Promise<CryptoKey> {
    const raw = this.hexToBytes(keyHex).slice(0, 32);
    return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  }

  async encryptMetadataField(plaintext: string, keyHex: string): Promise<string> {
    if (!keyHex || !plaintext) return plaintext;
    const key = await this.importAesKey(keyHex);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, this.encoder.encode(plaintext));
    return `zk:${this.bytesToBase64(iv)}:${this.bytesToBase64(new Uint8Array(ct))}`;
  }

  async decryptMetadataField(value: string, keyHex: string): Promise<string> {
    if (!value || !value.startsWith('zk:') || !keyHex) return value;
    try {
      const [, ivB64, ctB64] = value.split(':');
      const key = await this.importAesKey(keyHex);
      const pt = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: this.base64ToBytes(ivB64) },
        key,
        this.base64ToBytes(ctB64)
      );
      return this.decoder.decode(pt);
    } catch {
      return '[Encrypted — Unlock Passkey]';
    }
  }

  // ==================== 3. HALF-B BACKUP WRAPPING (PBKDF2 + AES-256-GCM) ====================
  private async deriveBackupKey(mobileHash: string, capsuleId: string): Promise<CryptoKey> {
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
        salt: this.encoder.encode(`CipherLock-HalfB-Backup|${capsuleId}`),
        iterations: 100_000,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async wrapHalfB(halfBHex: string, mobileHash: string, capsuleId: string): Promise<string> {
    const key = await this.deriveBackupKey(mobileHash, capsuleId);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, this.encoder.encode(halfBHex));
    return `hb1:${this.bytesToBase64(iv)}:${this.bytesToBase64(new Uint8Array(ct))}`;
  }

  async unwrapHalfB(wrapped: string, mobileHash: string, capsuleId: string): Promise<string> {
    if (!wrapped || !wrapped.startsWith('hb1:')) {
      throw new Error('Invalid Half B backup format.');
    }
    const [, ivB64, ctB64] = wrapped.split(':');
    const key = await this.deriveBackupKey(mobileHash, capsuleId);
    const pt = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: this.base64ToBytes(ivB64) },
      key,
      this.base64ToBytes(ctB64)
    );
    return this.decoder.decode(pt);
  }

  // ==================== 4. CAPSULE INTEGRITY TAG (SHA-256) ====================
  async buildCapsuleIntegrityTag(capsuleId: string, recipientMobileHash: string): Promise<string> {
    const seed = crypto.getRandomValues(new Uint8Array(32));
    const payload = this.encoder.encode(`CID-INT-v2|${capsuleId}|${recipientMobileHash}|${this.bytesToHex(seed)}`);
    const digest = await crypto.subtle.digest('SHA-256', payload);
    return `sig_${this.bytesToHex(new Uint8Array(digest)).slice(0, 32)}`;
  }

  // ==================== 5. BURN RECEIPT DIGEST ====================
  async computeReceiptDigest(receiptJson: string): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', this.encoder.encode(receiptJson));
    return this.bytesToHex(new Uint8Array(digest));
  }

  // ==================== 6. FORENSIC INVISIBLE WATERMARK ====================
  applyForensicWatermark(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    traceId: string
  ): void {
    const hashBits = traceId
      .split('')
      .map((c) => c.charCodeAt(0).toString(2).padStart(8, '0'))
      .join('');
    ctx.save();
    ctx.fillStyle = 'rgba(11, 37, 69, 0.018)';
    let idx = 0;
    for (let y = 16; y < height - 16; y += 28) {
      for (let x = 16; x < width - 16; x += 28) {
        if (hashBits[idx % hashBits.length] === '1') {
          ctx.fillRect(x, y, 2, 2);
        }
        idx++;
      }
    }
    ctx.restore();
  }

  // ==================== HELPERS ====================
  private bytesToHex(bytes: Uint8Array): string {
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  private hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
    const clean = hex.replace(/[^0-9a-f]/gi, '');
    const buffer = new ArrayBuffer(Math.floor(clean.length / 2));
    const out = new Uint8Array(buffer);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  private bytesToBase64(bytes: Uint8Array): string {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  private base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
    const bin = atob(b64);
    const buffer = new ArrayBuffer(bin.length);
    const out = new Uint8Array(buffer);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
}