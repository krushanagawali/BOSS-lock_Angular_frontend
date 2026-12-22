import { Injectable } from '@angular/core';

export interface SplitCapsuleResult {
  envelopeJson: string;   // The encrypted .cplock file (contains Half A + ciphertext)
  halfBHex: string;       // Sent ONLY to your Rust server's volatile RAM
  mobileHash: string;     // SHA-256 hash of the recipient's mobile number
  maskedMobile: string;   // e.g., XXXXXX1234
}

@Injectable({
  providedIn: 'root',
})
export class CryptoService {
  // Helper: convert raw bytes to hex string
  private toHex(buffer: ArrayBuffer | Uint8Array): string {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  // Helper: convert raw bytes to Base64
  private toBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  // SHA-256 hash for mobile numbers
  async hashText(text: string): Promise<string> {
    const normalized = text.replace(/\D/g, '').trim();
    const encoded = new TextEncoder().encode(normalized);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return this.toHex(digest);
  }

  maskMobile(mobile: string): string {
    const digits = mobile.replace(/\D/g, '');
    if (digits.length < 4) return 'XXXX';
    return 'X'.repeat(digits.length - 4) + digits.slice(-4);
  }

  // Main encryption + Split Key (Half A / Half B) + AAD binding
  async encryptAndSplit(
    file: File,
    recipientName: string,
    mobile: string,
    purposeNote: string,
    ttlMinutes: number
  ): Promise<SplitCapsuleResult> {
    const mobileHash = await this.hashText(mobile);
    const maskedMobile = this.maskMobile(mobile);

    // 1. Generate a random 256-bit AES key (32 bytes)
    const rawKey = new Uint8Array(32);
    crypto.getRandomValues(rawKey);

    // 2. Split the 32-byte key into Half A (16 bytes) and Half B (16 bytes)
    const halfA = rawKey.slice(0, 16);
    const halfB = rawKey.slice(16, 32);

    // 3. Import full key for AES-256-GCM encryption
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      rawKey,
      { name: 'AES-GCM' },
      false,
      ['encrypt']
    );

    // 4. Create random 12-byte IV
    const iv = new Uint8Array(12);
    crypto.getRandomValues(iv);

    // 5. Build AAD (metadata bound to ciphertext so it cannot be tampered with)
    const header = {
      version: 'cplock/v2',
      doc_name: file.name,
      mime_type: file.type || 'application/octet-stream',
      recipient_name: recipientName,
      mobile_hash: mobileHash,
      purpose_note: purposeNote,
      ttl_minutes: ttlMinutes,
      created_at: new Date().toISOString(),
    };
    const aadBytes = new TextEncoder().encode(JSON.stringify(header));

    // 6. Encrypt file bytes directly in browser RAM
    const fileBytes = await file.arrayBuffer();
    const ciphertext = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: aadBytes,
      },
      cryptoKey,
      fileBytes
    );

    // 7. Wipe rawKey & halfB from our temporary JS array reference
    const halfBHex = this.toHex(halfB);
    rawKey.fill(0);
    halfB.fill(0);

    // 8. Package the .cplock envelope (contains Half A + encrypted blob, NEVER Half B)
    const envelope = {
      header,
      iv: this.toHex(iv),
      half_a: this.toHex(halfA),
      ciphertext: this.toBase64(ciphertext),
    };

    return {
      envelopeJson: JSON.stringify(envelope),
      halfBHex,
      mobileHash,
      maskedMobile,
    };
  }

  private fromHex(hex: string): Uint8Array<ArrayBuffer> {
    const buffer = new ArrayBuffer(hex.length / 2);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
    }
    return bytes;
  }

  private fromBase64(base64: string): Uint8Array<ArrayBuffer> {
    const binary = atob(base64);
    const buffer = new ArrayBuffer(binary.length);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  // Recombine Half A (from .cplock file) + Half B (from Rust RAM) & decrypt
  async decryptWithHalfB(
    envelopeJson: string,
    halfBHex: string
  ): Promise<{ blob: Blob; docName: string; mimeType: string; recipientName: string }> {
    const envelope = JSON.parse(envelopeJson);
    const halfA = this.fromHex(envelope.half_a);
    const halfB = this.fromHex(halfBHex);

    // Combine into the full 32-byte AES-256 key in temporary RAM
    const fullKeyBytes = new Uint8Array(32);
    fullKeyBytes.set(halfA, 0);
    fullKeyBytes.set(halfB, 16);

    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      fullKeyBytes,
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );

    const iv = this.fromHex(envelope.iv);
    const ciphertext = this.fromBase64(envelope.ciphertext);
    const aadBytes = new TextEncoder().encode(JSON.stringify(envelope.header));

    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: aadBytes,
      },
      cryptoKey,
      ciphertext
    );

    // Wipe temporary key bytes from RAM immediately
    fullKeyBytes.fill(0);
    halfA.fill(0);
    halfB.fill(0);

    return {
      blob: new Blob([decryptedBuffer], { type: envelope.header.mime_type }),
      docName: envelope.header.doc_name,
      mimeType: envelope.header.mime_type,
      recipientName: envelope.header.recipient_name,
    };
  }
}