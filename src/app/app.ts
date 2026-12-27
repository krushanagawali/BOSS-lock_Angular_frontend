// import { Component, OnInit, HostListener, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import { CryptoService } from './crypto.service';

// interface BurnReceipt {
//   capsule_id: string;
//   destroyed_at: string;
//   reason: string;
//   server_sig: string;
// }

// interface RecordEntry {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   purpose_note: string;
//   status: string;
//   open_count: number;
//   blocked_attempts: number;
//   expires_at: string;
//   burn_receipt?: BurnReceipt;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit {
//           private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';


//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   isDragOver = false;

//   // Tab 1: Send & Lock
//   selectedFile: File | null = null;
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   ttlMinutes = 60;
//   dynamicWatermark = true;
//   oneTimeView = false;
//   isLocking = false;
//   statusMessage = '';
//   errorMessage = '';
//   lastCapsuleId = '';

//   // Tab 2: My Records
//   records: RecordEntry[] = [];
//   isLoadingRecords = false;

//   // Tab 3: Open a File (Protected Viewer)
//   openCapsuleId = '';
//   openMobile = '';
//   selectedCplockFile: File | null = null;
//   isUnlocking = false;
//   openError = '';
//   isDecrypted = false;
//   isBlurred = false;
//   openedDocName = '';
//   openedMimeType = '';

//   constructor(private cryptoService: CryptoService, private cdr: ChangeDetectorRef) {}

//   ngOnInit(): void {
//     this.loadRecords();
//   }

//   // --- LIVE DASHBOARD KPI GETTERS ---
//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter((r) => r.status === 'Active' || r.status === 'Opened');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => r.blocked_attempts > 0);
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     if (!q) return this.records;
//     return this.records.filter(
//       (r) =>
//         r.doc_name.toLowerCase().includes(q) ||
//         r.recipient_name.toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         r.purpose_note.toLowerCase().includes(q)
//     );
//   }

//   get recentRecords(): RecordEntry[] {
//     return this.filteredRecords.slice(0, 5);
//   }

//   getInitials(name: string): string {
//     if (!name) return 'CL';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - Date.now();
//     if (diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     if (mins < 60) return `${mins}m left`;
//     const hrs = Math.floor(mins / 60);
//     if (hrs < 24) return `${hrs}h left`;
//     return `${Math.floor(hrs / 24)}d left`;
//   }

//   // --- ANTI-LEAK LISTENERS ---
//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.openError = 'Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.';
//     }
//   }

//   // --- DRAG & DROP / FILE PICKER ---
//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedFile = input.files[0];
//       this.errorMessage = '';
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
//       this.selectedFile = event.dataTransfer.files[0];
//       this.errorMessage = '';
//     }
//   }

//   // --- TAB 1: LOCK & SEND ---
//   async lockAndSend(): Promise<void> {
//     if (!this.selectedFile || !this.recipientName.trim() || !this.mobile.trim()) {
//       this.errorMessage = 'Please select a file and enter both recipient name and mobile number.';
//       return;
//     }

//     this.isLocking = true;
//     this.errorMessage = '';
//     this.statusMessage = 'Encrypting inside browser RAM...';

//     try {
//       const split = await this.cryptoService.encryptAndSplit(
//         this.selectedFile,
//         this.recipientName.trim(),
//         this.mobile.trim(),
//         this.purposeNote.trim() || 'Shared document',
//         this.ttlMinutes
//       );

//       this.statusMessage = 'Sending Half B to Rust volatile RAM...';

//       const res = await fetch(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: this.selectedFile.name,
//           recipient_name: this.recipientName.trim(),
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: this.purposeNote.trim() || 'Shared document',
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes),
//         }),
//       });

//       if (!res.ok) throw new Error('Could not reach Rust backend at http://localhost:3000');

//       const data = await res.json();
//       this.lastCapsuleId = data.capsule_id;
//       this.openCapsuleId = data.capsule_id;

//       this.downloadCplock(split.envelopeJson, `${this.selectedFile.name}.cplock`);

//       this.statusMessage = `Locked! Capsule ID: ${data.capsule_id}. Your .cplock file has been downloaded.`;
//       this.selectedFile = null;
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';

//       await this.loadRecords();
//     } catch (err: any) {
//       this.errorMessage = err.message || 'Something went wrong while locking the file.';
//       this.statusMessage = '';
//     } finally {
//       this.isLocking = false;
//     }
//   }

//   private downloadCplock(jsonContent: string, filename: string): void {
//     const blob = new Blob([jsonContent], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = filename;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const res = await fetch(`${this.API_URL}/api/records`);
//       if (res.ok) {
//         const list: RecordEntry[] = await res.json();
//         this.records = list.reverse();
//       }
//     } catch {
//       // Backend might be offline
//     } finally {
//       this.isLoadingRecords = false;
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, {
//         method: 'POST',
//       });
//       if (res.ok) await this.loadRecords();
//     } catch {
//       this.errorMessage = 'Failed to revoke capsule.';
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `burn-receipt-${rec.capsule_id}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 3: OPEN A FILE ---
//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedCplockFile = input.files[0];
//       this.openError = '';
//     }
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
//       this.openError = 'Enter Capsule ID, Mobile Number, and select the .cplock file.';
//       return;
//     }

//     this.isUnlocking = true;
//     this.openError = '';
//     this.isDecrypted = false;

//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       const res = await fetch(`${this.API_URL}/api/capsules/${this.openCapsuleId.trim()}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ mobile_hash: mobileHash }),
//       });

//       if (!res.ok) {
//         const msg = await res.text();
//         throw new Error(msg || 'Access denied.');
//       }

//       const { half_b } = await res.json();
//       const envelopeJson = await this.selectedCplockFile.text();
//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, half_b);

//       this.openedDocName = decrypted.docName;
//       this.openedMimeType = decrypted.mimeType;
//       this.isDecrypted = true;

//       this.cdr.detectChanges();
//       this.drawWatermarkedCanvas(decrypted.blob, decrypted.recipientName);
//       await this.loadRecords();
//     } catch (err: any) {
//       this.openError = err.message || 'Failed to unlock document.';
//     } finally {
//       this.isUnlocking = false;
//     }
//   }

//   private drawWatermarkedCanvas(blob: Blob, recipientName: string): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) {
//       this.openError = 'Canvas not ready — click Unlock & View Safely again.';
//       return;
//     }
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const watermarkText = `${recipientName} • ${this.cryptoService.maskMobile(this.openMobile)} • ${new Date().toLocaleString()}`;

//     if (blob.type.startsWith('image/')) {
//       const url = URL.createObjectURL(blob);
//       const img = new Image();
//       img.onload = () => {
//         const w = Math.min(img.naturalWidth || 720, 760);
//         const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//         canvas.width = w;
//         canvas.height = h;
//         ctx.drawImage(img, 0, 0, w, h);
//         if (this.dynamicWatermark) {
//           this.applyWatermarkOverlay(ctx, w, h, watermarkText);
//         }
//         URL.revokeObjectURL(url);
//         this.cdr.detectChanges();
//       };
//       img.onerror = () => {
//         this.openError = 'Could not decode image bytes.';
//         URL.revokeObjectURL(url);
//       };
//       img.src = url;
//     } else {
//       canvas.width = 720;
//       canvas.height = 360;
//       ctx.fillStyle = '#0B2545';
//       ctx.fillRect(0, 0, canvas.width, canvas.height);
//       ctx.fillStyle = '#ffffff';
//       ctx.font = 'bold 20px Segoe UI, sans-serif';
//       ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 140);
//       ctx.fillStyle = '#cbd5e1';
//       ctx.font = '14px Segoe UI, sans-serif';
//       ctx.fillText(`MIME Type: ${this.openedMimeType} • Ready for PDF.js / PangoShield`, 40, 175);
//       if (this.dynamicWatermark) {
//         this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, watermarkText);
//       }
//     }
//   }

//   private applyWatermarkOverlay(
//     ctx: CanvasRenderingContext2D,
//     width: number,
//     height: number,
//     text: string
//   ): void {
//     ctx.save();
//     ctx.globalAlpha = 0.24;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 16px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 80) {
//       for (let x = -width; x < width; x += 360) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (canvas) {
//       const ctx = canvas.getContext('2d');
//       ctx?.clearRect(0, 0, canvas.width, canvas.height);
//     }
//   }

//   // --- TAB 4: ALERTS & VAULT ---
//   async panicRevokeAll(): Promise<void> {
//     for (const rec of this.activeCapsules) {
//       await fetch(`${this.API_URL}/api/capsules/${rec.capsule_id}/revoke`, {
//         method: 'POST',
//       });
//     }
//     this.closeViewer();
//     await this.loadRecords();
//     this.statusMessage = 'Panic Revoke complete: all active Half B keys wiped from RAM.';
//   }

//   exportLedger(): void {
//     const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   printViaPangoShield(): void {
//     window.open('https://print.bharatonlinesafetyservices.com', '_blank', 'noopener,noreferrer');
//   }
// }


// import { Component, OnInit, HostListener, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';

// interface BurnReceipt {
//   capsule_id: string;
//   destroyed_at: string;
//   reason: string;
//   server_sig: string;
// }

// interface RecordEntry {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   purpose_note: string;
//   status: string;
//   open_count: number;
//   blocked_attempts: number;
//   expires_at: string;
//   burn_receipt?: BurnReceipt;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   isDragOver = false;

//   // Tab 1: Send & Lock
//   selectedFile: File | null = null;
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   ttlMinutes = 60;
//   dynamicWatermark = true;
//   oneTimeView = false;
//   isLocking = false;
//   statusMessage = '';
//   errorMessage = '';
//   lastCapsuleId = '';

//   // Tab 2: My Records
//   records: RecordEntry[] = [];
//   isLoadingRecords = false;

//   // Tab 3: Open a File (Protected Viewer + OTP)
//   openCapsuleId = '';
//   openMobile = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   openError = '';
//   isDecrypted = false;
//   isBlurred = false;
//   openedDocName = '';
//   openedMimeType = '';

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     this.loadRecords();
//   }

//   // --- LIVE DASHBOARD KPI GETTERS ---
//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter((r) => r.status === 'Active' || r.status === 'Opened');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => r.blocked_attempts > 0);
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     if (!q) return this.records;
//     return this.records.filter(
//       (r) =>
//         r.doc_name.toLowerCase().includes(q) ||
//         r.recipient_name.toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         r.purpose_note.toLowerCase().includes(q)
//     );
//   }

//   get recentRecords(): RecordEntry[] {
//     return this.filteredRecords.slice(0, 5);
//   }

//   getInitials(name: string): string {
//     if (!name) return 'CL';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - Date.now();
//     if (diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     if (mins < 60) return `${mins}m left`;
//     const hrs = Math.floor(mins / 60);
//     if (hrs < 24) return `${hrs}h left`;
//     return `${Math.floor(hrs / 24)}d left`;
//   }

//   // --- ANTI-LEAK LISTENERS ---
//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.openError = 'Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.';
//     }
//   }

//   // --- DRAG & DROP / FILE PICKER ---
//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedFile = input.files[0];
//       this.errorMessage = '';
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
//       this.selectedFile = event.dataTransfer.files[0];
//       this.errorMessage = '';
//     }
//   }

//   // --- TAB 1: LOCK & SEND ---
//   async lockAndSend(): Promise<void> {
//     if (!this.selectedFile || !this.recipientName.trim() || !this.mobile.trim()) {
//       this.errorMessage = 'Please select a file and enter both recipient name and mobile number.';
//       return;
//     }

//     this.isLocking = true;
//     this.errorMessage = '';
//     this.statusMessage = 'Encrypting inside browser RAM...';

//     try {
//       const split = await this.cryptoService.encryptAndSplit(
//         this.selectedFile,
//         this.recipientName.trim(),
//         this.mobile.trim(),
//         this.purposeNote.trim() || 'Shared document',
//         this.ttlMinutes
//       );

//       this.statusMessage = 'Sending Half B to Rust volatile RAM...';

//       const res = await fetch(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: this.selectedFile.name,
//           recipient_name: this.recipientName.trim(),
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: this.purposeNote.trim() || 'Shared document',
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes),
//         }),
//       });

//       if (!res.ok) throw new Error('Could not reach Rust backend on Render.');

//       const data = await res.json();
//       this.lastCapsuleId = data.capsule_id;
//       this.openCapsuleId = data.capsule_id;

//       this.downloadCplock(split.envelopeJson, `${this.selectedFile.name}.cplock`);

//       this.statusMessage = `Locked! Capsule ID: ${data.capsule_id}. Your .cplock file has been downloaded.`;
//       this.selectedFile = null;
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';

//       await this.loadRecords();
//     } catch (err: any) {
//       this.errorMessage = err.message || 'Something went wrong while locking the file.';
//       this.statusMessage = '';
//     } finally {
//       this.isLocking = false;
//     }
//   }

//   private downloadCplock(jsonContent: string, filename: string): void {
//     const blob = new Blob([jsonContent], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = filename;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const res = await fetch(`${this.API_URL}/api/records`);
//       if (res.ok) {
//         const list: RecordEntry[] = await res.json();
//         this.records = list.reverse();
//       }
//     } catch {
//       // Backend might be waking up from sleep
//     } finally {
//       this.isLoadingRecords = false;
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, {
//         method: 'POST',
//       });
//       if (res.ok) await this.loadRecords();
//     } catch {
//       this.errorMessage = 'Failed to revoke capsule.';
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `burn-receipt-${rec.capsule_id}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 3: OPEN A FILE + REAL OTP ---
//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedCplockFile = input.files[0];
//       this.openError = '';
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.openError = 'Enter your mobile number first.';
//       return;
//     }
//     this.isSendingOtp = true;
//     this.openError = '';
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//     } catch (err: any) {
//       this.openError = err.message || 'Failed to send OTP.';
//     } finally {
//       this.isSendingOtp = false;
//     }
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
//       this.openError = 'Enter Capsule ID, Mobile Number, and select the .cplock file.';
//       return;
//     }
//     if (!this.otpSent || !this.otpCode.trim()) {
//       this.openError = 'Please request and enter the 6-digit OTP first.';
//       return;
//     }

//     this.isUnlocking = true;
//     this.openError = '';
//     this.isDecrypted = false;

//     try {
//       // 1. Verify real OTP with Firebase and get signed proof token
//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode);
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());

//       // 2. Request Half B from Rust Blind Relay with OTP proof
//       const res = await fetch(`${this.API_URL}/api/capsules/${this.openCapsuleId.trim()}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           mobile_hash: mobileHash,
//           firebase_id_token: idToken,
//         }),
//       });

//       if (!res.ok) {
//         const msg = await res.text();
//         throw new Error(msg || 'Access denied.');
//       }

//       const { half_b } = await res.json();
//       const envelopeJson = await this.selectedCplockFile.text();
//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, half_b);

//       this.openedDocName = decrypted.docName;
//       this.openedMimeType = decrypted.mimeType;
//       this.isDecrypted = true;

//       this.cdr.detectChanges();
//       this.drawWatermarkedCanvas(decrypted.blob, decrypted.recipientName);
//       await this.loadRecords();
//     } catch (err: any) {
//       this.openError = err.message || 'Failed to verify OTP or unlock document.';
//     } finally {
//       this.isUnlocking = false;
//     }
//   }

//   private drawWatermarkedCanvas(blob: Blob, recipientName: string): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) {
//       this.openError = 'Canvas not ready — click Unlock & View Safely again.';
//       return;
//     }
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const watermarkText = `${recipientName} • ${this.cryptoService.maskMobile(this.openMobile)} • ${new Date().toLocaleString()}`;

//     if (blob.type.startsWith('image/')) {
//       const url = URL.createObjectURL(blob);
//       const img = new Image();
//       img.onload = () => {
//         const w = Math.min(img.naturalWidth || 720, 760);
//         const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//         canvas.width = w;
//         canvas.height = h;
//         ctx.drawImage(img, 0, 0, w, h);
//         if (this.dynamicWatermark) {
//           this.applyWatermarkOverlay(ctx, w, h, watermarkText);
//         }
//         URL.revokeObjectURL(url);
//         this.cdr.detectChanges();
//       };
//       img.onerror = () => {
//         this.openError = 'Could not decode image bytes.';
//         URL.revokeObjectURL(url);
//       };
//       img.src = url;
//     } else {
//       canvas.width = 720;
//       canvas.height = 360;
//       ctx.fillStyle = '#0B2545';
//       ctx.fillRect(0, 0, canvas.width, canvas.height);
//       ctx.fillStyle = '#ffffff';
//       ctx.font = 'bold 20px Segoe UI, sans-serif';
//       ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 140);
//       ctx.fillStyle = '#cbd5e1';
//       ctx.font = '14px Segoe UI, sans-serif';
//       ctx.fillText(`MIME Type: ${this.openedMimeType} • Ready for PDF.js / PangoShield`, 40, 175);
//       if (this.dynamicWatermark) {
//         this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, watermarkText);
//       }
//     }
//   }

//   private applyWatermarkOverlay(
//     ctx: CanvasRenderingContext2D,
//     width: number,
//     height: number,
//     text: string
//   ): void {
//     ctx.save();
//     ctx.globalAlpha = 0.24;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 16px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 80) {
//       for (let x = -width; x < width; x += 360) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     this.otpSent = false;
//     this.otpCode = '';
//     this.otpStatus = '';
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (canvas) {
//       const ctx = canvas.getContext('2d');
//       ctx?.clearRect(0, 0, canvas.width, canvas.height);
//     }
//   }

//   // --- TAB 4: ALERTS & VAULT ---
//   async panicRevokeAll(): Promise<void> {
//     for (const rec of this.activeCapsules) {
//       await fetch(`${this.API_URL}/api/capsules/${rec.capsule_id}/revoke`, {
//         method: 'POST',
//       });
//     }
//     this.closeViewer();
//     await this.loadRecords();
//     this.statusMessage = 'Panic Revoke complete: all active Half B keys wiped from RAM.';
//   }

//   exportLedger(): void {
//     const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   printViaPangoShield(): void {
//     window.open('https://print.bharatonlinesafetyservices.com', '_blank', 'noopener,noreferrer');
//   }
// }


// 



// 


// 


// 




// import { Component, OnInit, HostListener, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';

// import { InboxItem, InboxRelayService } from './inbox-relay.service';

// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';

// // Load worker locally from /public (zero external CDN needed)
// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   isDragOver = false;

//   // Tab 1: Send & Lock + App-to-App Share
//   selectedFile: File | null = null;
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   ttlMinutes = 60;
//   dynamicWatermark = true;
//   oneTimeView = false;
//   isLocking = false;
//   statusMessage = '';
//   errorMessage = '';
//   lastCapsuleId = '';
//   lastCplockFile: File | null = null;
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';

//   // Tab 2: My Records (Persistent via Firestore)
//   records: RecordEntry[] = [];
//   isLoadingRecords = false;

//   // Tab 3: Open a File (Protected Viewer + OTP + Universal Preview)
//   openCapsuleId = '';
//   openMobile = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   openError = '';
//   isDecrypted = false;
//   isBlurred = false;
//   openedDocName = '';
//   openedMimeType = '';

//   // Pagination state (shared across PDF, DOCX, XLSX, TXT in volatile RAM)
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentWatermarkText = '';
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   // CipherLock-to-CipherLock Inbox (Receiver)
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     this.loadRecords();

//     // Pre-fill Capsule ID automatically if opened from a shared link (?id=cp_...)
//     const params = new URLSearchParams(window.location.search);
//     const sharedId = params.get('id')?.trim();
//     if (sharedId) {
//       this.activeTab = 'open';
//       this.openCapsuleId = sharedId;
//     }
//   }

//   // --- LIVE DASHBOARD KPI GETTERS ---
//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter((r) => r.status === 'Active' || r.status === 'Opened');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => r.blocked_attempts > 0);
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     if (!q) return this.records;
//     return this.records.filter(
//       (r) =>
//         r.doc_name.toLowerCase().includes(q) ||
//         r.recipient_name.toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         r.purpose_note.toLowerCase().includes(q)
//     );
//   }

//   get recentRecords(): RecordEntry[] {
//     return this.filteredRecords.slice(0, 5);
//   }

//   getInitials(name: string): string {
//     if (!name) return 'CL';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - Date.now();
//     if (diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     if (mins < 60) return `${mins}m left`;
//     const hrs = Math.floor(mins / 60);
//     if (hrs < 24) return `${hrs}h left`;
//     return `${Math.floor(hrs / 24)}d left`;
//   }

//   // --- ANTI-LEAK LISTENERS ---
//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.openError = 'Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.';
//     }
//   }

//   // --- DRAG & DROP / FILE PICKER ---
//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedFile = input.files[0];
//       this.errorMessage = '';
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
//       this.selectedFile = event.dataTransfer.files[0];
//       this.errorMessage = '';
//     }
//   }

//   // --- TAB 1: LOCK & PREPARE APP-TO-APP SHARE (INSTANT UI) ---
//   async lockAndSend(): Promise<void> {
//     if (!this.selectedFile || !this.recipientName.trim() || !this.mobile.trim()) {
//       this.errorMessage = 'Please select a file and enter both recipient name and mobile number.';
//       return;
//     }

//     this.isLocking = true;
//     this.errorMessage = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.statusMessage = 'Encrypting inside browser RAM...';

//     try {
//       const originalName = this.selectedFile.name;
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';

//       const split = await this.cryptoService.encryptAndSplit(
//         this.selectedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       this.statusMessage = 'Securing Half B in Rust volatile RAM...';

//       const res = await fetch(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes),
//         }),
//       });

//       if (!res.ok) throw new Error('Could not reach Rust backend on Render.');

//       const data = await res.json();
//       const capsuleId = data.capsule_id;

//       // Show App-to-App Share card IMMEDIATELY (don't wait for Firestore/loadRecords)
//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
//       const shareFilename = `${safeName}_${capsuleId}.cplock`;
//       this.lastCapsuleId = capsuleId;
//       this.openCapsuleId = capsuleId;
//       this.lastCplockFile = new File([split.envelopeJson], shareFilename, {
//         type: 'application/octet-stream',
//       });

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         `Open securely with your mobile OTP:\n${this.shareLink}\n\n` +
//         `(Select the attached .cplock file when opening.)`;

//       this.statusMessage = `Locked! Capsule ID: ${capsuleId}. Ready to share.`;
//       this.selectedFile = null;
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.isLocking = false;
//       this.cdr.detectChanges();

//       // Save metadata & refresh ledger in the background (non-blocking)
//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           open_count: 0,
//           blocked_attempts: 0,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() => this.loadRecords())
//         .catch(() => {});
//     } catch (err: any) {
//       this.errorMessage = err.message || 'Something went wrong while locking the file.';
//       this.statusMessage = '';
//       this.isLocking = false;
//     }
//   }

//   // CipherLock-to-CipherLock direct handoff (same app / RAM-to-RAM)
//   openInCipherLock(): void {
//     if (!this.lastCplockFile || !this.lastCapsuleId) return;
//     this.activeTab = 'open';
//     this.openCapsuleId = this.lastCapsuleId;
//     this.selectedCplockFile = this.lastCplockFile;
//     this.openError = '';
//     this.otpStatus = '';
//     this.cdr.detectChanges();
//   }

//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = navigator as any;
//     const shareData = {
//       title: `CipherLock Capsule (${this.lastCapsuleId})`,
//       text: this.shareMessageText,
//       files: [this.lastCplockFile],
//     };

//     try {
//       if (nav.canShare && nav.canShare({ files: [this.lastCplockFile] })) {
//         await nav.share(shareData);
//         this.shareHint = 'Shared via app! Your recipient just needs to open the link, select the .cplock file, and verify OTP.';
//         return;
//       }

//       if (nav.share) {
//         this.downloadLastCplock();
//         await nav.share({
//           title: shareData.title,
//           text: shareData.text,
//         });
//         this.shareHint = 'Link shared via app & .cplock downloaded to attach manually.';
//         return;
//       }
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return; // User simply closed the share sheet
//     }

//     // Desktop fallback: download file + copy message
//     this.downloadLastCplock();
//     await this.copyShareMessage();
//     this.shareHint = 'Your browser does not support native file sharing — .cplock downloaded & message copied!';
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     const url = URL.createObjectURL(this.lastCplockFile);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = this.lastCplockFile.name;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.shareHint = 'Could not copy automatically — copy the Capsule ID manually.';
//     }
//   }

//   clearLastShare(): void {
//     this.lastCplockFile = null;
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords();

//       try {
//         const res = await fetch(`${this.API_URL}/api/records`);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));

//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {
//         // Render may be sleeping — Firestore still displays your full persistent ledger
//       }

//       this.records = firestoreList;
//     } catch (err) {
//       console.error('Firestore load failed:', err);
//     } finally {
//       this.isLoadingRecords = false;
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, {
//         method: 'POST',
//       });
//       if (res.ok) {
//         const receipt: BurnReceipt = await res.json();
//         await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//         await this.loadRecords();
//       }
//     } catch {
//       this.errorMessage = 'Failed to revoke capsule.';
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `burn-receipt-${rec.capsule_id}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 3: OPEN A FILE + REAL OTP + UNIVERSAL PREVIEW ---
//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedCplockFile = input.files[0];
//       this.openError = '';
//       // Auto-fill Capsule ID if filename contains _cp_xxxxxxxx
//       const match = this.selectedCplockFile.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.openError = 'Enter your mobile number first.';
//       return;
//     }
//     this.isSendingOtp = true;
//     this.openError = '';
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//     } catch (err: any) {
//       this.openError = err.message || 'Failed to send OTP.';
//     } finally {
//       this.isSendingOtp = false;
//     }
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
//       this.openError = 'Enter Capsule ID, Mobile Number, and select the .cplock file.';
//       return;
//     }
//     if (!this.otpSent || !this.otpCode.trim()) {
//       this.openError = 'Please request and enter the 6-digit OTP first.';
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     this.isUnlocking = true;
//     this.openError = '';
//     this.closeViewer();

//     try {
//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode);
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());

//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           mobile_hash: mobileHash,
//           firebase_id_token: idToken,
//         }),
//       });

//       if (!res.ok) {
//         const msg = await res.text();
//         await this.ledgerService.incrementBlocked(capsuleId).catch(() => {});
//         throw new Error(msg || 'Access denied.');
//       }

//       const { half_b } = await res.json();
//       const envelopeJson = await this.selectedCplockFile.text();
//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, half_b);

//       await this.ledgerService.markOpened(capsuleId).catch(() => {});

//       this.openedDocName = decrypted.docName;
//       this.openedMimeType = decrypted.mimeType;
//       this.currentWatermarkText = `${decrypted.recipientName} • ${this.cryptoService.maskMobile(this.openMobile)} • ${new Date().toLocaleString()}`;
//       this.isDecrypted = true;

//       this.cdr.detectChanges();
//       await this.renderDecryptedBlob(decrypted.blob);
//       await this.loadRecords();
//     } catch (err: any) {
//       this.openError = err.message || 'Failed to verify OTP or unlock document.';
//     } finally {
//       this.isUnlocking = false;
//     }
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();

//     if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//       this.previewKind = 'pdf';
//       this.isPdf = true;
//       const arrayBuffer = await blob.arrayBuffer();
//       this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//       this.pdfDoc = await this.pdfLoadingTask.promise;
//       this.pdfTotalPages = this.pdfDoc.numPages;
//       this.pdfPage = 1;
//       await this.renderPdfPage(this.pdfPage);
//       return;
//     }

//     if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//       this.previewKind = 'image';
//       this.isPdf = false;
//       this.pdfTotalPages = 0;
//       this.drawImageCanvas(blob);
//       return;
//     }

//     if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const result = await mammoth.extractRawText({ arrayBuffer });
//       this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const wb = XLSX.read(arrayBuffer, { type: 'array' });
//       const lines: string[] = [];
//       for (const sheetName of wb.SheetNames) {
//         lines.push(`=== Sheet: ${sheetName} ===`);
//         const rows = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[sheetName], { header: 1 });
//         for (const row of rows) {
//           lines.push(row.map((cell) => String(cell ?? '')).join('  |  '));
//         }
//         lines.push('');
//       }
//       this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Spreadsheet Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (
//       blob.type.startsWith('text/') ||
//       blob.type === 'application/json' ||
//       /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)
//     ) {
//       const text = await blob.text();
//       this.setupPaginatedText(text || '(Empty text file)', `RAM Text Preview: ${this.openedDocName}`);
//       return;
//     }

//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrappedLines: string[] = [];
//     const maxChars = 90;

//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= maxChars) {
//         wrappedLines.push(rawLine);
//       } else {
//         for (let i = 0; i < rawLine.length; i += maxChars) {
//           wrappedLines.push(rawLine.slice(i, i + maxChars));
//         }
//       }
//     }

//     const linesPerPage = 38;
//     this.textPages = [];
//     for (let i = 0; i < wrappedLines.length; i += linesPerPage) {
//       const slice = wrappedLines.slice(i, i + linesPerPage);
//       this.textPages.push([headerTitle, '─'.repeat(70), ...slice]);
//     }
//     if (this.textPages.length === 0) {
//       this.textPages.push([headerTitle, '─'.repeat(70), '(No readable text found)']);
//     }

//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const lines = this.textPages[pageNum - 1] || [];
//     const width = 800;
//     const lineHeight = 22;
//     const height = Math.max(420, lines.length * lineHeight + 50);

//     canvas.width = width;
//     canvas.height = height;

//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, width, height);

//     lines.forEach((line, idx) => {
//       if (idx === 0) {
//         ctx.fillStyle = '#0B2545';
//         ctx.font = 'bold 14px Segoe UI, sans-serif';
//       } else if (idx === 1) {
//         ctx.fillStyle = '#cbd5e1';
//         ctx.font = '12px Consolas, monospace';
//       } else {
//         ctx.fillStyle = '#1e293b';
//         ctx.font = '13px Consolas, monospace';
//       }
//       ctx.fillText(line, 24, 34 + idx * lineHeight);
//     });

//     if (this.dynamicWatermark) {
//       this.applyWatermarkOverlay(ctx, width, height, this.currentWatermarkText);
//     }
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) {
//       this.openError = 'Canvas not ready — click Unlock & View Safely again.';
//       return;
//     }
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseViewport = page.getViewport({ scale: 1 });
//       const targetWidth = Math.min(baseViewport.width, 820);
//       const scale = (targetWidth / baseViewport.width) * 1.25;
//       const viewport = page.getViewport({ scale });

//       canvas.width = Math.floor(viewport.width);
//       canvas.height = Math.floor(viewport.height);

//       await page.render({
//         canvasContext: ctx,
//         viewport,
//         canvas,
//       } as any).promise;

//       if (this.dynamicWatermark) {
//         this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.currentWatermarkText);
//       }
//       this.cdr.detectChanges();
//     } catch (err: any) {
//       this.openError = err?.message || 'Could not render PDF page.';
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') {
//       await this.renderPdfPage(this.pdfPage);
//     } else if (this.previewKind === 'text-pages') {
//       this.renderTextPage(this.pdfPage);
//     }
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') {
//       await this.renderPdfPage(this.pdfPage);
//     } else if (this.previewKind === 'text-pages') {
//       this.renderTextPage(this.pdfPage);
//     }
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       const w = Math.min(img.naturalWidth || 720, 760);
//       const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//       canvas.width = w;
//       canvas.height = h;
//       ctx.drawImage(img, 0, 0, w, h);
//       if (this.dynamicWatermark) {
//         this.applyWatermarkOverlay(ctx, w, h, this.currentWatermarkText);
//       }
//       URL.revokeObjectURL(url);
//       this.cdr.detectChanges();
//     };
//     img.onerror = () => {
//       this.openError = 'Could not decode image bytes.';
//       URL.revokeObjectURL(url);
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);

//     ctx.fillStyle = '#ffffff';
//     ctx.font = 'bold 20px Segoe UI, sans-serif';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);

//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI, sans-serif';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}  •  Type: ${this.openedMimeType || 'binary/octet-stream'}`, 40, 168);
//     ctx.fillText('Binary archive/media format verified inside RAM.', 40, 206);

//     if (this.dynamicWatermark) {
//       this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.currentWatermarkText);
//     }
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(
//     ctx: CanvasRenderingContext2D,
//     width: number,
//     height: number,
//     text: string
//   ): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 16px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 80) {
//       for (let x = -width; x < width; x += 360) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfPage = 1;
//     this.pdfTotalPages = 0;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     this.currentWatermarkText = '';
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (canvas) {
//       const ctx = canvas.getContext('2d');
//       ctx?.clearRect(0, 0, canvas.width, canvas.height);
//     }
//   }

//   // --- TAB 4: ALERTS & VAULT ---
//   async panicRevokeAll(): Promise<void> {
//     for (const rec of this.activeCapsules) {
//       try {
//         const res = await fetch(`${this.API_URL}/api/capsules/${rec.capsule_id}/revoke`, {
//           method: 'POST',
//         });
//         if (res.ok) {
//           const receipt: BurnReceipt = await res.json();
//           await this.ledgerService.saveBurnReceipt(rec.capsule_id, 'Revoked', receipt);
//         }
//       } catch {
//         // Ignore individual revoke errors during panic sweep
//       }
//     }
//     this.closeViewer();
//     this.clearLastShare();
//     await this.loadRecords();
//     this.statusMessage = 'Panic Revoke complete: all active Half B keys wiped from RAM.';
//   }

//   exportLedger(): void {
//     const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   printViaPangoShield(): void {
//     window.open('https://print.bharatonlinesafetyservices.com', '_blank', 'noopener,noreferrer');
//   }
// }




// import { Component, OnInit, HostListener, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';

// // Load worker locally from /public (zero external CDN needed)
// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   isDragOver = false;

//   // Tab 1: Send & Lock + App-to-App Share
//   selectedFile: File | null = null;
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   ttlMinutes = 60;
//   dynamicWatermark = true;
//   oneTimeView = false;
//   isLocking = false;
//   statusMessage = '';
//   errorMessage = '';
//   lastCapsuleId = '';
//   lastCplockFile: File | null = null;
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';

//   // Tab 2: My Records (Persistent via Firestore)
//   records: RecordEntry[] = [];
//   isLoadingRecords = false;

//   // Tab 3: Open a File (Protected Viewer + OTP + Universal Preview + Inbox)
//   openCapsuleId = '';
//   openMobile = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   openError = '';
//   isDecrypted = false;
//   isBlurred = false;
//   openedDocName = '';
//   openedMimeType = '';

//   // CipherLock-to-CipherLock Inbox (Receiver)
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Pagination state (shared across PDF, DOCX, XLSX, TXT in volatile RAM)
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentWatermarkText = '';
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     this.loadRecords();

//     // Pre-fill Capsule ID automatically if opened from a shared link (?id=cp_...)
//     const params = new URLSearchParams(window.location.search);
//     const sharedId = params.get('id')?.trim();
//     if (sharedId) {
//       this.activeTab = 'open';
//       this.openCapsuleId = sharedId;
//     }
//   }

//   // --- LIVE DASHBOARD KPI GETTERS ---
//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter((r) => r.status === 'Active' || r.status === 'Opened');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => r.blocked_attempts > 0);
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     if (!q) return this.records;
//     return this.records.filter(
//       (r) =>
//         r.doc_name.toLowerCase().includes(q) ||
//         r.recipient_name.toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         r.purpose_note.toLowerCase().includes(q)
//     );
//   }

//   get recentRecords(): RecordEntry[] {
//     return this.filteredRecords.slice(0, 5);
//   }

//   getInitials(name: string): string {
//     if (!name) return 'CL';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - Date.now();
//     if (diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     if (mins < 60) return `${mins}m left`;
//     const hrs = Math.floor(mins / 60);
//     if (hrs < 24) return `${hrs}h left`;
//     return `${Math.floor(hrs / 24)}d left`;
//   }

//   // --- ANTI-LEAK LISTENERS ---
//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.openError = 'Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.';
//     }
//   }

//   // --- DRAG & DROP / FILE PICKER ---
//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedFile = input.files[0];
//       this.errorMessage = '';
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
//       this.selectedFile = event.dataTransfer.files[0];
//       this.errorMessage = '';
//     }
//   }

//   // --- TAB 1: LOCK & PREPARE APP-TO-APP SHARE (INSTANT UI) ---
//   async lockAndSend(): Promise<void> {
//     if (!this.selectedFile || !this.recipientName.trim() || !this.mobile.trim()) {
//       this.errorMessage = 'Please select a file and enter both recipient name and mobile number.';
//       return;
//     }

//     this.isLocking = true;
//     this.errorMessage = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.statusMessage = 'Encrypting inside browser RAM...';

//     try {
//       const originalName = this.selectedFile.name;
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';

//       const split = await this.cryptoService.encryptAndSplit(
//         this.selectedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       this.statusMessage = 'Securing Half B in Rust volatile RAM...';

//       const res = await fetch(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes),
//         }),
//       });

//       if (!res.ok) throw new Error('Could not reach Rust backend on Render.');

//       const data = await res.json();
//       const capsuleId = data.capsule_id;

//       // Show App-to-App Share card IMMEDIATELY (don't wait for Firestore/loadRecords)
//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
//       const shareFilename = `${safeName}_${capsuleId}.cplock`;
//       this.lastCapsuleId = capsuleId;
//       this.openCapsuleId = capsuleId;
//       this.lastCplockFile = new File([split.envelopeJson], shareFilename, {
//         type: 'application/octet-stream',
//       });

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         `Open securely with your mobile OTP:\n${this.shareLink}\n\n` +
//         `(Select the attached .cplock file when opening, or check your CipherLock Inbox.)`;

//       this.statusMessage = `Locked! Capsule ID: ${capsuleId}. Ready to share.`;
//       this.selectedFile = null;
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.isLocking = false;
//       this.cdr.detectChanges();

//       // Save metadata & refresh ledger in the background (non-blocking)
//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           open_count: 0,
//           blocked_attempts: 0,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() => this.loadRecords())
//         .catch(() => {});

//       // Push encrypted .cplock to recipient's CipherLock-to-CipherLock Inbox (background)
//       this.inboxRelay
//         .sendToInbox(
//           {
//             capsule_id: capsuleId,
//             doc_name: originalName,
//             recipient_name: recipientName,
//             masked_mobile: split.maskedMobile,
//             recipient_mobile_hash: split.mobileHash,
//             purpose_note: purpose,
//             expires_at: data.expires_at,
//           },
//           split.envelopeJson
//         )
//         .catch(() => {});
//     } catch (err: any) {
//       this.errorMessage = err.message || 'Something went wrong while locking the file.';
//       this.statusMessage = '';
//       this.isLocking = false;
//     }
//   }

//   // CipherLock-to-CipherLock direct handoff (same app / RAM-to-RAM)
//   openInCipherLock(): void {
//     if (!this.lastCplockFile || !this.lastCapsuleId) return;
//     this.activeTab = 'open';
//     this.openCapsuleId = this.lastCapsuleId;
//     this.selectedCplockFile = this.lastCplockFile;
//     this.openError = '';
//     this.otpStatus = '';
//     this.cdr.detectChanges();
//   }

//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = navigator as any;
//     const shareData = {
//       title: `CipherLock Capsule (${this.lastCapsuleId})`,
//       text: this.shareMessageText,
//       files: [this.lastCplockFile],
//     };

//     try {
//       if (nav.canShare && nav.canShare({ files: [this.lastCplockFile] })) {
//         await nav.share(shareData);
//         this.shareHint = 'Shared via app! Your recipient just needs to open the link, select the .cplock file, and verify OTP.';
//         return;
//       }

//       if (nav.share) {
//         this.downloadLastCplock();
//         await nav.share({
//           title: shareData.title,
//           text: shareData.text,
//         });
//         this.shareHint = 'Link shared via app & .cplock downloaded to attach manually.';
//         return;
//       }
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return; // User simply closed the share sheet
//     }

//     // Desktop fallback: download file + copy message
//     this.downloadLastCplock();
//     await this.copyShareMessage();
//     this.shareHint = 'Your browser does not support native file sharing — .cplock downloaded & message copied!';
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     const url = URL.createObjectURL(this.lastCplockFile);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = this.lastCplockFile.name;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.shareHint = 'Could not copy automatically — copy the Capsule ID manually.';
//     }
//   }

//   clearLastShare(): void {
//     this.lastCplockFile = null;
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords();

//       try {
//         const res = await fetch(`${this.API_URL}/api/records`);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));

//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {
//         // Render may be sleeping — Firestore still displays your full persistent ledger
//       }

//       this.records = firestoreList;
//     } catch (err) {
//       console.error('Firestore load failed:', err);
//     } finally {
//       this.isLoadingRecords = false;
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, {
//         method: 'POST',
//       });
//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       if (res.ok) {
//         const receipt: BurnReceipt = await res.json();
//         await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//         await this.loadRecords();
//       }
//     } catch {
//       this.errorMessage = 'Failed to revoke capsule.';
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `burn-receipt-${rec.capsule_id}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 3: OPEN A FILE + INBOX + REAL OTP + UNIVERSAL PREVIEW ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.openError = 'Enter your mobile number first to check your CipherLock Inbox.';
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.openError = '';
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.openError = err?.message || 'Could not load CipherLock Inbox.';
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     this.openCapsuleId = item.capsule_id;
//     this.openError = '';
//     this.inboxStatus = `Loading ${item.doc_name} into browser RAM...`;
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       this.inboxStatus = `Loaded "${item.doc_name}" directly from CipherLock Inbox — now verify your OTP below.`;
//     } catch (err: any) {
//       this.openError = err?.message || 'Failed to load encrypted capsule from inbox.';
//     } finally {
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedCplockFile = input.files[0];
//       this.openError = '';
//       // Auto-fill Capsule ID if filename contains _cp_xxxxxxxx
//       const match = this.selectedCplockFile.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.openError = 'Enter your mobile number first.';
//       return;
//     }
//     this.isSendingOtp = true;
//     this.openError = '';
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//     } catch (err: any) {
//       this.openError = err.message || 'Failed to send OTP.';
//     } finally {
//       this.isSendingOtp = false;
//     }
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
//       this.openError = 'Enter Capsule ID, Mobile Number, and select the .cplock file.';
//       return;
//     }
//     if (!this.otpSent || !this.otpCode.trim()) {
//       this.openError = 'Please request and enter the 6-digit OTP first.';
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     this.isUnlocking = true;
//     this.openError = '';
//     this.closeViewer();

//     try {
//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode);
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());

//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           mobile_hash: mobileHash,
//           firebase_id_token: idToken,
//         }),
//       });

//       if (!res.ok) {
//         const msg = await res.text();
//         await this.ledgerService.incrementBlocked(capsuleId).catch(() => {});
//         throw new Error(msg || 'Access denied.');
//       }

//       const { half_b } = await res.json();
//       const envelopeJson = await this.selectedCplockFile.text();
//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, half_b);

//       await this.ledgerService.markOpened(capsuleId).catch(() => {});

//       this.openedDocName = decrypted.docName;
//       this.openedMimeType = decrypted.mimeType;
//       this.currentWatermarkText = `${decrypted.recipientName} • ${this.cryptoService.maskMobile(this.openMobile)} • ${new Date().toLocaleString()}`;
//       this.isDecrypted = true;

//       this.cdr.detectChanges();
//       await this.renderDecryptedBlob(decrypted.blob);
//       await this.loadRecords();
//     } catch (err: any) {
//       this.openError = err.message || 'Failed to verify OTP or unlock document.';
//     } finally {
//       this.isUnlocking = false;
//     }
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();

//     if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//       this.previewKind = 'pdf';
//       this.isPdf = true;
//       const arrayBuffer = await blob.arrayBuffer();
//       this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//       this.pdfDoc = await this.pdfLoadingTask.promise;
//       this.pdfTotalPages = this.pdfDoc.numPages;
//       this.pdfPage = 1;
//       await this.renderPdfPage(this.pdfPage);
//       return;
//     }

//     if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//       this.previewKind = 'image';
//       this.isPdf = false;
//       this.pdfTotalPages = 0;
//       this.drawImageCanvas(blob);
//       return;
//     }

//     if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const result = await mammoth.extractRawText({ arrayBuffer });
//       this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const wb = XLSX.read(arrayBuffer, { type: 'array' });
//       const lines: string[] = [];
//       for (const sheetName of wb.SheetNames) {
//         lines.push(`=== Sheet: ${sheetName} ===`);
//         const rows = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[sheetName], { header: 1 });
//         for (const row of rows) {
//           lines.push(row.map((cell) => String(cell ?? '')).join('  |  '));
//         }
//         lines.push('');
//       }
//       this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Spreadsheet Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (
//       blob.type.startsWith('text/') ||
//       blob.type === 'application/json' ||
//       /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)
//     ) {
//       const text = await blob.text();
//       this.setupPaginatedText(text || '(Empty text file)', `RAM Text Preview: ${this.openedDocName}`);
//       return;
//     }

//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrappedLines: string[] = [];
//     const maxChars = 90;

//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= maxChars) {
//         wrappedLines.push(rawLine);
//       } else {
//         for (let i = 0; i < rawLine.length; i += maxChars) {
//           wrappedLines.push(rawLine.slice(i, i + maxChars));
//         }
//       }
//     }

//     const linesPerPage = 38;
//     this.textPages = [];
//     for (let i = 0; i < wrappedLines.length; i += linesPerPage) {
//       const slice = wrappedLines.slice(i, i + linesPerPage);
//       this.textPages.push([headerTitle, '─'.repeat(70), ...slice]);
//     }
//     if (this.textPages.length === 0) {
//       this.textPages.push([headerTitle, '─'.repeat(70), '(No readable text found)']);
//     }

//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const lines = this.textPages[pageNum - 1] || [];
//     const width = 800;
//     const lineHeight = 22;
//     const height = Math.max(420, lines.length * lineHeight + 50);

//     canvas.width = width;
//     canvas.height = height;

//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, width, height);

//     lines.forEach((line, idx) => {
//       if (idx === 0) {
//         ctx.fillStyle = '#0B2545';
//         ctx.font = 'bold 14px Segoe UI, sans-serif';
//       } else if (idx === 1) {
//         ctx.fillStyle = '#cbd5e1';
//         ctx.font = '12px Consolas, monospace';
//       } else {
//         ctx.fillStyle = '#1e293b';
//         ctx.font = '13px Consolas, monospace';
//       }
//       ctx.fillText(line, 24, 34 + idx * lineHeight);
//     });

//     if (this.dynamicWatermark) {
//       this.applyWatermarkOverlay(ctx, width, height, this.currentWatermarkText);
//     }
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) {
//       this.openError = 'Canvas not ready — click Unlock & View Safely again.';
//       return;
//     }
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseViewport = page.getViewport({ scale: 1 });
//       const targetWidth = Math.min(baseViewport.width, 820);
//       const scale = (targetWidth / baseViewport.width) * 1.25;
//       const viewport = page.getViewport({ scale });

//       canvas.width = Math.floor(viewport.width);
//       canvas.height = Math.floor(viewport.height);

//       await page.render({
//         canvasContext: ctx,
//         viewport,
//         canvas,
//       } as any).promise;

//       if (this.dynamicWatermark) {
//         this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.currentWatermarkText);
//       }
//       this.cdr.detectChanges();
//     } catch (err: any) {
//       this.openError = err?.message || 'Could not render PDF page.';
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') {
//       await this.renderPdfPage(this.pdfPage);
//     } else if (this.previewKind === 'text-pages') {
//       this.renderTextPage(this.pdfPage);
//     }
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') {
//       await this.renderPdfPage(this.pdfPage);
//     } else if (this.previewKind === 'text-pages') {
//       this.renderTextPage(this.pdfPage);
//     }
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       const w = Math.min(img.naturalWidth || 720, 760);
//       const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//       canvas.width = w;
//       canvas.height = h;
//       ctx.drawImage(img, 0, 0, w, h);
//       if (this.dynamicWatermark) {
//         this.applyWatermarkOverlay(ctx, w, h, this.currentWatermarkText);
//       }
//       URL.revokeObjectURL(url);
//       this.cdr.detectChanges();
//     };
//     img.onerror = () => {
//       this.openError = 'Could not decode image bytes.';
//       URL.revokeObjectURL(url);
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);

//     ctx.fillStyle = '#ffffff';
//     ctx.font = 'bold 20px Segoe UI, sans-serif';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);

//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI, sans-serif';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}  •  Type: ${this.openedMimeType || 'binary/octet-stream'}`, 40, 168);
//     ctx.fillText('Binary archive/media format verified inside RAM.', 40, 206);

//     if (this.dynamicWatermark) {
//       this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.currentWatermarkText);
//     }
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(
//     ctx: CanvasRenderingContext2D,
//     width: number,
//     height: number,
//     text: string
//   ): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 16px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 80) {
//       for (let x = -width; x < width; x += 360) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfPage = 1;
//     this.pdfTotalPages = 0;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     this.currentWatermarkText = '';
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (canvas) {
//       const ctx = canvas.getContext('2d');
//       ctx?.clearRect(0, 0, canvas.width, canvas.height);
//     }
//   }

//   // --- TAB 4: ALERTS & VAULT ---
//   async panicRevokeAll(): Promise<void> {
//     for (const rec of this.activeCapsules) {
//       try {
//         const res = await fetch(`${this.API_URL}/api/capsules/${rec.capsule_id}/revoke`, {
//           method: 'POST',
//         });
//         this.inboxRelay.deleteFromInbox(rec.capsule_id).catch(() => {});
//         if (res.ok) {
//           const receipt: BurnReceipt = await res.json();
//           await this.ledgerService.saveBurnReceipt(rec.capsule_id, 'Revoked', receipt);
//         }
//       } catch {
//         // Ignore individual revoke errors during panic sweep
//       }
//     }
//     this.closeViewer();
//     this.clearLastShare();
//     await this.loadRecords();
//     this.statusMessage = 'Panic Revoke complete: all active Half B keys & inbox capsules wiped.';
//   }

//   exportLedger(): void {
//     const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   printViaPangoShield(): void {
//     window.open('https://print.bharatonlinesafetyservices.com', '_blank', 'noopener,noreferrer');
//   }
// }



// import {
//   Component,
//   OnInit,
//   OnDestroy,
//   HostListener,
//   ViewChild,
//   ElementRef,
//   ChangeDetectorRef,
// } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';

// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// interface ToastMessage {
//   id: number;
//   text: string;
//   type: 'success' | 'error' | 'info';
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit, OnDestroy {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   isDragOver = false;

//   // Live clock for ticking countdowns & watermark refresh
//   nowMs = Date.now();
//   private tickInterval: any;
//   private watermarkInterval: any;
//   private shareAutoClearTimeout: any;

//   // Toast notifications
//   toasts: ToastMessage[] = [];
//   private toastCounter = 0;

//   // Tab 1: Send & Lock + App-to-App Share
//   selectedFile: File | null = null;
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   ttlMinutes = 60;
//   dynamicWatermark = true;
//   oneTimeView = true;
//   isLocking = false;
//   lastCapsuleId = '';
//   lastCplockFile: File | null = null;
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';

//   // Tab 2: My Records (Persistent via Firestore + Audit Trail)
//   records: RecordEntry[] = [];
//   isLoadingRecords = false;
//   expandedAuditId: string | null = null;

//   // Tab 3: Open a File (Protected Viewer + OTP + Universal Preview + Inbox)
//   openCapsuleId = '';
//   openMobile = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   isDecrypted = false;
//   isBlurred = false;
//   openedDocName = '';
//   openedMimeType = '';
//   openedExpiresAt = '';
//   openedViewCount = 1;
//   openedOneTime = false;

//   // CipherLock-to-CipherLock Inbox (Receiver)
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   isFetchingChunks = false;
//   chunkProgressText = '';
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Pagination state (shared across PDF, DOCX, XLSX, TXT in volatile RAM)
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   currentRecipientLabel = '';
//   private currentImageBlob: Blob | null = null;
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     this.loadRecords();

//     // Live 1-second timer for ticking countdowns in My Records & Viewer Badge
//     this.tickInterval = setInterval(() => {
//       this.nowMs = Date.now();
//     }, 1000);

//     // Pre-fill Capsule ID if opened from a shared link (?id=cp_...)
//     const params = new URLSearchParams(window.location.search);
//     const sharedId = params.get('id')?.trim();
//     if (sharedId) {
//       this.activeTab = 'open';
//       this.openCapsuleId = sharedId;
//       this.showToast(`Capsule ID ${sharedId} pre-filled from link.`, 'info');
//     }
//   }

//   ngOnDestroy(): void {
//     if (this.tickInterval) clearInterval(this.tickInterval);
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//   }

//   // --- TOAST NOTIFICATIONS ---
//   showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
//     const id = ++this.toastCounter;
//     this.toasts.push({ id, text, type });
//     this.cdr.detectChanges();
//     setTimeout(() => {
//       this.toasts = this.toasts.filter((t) => t.id !== id);
//       this.cdr.detectChanges();
//     }, 4000);
//   }

//   dismissToast(id: number): void {
//     this.toasts = this.toasts.filter((t) => t.id !== id);
//   }

//   // --- LIVE DASHBOARD KPI GETTERS ---
//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter(
//       (r) =>
//         (r.status === 'Active' || r.status === 'Opened') &&
//         new Date(r.expires_at).getTime() > this.nowMs
//     );
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => r.blocked_attempts > 0);
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     if (!q) return this.records;
//     return this.records.filter(
//       (r) =>
//         r.doc_name.toLowerCase().includes(q) ||
//         r.recipient_name.toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         r.purpose_note.toLowerCase().includes(q)
//     );
//   }

//   get recentRecords(): RecordEntry[] {
//     return this.filteredRecords.slice(0, 5);
//   }

//   isRecordExpired(rec: RecordEntry): boolean {
//     if (rec.status === 'Revoked' || rec.status === 'Expired') return true;
//     return new Date(rec.expires_at).getTime() <= this.nowMs;
//   }

//   getInitials(name: string): string {
//     if (!name) return 'CL';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const totalSecs = Math.floor(diffMs / 1000);
//     const hrs = Math.floor(totalSecs / 3600);
//     const mins = Math.floor((totalSecs % 3600) / 60);
//     const secs = totalSecs % 60;
//     if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
//     if (hrs > 0) return `${hrs}h ${mins}m`;
//     return `${mins}m ${secs.toString().padStart(2, '0')}s`;
//   }

//   get viewerExpiresLabel(): string {
//     if (!this.openedExpiresAt) return 'Active';
//     const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
//   }

//   // --- ANTI-LEAK & KEYBOARD SHORTCUT LISTENERS ---
//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:beforeunload', ['$event'])
//   onBeforeUnload(event: BeforeUnloadEvent): void {
//     if (this.lastCplockFile) {
//       event.preventDefault();
//       event.returnValue = '';
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;

//     if (event.key === 'Escape') {
//       this.closeViewer();
//       this.showToast('Viewer closed & RAM wiped.', 'info');
//       return;
//     }
//     if (event.key === 'ArrowLeft' && this.isPdf) {
//       event.preventDefault();
//       this.prevPdfPage();
//       return;
//     }
//     if (event.key === 'ArrowRight' && this.isPdf) {
//       event.preventDefault();
//       this.nextPdfPage();
//       return;
//     }
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
//     }
//   }

//   // --- DRAG & DROP / FILE PICKER ---
//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedFile = input.files[0];
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
//       this.selectedFile = event.dataTransfer.files[0];
//     }
//   }

//   // --- COPY HELPERS ---
//   async copyText(value: string, label = 'Capsule ID'): Promise<void> {
//     try {
//       await navigator.clipboard.writeText(value);
//       this.showToast(`${label} copied: ${value}`, 'success');
//     } catch {
//       this.showToast(`Could not copy ${label} automatically.`, 'error');
//     }
//   }

//   toggleAuditTrail(capsuleId: string): void {
//     this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
//   }

//   // --- TAB 1: LOCK & PREPARE APP-TO-APP SHARE (INSTANT UI) ---
//   async lockAndSend(): Promise<void> {
//     if (!this.selectedFile || !this.recipientName.trim() || !this.mobile.trim()) {
//       this.showToast('Please select a file and enter both recipient name and mobile number.', 'error');
//       return;
//     }

//     this.isLocking = true;
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.showToast('Encrypting file inside browser RAM...', 'info');

//     try {
//       const originalName = this.selectedFile.name;
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';
//       const isOneTime = this.oneTimeView;

//       const split = await this.cryptoService.encryptAndSplit(
//         this.selectedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       const res = await fetch(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes),
//           one_time_view: isOneTime,
//         }),
//       });

//       if (!res.ok) throw new Error('Could not reach Rust backend on Render.');

//       const data = await res.json();
//       const capsuleId = data.capsule_id;

//       // Show App-to-App Share card IMMEDIATELY
//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
//       const shareFilename = `${safeName}_${capsuleId}.cplock`;
//       this.lastCapsuleId = capsuleId;
//       this.openCapsuleId = capsuleId;
//       this.lastCplockFile = new File([split.envelopeJson], shareFilename, {
//         type: 'application/octet-stream',
//       });

//       // Auto-clear in-memory .cplock after 5 minutes for hygiene
//       if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//       this.shareAutoClearTimeout = setTimeout(() => {
//         this.clearLastShare();
//         this.showToast('In-memory .cplock cleared after 5 minutes for security.', 'info');
//       }, 5 * 60 * 1000);

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         `Open securely with your mobile OTP:\n${this.shareLink}\n\n` +
//         `(Select the attached .cplock file when opening, or check your CipherLock Inbox.)`;

//       this.selectedFile = null;
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.isLocking = false;
//       this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');
//       this.cdr.detectChanges();

//       // Background: persist ledger + deliver to Firestore Inbox Relay
//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           open_count: 0,
//           blocked_attempts: 0,
//           one_time_view: isOneTime,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() =>
//           this.inboxRelay.sendToInbox(
//             {
//               capsule_id: capsuleId,
//               doc_name: originalName,
//               recipient_name: recipientName,
//               masked_mobile: split.maskedMobile,
//               recipient_mobile_hash: split.mobileHash,
//               purpose_note: purpose,
//               expires_at: data.expires_at,
//             },
//             split.envelopeJson
//           )
//         )
//         .then(() => this.ledgerService.appendAuditEvent(capsuleId, 'Delivered to Inbox', 'Encrypted chunks stored in CipherLock Inbox'))
//         .then(() => this.loadRecords())
//         .catch(() => {});
//     } catch (err: any) {
//       this.showToast(err.message || 'Something went wrong while locking the file.', 'error');
//       this.isLocking = false;
//     }
//   }

//   openInCipherLock(): void {
//     if (!this.lastCplockFile || !this.lastCapsuleId) return;
//     this.activeTab = 'open';
//     this.openCapsuleId = this.lastCapsuleId;
//     this.selectedCplockFile = this.lastCplockFile;
//     this.otpStatus = '';
//     this.showToast('Capsule loaded directly into Open a File.', 'info');
//     this.cdr.detectChanges();
//   }

//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = navigator as any;
//     const shareData = {
//       title: `CipherLock Capsule (${this.lastCapsuleId})`,
//       text: this.shareMessageText,
//       files: [this.lastCplockFile],
//     };

//     try {
//       if (nav.canShare && nav.canShare({ files: [this.lastCplockFile] })) {
//         await nav.share(shareData);
//         this.showToast('Shared via app!', 'success');
//         return;
//       }

//       if (nav.share) {
//         this.downloadLastCplock();
//         await nav.share({ title: shareData.title, text: shareData.text });
//         this.shareHint = 'Link shared via app & .cplock downloaded to attach manually.';
//         return;
//       }
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return;
//     }

//     this.downloadLastCplock();
//     await this.copyShareMessage();
//     this.shareHint = 'Native file sharing unavailable on this browser — .cplock downloaded & message copied!';
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     const url = URL.createObjectURL(this.lastCplockFile);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = this.lastCplockFile.name;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       this.showToast('Share link & Capsule ID copied!', 'success');
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.showToast('Could not copy automatically.', 'error');
//     }
//   }

//   clearLastShare(): void {
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     this.lastCplockFile = null;
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords();

//       // Background auto-expiry cleanup of expired inbox chunks
//       this.inboxRelay.cleanupExpiredInbox().catch(() => {});

//       try {
//         const res = await fetch(`${this.API_URL}/api/records`);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));

//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {
//         // Render may be sleeping — Firestore still serves the persistent ledger
//       }

//       this.records = firestoreList;
//     } catch (err) {
//       console.error('Firestore load failed:', err);
//     } finally {
//       this.isLoadingRecords = false;
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, {
//         method: 'POST',
//       });
//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       if (res.ok) {
//         const receipt: BurnReceipt = await res.json();
//         await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//         await this.loadRecords();
//         this.showToast(`Capsule ${capsuleId} revoked & burned.`, 'success');
//       }
//     } catch {
//       this.showToast('Failed to revoke capsule.', 'error');
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `burn-receipt-${rec.capsule_id}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 3: OPEN A FILE + INBOX + REAL OTP + UNIVERSAL PREVIEW ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first to check your Inbox.', 'error');
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.showToast(err?.message || 'Could not load CipherLock Inbox.', 'error');
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     if (this.isFetchingChunks) return;
//     this.openCapsuleId = item.capsule_id;
//     this.isFetchingChunks = true;
//     this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
//     this.inboxStatus = '';
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks,
//         (loaded, total) => {
//           this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
//           this.cdr.detectChanges();
//         }
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       this.inboxStatus = `Loaded "${item.doc_name}" directly from CipherLock Inbox — verify your OTP below.`;
//       this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to load encrypted capsule.', 'error');
//     } finally {
//       this.isFetchingChunks = false;
//       this.chunkProgressText = '';
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedCplockFile = input.files[0];
//       const match = this.selectedCplockFile.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first.', 'error');
//       return;
//     }
//     this.isSendingOtp = true;
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//       this.showToast('OTP sent via SMS.', 'success');
//     } catch (err: any) {
//       this.showToast(err.message || 'Failed to send OTP.', 'error');
//     } finally {
//       this.isSendingOtp = false;
//     }
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
//       this.showToast('Enter Capsule ID, Mobile Number, and select the .cplock file.', 'error');
//       return;
//     }
//     if (!this.otpSent || !this.otpCode.trim()) {
//       this.showToast('Please request and enter the 6-digit OTP first.', 'error');
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     this.isUnlocking = true;
//     this.closeViewer();

//     try {
//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode);
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());

//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           mobile_hash: mobileHash,
//           firebase_id_token: idToken,
//         }),
//       });

//       if (!res.ok) {
//         const msg = await res.text();
//         await this.ledgerService.incrementBlocked(capsuleId, msg || 'Access denied').catch(() => {});
//         throw new Error(msg || 'Access denied.');
//       }

//       const unlockData = await res.json();
//       const envelopeJson = await this.selectedCplockFile.text();
//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, unlockData.half_b);

//       const masked = this.cryptoService.maskMobile(this.openMobile);
//       await this.ledgerService.markOpened(capsuleId, masked).catch(() => {});

//       const matchedRec = this.records.find((r) => r.capsule_id === capsuleId);
//       this.openedDocName = decrypted.docName;
//       this.openedMimeType = decrypted.mimeType;
//       this.openedExpiresAt = matchedRec?.expires_at || '';
//       this.openedViewCount = (matchedRec?.open_count || 0) + 1;
//       this.openedOneTime = !!matchedRec?.one_time_view;
//       this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
//       this.isDecrypted = true;

//       this.cdr.detectChanges();
//       await this.renderDecryptedBlob(decrypted.blob);
//       this.startLiveWatermarkRefresh();
//       await this.loadRecords();
//       this.showToast('Document decrypted safely in RAM.', 'success');
//     } catch (err: any) {
//       this.showToast(err.message || 'Failed to verify OTP or unlock document.', 'error');
//     } finally {
//       this.isUnlocking = false;
//     }
//   }

//   private get liveWatermarkText(): string {
//     const deviceHint = navigator.platform || 'Web';
//     return `${this.currentRecipientLabel} • ${deviceHint} • ${new Date().toLocaleTimeString()}`;
//   }

//   private startLiveWatermarkRefresh(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     this.watermarkInterval = setInterval(() => {
//       if (!this.isDecrypted || !this.dynamicWatermark) return;
//       if (this.previewKind === 'pdf') {
//         this.renderPdfPage(this.pdfPage);
//       } else if (this.previewKind === 'text-pages') {
//         this.renderTextPage(this.pdfPage);
//       } else if (this.previewKind === 'image' && this.currentImageBlob) {
//         this.drawImageCanvas(this.currentImageBlob);
//       }
//     }, 60_000); // Update timestamped watermark every minute
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();

//     if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//       this.previewKind = 'pdf';
//       this.isPdf = true;
//       const arrayBuffer = await blob.arrayBuffer();
//       this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//       this.pdfDoc = await this.pdfLoadingTask.promise;
//       this.pdfTotalPages = this.pdfDoc.numPages;
//       this.pdfPage = 1;
//       await this.renderPdfPage(this.pdfPage);
//       return;
//     }

//     if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//       this.previewKind = 'image';
//       this.isPdf = false;
//       this.pdfTotalPages = 0;
//       this.currentImageBlob = blob;
//       this.drawImageCanvas(blob);
//       return;
//     }

//     if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const result = await mammoth.extractRawText({ arrayBuffer });
//       this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const wb = XLSX.read(arrayBuffer, { type: 'array' });
//       const lines: string[] = [];
//       for (const sheetName of wb.SheetNames) {
//         lines.push(`=== Sheet: ${sheetName} ===`);
//         const rows = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[sheetName], { header: 1 });
//         for (const row of rows) {
//           lines.push(row.map((cell) => String(cell ?? '')).join('  |  '));
//         }
//         lines.push('');
//       }
//       this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Spreadsheet Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (
//       blob.type.startsWith('text/') ||
//       blob.type === 'application/json' ||
//       /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)
//     ) {
//       const text = await blob.text();
//       this.setupPaginatedText(text || '(Empty text file)', `RAM Text Preview: ${this.openedDocName}`);
//       return;
//     }

//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrappedLines: string[] = [];
//     const maxChars = 90;

//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= maxChars) {
//         wrappedLines.push(rawLine);
//       } else {
//         for (let i = 0; i < rawLine.length; i += maxChars) {
//           wrappedLines.push(rawLine.slice(i, i + maxChars));
//         }
//       }
//     }

//     const linesPerPage = 38;
//     this.textPages = [];
//     for (let i = 0; i < wrappedLines.length; i += linesPerPage) {
//       const slice = wrappedLines.slice(i, i + linesPerPage);
//       this.textPages.push([headerTitle, '─'.repeat(70), ...slice]);
//     }
//     if (this.textPages.length === 0) {
//       this.textPages.push([headerTitle, '─'.repeat(70), '(No readable text found)']);
//     }

//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const lines = this.textPages[pageNum - 1] || [];
//     const width = 800;
//     const lineHeight = 22;
//     const height = Math.max(420, lines.length * lineHeight + 50);

//     canvas.width = width;
//     canvas.height = height;

//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, width, height);

//     lines.forEach((line, idx) => {
//       if (idx === 0) {
//         ctx.fillStyle = '#0B2545';
//         ctx.font = 'bold 14px Segoe UI, sans-serif';
//       } else if (idx === 1) {
//         ctx.fillStyle = '#cbd5e1';
//         ctx.font = '12px Consolas, monospace';
//       } else {
//         ctx.fillStyle = '#1e293b';
//         ctx.font = '13px Consolas, monospace';
//       }
//       ctx.fillText(line, 24, 34 + idx * lineHeight);
//     });

//     if (this.dynamicWatermark) {
//       this.applyWatermarkOverlay(ctx, width, height, this.liveWatermarkText);
//     }
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseViewport = page.getViewport({ scale: 1 });
//       const targetWidth = Math.min(baseViewport.width, 820);
//       const scale = (targetWidth / baseViewport.width) * 1.25;
//       const viewport = page.getViewport({ scale });

//       canvas.width = Math.floor(viewport.width);
//       canvas.height = Math.floor(viewport.height);

//       await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;

//       if (this.dynamicWatermark) {
//         this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       }
//       this.cdr.detectChanges();
//     } catch (err: any) {
//       this.showToast(err?.message || 'Could not render PDF page.', 'error');
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       const w = Math.min(img.naturalWidth || 720, 760);
//       const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//       canvas.width = w;
//       canvas.height = h;
//       ctx.drawImage(img, 0, 0, w, h);
//       if (this.dynamicWatermark) {
//         this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
//       }
//       URL.revokeObjectURL(url);
//       this.cdr.detectChanges();
//     };
//     img.onerror = () => {
//       this.showToast('Could not decode image bytes.', 'error');
//       URL.revokeObjectURL(url);
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);

//     ctx.fillStyle = '#ffffff';
//     ctx.font = 'bold 20px Segoe UI, sans-serif';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);

//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI, sans-serif';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}  •  Type: ${this.openedMimeType || 'binary/octet-stream'}`, 40, 168);
//     ctx.fillText('Binary archive/media format verified inside RAM.', 40, 206);

//     if (this.dynamicWatermark) {
//       this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     }
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(
//     ctx: CanvasRenderingContext2D,
//     width: number,
//     height: number,
//     text: string
//   ): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 15px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 84) {
//       for (let x = -width; x < width; x += 390) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.currentImageBlob = null;
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfPage = 1;
//     this.pdfTotalPages = 0;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (canvas) {
//       const ctx = canvas.getContext('2d');
//       ctx?.clearRect(0, 0, canvas.width, canvas.height);
//     }
//   }

//   // --- TAB 4: ALERTS & VAULT ---
//   async panicRevokeAll(): Promise<void> {
//     for (const rec of this.activeCapsules) {
//       try {
//         const res = await fetch(`${this.API_URL}/api/capsules/${rec.capsule_id}/revoke`, {
//           method: 'POST',
//         });
//         this.inboxRelay.deleteFromInbox(rec.capsule_id).catch(() => {});
//         if (res.ok) {
//           const receipt: BurnReceipt = await res.json();
//           await this.ledgerService.saveBurnReceipt(rec.capsule_id, 'Revoked', receipt);
//         }
//       } catch {
//         // Ignore individual revoke errors during panic sweep
//       }
//     }
//     this.closeViewer();
//     this.clearLastShare();
//     await this.loadRecords();
//     this.showToast('Panic Revoke complete: all active Half B keys & inbox capsules wiped.', 'success');
//   }

//   exportLedger(): void {
//     const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   printViaPangoShield(): void {
//     window.open('https://print.bharatonlinesafetyservices.com', '_blank', 'noopener,noreferrer');
//   }
// }


// import {
//   Component,
//   OnInit,
//   OnDestroy,
//   HostListener,
//   ViewChild,
//   ElementRef,
//   ChangeDetectorRef,
// } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';

// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// interface ToastMessage {
//   id: number;
//   text: string;
//   type: 'success' | 'error' | 'info';
// }

// interface SecurityIncident {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   timestamp: string;
//   detail: string;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit, OnDestroy {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   recordFilter: 'all' | 'active' | 'opened' | 'expired' | 'revoked' = 'all';
//   isDragOver = false;

//   // Live clock for ticking countdowns & watermark refresh
//   nowMs = Date.now();
//   private tickInterval: any;
//   private watermarkInterval: any;
//   private shareAutoClearTimeout: any;

//   // Toast notifications
//   toasts: ToastMessage[] = [];
//   private toastCounter = 0;

//   // Tab 1: Send & Lock + App-to-App Share
//   selectedFile: File | null = null;
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   ttlMinutes = 60;
//   dynamicWatermark = true;
//   oneTimeView = true;
//   isLocking = false;
//   lastCapsuleId = '';
//   lastRecipientLabel = '';
//   lastCplockFile: File | null = null;
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';
//   inboxDeliveryStatus: 'idle' | 'sending' | 'delivered' | 'failed' = 'idle';

//   // Tab 2: My Records (Persistent via Firestore + Audit Trail)
//   records: RecordEntry[] = [];
//   isLoadingRecords = false;
//   expandedAuditId: string | null = null;

//   // Tab 3: Open a File (Receiver Only)
//   openCapsuleId = '';
//   openMobile = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   isDecrypted = false;
//   isBlurred = false;
//   openedDocName = '';
//   openedMimeType = '';
//   openedExpiresAt = '';
//   openedViewCount = 1;
//   openedOneTime = false;
//   currentRecipientLabel = '';

//   // Tab 4: Alerts & Vault
//   confirmPanic = false;
//   isPanicRevoking = false;

//   // CipherLock-to-CipherLock Inbox (Receiver)
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   isFetchingChunks = false;
//   chunkProgressText = '';
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Pagination state (shared across PDF, DOCX, XLSX, TXT in volatile RAM)
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentImageBlob: Blob | null = null;
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     this.loadRecords();

//     // Live 1-second timer for ticking countdowns
//     this.tickInterval = setInterval(() => {
//       this.nowMs = Date.now();
//     }, 1000);

//     // Pre-fill Capsule ID if opened from a shared link (?id=cp_...)
//     const params = new URLSearchParams(window.location.search);
//     const sharedId = params.get('id')?.trim();
//     if (sharedId) {
//       this.activeTab = 'open';
//       this.openCapsuleId = sharedId;
//       this.showToast(`Capsule ID ${sharedId} pre-filled from link.`, 'info');
//     }
//   }

//   ngOnDestroy(): void {
//     if (this.tickInterval) clearInterval(this.tickInterval);
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//   }

//   // --- TOAST NOTIFICATIONS ---
//   showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
//     const id = ++this.toastCounter;
//     this.toasts.push({ id, text, type });
//     this.cdr.detectChanges();
//     setTimeout(() => {
//       this.toasts = this.toasts.filter((t) => t.id !== id);
//       this.cdr.detectChanges();
//     }, 4500);
//   }

//   dismissToast(id: number): void {
//     this.toasts = this.toasts.filter((t) => t.id !== id);
//   }

//   // --- EFFECTIVE STATUS & KPI GETTERS ---
//   getEffectiveStatus(rec: RecordEntry): 'Active' | 'Opened' | 'Revoked' | 'Expired' {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     if (new Date(rec.expires_at).getTime() <= this.nowMs) return 'Expired';
//     return rec.status;
//   }

//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter(
//       (r) => this.getEffectiveStatus(r) === 'Active' || this.getEffectiveStatus(r) === 'Opened'
//     );
//   }

//   get expiredCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Expired');
//   }

//   get revokedCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Revoked');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => (r.blocked_attempts || 0) > 0);
//   }

//   get securityIncidents(): SecurityIncident[] {
//     const incidents: SecurityIncident[] = [];
//     for (const rec of this.records) {
//       const blockedEvents = (rec.audit_trail || []).filter((e) =>
//         e.event.toLowerCase().includes('blocked')
//       );
//       if (blockedEvents.length > 0) {
//         for (const ev of blockedEvents) {
//           incidents.push({
//             capsule_id: rec.capsule_id,
//             doc_name: rec.doc_name,
//             recipient_name: rec.recipient_name,
//             masked_mobile: rec.masked_mobile,
//             timestamp: ev.timestamp,
//             detail: ev.detail || 'Wrong mobile number or invalid OTP',
//           });
//         }
//       } else if ((rec.blocked_attempts || 0) > 0) {
//         incidents.push({
//           capsule_id: rec.capsule_id,
//           doc_name: rec.doc_name,
//           recipient_name: rec.recipient_name,
//           masked_mobile: rec.masked_mobile,
//           timestamp: rec.created_at,
//           detail: `${rec.blocked_attempts} unauthorized attempt(s) blocked`,
//         });
//       }
//     }
//     return incidents.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
//   }

//   get vaultHealthLabel(): string {
//     if (this.totalBlockedAttempts === 0) return 'Optimal';
//     if (this.totalBlockedAttempts <= 3) return 'Elevated';
//     return 'High Alert';
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     return this.records.filter((r) => {
//       const eff = this.getEffectiveStatus(r).toLowerCase();
//       const matchesFilter = this.recordFilter === 'all' || eff === this.recordFilter;
//       if (!matchesFilter) return false;
//       if (!q) return true;
//       return (
//         r.doc_name.toLowerCase().includes(q) ||
//         r.recipient_name.toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         r.purpose_note.toLowerCase().includes(q)
//       );
//     });
//   }

//   isRecordExpired(rec: RecordEntry): boolean {
//     const s = this.getEffectiveStatus(rec);
//     return s === 'Revoked' || s === 'Expired';
//   }

//   getInitials(name: string): string {
//     if (!name) return 'CL';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     const s = this.getEffectiveStatus(rec);
//     if (s === 'Revoked') return 'Revoked';
//     if (s === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const totalSecs = Math.floor(diffMs / 1000);
//     const hrs = Math.floor(totalSecs / 3600);
//     const mins = Math.floor((totalSecs % 3600) / 60);
//     const secs = totalSecs % 60;
//     if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
//     if (hrs > 0) return `${hrs}h ${mins}m`;
//     return `${mins}m ${secs.toString().padStart(2, '0')}s`;
//   }

//   get viewerExpiresLabel(): string {
//     if (!this.openedExpiresAt) return 'Active';
//     const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
//   }

//   // --- ANTI-LEAK & KEYBOARD SHORTCUT LISTENERS ---
//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:beforeunload', ['$event'])
//   onBeforeUnload(event: BeforeUnloadEvent): void {
//     if (this.lastCplockFile) {
//       event.preventDefault();
//       event.returnValue = '';
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;

//     if (event.key === 'Escape') {
//       this.closeViewer();
//       this.showToast('Viewer closed & RAM wiped.', 'info');
//       return;
//     }
//     if (event.key === 'ArrowLeft' && this.isPdf) {
//       event.preventDefault();
//       this.prevPdfPage();
//       return;
//     }
//     if (event.key === 'ArrowRight' && this.isPdf) {
//       event.preventDefault();
//       this.nextPdfPage();
//       return;
//     }
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
//     }
//   }

//   // --- DRAG & DROP / FILE PICKER ---
//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedFile = input.files[0];
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
//       this.selectedFile = event.dataTransfer.files[0];
//     }
//   }

//   // --- COPY & AUDIT HELPERS ---
//   async copyText(value: string, label = 'Capsule ID'): Promise<void> {
//     try {
//       await navigator.clipboard.writeText(value);
//       this.showToast(`${label} copied: ${value}`, 'success');
//     } catch {
//       this.showToast(`Could not copy ${label} automatically.`, 'error');
//     }
//   }

//   toggleAuditTrail(capsuleId: string): void {
//     this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
//   }

//   jumpToRecordAudit(capsuleId: string): void {
//     this.activeTab = 'records';
//     this.recordFilter = 'all';
//     this.searchQuery = capsuleId;
//     this.expandedAuditId = capsuleId;
//   }

//   // --- TAB 1: LOCK & PREPARE SHARE (SENDER ONLY) ---
//   async lockAndSend(): Promise<void> {
//     if (!this.selectedFile || !this.recipientName.trim() || !this.mobile.trim()) {
//       this.showToast('Please select a file and enter both recipient name and mobile number.', 'error');
//       return;
//     }

//     this.isLocking = true;
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'sending';
//     this.showToast('Encrypting file inside browser RAM...', 'info');

//     try {
//       const originalName = this.selectedFile.name;
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';
//       const isOneTime = this.oneTimeView;

//       const split = await this.cryptoService.encryptAndSplit(
//         this.selectedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       const res = await fetch(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes),
//           one_time_view: isOneTime,
//         }),
//       });

//       if (!res.ok) throw new Error('Could not reach Rust backend on Render.');

//       const data = await res.json();
//       const capsuleId = data.capsule_id;

//       // Show Share Card IMMEDIATELY
//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
//       const shareFilename = `${safeName}_${capsuleId}.cplock`;
//       this.lastCapsuleId = capsuleId;
//       this.lastRecipientLabel = `${recipientName} (${split.maskedMobile})`;
//       this.lastCplockFile = new File([split.envelopeJson], shareFilename, {
//         type: 'application/octet-stream',
//       });

//       if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//       this.shareAutoClearTimeout = setTimeout(() => {
//         this.clearLastShare();
//         this.showToast('In-memory .cplock cleared after 5 minutes for security.', 'info');
//       }, 5 * 60 * 1000);

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         `Open securely with your mobile OTP:\n${this.shareLink}\n\n` +
//         `(Select the attached .cplock file or open your CipherLock Inbox.)`;

//       this.selectedFile = null;
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.isLocking = false;
//       this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');
//       this.cdr.detectChanges();

//       // Background: persist ledger + deliver to Recipient's CipherLock Inbox
//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           open_count: 0,
//           blocked_attempts: 0,
//           one_time_view: isOneTime,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() =>
//           this.inboxRelay.sendToInbox(
//             {
//               capsule_id: capsuleId,
//               doc_name: originalName,
//               recipient_name: recipientName,
//               masked_mobile: split.maskedMobile,
//               recipient_mobile_hash: split.mobileHash,
//               purpose_note: purpose,
//               expires_at: data.expires_at,
//             },
//             split.envelopeJson
//           )
//         )
//         .then(() => {
//           this.inboxDeliveryStatus = 'delivered';
//           return this.ledgerService.appendAuditEvent(
//             capsuleId,
//             'Delivered to Inbox',
//             `Encrypted chunks queued for ${recipientName} (${split.maskedMobile})`
//           );
//         })
//         .then(() => this.loadRecords())
//         .catch(() => {
//           this.inboxDeliveryStatus = 'failed';
//           this.cdr.detectChanges();
//         });
//     } catch (err: any) {
//       this.showToast(err.message || 'Something went wrong while locking the file.', 'error');
//       this.inboxDeliveryStatus = 'idle';
//       this.isLocking = false;
//     }
//   }

//   // Sender-side CipherLock → CipherLock delivery confirmation (does NOT open "Open a File")
//   async notifyCipherLockRecipient(): Promise<void> {
//     if (!this.lastCapsuleId) return;
//     if (this.inboxDeliveryStatus === 'sending') {
//       this.showToast('Still delivering encrypted capsule to recipient Inbox...', 'info');
//       return;
//     }
//     if (this.inboxDeliveryStatus === 'failed') {
//       this.showToast('Inbox delivery failed earlier. Use "Share via App" or Download .cplock.', 'error');
//       return;
//     }
//     await this.copyShareMessage();
//     this.shareHint = `Delivered to ${this.lastRecipientLabel}'s CipherLock Inbox! Share the copied ID/link — they open it from their own "Open a File → Check Inbox".`;
//     this.cdr.detectChanges();
//   }

//   // Strictly calls device native Share Sheet (shows only apps installed on the user's device)
//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = navigator as any;
//     const shareData = {
//       title: `CipherLock Capsule (${this.lastCapsuleId})`,
//       text: this.shareMessageText,
//       files: [this.lastCplockFile],
//     };

//     try {
//       if (nav.canShare && nav.canShare({ files: [this.lastCplockFile] })) {
//         await nav.share(shareData);
//         this.showToast('Opened device share sheet.', 'success');
//         return;
//       }
//       if (nav.share) {
//         this.downloadLastCplock();
//         await nav.share({ title: shareData.title, text: shareData.text });
//         this.shareHint = 'Opened device share sheet for the link & downloaded .cplock to attach.';
//         return;
//       }
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return;
//     }

//     this.downloadLastCplock();
//     await this.copyShareMessage();
//     this.shareHint = 'Your browser does not support a native app share sheet — .cplock downloaded & message copied!';
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     const url = URL.createObjectURL(this.lastCplockFile);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = this.lastCplockFile.name;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       this.showToast('Capsule ID & link copied!', 'success');
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.showToast('Could not copy automatically.', 'error');
//     }
//   }

//   clearLastShare(): void {
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     this.lastCplockFile = null;
//     this.lastRecipientLabel = '';
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'idle';
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords();

//       // Background auto-expiry cleanup of expired inbox chunks
//       this.inboxRelay.cleanupExpiredInbox().catch(() => {});

//       try {
//         const res = await fetch(`${this.API_URL}/api/records`);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));

//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {
//         // Render may be sleeping — Firestore still serves the persistent ledger
//       }

//       this.records = firestoreList;
//     } catch (err) {
//       console.error('Firestore load failed:', err);
//     } finally {
//       this.isLoadingRecords = false;
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, {
//         method: 'POST',
//       });
//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       if (res.ok) {
//         const receipt: BurnReceipt = await res.json();
//         await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//         await this.loadRecords();
//         this.showToast(`Capsule ${capsuleId} revoked & burned.`, 'success');
//       } else {
//         // Even if Render already restarted/expired, record revocation in Firestore
//         const fallbackReceipt: BurnReceipt = {
//           capsule_id: capsuleId,
//           destroyed_at: new Date().toISOString(),
//           reason: 'Manually revoked (RAM already cleared)',
//         };
//         await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', fallbackReceipt);
//         await this.loadRecords();
//         this.showToast(`Capsule ${capsuleId} marked Revoked & inbox wiped.`, 'info');
//       }
//     } catch {
//       this.showToast('Failed to revoke capsule.', 'error');
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `burn-receipt-${rec.capsule_id}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 3: OPEN A FILE (RECEIVER) ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first to check your Inbox.', 'error');
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.showToast(err?.message || 'Could not load CipherLock Inbox.', 'error');
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     if (this.isFetchingChunks) return;
//     this.openCapsuleId = item.capsule_id;
//     this.isFetchingChunks = true;
//     this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
//     this.inboxStatus = '';
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks,
//         (loaded, total) => {
//           this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
//           this.cdr.detectChanges();
//         }
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       this.inboxStatus = `Loaded "${item.doc_name}" directly from CipherLock Inbox — verify your OTP below.`;
//       this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to load encrypted capsule.', 'error');
//     } finally {
//       this.isFetchingChunks = false;
//       this.chunkProgressText = '';
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedCplockFile = input.files[0];
//       const match = this.selectedCplockFile.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first.', 'error');
//       return;
//     }
//     this.isSendingOtp = true;
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//       this.showToast('OTP sent via SMS.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to send OTP. Refresh page if reCAPTCHA expired.', 'error');
//       this.otpSent = false;
//     } finally {
//       this.isSendingOtp = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
//       this.showToast('Enter Capsule ID, Mobile Number, and load or select the .cplock file.', 'error');
//       return;
//     }
//     if (!this.otpSent || !this.otpCode.trim()) {
//       this.showToast('Please request and enter the 6-digit OTP first.', 'error');
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     this.isUnlocking = true;
//     this.closeViewer();

//     try {
//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode);
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());

//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           mobile_hash: mobileHash,
//           firebase_id_token: idToken,
//         }),
//       });

//       if (!res.ok) {
//         const msg = await res.text();
//         await this.ledgerService.incrementBlocked(capsuleId, msg || 'Access denied').catch(() => {});
//         await this.loadRecords();
//         throw new Error(msg || 'Access denied.');
//       }

//       const unlockData = await res.json();
//       const envelopeJson = await this.selectedCplockFile.text();
//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, unlockData.half_b);

//       const masked = this.cryptoService.maskMobile(this.openMobile);
//       await this.ledgerService.markOpened(capsuleId, masked).catch(() => {});

//       const matchedRec = this.records.find((r) => r.capsule_id === capsuleId);
//       this.openedDocName = decrypted.docName;
//       this.openedMimeType = decrypted.mimeType;
//       this.openedExpiresAt = matchedRec?.expires_at || '';
//       this.openedViewCount = (matchedRec?.open_count || 0) + 1;
//       this.openedOneTime = !!matchedRec?.one_time_view;
//       this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
//       this.isDecrypted = true;

//       this.cdr.detectChanges();
//       await this.renderDecryptedBlob(decrypted.blob);
//       this.startLiveWatermarkRefresh();
//       await this.loadRecords();
//       this.showToast('Document decrypted safely in RAM.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to verify OTP or unlock document.', 'error');
//     } finally {
//       this.isUnlocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private get liveWatermarkText(): string {
//     const deviceHint = navigator.platform || 'Web';
//     return `${this.currentRecipientLabel} • ${deviceHint} • ${new Date().toLocaleTimeString()}`;
//   }

//   private startLiveWatermarkRefresh(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     this.watermarkInterval = setInterval(() => {
//       if (!this.isDecrypted || !this.dynamicWatermark) return;
//       if (this.previewKind === 'pdf') this.renderPdfPage(this.pdfPage);
//       else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//       else if (this.previewKind === 'image' && this.currentImageBlob) this.drawImageCanvas(this.currentImageBlob);
//     }, 60_000);
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();

//     if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//       this.previewKind = 'pdf';
//       this.isPdf = true;
//       const arrayBuffer = await blob.arrayBuffer();
//       this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//       this.pdfDoc = await this.pdfLoadingTask.promise;
//       this.pdfTotalPages = this.pdfDoc.numPages;
//       this.pdfPage = 1;
//       await this.renderPdfPage(this.pdfPage);
//       return;
//     }

//     if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//       this.previewKind = 'image';
//       this.isPdf = false;
//       this.pdfTotalPages = 0;
//       this.currentImageBlob = blob;
//       this.drawImageCanvas(blob);
//       return;
//     }

//     if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const result = await mammoth.extractRawText({ arrayBuffer });
//       this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const wb = XLSX.read(arrayBuffer, { type: 'array' });
//       const lines: string[] = [];
//       for (const sheetName of wb.SheetNames) {
//         lines.push(`=== Sheet: ${sheetName} ===`);
//         const rows = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[sheetName], { header: 1 });
//         for (const row of rows) {
//           lines.push(row.map((cell) => String(cell ?? '')).join('  |  '));
//         }
//         lines.push('');
//       }
//       this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Spreadsheet Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (
//       blob.type.startsWith('text/') ||
//       blob.type === 'application/json' ||
//       /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)
//     ) {
//       const text = await blob.text();
//       this.setupPaginatedText(text || '(Empty text file)', `RAM Text Preview: ${this.openedDocName}`);
//       return;
//     }

//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrappedLines: string[] = [];
//     const maxChars = 90;
//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= maxChars) wrappedLines.push(rawLine);
//       else for (let i = 0; i < rawLine.length; i += maxChars) wrappedLines.push(rawLine.slice(i, i + maxChars));
//     }

//     const linesPerPage = 38;
//     this.textPages = [];
//     for (let i = 0; i < wrappedLines.length; i += linesPerPage) {
//       this.textPages.push([headerTitle, '─'.repeat(70), ...wrappedLines.slice(i, i + linesPerPage)]);
//     }
//     if (this.textPages.length === 0) {
//       this.textPages.push([headerTitle, '─'.repeat(70), '(No readable text found)']);
//     }

//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const lines = this.textPages[pageNum - 1] || [];
//     const width = 800;
//     const lineHeight = 22;
//     const height = Math.max(420, lines.length * lineHeight + 50);

//     canvas.width = width;
//     canvas.height = height;
//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, width, height);

//     lines.forEach((line, idx) => {
//       if (idx === 0) { ctx.fillStyle = '#0B2545'; ctx.font = 'bold 14px Segoe UI, sans-serif'; }
//       else if (idx === 1) { ctx.fillStyle = '#cbd5e1'; ctx.font = '12px Consolas, monospace'; }
//       else { ctx.fillStyle = '#1e293b'; ctx.font = '13px Consolas, monospace'; }
//       ctx.fillText(line, 24, 34 + idx * lineHeight);
//     });

//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, width, height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseViewport = page.getViewport({ scale: 1 });
//       const targetWidth = Math.min(baseViewport.width, 820);
//       const scale = (targetWidth / baseViewport.width) * 1.25;
//       const viewport = page.getViewport({ scale });

//       canvas.width = Math.floor(viewport.width);
//       canvas.height = Math.floor(viewport.height);

//       await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       this.cdr.detectChanges();
//     } catch (err: any) {
//       this.showToast(err?.message || 'Could not render PDF page.', 'error');
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       const w = Math.min(img.naturalWidth || 720, 760);
//       const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//       canvas.width = w;
//       canvas.height = h;
//       ctx.drawImage(img, 0, 0, w, h);
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
//       URL.revokeObjectURL(url);
//       this.cdr.detectChanges();
//     };
//     img.onerror = () => {
//       this.showToast('Could not decode image bytes.', 'error');
//       URL.revokeObjectURL(url);
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);

//     ctx.fillStyle = '#ffffff';
//     ctx.font = 'bold 20px Segoe UI, sans-serif';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);

//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI, sans-serif';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}  •  Type: ${this.openedMimeType || 'binary/octet-stream'}`, 40, 168);
//     ctx.fillText('Binary archive/media format verified inside RAM.', 40, 206);

//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, text: string): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 15px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 84) {
//       for (let x = -width; x < width; x += 390) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.currentImageBlob = null;
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfPage = 1;
//     this.pdfTotalPages = 0;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (canvas) {
//       const ctx = canvas.getContext('2d');
//       ctx?.clearRect(0, 0, canvas.width, canvas.height);
//     }
//   }

//   // --- TAB 4: ALERTS & VAULT ---
//   async panicRevokeAll(): Promise<void> {
//     if (!this.confirmPanic) {
//       this.confirmPanic = true;
//       setTimeout(() => (this.confirmPanic = false), 5000);
//       return;
//     }
//     this.confirmPanic = false;
//     this.isPanicRevoking = true;
//     try {
//       for (const rec of this.activeCapsules) {
//         await this.revokeCapsule(rec.capsule_id);
//       }
//       this.closeViewer();
//       this.clearLastShare();
//       this.showToast('Panic Revoke complete: all active Half B keys & inbox capsules wiped.', 'success');
//     } finally {
//       this.isPanicRevoking = false;
//     }
//   }

//   exportSecurityReport(): void {
//     const report = {
//       exported_at: new Date().toISOString(),
//       summary: {
//         active: this.activeCapsules.length,
//         expired: this.expiredCapsules.length,
//         revoked: this.revokedCapsules.length,
//         blocked_attempts: this.totalBlockedAttempts,
//         burn_receipts: this.burnReceiptsCount,
//         vault_health: this.vaultHealthLabel,
//       },
//       security_incidents: this.securityIncidents,
//       records: this.records,
//     };
//     const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-security-report-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   exportLedger(): void {
//     const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   printViaPangoShield(): void {
//     window.open('https://print.bharatonlinesafetyservices.com', '_blank', 'noopener,noreferrer');
//   }
// }




// import {
//   Component,
//   OnInit,
//   OnDestroy,
//   HostListener,
//   ViewChild,
//   ElementRef,
//   ChangeDetectorRef,
// } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';

// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// interface ToastMessage {
//   id: number;
//   text: string;
//   type: 'success' | 'error' | 'info';
// }

// interface SecurityIncident {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   timestamp: string;
//   detail: string;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit, OnDestroy {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('senderPreviewCanvas') senderPreviewCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   recordFilter: 'all' | 'active' | 'opened' | 'expired' | 'revoked' = 'all';
//   isDragOver = false;

//   // Live clock for ticking countdowns & watermark refresh
//   nowMs = Date.now();
//   private tickInterval: any;
//   private watermarkInterval: any;
//   private shareAutoClearTimeout: any;

//   // Toast notifications
//   toasts: ToastMessage[] = [];
//   private toastCounter = 0;

//   // Tab 1: Send & Lock + Live Preview + App-to-App Share
//   selectedFile: File | null = null;
//   senderPreviewKind: 'none' | 'image' | 'pdf' | 'text' = 'none';
//   senderPreviewImageUrl = '';
//   senderPreviewText = '';
//   senderPreviewLoading = false;

//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   ttlMinutes = 60;
//   dynamicWatermark = true;
//   oneTimeView = true;
//   isLocking = false;
//   lastCapsuleId = '';
//   lastRecipientLabel = '';
//   lastCplockFile: File | null = null;
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';
//   inboxDeliveryStatus: 'idle' | 'sending' | 'delivered' | 'failed' = 'idle';

//   // Tab 2: My Records (Persistent via Firestore + Audit Trail)
//   records: RecordEntry[] = [];
//   isLoadingRecords = false;
//   expandedAuditId: string | null = null;

//   // Tab 3: Open a File (Receiver Only)
//   openCapsuleId = '';
//   openMobile = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   isDecrypted = false;
//   isBlurred = false;
//   openedDocName = '';
//   openedMimeType = '';
//   openedExpiresAt = '';
//   openedViewCount = 1;
//   openedOneTime = false;
//   currentRecipientLabel = '';

//   // Tab 4: Alerts & Vault
//   confirmPanic = false;
//   isPanicRevoking = false;

//   // CipherLock-to-CipherLock Inbox (Receiver)
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   isFetchingChunks = false;
//   chunkProgressText = '';
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Pagination state (shared across PDF, DOCX, XLSX, TXT in volatile RAM)
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentImageBlob: Blob | null = null;
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     this.loadRecords();

//     // Live 1-second timer for ticking countdowns
//     this.tickInterval = setInterval(() => {
//       this.nowMs = Date.now();
//     }, 1000);

//     // Pre-fill Capsule ID if opened from a shared link (?id=cp_...)
//     const params = new URLSearchParams(window.location.search);
//     const sharedId = params.get('id')?.trim();
//     if (sharedId) {
//       this.activeTab = 'open';
//       this.openCapsuleId = sharedId;
//       this.showToast(`Capsule ID ${sharedId} pre-filled from link.`, 'info');
//     }
//   }

//   ngOnDestroy(): void {
//     this.clearSenderPreview();
//     if (this.tickInterval) clearInterval(this.tickInterval);
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//   }

//   // --- TOAST NOTIFICATIONS ---
//   showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
//     const id = ++this.toastCounter;
//     this.toasts.push({ id, text, type });
//     this.cdr.detectChanges();
//     setTimeout(() => {
//       this.toasts = this.toasts.filter((t) => t.id !== id);
//       this.cdr.detectChanges();
//     }, 4500);
//   }

//   dismissToast(id: number): void {
//     this.toasts = this.toasts.filter((t) => t.id !== id);
//   }

//   // --- EFFECTIVE STATUS & KPI GETTERS ---
//   getEffectiveStatus(rec: RecordEntry): 'Active' | 'Opened' | 'Revoked' | 'Expired' {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     if (new Date(rec.expires_at).getTime() <= this.nowMs) return 'Expired';
//     return rec.status;
//   }

//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter(
//       (r) => this.getEffectiveStatus(r) === 'Active' || this.getEffectiveStatus(r) === 'Opened'
//     );
//   }

//   get expiredCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Expired');
//   }

//   get revokedCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Revoked');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => (r.blocked_attempts || 0) > 0);
//   }

//   get securityIncidents(): SecurityIncident[] {
//     const incidents: SecurityIncident[] = [];
//     for (const rec of this.records) {
//       const blockedEvents = (rec.audit_trail || []).filter((e) =>
//         e.event.toLowerCase().includes('blocked')
//       );
//       if (blockedEvents.length > 0) {
//         for (const ev of blockedEvents) {
//           incidents.push({
//             capsule_id: rec.capsule_id,
//             doc_name: rec.doc_name,
//             recipient_name: rec.recipient_name,
//             masked_mobile: rec.masked_mobile,
//             timestamp: ev.timestamp,
//             detail: ev.detail || 'Wrong mobile number or invalid OTP',
//           });
//         }
//       } else if ((rec.blocked_attempts || 0) > 0) {
//         incidents.push({
//           capsule_id: rec.capsule_id,
//           doc_name: rec.doc_name,
//           recipient_name: rec.recipient_name,
//           masked_mobile: rec.masked_mobile,
//           timestamp: rec.created_at,
//           detail: `${rec.blocked_attempts} unauthorized attempt(s) blocked`,
//         });
//       }
//     }
//     return incidents.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
//   }

//   get vaultHealthLabel(): string {
//     if (this.totalBlockedAttempts === 0) return 'Optimal';
//     if (this.totalBlockedAttempts <= 3) return 'Elevated';
//     return 'High Alert';
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     return this.records.filter((r) => {
//       const eff = this.getEffectiveStatus(r).toLowerCase();
//       const matchesFilter = this.recordFilter === 'all' || eff === this.recordFilter;
//       if (!matchesFilter) return false;
//       if (!q) return true;
//       return (
//         r.doc_name.toLowerCase().includes(q) ||
//         r.recipient_name.toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         r.purpose_note.toLowerCase().includes(q)
//       );
//     });
//   }

//   isRecordExpired(rec: RecordEntry): boolean {
//     const s = this.getEffectiveStatus(rec);
//     return s === 'Revoked' || s === 'Expired';
//   }

//   getInitials(name: string): string {
//     if (!name) return 'CL';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     const s = this.getEffectiveStatus(rec);
//     if (s === 'Revoked') return 'Revoked';
//     if (s === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const totalSecs = Math.floor(diffMs / 1000);
//     const hrs = Math.floor(totalSecs / 3600);
//     const mins = Math.floor((totalSecs % 3600) / 60);
//     const secs = totalSecs % 60;
//     if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
//     if (hrs > 0) return `${hrs}h ${mins}m`;
//     return `${mins}m ${secs.toString().padStart(2, '0')}s`;
//   }

//   get viewerExpiresLabel(): string {
//     if (!this.openedExpiresAt) return 'Active';
//     const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
//   }

//   // --- ANTI-LEAK & KEYBOARD SHORTCUT LISTENERS ---
//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:beforeunload', ['$event'])
//   onBeforeUnload(event: BeforeUnloadEvent): void {
//     if (this.lastCplockFile) {
//       event.preventDefault();
//       event.returnValue = '';
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;

//     if (event.key === 'Escape') {
//       this.closeViewer();
//       this.showToast('Viewer closed & RAM wiped.', 'info');
//       return;
//     }
//     if (event.key === 'ArrowLeft' && this.isPdf) {
//       event.preventDefault();
//       this.prevPdfPage();
//       return;
//     }
//     if (event.key === 'ArrowRight' && this.isPdf) {
//       event.preventDefault();
//       this.nextPdfPage();
//       return;
//     }
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
//     }
//   }

//   // --- DRAG & DROP / FILE PICKER + LIVE PREVIEW ---
//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedFile = input.files[0];
//       this.buildSenderPreview(this.selectedFile);
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
//       this.selectedFile = event.dataTransfer.files[0];
//       this.buildSenderPreview(this.selectedFile);
//     }
//   }

//   private clearSenderPreview(): void {
//     if (this.senderPreviewImageUrl) {
//       URL.revokeObjectURL(this.senderPreviewImageUrl);
//       this.senderPreviewImageUrl = '';
//     }
//     this.senderPreviewKind = 'none';
//     this.senderPreviewText = '';
//     this.senderPreviewLoading = false;
//   }

//   async buildSenderPreview(file: File): Promise<void> {
//     this.clearSenderPreview();
//     this.senderPreviewLoading = true;
//     const nameLower = file.name.toLowerCase();

//     try {
//       if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nameLower)) {
//         this.senderPreviewImageUrl = URL.createObjectURL(file);
//         this.senderPreviewKind = 'image';
//         return;
//       }

//       if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.senderPreviewKind = 'pdf';
//         this.cdr.detectChanges();
//         const buf = await file.arrayBuffer();
//         const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
//         const doc = await loadingTask.promise;
//         const page = await doc.getPage(1);
//         const canvas = this.senderPreviewCanvas?.nativeElement;
//         if (canvas) {
//           const vp0 = page.getViewport({ scale: 1 });
//           const scale = Math.min(280 / vp0.width, 1.0);
//           const vp = page.getViewport({ scale });
//           canvas.width = Math.floor(vp.width);
//           canvas.height = Math.floor(vp.height);
//           const ctx = canvas.getContext('2d');
//           if (ctx) await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//         }
//         loadingTask.destroy().catch(() => {});
//         return;
//       }

//       if (nameLower.endsWith('.docx') || file.type.includes('wordprocessingml')) {
//         const buf = await file.arrayBuffer();
//         const res = await mammoth.extractRawText({ arrayBuffer: buf });
//         this.senderPreviewText = (res.value || '(Empty Word document)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || file.type.includes('spreadsheet')) {
//         const buf = await file.arrayBuffer();
//         const wb = XLSX.read(buf, { type: 'array' });
//         const first = wb.SheetNames[0];
//         const rows = first ? XLSX.utils.sheet_to_json<string[]>(wb.Sheets[first], { header: 1 }) : [];
//         this.senderPreviewText =
//           rows
//             .slice(0, 14)
//             .map((r) => r.map((c) => String(c ?? '')).join(' | '))
//             .join('\n') || '(Empty spreadsheet)';
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (file.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         const txt = await file.text();
//         this.senderPreviewText = (txt || '(Empty file)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       this.senderPreviewKind = 'none';
//     } catch {
//       this.senderPreviewKind = 'none';
//     } finally {
//       this.senderPreviewLoading = false;
//       this.cdr.detectChanges();
//     }
//   }

//   // --- COPY & AUDIT HELPERS ---
//   async copyText(value: string, label = 'Capsule ID'): Promise<void> {
//     try {
//       await navigator.clipboard.writeText(value);
//       this.showToast(`${label} copied: ${value}`, 'success');
//     } catch {
//       this.showToast(`Could not copy ${label} automatically.`, 'error');
//     }
//   }

//   toggleAuditTrail(capsuleId: string): void {
//     this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
//   }

//   jumpToRecordAudit(capsuleId: string): void {
//     this.activeTab = 'records';
//     this.recordFilter = 'all';
//     this.searchQuery = capsuleId;
//     this.expandedAuditId = capsuleId;
//   }

//   // --- TAB 1: LOCK & PREPARE SHARE (SENDER ONLY) ---
//   async lockAndSend(): Promise<void> {
//     if (!this.selectedFile || !this.recipientName.trim() || !this.mobile.trim()) {
//       this.showToast('Please select a file and enter both recipient name and mobile number.', 'error');
//       return;
//     }

//     this.isLocking = true;
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'sending';
//     this.showToast('Encrypting file inside browser RAM...', 'info');

//     try {
//       const originalName = this.selectedFile.name;
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';
//       const isOneTime = this.oneTimeView;

//       const split = await this.cryptoService.encryptAndSplit(
//         this.selectedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       const res = await fetch(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes),
//           one_time_view: isOneTime,
//         }),
//       });

//       if (!res.ok) throw new Error('Could not reach Rust backend on Render.');

//       const data = await res.json();
//       const capsuleId = data.capsule_id;

//       // Show Share Card IMMEDIATELY
//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
//       const shareFilename = `${safeName}_${capsuleId}.cplock`;
//       this.lastCapsuleId = capsuleId;
//       this.lastRecipientLabel = `${recipientName} (${split.maskedMobile})`;
//       this.lastCplockFile = new File([split.envelopeJson], shareFilename, {
//         type: 'application/octet-stream',
//       });

//       if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//       this.shareAutoClearTimeout = setTimeout(() => {
//         this.clearLastShare();
//         this.showToast('In-memory .cplock cleared after 5 minutes for security.', 'info');
//       }, 5 * 60 * 1000);

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         `Open securely with your mobile OTP:\n${this.shareLink}\n\n` +
//         `(Select the attached .cplock file or open your CipherLock Inbox.)`;

//       this.selectedFile = null;
//       this.clearSenderPreview();
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.isLocking = false;
//       this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');
//       this.cdr.detectChanges();

//       // Background: persist ledger + deliver to Recipient's CipherLock Inbox
//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           open_count: 0,
//           blocked_attempts: 0,
//           one_time_view: isOneTime,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() =>
//           this.inboxRelay.sendToInbox(
//             {
//               capsule_id: capsuleId,
//               doc_name: originalName,
//               recipient_name: recipientName,
//               masked_mobile: split.maskedMobile,
//               recipient_mobile_hash: split.mobileHash,
//               purpose_note: purpose,
//               expires_at: data.expires_at,
//             },
//             split.envelopeJson
//           )
//         )
//         .then(() => {
//           this.inboxDeliveryStatus = 'delivered';
//           return this.ledgerService.appendAuditEvent(
//             capsuleId,
//             'Delivered to Inbox',
//             `Encrypted chunks queued for ${recipientName} (${split.maskedMobile})`
//           );
//         })
//         .then(() => this.loadRecords())
//         .catch(() => {
//           this.inboxDeliveryStatus = 'failed';
//           this.cdr.detectChanges();
//         });
//     } catch (err: any) {
//       this.showToast(err.message || 'Something went wrong while locking the file.', 'error');
//       this.inboxDeliveryStatus = 'idle';
//       this.isLocking = false;
//     }
//   }

//   // Sender-side CipherLock → CipherLock delivery confirmation (does NOT open "Open a File")
//   async notifyCipherLockRecipient(): Promise<void> {
//     if (!this.lastCapsuleId) return;
//     if (this.inboxDeliveryStatus === 'sending') {
//       this.showToast('Still delivering encrypted capsule to recipient Inbox...', 'info');
//       return;
//     }
//     if (this.inboxDeliveryStatus === 'failed') {
//       this.showToast('Inbox delivery failed earlier. Use "Share via Device Apps" or Download .cplock.', 'error');
//       return;
//     }
//     await this.copyShareMessage();
//     this.shareHint = `Delivered to ${this.lastRecipientLabel}'s CipherLock Inbox! Share the copied ID/link — they open it from their own "Open a File → Check Inbox".`;
//     this.cdr.detectChanges();
//   }

//   // Strictly calls device native Share Sheet (shows only apps installed on the user's device)
//   // async shareViaApp(): Promise<void> {
//   //   if (!this.lastCplockFile) return;
//   //   this.shareHint = '';

//   //   const nav = navigator as any;
//   //   const shareData = {
//   //     title: `CipherLock Capsule (${this.lastCapsuleId})`,
//   //     text: this.shareMessageText,
//   //     files: [this.lastCplockFile],
//   //   };

//   //   try {
//   //     if (nav.canShare && nav.canShare({ files: [this.lastCplockFile] })) {
//   //       await nav.share(shareData);
//   //       this.showToast('Opened device share sheet.', 'success');
//   //       return;
//   //     }
//   //     if (nav.share) {
//   //       this.downloadLastCplock();
//   //       await nav.share({ title: shareData.title, text: shareData.text });
//   //       this.shareHint = 'Opened device share sheet for the link & downloaded .cplock to attach.';
//   //       return;
//   //     }
//   //   } catch (err: any) {
//   //     if (err?.name === 'AbortError') return;
//   //   }

//   //   this.downloadLastCplock();
//   //   await this.copyShareMessage();
//   //   this.shareHint = 'Native app share sheets are supported on mobile Chrome/Safari — on desktop, .cplock has been downloaded & message copied!';
//   // }

//   // // Strictly opens the device's native share sheet — NEVER downloads the file
//   // async shareViaApp(): Promise<void> {
//   //   if (!this.lastCplockFile) return;
//   //   this.shareHint = '';

//   //   const nav = navigator as any;
//   //   if (!nav.share) {
//   //     this.showToast('Native device sharing is not supported by this browser. Open CipherLock on mobile Chrome/Safari.', 'error');
//   //     this.shareHint = 'Your current browser does not expose installed device apps for sharing.';
//   //     return;
//   //   }

//   //   try {
//   //     // 1. Try sharing both the encrypted .cplock file + text/link
//   //     if (nav.canShare && nav.canShare({ files: [this.lastCplockFile] })) {
//   //       await nav.share({
//   //         title: `CipherLock Capsule (${this.lastCapsuleId})`,
//   //         text: this.shareMessageText,
//   //         files: [this.lastCplockFile],
//   //       });
//   //       this.showToast('Opened device share sheet with .cplock attached.', 'success');
//   //       return;
//   //     }

//   //     // 2. If the browser allows native sharing for text/link (without file download)
//   //     await nav.share({
//   //       title: `CipherLock Capsule (${this.lastCapsuleId})`,
//   //       text: this.shareMessageText,
//   //     });
//   //     this.showToast('Opened device share sheet.', 'success');
//   //   } catch (err: any) {
//   //     if (err?.name === 'AbortError') return; // User closed the share sheet
//   //     this.showToast(err?.message || 'Could not open device share sheet.', 'error');
//   //   }
//   // }



//   // Strictly opens the device's native share sheet — NEVER downloads the file
//   // async shareViaApp(): Promise<void> {
//   //   if (!this.lastCplockFile) return;
//   //   this.shareHint = '';

//   //   const nav = navigator as any;
//   //   if (!nav.share) {
//   //     this.showToast('Native device sharing is not supported by this browser. Use Copy Link or Download.', 'info');
//   //     return;
//   //   }

//   //   // Re-wrap with a share-safe MIME type (text/plain) because browsers block application/octet-stream
//   //   const shareableFile = new File(
//   //     [this.lastCplockFile],
//   //     this.lastCplockFile.name,
//   //     { type: 'text/plain' }
//   //   );

//   //   // 1. Try sharing file + text first
//   //   if (nav.canShare && nav.canShare({ files: [shareableFile] })) {
//   //     try {
//   //       await nav.share({
//   //         title: `CipherLock Capsule (${this.lastCapsuleId})`,
//   //         text: this.shareMessageText,
//   //         files: [shareableFile],
//   //       });
//   //       this.showToast('Opened device share sheet with capsule attached.', 'success');
//   //       return;
//   //     } catch (err: any) {
//   //       if (err?.name === 'AbortError') return; // User cancelled share sheet
//   //       // Otherwise fall through to text/link-only share below
//   //     }
//   //   }

//   //   // 2. Fallback: share link + Capsule ID via device apps (no file download, no Permission denied)
//   //   try {
//   //     await nav.share({
//   //       title: `CipherLock Capsule (${this.lastCapsuleId})`,
//   //       text: this.shareMessageText,
//   //     });
//   //     this.showToast('Opened device share sheet (link & Capsule ID).', 'success');
//   //   } catch (err: any) {
//   //     if (err?.name === 'AbortError') return;
//   //     this.showToast('Could not open device share sheet. Use Copy Link instead.', 'error');
//   //   }
//   // }


//   // async shareViaApp(): Promise<void> {
//   //   if (!this.lastCplockFile) return;
//   //   this.shareHint = '';

//   //   const nav = navigator as any;
//   //   if (!nav.share) {
//   //     this.showToast('This browser does not support native app sharing. Use Copy Link instead.', 'info');
//   //     return;
//   //   }

//   //   const shareableFile = new File(
//   //     [this.lastCplockFile],
//   //     this.lastCplockFile.name,
//   //     { type: 'text/plain' }
//   //   );

//   //   const canShareFile =
//   //     typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

//   //   const payload = canShareFile
//   //     ? {
//   //         title: `CipherLock Capsule (${this.lastCapsuleId})`,
//   //         text: this.shareMessageText,
//   //         files: [shareableFile],
//   //       }
//   //     : {
//   //         title: `CipherLock Capsule (${this.lastCapsuleId})`,
//   //         text: this.shareMessageText,
//   //       };

//   //   try {
//   //     // Single share call directly inside the click gesture
//   //     await nav.share(payload);
//   //     this.showToast('Opened device share sheet.', 'success');
//   //   } catch (err: any) {
//   //     if (err?.name === 'AbortError') return; // User closed the share sheet
//   //     this.showToast(`Share failed: ${err?.name || 'Error'} — ${err?.message || 'Blocked by browser'}`, 'error');
//   //     this.shareHint = `Browser error: ${err?.name || 'Unknown'}. On desktop Windows, use Copy Link or test on Android Chrome.`;
//   //   }
//   // }


//   // 
  

//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = navigator as any;
//     const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

//     if (!isMobile || !nav.share) {
//       await this.copyShareMessage();
//       this.shareHint = 'Native app share sheets are only available on mobile Chrome/Safari. Your Capsule ID & link have been copied.';
//       return;
//     }

//     // Android Chrome blocks unknown extensions like ".cplock" even with text/plain MIME.
//     // Appending ".txt" passes Android's Web Share allowlist without changing the file content.
//     const shareName = this.lastCplockFile.name.endsWith('.txt')
//       ? this.lastCplockFile.name
//       : `${this.lastCplockFile.name}.txt`;

//     const shareableFile = new File([this.lastCplockFile], shareName, {
//       type: 'text/plain',
//     });

//     const canShareFile =
//       typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

//     const payload = canShareFile
//       ? {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//           files: [shareableFile],
//         }
//       : {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//         };

//     try {
//       await nav.share(payload);
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return;
//       this.showToast(`Share blocked: ${err?.name || 'Error'} — ${err?.message || ''}`, 'error');
//       this.shareHint = `Android blocked file share (${err?.name}). Tap "Copy Link" or open from Android Chrome.`;
//     }
//   }


//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     const url = URL.createObjectURL(this.lastCplockFile);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = this.lastCplockFile.name;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       this.showToast('Capsule ID & link copied!', 'success');
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.showToast('Could not copy automatically.', 'error');
//     }
//   }

//   clearLastShare(): void {
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     this.lastCplockFile = null;
//     this.lastRecipientLabel = '';
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'idle';
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords();

//       // Background auto-expiry cleanup of expired inbox chunks
//       this.inboxRelay.cleanupExpiredInbox().catch(() => {});

//       try {
//         const res = await fetch(`${this.API_URL}/api/records`);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));

//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {
//         // Render may be sleeping — Firestore still serves the persistent ledger
//       }

//       this.records = firestoreList;
//     } catch (err) {
//       console.error('Firestore load failed:', err);
//     } finally {
//       this.isLoadingRecords = false;
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, {
//         method: 'POST',
//       });
//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       if (res.ok) {
//         const receipt: BurnReceipt = await res.json();
//         await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//         await this.loadRecords();
//         this.showToast(`Capsule ${capsuleId} revoked & burned.`, 'success');
//       } else {
//         const fallbackReceipt: BurnReceipt = {
//           capsule_id: capsuleId,
//           destroyed_at: new Date().toISOString(),
//           reason: 'Manually revoked (RAM already cleared)',
//         };
//         await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', fallbackReceipt);
//         await this.loadRecords();
//         this.showToast(`Capsule ${capsuleId} marked Revoked & inbox wiped.`, 'info');
//       }
//     } catch {
//       this.showToast('Failed to revoke capsule.', 'error');
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `burn-receipt-${rec.capsule_id}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 3: OPEN A FILE (RECEIVER) ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first to check your Inbox.', 'error');
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.showToast(err?.message || 'Could not load CipherLock Inbox.', 'error');
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     if (this.isFetchingChunks) return;
//     this.openCapsuleId = item.capsule_id;
//     this.isFetchingChunks = true;
//     this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
//     this.inboxStatus = '';
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks,
//         (loaded, total) => {
//           this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
//           this.cdr.detectChanges();
//         }
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       this.inboxStatus = `Loaded "${item.doc_name}" directly from CipherLock Inbox — verify your OTP below.`;
//       this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to load encrypted capsule.', 'error');
//     } finally {
//       this.isFetchingChunks = false;
//       this.chunkProgressText = '';
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedCplockFile = input.files[0];
//       const match = this.selectedCplockFile.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first.', 'error');
//       return;
//     }
//     this.isSendingOtp = true;
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//       this.showToast('OTP sent via SMS.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to send OTP. Refresh page if reCAPTCHA expired.', 'error');
//       this.otpSent = false;
//     } finally {
//       this.isSendingOtp = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
//       this.showToast('Enter Capsule ID, Mobile Number, and load or select the .cplock file.', 'error');
//       return;
//     }
//     if (!this.otpSent || !this.otpCode.trim()) {
//       this.showToast('Please request and enter the 6-digit OTP first.', 'error');
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     this.isUnlocking = true;
//     this.closeViewer();

//     try {
//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode);
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());

//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           mobile_hash: mobileHash,
//           firebase_id_token: idToken,
//         }),
//       });

//       if (!res.ok) {
//         const msg = await res.text();
//         await this.ledgerService.incrementBlocked(capsuleId, msg || 'Access denied').catch(() => {});
//         await this.loadRecords();
//         throw new Error(msg || 'Access denied.');
//       }

//       const unlockData = await res.json();
//       const envelopeJson = await this.selectedCplockFile.text();
//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, unlockData.half_b);

//       const masked = this.cryptoService.maskMobile(this.openMobile);
//       await this.ledgerService.markOpened(capsuleId, masked).catch(() => {});

//       const matchedRec = this.records.find((r) => r.capsule_id === capsuleId);
//       this.openedDocName = decrypted.docName;
//       this.openedMimeType = decrypted.mimeType;
//       this.openedExpiresAt = matchedRec?.expires_at || '';
//       this.openedViewCount = (matchedRec?.open_count || 0) + 1;
//       this.openedOneTime = !!matchedRec?.one_time_view;
//       this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
//       this.isDecrypted = true;

//       this.cdr.detectChanges();
//       await this.renderDecryptedBlob(decrypted.blob);
//       this.startLiveWatermarkRefresh();
//       await this.loadRecords();
//       this.showToast('Document decrypted safely in RAM.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to verify OTP or unlock document.', 'error');
//     } finally {
//       this.isUnlocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private get liveWatermarkText(): string {
//     const deviceHint = navigator.platform || 'Web';
//     return `${this.currentRecipientLabel} • ${deviceHint} • ${new Date().toLocaleTimeString()}`;
//   }

//   private startLiveWatermarkRefresh(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     this.watermarkInterval = setInterval(() => {
//       if (!this.isDecrypted || !this.dynamicWatermark) return;
//       if (this.previewKind === 'pdf') this.renderPdfPage(this.pdfPage);
//       else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//       else if (this.previewKind === 'image' && this.currentImageBlob) this.drawImageCanvas(this.currentImageBlob);
//     }, 60_000);
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();

//     if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//       this.previewKind = 'pdf';
//       this.isPdf = true;
//       const arrayBuffer = await blob.arrayBuffer();
//       this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//       this.pdfDoc = await this.pdfLoadingTask.promise;
//       this.pdfTotalPages = this.pdfDoc.numPages;
//       this.pdfPage = 1;
//       await this.renderPdfPage(this.pdfPage);
//       return;
//     }

//     if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//       this.previewKind = 'image';
//       this.isPdf = false;
//       this.pdfTotalPages = 0;
//       this.currentImageBlob = blob;
//       this.drawImageCanvas(blob);
//       return;
//     }

//     if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const result = await mammoth.extractRawText({ arrayBuffer });
//       this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const wb = XLSX.read(arrayBuffer, { type: 'array' });
//       const lines: string[] = [];
//       for (const sheetName of wb.SheetNames) {
//         lines.push(`=== Sheet: ${sheetName} ===`);
//         const rows = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[sheetName], { header: 1 });
//         for (const row of rows) {
//           lines.push(row.map((cell) => String(cell ?? '')).join('  |  '));
//         }
//         lines.push('');
//       }
//       this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Spreadsheet Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (
//       blob.type.startsWith('text/') ||
//       blob.type === 'application/json' ||
//       /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)
//     ) {
//       const text = await blob.text();
//       this.setupPaginatedText(text || '(Empty text file)', `RAM Text Preview: ${this.openedDocName}`);
//       return;
//     }

//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrappedLines: string[] = [];
//     const maxChars = 90;
//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= maxChars) wrappedLines.push(rawLine);
//       else for (let i = 0; i < rawLine.length; i += maxChars) wrappedLines.push(rawLine.slice(i, i + maxChars));
//     }

//     const linesPerPage = 38;
//     this.textPages = [];
//     for (let i = 0; i < wrappedLines.length; i += linesPerPage) {
//       this.textPages.push([headerTitle, '─'.repeat(70), ...wrappedLines.slice(i, i + linesPerPage)]);
//     }
//     if (this.textPages.length === 0) {
//       this.textPages.push([headerTitle, '─'.repeat(70), '(No readable text found)']);
//     }

//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const lines = this.textPages[pageNum - 1] || [];
//     const width = 800;
//     const lineHeight = 22;
//     const height = Math.max(420, lines.length * lineHeight + 50);

//     canvas.width = width;
//     canvas.height = height;
//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, width, height);

//     lines.forEach((line, idx) => {
//       if (idx === 0) { ctx.fillStyle = '#0B2545'; ctx.font = 'bold 14px Segoe UI, sans-serif'; }
//       else if (idx === 1) { ctx.fillStyle = '#cbd5e1'; ctx.font = '12px Consolas, monospace'; }
//       else { ctx.fillStyle = '#1e293b'; ctx.font = '13px Consolas, monospace'; }
//       ctx.fillText(line, 24, 34 + idx * lineHeight);
//     });

//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, width, height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseViewport = page.getViewport({ scale: 1 });
//       const targetWidth = Math.min(baseViewport.width, 820);
//       const scale = (targetWidth / baseViewport.width) * 1.25;
//       const viewport = page.getViewport({ scale });

//       canvas.width = Math.floor(viewport.width);
//       canvas.height = Math.floor(viewport.height);

//       await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       this.cdr.detectChanges();
//     } catch (err: any) {
//       this.showToast(err?.message || 'Could not render PDF page.', 'error');
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       const w = Math.min(img.naturalWidth || 720, 760);
//       const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//       canvas.width = w;
//       canvas.height = h;
//       ctx.drawImage(img, 0, 0, w, h);
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
//       URL.revokeObjectURL(url);
//       this.cdr.detectChanges();
//     };
//     img.onerror = () => {
//       this.showToast('Could not decode image bytes.', 'error');
//       URL.revokeObjectURL(url);
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);

//     ctx.fillStyle = '#ffffff';
//     ctx.font = 'bold 20px Segoe UI, sans-serif';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);

//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI, sans-serif';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}  •  Type: ${this.openedMimeType || 'binary/octet-stream'}`, 40, 168);
//     ctx.fillText('Binary archive/media format verified inside RAM.', 40, 206);

//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, text: string): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 15px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 84) {
//       for (let x = -width; x < width; x += 390) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.currentImageBlob = null;
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfPage = 1;
//     this.pdfTotalPages = 0;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (canvas) {
//       const ctx = canvas.getContext('2d');
//       ctx?.clearRect(0, 0, canvas.width, canvas.height);
//     }
//   }

//   // --- TAB 4: ALERTS & VAULT ---
//   async panicRevokeAll(): Promise<void> {
//     if (!this.confirmPanic) {
//       this.confirmPanic = true;
//       setTimeout(() => (this.confirmPanic = false), 5000);
//       return;
//     }
//     this.confirmPanic = false;
//     this.isPanicRevoking = true;
//     try {
//       for (const rec of this.activeCapsules) {
//         await this.revokeCapsule(rec.capsule_id);
//       }
//       this.closeViewer();
//       this.clearLastShare();
//       this.showToast('Panic Revoke complete: all active Half B keys & inbox capsules wiped.', 'success');
//     } finally {
//       this.isPanicRevoking = false;
//     }
//   }

//   exportSecurityReport(): void {
//     const report = {
//       exported_at: new Date().toISOString(),
//       summary: {
//         active: this.activeCapsules.length,
//         expired: this.expiredCapsules.length,
//         revoked: this.revokedCapsules.length,
//         blocked_attempts: this.totalBlockedAttempts,
//         burn_receipts: this.burnReceiptsCount,
//         vault_health: this.vaultHealthLabel,
//       },
//       security_incidents: this.securityIncidents,
//       records: this.records,
//     };
//     const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-security-report-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   exportLedger(): void {
//     const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   printViaPangoShield(): void {
//     window.open('https://print.bharatonlinesafetyservices.com', '_blank', 'noopener,noreferrer');
//   }
// }



// import {
//   Component,
//   OnInit,
//   OnDestroy,
//   HostListener,
//   ViewChild,
//   ElementRef,
//   ChangeDetectorRef,
// } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';

// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// interface ToastMessage {
//   id: number;
//   text: string;
//   type: 'success' | 'error' | 'info';
// }

// interface SecurityIncident {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   timestamp: string;
//   detail: string;
//   device_hint?: string;
// }

// interface BundleFile {
//   name: string;
//   mimeType: string;
//   blob: Blob;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit, OnDestroy {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('senderPreviewCanvas') senderPreviewCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   recordFilter: 'all' | 'active' | 'opened' | 'expired' | 'revoked' = 'all';
//   isDragOver = false;

//   // Live clock for ticking countdowns & watermark refresh
//   nowMs = Date.now();
//   private tickInterval: any;
//   private watermarkInterval: any;
//   private shareAutoClearTimeout: any;

//   // Persistent browser device token (for Device-Bound Session Lock)
//   private deviceId = '';

//   // Toast notifications
//   toasts: ToastMessage[] = [];
//   private toastCounter = 0;

//   // Tab 1: Send & Lock (Multi-File Bundle + PIN + Sender Signature)
//   selectedFiles: File[] = [];
//   senderPreviewIndex = 0;
//   senderPreviewKind: 'none' | 'image' | 'pdf' | 'text' = 'none';
//   senderPreviewImageUrl = '';
//   senderPreviewText = '';
//   senderPreviewLoading = false;

//   senderName = '';
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   capsulePin = '';
//   ttlMinutes = 60;
//   dynamicWatermark = true;
//   oneTimeView = true;
//   isLocking = false;
//   lastCapsuleId = '';
//   lastRecipientLabel = '';
//   lastCplockFile: File | null = null;
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';
//   inboxDeliveryStatus: 'idle' | 'sending' | 'delivered' | 'failed' = 'idle';

//   // Tab 2: My Records (Persistent via Firestore + 3-Stage Tracker + Audit Trail)
//   records: RecordEntry[] = [];
//   isLoadingRecords = false;
//   expandedAuditId: string | null = null;

//   // Tab 3: Open a File (Receiver Only + Multi-File Switcher + PIN + Reply)
//   openCapsuleId = '';
//   openMobile = '';
//   openPin = '';
//   autoHighlightId = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   isDecrypted = false;
//   isBlurred = false;

//   openedCapsuleId = '';
//   openedDocName = '';
//   openedMimeType = '';
//   openedExpiresAt = '';
//   openedViewCount = 1;
//   openedOneTime = false;
//   openedSenderName = '';
//   openedSenderMobile = '';
//   currentRecipientLabel = '';
//   openedBundle: BundleFile[] = [];
//   openedBundleIndex = 0;
//   private currentOpenedBlob: Blob | null = null;

//   // Tab 4: Alerts & Vault
//   confirmPanic = false;
//   isPanicRevoking = false;

//   // CipherLock-to-CipherLock Inbox (Receiver)
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   isFetchingChunks = false;
//   chunkProgressText = '';
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Pagination state (shared across PDF, DOCX, XLSX, TXT in volatile RAM)
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentImageBlob: Blob | null = null;
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     this.deviceId = this.getOrCreateDeviceId();
//     this.loadRecords();

//     this.tickInterval = setInterval(() => {
//       this.nowMs = Date.now();
//     }, 1000);

//     // Magic One-Tap Deep Link (?id=cp_...&auto=inbox)
//     const params = new URLSearchParams(window.location.search);
//     const sharedId = params.get('id')?.trim();
//     const autoInbox = params.get('auto') === 'inbox';
//     if (sharedId) {
//       this.activeTab = 'open';
//       this.openCapsuleId = sharedId;
//       this.autoHighlightId = sharedId;
//       this.showToast(`Capsule ID ${sharedId} loaded from magic link.`, 'info');
//       if (autoInbox && this.openMobile.trim()) {
//         this.checkMyInbox();
//       }
//     }
//   }

//   ngOnDestroy(): void {
//     this.clearSenderPreview();
//     if (this.tickInterval) clearInterval(this.tickInterval);
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//   }

//   get selectedFile(): File | null {
//     return this.selectedFiles[this.senderPreviewIndex] || this.selectedFiles[0] || null;
//   }

//   private getOrCreateDeviceId(): string {
//     try {
//       let id = localStorage.getItem('cipherlock_device_id');
//       if (!id) {
//         id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
//         localStorage.setItem('cipherlock_device_id', id);
//       }
//       return id;
//     } catch {
//       return `dev_ram_${Date.now().toString(36)}`;
//     }
//   }

//   get deviceHint(): string {
//     const ua = navigator.userAgent;
//     const os = /Android/i.test(ua)
//       ? 'Android'
//       : /iPhone|iPad/i.test(ua)
//       ? 'iOS'
//       : /Win/i.test(ua)
//       ? 'Windows'
//       : /Mac/i.test(ua)
//       ? 'macOS'
//       : 'Linux';
//     const browser = /Edg/i.test(ua)
//       ? 'Edge'
//       : /Chrome/i.test(ua)
//       ? 'Chrome'
//       : /Firefox/i.test(ua)
//       ? 'Firefox'
//       : /Safari/i.test(ua)
//       ? 'Safari'
//       : 'Browser';
//     const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
//     return `${os} ${browser}${tz ? ' • ' + tz : ''}`;
//   }

//   private triggerLocalNotification(title: string, body: string): void {
//     if ('Notification' in window && Notification.permission === 'granted') {
//       new Notification(title, { body });
//     }
//   }

//   enablePushAlerts(): void {
//     if (!('Notification' in window)) {
//       this.showToast('Push notifications are not supported by this browser.', 'info');
//       return;
//     }
//     Notification.requestPermission().then((perm) => {
//       if (perm === 'granted') {
//         this.showToast('Live browser alerts enabled!', 'success');
//         this.triggerLocalNotification('CipherLock Alerts Active', 'You will be notified on opens & blocked attempts.');
//       } else {
//         this.showToast('Notification permission denied.', 'error');
//       }
//     });
//   }

//   // --- TOAST NOTIFICATIONS ---
//   showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
//     const id = ++this.toastCounter;
//     this.toasts.push({ id, text, type });
//     this.cdr.detectChanges();
//     setTimeout(() => {
//       this.toasts = this.toasts.filter((t) => t.id !== id);
//       this.cdr.detectChanges();
//     }, 4500);
//   }

//   dismissToast(id: number): void {
//     this.toasts = this.toasts.filter((t) => t.id !== id);
//   }

//   // --- EFFECTIVE STATUS & KPI GETTERS ---
//   getEffectiveStatus(rec: RecordEntry): 'Active' | 'Opened' | 'Revoked' | 'Expired' {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     if (new Date(rec.expires_at).getTime() <= this.nowMs) return 'Expired';
//     return rec.status;
//   }

//   getDeliveryStageLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Burned';
//     if (rec.status === 'Opened' || rec.delivery_stage === 'opened') return 'Opened / Burned';
//     if (rec.delivery_stage === 'pulled') return 'Pulled into RAM';
//     return 'Queued';
//   }

//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter(
//       (r) => this.getEffectiveStatus(r) === 'Active' || this.getEffectiveStatus(r) === 'Opened'
//     );
//   }

//   get expiredCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Expired');
//   }

//   get revokedCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Revoked');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => (r.blocked_attempts || 0) > 0);
//   }

//   get securityIncidents(): SecurityIncident[] {
//     const incidents: SecurityIncident[] = [];
//     for (const rec of this.records) {
//       const blockedEvents = (rec.audit_trail || []).filter((e) =>
//         e.event.toLowerCase().includes('blocked')
//       );
//       if (blockedEvents.length > 0) {
//         for (const ev of blockedEvents) {
//           incidents.push({
//             capsule_id: rec.capsule_id,
//             doc_name: rec.doc_name,
//             recipient_name: rec.recipient_name,
//             masked_mobile: rec.masked_mobile,
//             timestamp: ev.timestamp,
//             detail: ev.detail || 'Wrong mobile number, PIN, or invalid OTP',
//             device_hint: ev.device_hint || '',
//           });
//         }
//       } else if ((rec.blocked_attempts || 0) > 0) {
//         incidents.push({
//           capsule_id: rec.capsule_id,
//           doc_name: rec.doc_name,
//           recipient_name: rec.recipient_name,
//           masked_mobile: rec.masked_mobile,
//           timestamp: rec.created_at,
//           detail: `${rec.blocked_attempts} unauthorized attempt(s) blocked`,
//         });
//       }
//     }
//     return incidents.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
//   }

//   get vaultHealthLabel(): string {
//     if (this.totalBlockedAttempts === 0) return 'Optimal';
//     if (this.totalBlockedAttempts <= 3) return 'Elevated';
//     return 'High Alert';
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     return this.records.filter((r) => {
//       const eff = this.getEffectiveStatus(r).toLowerCase();
//       const matchesFilter = this.recordFilter === 'all' || eff === this.recordFilter;
//       if (!matchesFilter) return false;
//       if (!q) return true;
//       return (
//         r.doc_name.toLowerCase().includes(q) ||
//         r.recipient_name.toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         r.purpose_note.toLowerCase().includes(q)
//       );
//     });
//   }

//   isRecordExpired(rec: RecordEntry): boolean {
//     const s = this.getEffectiveStatus(rec);
//     return s === 'Revoked' || s === 'Expired';
//   }

//   getInitials(name: string): string {
//     if (!name) return 'CL';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     const s = this.getEffectiveStatus(rec);
//     if (s === 'Revoked') return 'Revoked';
//     if (s === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const totalSecs = Math.floor(diffMs / 1000);
//     const hrs = Math.floor(totalSecs / 3600);
//     const mins = Math.floor((totalSecs % 3600) / 60);
//     const secs = totalSecs % 60;
//     if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
//     if (hrs > 0) return `${hrs}h ${mins}m`;
//     return `${mins}m ${secs.toString().padStart(2, '0')}s`;
//   }

//   get viewerExpiresLabel(): string {
//     if (!this.openedExpiresAt) return 'Active';
//     const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
//   }

//   // --- ANTI-LEAK & KEYBOARD SHORTCUT LISTENERS ---
//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:beforeunload', ['$event'])
//   onBeforeUnload(event: BeforeUnloadEvent): void {
//     if (this.lastCplockFile) {
//       event.preventDefault();
//       event.returnValue = '';
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;

//     if (event.key === 'Escape') {
//       this.closeViewer();
//       this.showToast('Viewer closed & RAM wiped.', 'info');
//       return;
//     }
//     if (event.key === 'ArrowLeft' && this.isPdf) {
//       event.preventDefault();
//       this.prevPdfPage();
//       return;
//     }
//     if (event.key === 'ArrowRight' && this.isPdf) {
//       event.preventDefault();
//       this.nextPdfPage();
//       return;
//     }
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
//     }
//   }

//   // --- MULTI-FILE PICKER & LIVE PREVIEW ---
//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedFiles = Array.from(input.files).slice(0, 5);
//       this.senderPreviewIndex = 0;
//       this.buildSenderPreview(this.selectedFiles[0]);
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
//       this.selectedFiles = Array.from(event.dataTransfer.files).slice(0, 5);
//       this.senderPreviewIndex = 0;
//       this.buildSenderPreview(this.selectedFiles[0]);
//     }
//   }

//   selectSenderPreviewFile(index: number): void {
//     this.senderPreviewIndex = index;
//     const f = this.selectedFiles[index];
//     if (f) this.buildSenderPreview(f);
//   }

//   removeSelectedFile(index: number): void {
//     this.selectedFiles.splice(index, 1);
//     if (this.selectedFiles.length === 0) {
//       this.clearSenderPreview();
//       return;
//     }
//     this.senderPreviewIndex = Math.min(this.senderPreviewIndex, this.selectedFiles.length - 1);
//     this.buildSenderPreview(this.selectedFiles[this.senderPreviewIndex]);
//   }

//   private clearSenderPreview(): void {
//     if (this.senderPreviewImageUrl) {
//       URL.revokeObjectURL(this.senderPreviewImageUrl);
//       this.senderPreviewImageUrl = '';
//     }
//     this.senderPreviewKind = 'none';
//     this.senderPreviewText = '';
//     this.senderPreviewLoading = false;
//   }

//   async buildSenderPreview(file: File): Promise<void> {
//     this.clearSenderPreview();
//     this.senderPreviewLoading = true;
//     const nameLower = file.name.toLowerCase();

//     try {
//       if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nameLower)) {
//         this.senderPreviewImageUrl = URL.createObjectURL(file);
//         this.senderPreviewKind = 'image';
//         return;
//       }

//       if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.senderPreviewKind = 'pdf';
//         this.cdr.detectChanges();
//         const buf = await file.arrayBuffer();
//         const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
//         const doc = await loadingTask.promise;
//         const page = await doc.getPage(1);
//         const canvas = this.senderPreviewCanvas?.nativeElement;
//         if (canvas) {
//           const vp0 = page.getViewport({ scale: 1 });
//           const scale = Math.min(280 / vp0.width, 1.0);
//           const vp = page.getViewport({ scale });
//           canvas.width = Math.floor(vp.width);
//           canvas.height = Math.floor(vp.height);
//           const ctx = canvas.getContext('2d');
//           if (ctx) await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//         }
//         loadingTask.destroy().catch(() => {});
//         return;
//       }

//       if (nameLower.endsWith('.docx') || file.type.includes('wordprocessingml')) {
//         const buf = await file.arrayBuffer();
//         const res = await mammoth.extractRawText({ arrayBuffer: buf });
//         this.senderPreviewText = (res.value || '(Empty Word document)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || file.type.includes('spreadsheet')) {
//         const buf = await file.arrayBuffer();
//         const wb = XLSX.read(buf, { type: 'array' });
//         const first = wb.SheetNames[0];
//         const rows = first ? XLSX.utils.sheet_to_json<string[]>(wb.Sheets[first], { header: 1 }) : [];
//         this.senderPreviewText =
//           rows
//             .slice(0, 14)
//             .map((r) => r.map((c) => String(c ?? '')).join(' | '))
//             .join('\n') || '(Empty spreadsheet)';
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (file.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         const txt = await file.text();
//         this.senderPreviewText = (txt || '(Empty file)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       this.senderPreviewKind = 'none';
//     } catch {
//       this.senderPreviewKind = 'none';
//     } finally {
//       this.senderPreviewLoading = false;
//       this.cdr.detectChanges();
//     }
//   }

//   // --- HELPER: PACK MULTIPLE FILES INTO ONE RAM BUNDLE ---
//   private async packFilesIntoSingleFile(files: File[]): Promise<File> {
//     if (files.length === 1) return files[0];
//     const items: { name: string; mimeType: string; base64: string }[] = [];
//     for (const f of files) {
//       const buf = new Uint8Array(await f.arrayBuffer());
//       let bin = '';
//       for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
//       items.push({
//         name: f.name,
//         mimeType: f.type || 'application/octet-stream',
//         base64: btoa(bin),
//       });
//     }
//     const bundleJson = JSON.stringify({
//       __cipherlock_bundle__: true,
//       sender_name: this.senderName.trim() || 'CipherLock Sender',
//       files: items,
//     });
//     return new File([bundleJson], `Bundle_${files.length}_files.cpbundle.json`, {
//       type: 'application/json',
//     });
//   }

//   // --- COPY & AUDIT HELPERS ---
//   async copyText(value: string, label = 'Capsule ID'): Promise<void> {
//     try {
//       await navigator.clipboard.writeText(value);
//       this.showToast(`${label} copied: ${value}`, 'success');
//     } catch {
//       this.showToast(`Could not copy ${label} automatically.`, 'error');
//     }
//   }

//   toggleAuditTrail(capsuleId: string): void {
//     this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
//   }

//   jumpToRecordAudit(capsuleId: string): void {
//     this.activeTab = 'records';
//     this.recordFilter = 'all';
//     this.searchQuery = capsuleId;
//     this.expandedAuditId = capsuleId;
//   }

//   // --- TAB 1: LOCK & SEND ---
//   async lockAndSend(): Promise<void> {
//     if (this.selectedFiles.length === 0 || !this.recipientName.trim() || !this.mobile.trim()) {
//       this.showToast('Select 1–5 files and enter recipient name & mobile number.', 'error');
//       return;
//     }

//     if (this.capsulePin.trim() && !/^\d{4}$/.test(this.capsulePin.trim())) {
//       this.showToast('Optional Capsule PIN must be exactly 4 digits.', 'error');
//       return;
//     }

//     this.isLocking = true;
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'sending';
//     this.showToast('Encrypting capsule inside browser RAM...', 'info');

//     try {
//       const fileCount = this.selectedFiles.length;
//       const packedFile = await this.packFilesIntoSingleFile(this.selectedFiles);
//       const originalName =
//         fileCount === 1
//           ? this.selectedFiles[0].name
//           : `Folder Bundle (${fileCount} files): ${this.selectedFiles[0].name}`;
//       const senderDisplay = this.senderName.trim() || 'CipherLock Sender';
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';
//       const isOneTime = this.oneTimeView;
//       const pinValue = this.capsulePin.trim();
//       const pinHash = pinValue ? await this.cryptoService.hashText(pinValue) : '';

//       const split = await this.cryptoService.encryptAndSplit(
//         packedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       // Attach signed sender metadata inside the envelope wrapper
//       const parsedEnvelope = JSON.parse(split.envelopeJson);
//       parsedEnvelope.sender_name = senderDisplay;
//       parsedEnvelope.sender_sig = await this.cryptoService.hashText(
//         `${senderDisplay}|${originalName}|${split.mobileHash}`
//       );
//       const signedEnvelopeJson = JSON.stringify(parsedEnvelope);

//       const res = await fetch(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes),
//           one_time_view: isOneTime,
//         }),
//       });

//       if (!res.ok) throw new Error('Could not reach Rust backend on Render.');

//       const data = await res.json();
//       const capsuleId = data.capsule_id;

//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 40);
//       const shareFilename = `${safeName}_${capsuleId}.cplock`;
//       this.lastCapsuleId = capsuleId;
//       this.lastRecipientLabel = `${recipientName} (${split.maskedMobile})`;
//       this.lastCplockFile = new File([signedEnvelopeJson], shareFilename, {
//         type: 'application/octet-stream',
//       });

//       if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//       this.shareAutoClearTimeout = setTimeout(() => {
//         this.clearLastShare();
//         this.showToast('In-memory .cplock cleared after 5 minutes for hygiene.', 'info');
//       }, 5 * 60 * 1000);

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}&auto=inbox`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock by ${senderDisplay}.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         (pinValue ? `Requires 4-digit PIN (shared separately).\n` : '') +
//         `Open securely with your mobile OTP:\n${this.shareLink}`;

//       this.selectedFiles = [];
//       this.clearSenderPreview();
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.capsulePin = '';
//       this.isLocking = false;
//       this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');
//       this.cdr.detectChanges();

//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           doc_name: originalName,
//           file_count: fileCount,
//           sender_name: senderDisplay,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           delivery_stage: 'queued',
//           open_count: 0,
//           blocked_attempts: 0,
//           one_time_view: isOneTime,
//           pin_protected: !!pinHash,
//           pin_hash: pinHash || undefined,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() =>
//           this.inboxRelay.sendToInbox(
//             {
//               capsule_id: capsuleId,
//               doc_name: originalName,
//               file_count: fileCount,
//               sender_name: senderDisplay,
//               recipient_name: recipientName,
//               masked_mobile: split.maskedMobile,
//               recipient_mobile_hash: split.mobileHash,
//               purpose_note: purpose,
//               pin_protected: !!pinHash,
//               expires_at: data.expires_at,
//             },
//             signedEnvelopeJson
//           )
//         )
//         .then(() => {
//           this.inboxDeliveryStatus = 'delivered';
//           return this.ledgerService.appendAuditEvent(
//             capsuleId,
//             'Delivered to Inbox',
//             `Encrypted chunks queued for ${recipientName} (${split.maskedMobile})`,
//             this.deviceHint
//           );
//         })
//         .then(() => this.loadRecords())
//         .catch(() => {
//           this.inboxDeliveryStatus = 'failed';
//           this.cdr.detectChanges();
//         });
//     } catch (err: any) {
//       this.showToast(err.message || 'Something went wrong while locking the file.', 'error');
//       this.inboxDeliveryStatus = 'idle';
//       this.isLocking = false;
//     }
//   }

//   async notifyCipherLockRecipient(): Promise<void> {
//     if (!this.lastCapsuleId) return;
//     if (this.inboxDeliveryStatus === 'sending') {
//       this.showToast('Still delivering encrypted capsule to recipient Inbox...', 'info');
//       return;
//     }
//     if (this.inboxDeliveryStatus === 'failed') {
//       this.showToast('Inbox delivery failed earlier. Use Share via Device Apps.', 'error');
//       return;
//     }
//     await this.copyShareMessage();
//     this.shareHint = `Delivered to ${this.lastRecipientLabel}'s CipherLock Inbox! Share the copied magic link — they open it from their own "Open a File".`;
//     this.cdr.detectChanges();
//   }

//   // Android-safe native share sheet (.txt wrapper so Android Chrome never blocks it)
//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = navigator as any;
//     const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

//     if (!isMobile || !nav.share) {
//       await this.copyShareMessage();
//       this.shareHint = 'Native app share sheets are only available on mobile Chrome/Safari. Magic link copied instead.';
//       return;
//     }

//     const shareName = this.lastCplockFile.name.endsWith('.txt')
//       ? this.lastCplockFile.name
//       : `${this.lastCplockFile.name}.txt`;
//     const shareableFile = new File([this.lastCplockFile], shareName, { type: 'text/plain' });

//     const canShareFile =
//       typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

//     const payload = canShareFile
//       ? {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//           files: [shareableFile],
//         }
//       : {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//         };

//     try {
//       await nav.share(payload);
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return;
//       await this.copyShareMessage();
//       this.shareHint = 'Could not open native share sheet — magic link copied instead.';
//     }
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     const url = URL.createObjectURL(this.lastCplockFile);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = this.lastCplockFile.name;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       this.showToast('Magic link & Capsule ID copied!', 'success');
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.showToast('Could not copy automatically.', 'error');
//     }
//   }

//   clearLastShare(): void {
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     this.lastCplockFile = null;
//     this.lastRecipientLabel = '';
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'idle';
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords();
//       this.inboxRelay.cleanupExpiredInbox().catch(() => {});

//       try {
//         const res = await fetch(`${this.API_URL}/api/records`);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));

//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {
//         // Render may be sleeping
//       }

//       this.records = firestoreList;
//     } catch (err) {
//       console.error('Firestore load failed:', err);
//     } finally {
//       this.isLoadingRecords = false;
//     }
//   }

//   async extendCapsuleTimer(rec: RecordEntry, minutes = 30): Promise<void> {
//     const baseMs = Math.max(Date.now(), new Date(rec.expires_at).getTime());
//     const newExpires = new Date(baseMs + minutes * 60_000).toISOString();
//     try {
//       await this.ledgerService.extendExpiry(rec.capsule_id, newExpires, minutes);
//       fetch(`${this.API_URL}/api/capsules/${rec.capsule_id}/extend`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ add_minutes: minutes }),
//       }).catch(() => {});
//       rec.expires_at = newExpires;
//       this.showToast(`Extended ${rec.capsule_id} by +${minutes} min.`, 'success');
//       await this.loadRecords();
//     } catch {
//       this.showToast('Could not extend capsule timer.', 'error');
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, {
//         method: 'POST',
//       });
//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       if (res.ok) {
//         const receipt: BurnReceipt = await res.json();
//         await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//         await this.loadRecords();
//         this.showToast(`Capsule ${capsuleId} revoked & burned.`, 'success');
//       } else {
//         const fallbackReceipt: BurnReceipt = {
//           capsule_id: capsuleId,
//           destroyed_at: new Date().toISOString(),
//           reason: 'Manually revoked (RAM already cleared)',
//         };
//         await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', fallbackReceipt);
//         await this.loadRecords();
//         this.showToast(`Capsule ${capsuleId} marked Revoked & inbox wiped.`, 'info');
//       }
//     } catch {
//       this.showToast('Failed to revoke capsule.', 'error');
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `burn-receipt-${rec.capsule_id}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 3: OPEN A FILE (RECEIVER) ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first to check your Inbox.', 'error');
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.showToast(err?.message || 'Could not load CipherLock Inbox.', 'error');
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     if (this.isFetchingChunks) return;
//     this.openCapsuleId = item.capsule_id;
//     this.isFetchingChunks = true;
//     this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
//     this.inboxStatus = '';
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks,
//         (loaded, total) => {
//           this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
//           this.cdr.detectChanges();
//         }
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       await this.ledgerService.markPulledIntoRam(item.capsule_id, this.deviceHint);
//       this.inboxStatus = `Loaded "${item.doc_name}" into RAM — verify your OTP${item.pin_protected ? ' & 4-digit PIN' : ''} below.`;
//       this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to load encrypted capsule.', 'error');
//     } finally {
//       this.isFetchingChunks = false;
//       this.chunkProgressText = '';
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedCplockFile = input.files[0];
//       const match = this.selectedCplockFile.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first.', 'error');
//       return;
//     }
//     this.isSendingOtp = true;
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//       this.showToast('OTP sent via SMS.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to send OTP. Refresh page if reCAPTCHA expired.', 'error');
//       this.otpSent = false;
//     } finally {
//       this.isSendingOtp = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
//       this.showToast('Enter Capsule ID, Mobile Number, and load or select the .cplock file.', 'error');
//       return;
//     }
//     if (!this.otpSent || !this.otpCode.trim()) {
//       this.showToast('Please request and enter the 6-digit OTP first.', 'error');
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     const matchedRec = this.records.find((r) => r.capsule_id === capsuleId);

//     // Check Device-Bound Session Lock
//     if (matchedRec?.bound_device_id && matchedRec.bound_device_id !== this.deviceId) {
//       await this.ledgerService.incrementBlocked(
//         capsuleId,
//         'Device-bound session mismatch (second device blocked)',
//         this.deviceHint
//       ).catch(() => {});
//       this.triggerLocalNotification('Blocked Attempt', `Second device tried to open ${capsuleId}`);
//       this.showToast('Access blocked: this capsule is bound to the first unlocked device.', 'error');
//       return;
//     }

//     // Check optional 4-digit Capsule PIN (2FA)
//     if (matchedRec?.pin_protected && matchedRec.pin_hash) {
//       if (!this.openPin.trim()) {
//         this.showToast('This capsule requires a 4-digit PIN from the sender.', 'error');
//         return;
//       }
//       const enteredHash = await this.cryptoService.hashText(this.openPin.trim());
//       if (enteredHash !== matchedRec.pin_hash) {
//         await this.ledgerService.incrementBlocked(capsuleId, 'Incorrect 4-digit Capsule PIN', this.deviceHint).catch(() => {});
//         this.showToast('Incorrect 4-digit PIN. Access denied.', 'error');
//         return;
//       }
//     }

//     this.isUnlocking = true;
//     this.closeViewer();

//     try {
//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode);
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());

//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           mobile_hash: mobileHash,
//           firebase_id_token: idToken,
//         }),
//       });

//       if (!res.ok) {
//         const msg = await res.text();
//         await this.ledgerService.incrementBlocked(capsuleId, msg || 'Access denied', this.deviceHint).catch(() => {});
//         this.triggerLocalNotification('Blocked Attempt', `Unauthorized access blocked on ${capsuleId}`);
//         await this.loadRecords();
//         throw new Error(msg || 'Access denied.');
//       }

//       const unlockData = await res.json();
//       const envelopeJson = await this.selectedCplockFile.text();
//       let envelopeMeta: any = {};
//       try { envelopeMeta = JSON.parse(envelopeJson); } catch {}

//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, unlockData.half_b);

//       const masked = this.cryptoService.maskMobile(this.openMobile);
//       await this.ledgerService.markOpened(capsuleId, masked, this.deviceHint, this.deviceId).catch(() => {});
//       this.triggerLocalNotification('Capsule Opened', `${decrypted.docName} opened by ${masked}`);

//       this.openedCapsuleId = capsuleId;
//       this.openedSenderName = envelopeMeta.sender_name || matchedRec?.sender_name || 'Verified Sender';
//       this.openedSenderMobile = matchedRec?.sender_mobile || '';
//       this.openedExpiresAt = matchedRec?.expires_at || '';
//       this.openedViewCount = (matchedRec?.open_count || 0) + 1;
//       this.openedOneTime = !!matchedRec?.one_time_view;
//       this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
//       this.openPin = '';

//       // Detect if decrypted payload is a Multi-File Bundle
//       if (decrypted.docName.endsWith('.cpbundle.json')) {
//         const bundleText = await decrypted.blob.text();
//         const parsed = JSON.parse(bundleText);
//         if (parsed.__cipherlock_bundle__ && Array.isArray(parsed.files)) {
//           this.openedBundle = parsed.files.map((f: any) => {
//             const raw = atob(f.base64);
//             const bytes = new Uint8Array(raw.length);
//             for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
//             return {
//               name: f.name,
//               mimeType: f.mimeType || 'application/octet-stream',
//               blob: new Blob([bytes], { type: f.mimeType || 'application/octet-stream' }),
//             };
//           });
//           this.openedBundleIndex = 0;
//           const first = this.openedBundle[0];
//           this.openedDocName = first.name;
//           this.openedMimeType = first.mimeType;
//           this.currentOpenedBlob = first.blob;
//           this.isDecrypted = true;
//           this.cdr.detectChanges();
//           await this.renderDecryptedBlob(first.blob);
//           this.startLiveWatermarkRefresh();
//           await this.loadRecords();
//           this.showToast(`Unlocked folder bundle (${this.openedBundle.length} files).`, 'success');
//           return;
//         }
//       }

//       this.openedBundle = [];
//       this.openedDocName = decrypted.docName;
//       this.openedMimeType = decrypted.mimeType;
//       this.currentOpenedBlob = decrypted.blob;
//       this.isDecrypted = true;

//       this.cdr.detectChanges();
//       await this.renderDecryptedBlob(decrypted.blob);
//       this.startLiveWatermarkRefresh();
//       await this.loadRecords();
//       this.showToast('Document decrypted safely in RAM.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to verify OTP or unlock document.', 'error');
//     } finally {
//       this.isUnlocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async switchOpenedBundleFile(index: number): Promise<void> {
//     const f = this.openedBundle[index];
//     if (!f) return;
//     this.openedBundleIndex = index;
//     this.openedDocName = f.name;
//     this.openedMimeType = f.mimeType;
//     this.currentOpenedBlob = f.blob;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     await this.renderDecryptedBlob(f.blob);
//   }

//   replySecurely(): void {
//     const targetName = this.openedSenderName || 'Original Sender';
//     const refId = this.openedCapsuleId;
//     this.closeViewer();
//     this.activeTab = 'send';
//     this.recipientName = targetName;
//     this.purposeNote = `Secure reply to ${refId}`;
//     if (this.openedSenderMobile) this.mobile = this.openedSenderMobile;
//     this.showToast(`Ready to send an encrypted reply to ${targetName}.`, 'info');
//   }

//   private get liveWatermarkText(): string {
//     return `${this.currentRecipientLabel} • ${this.deviceHint} • ${new Date().toLocaleTimeString()}`;
//   }

//   private startLiveWatermarkRefresh(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     this.watermarkInterval = setInterval(() => {
//       if (!this.isDecrypted || !this.dynamicWatermark) return;
//       if (this.previewKind === 'pdf') this.renderPdfPage(this.pdfPage);
//       else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//       else if (this.previewKind === 'image' && this.currentImageBlob) this.drawImageCanvas(this.currentImageBlob);
//     }, 60_000);
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();

//     if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//       this.previewKind = 'pdf';
//       this.isPdf = true;
//       const arrayBuffer = await blob.arrayBuffer();
//       this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//       this.pdfDoc = await this.pdfLoadingTask.promise;
//       this.pdfTotalPages = this.pdfDoc.numPages;
//       this.pdfPage = 1;
//       await this.renderPdfPage(this.pdfPage);
//       return;
//     }

//     if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//       this.previewKind = 'image';
//       this.isPdf = false;
//       this.pdfTotalPages = 0;
//       this.currentImageBlob = blob;
//       this.drawImageCanvas(blob);
//       return;
//     }

//     if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const result = await mammoth.extractRawText({ arrayBuffer });
//       this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//       const arrayBuffer = await blob.arrayBuffer();
//       const wb = XLSX.read(arrayBuffer, { type: 'array' });
//       const lines: string[] = [];
//       for (const sheetName of wb.SheetNames) {
//         lines.push(`=== Sheet: ${sheetName} ===`);
//         const rows = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[sheetName], { header: 1 });
//         for (const row of rows) {
//           lines.push(row.map((cell) => String(cell ?? '')).join('  |  '));
//         }
//         lines.push('');
//       }
//       this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Spreadsheet Preview: ${this.openedDocName}`);
//       return;
//     }

//     if (
//       blob.type.startsWith('text/') ||
//       blob.type === 'application/json' ||
//       /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)
//     ) {
//       const text = await blob.text();
//       this.setupPaginatedText(text || '(Empty text file)', `RAM Text Preview: ${this.openedDocName}`);
//       return;
//     }

//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrappedLines: string[] = [];
//     const maxChars = 90;
//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= maxChars) wrappedLines.push(rawLine);
//       else for (let i = 0; i < rawLine.length; i += maxChars) wrappedLines.push(rawLine.slice(i, i + maxChars));
//     }

//     const linesPerPage = 38;
//     this.textPages = [];
//     for (let i = 0; i < wrappedLines.length; i += linesPerPage) {
//       this.textPages.push([headerTitle, '─'.repeat(70), ...wrappedLines.slice(i, i + linesPerPage)]);
//     }
//     if (this.textPages.length === 0) {
//       this.textPages.push([headerTitle, '─'.repeat(70), '(No readable text found)']);
//     }

//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const lines = this.textPages[pageNum - 1] || [];
//     const width = 800;
//     const lineHeight = 22;
//     const height = Math.max(420, lines.length * lineHeight + 50);

//     canvas.width = width;
//     canvas.height = height;
//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, width, height);

//     lines.forEach((line, idx) => {
//       if (idx === 0) { ctx.fillStyle = '#0B2545'; ctx.font = 'bold 14px Segoe UI, sans-serif'; }
//       else if (idx === 1) { ctx.fillStyle = '#cbd5e1'; ctx.font = '12px Consolas, monospace'; }
//       else { ctx.fillStyle = '#1e293b'; ctx.font = '13px Consolas, monospace'; }
//       ctx.fillText(line, 24, 34 + idx * lineHeight);
//     });

//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, width, height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseViewport = page.getViewport({ scale: 1 });
//       const targetWidth = Math.min(baseViewport.width, 820);
//       const scale = (targetWidth / baseViewport.width) * 1.25;
//       const viewport = page.getViewport({ scale });

//       canvas.width = Math.floor(viewport.width);
//       canvas.height = Math.floor(viewport.height);

//       await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       this.cdr.detectChanges();
//     } catch (err: any) {
//       this.showToast(err?.message || 'Could not render PDF page.', 'error');
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       const w = Math.min(img.naturalWidth || 720, 760);
//       const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//       canvas.width = w;
//       canvas.height = h;
//       ctx.drawImage(img, 0, 0, w, h);
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
//       URL.revokeObjectURL(url);
//       this.cdr.detectChanges();
//     };
//     img.onerror = () => {
//       this.showToast('Could not decode image bytes.', 'error');
//       URL.revokeObjectURL(url);
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);

//     ctx.fillStyle = '#ffffff';
//     ctx.font = 'bold 20px Segoe UI, sans-serif';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);

//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI, sans-serif';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}  •  Type: ${this.openedMimeType || 'binary/octet-stream'}`, 40, 168);
//     ctx.fillText('Binary archive/media format verified inside RAM.', 40, 206);

//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, text: string): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 15px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 84) {
//       for (let x = -width; x < width; x += 390) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   // Auto-Burn After Reading for One-Time View sessions
//   closeViewer(): void {
//     const shouldAutoBurn = this.isDecrypted && this.openedOneTime && !!this.openedCapsuleId;
//     const burnId = this.openedCapsuleId;

//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.currentImageBlob = null;
//     this.currentOpenedBlob = null;
//     this.openedBundle = [];
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfPage = 1;
//     this.pdfTotalPages = 0;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (canvas) {
//       const ctx = canvas.getContext('2d');
//       ctx?.clearRect(0, 0, canvas.width, canvas.height);
//     }

//     if (shouldAutoBurn) {
//       this.inboxRelay.deleteFromInbox(burnId).catch(() => {});
//       this.ledgerService
//         .appendAuditEvent(burnId, 'Auto-Burned After Reading', 'Inbox chunks purged on One-Time View close', this.deviceHint)
//         .catch(() => {});
//       this.showToast('One-Time View closed — inbox chunks auto-burned!', 'info');
//     }
//   }

//   // True PangoShield Zero-Knowledge Print Handoff (hands off in-RAM blob via postMessage)
//   printViaPangoShield(): void {
//     const targetUrl = 'https://print.bharatonlinesafetyservices.com/user';
//     const printWin = window.open(targetUrl, '_blank', 'noopener');
//     if (printWin && this.currentOpenedBlob) {
//       const blobToSend = this.currentOpenedBlob;
//       const docName = this.openedDocName;
//       setTimeout(() => {
//         try {
//           printWin.postMessage(
//             {
//               type: 'CIPHERLOCK_RAM_HANDOFF',
//               fileName: docName,
//               mimeType: this.openedMimeType || blobToSend.type,
//               blob: blobToSend,
//             },
//             'https://print.bharatonlinesafetyservices.com'
//           );
//         } catch {
//           // Cross-origin fallback handled cleanly
//         }
//       }, 1500);
//       this.showToast('Handed off in-RAM document to PangoShield.', 'success');
//     }
//   }

//   // --- TAB 4: ALERTS & VAULT ---
//   async panicRevokeAll(): Promise<void> {
//     if (!this.confirmPanic) {
//       this.confirmPanic = true;
//       setTimeout(() => (this.confirmPanic = false), 5000);
//       return;
//     }
//     this.confirmPanic = false;
//     this.isPanicRevoking = true;
//     try {
//       for (const rec of this.activeCapsules) {
//         await this.revokeCapsule(rec.capsule_id);
//       }
//       this.closeViewer();
//       this.clearLastShare();
//       this.showToast('Panic Revoke complete: all active Half B keys & inbox capsules wiped.', 'success');
//     } finally {
//       this.isPanicRevoking = false;
//     }
//   }

//   exportSecurityReport(): void {
//     const report = {
//       exported_at: new Date().toISOString(),
//       summary: {
//         active: this.activeCapsules.length,
//         expired: this.expiredCapsules.length,
//         revoked: this.revokedCapsules.length,
//         blocked_attempts: this.totalBlockedAttempts,
//         burn_receipts: this.burnReceiptsCount,
//         vault_health: this.vaultHealthLabel,
//       },
//       security_incidents: this.securityIncidents,
//       records: this.records,
//     };
//     const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-security-report-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   exportLedger(): void {
//     const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }
// }




// import {
//   Component,
//   OnInit,
//   OnDestroy,
//   HostListener,
//   ViewChild,
//   ElementRef,
//   ChangeDetectorRef,
// } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';
// import { AdvancedSecurityService } from './advanced-security.service';

// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// interface ToastMessage {
//   id: number;
//   text: string;
//   type: 'success' | 'error' | 'info';
// }

// interface SecurityIncident {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   timestamp: string;
//   detail: string;
//   device_hint?: string;
// }

// interface BundleFile {
//   name: string;
//   mimeType: string;
//   blob: Blob;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit, OnDestroy {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('senderPreviewCanvas') senderPreviewCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   recordFilter: 'all' | 'active' | 'opened' | 'expired' | 'revoked' = 'all';
//   isDragOver = false;

//   // Team Workspace
//   teamWorkspace = 'Personal Vault';

//   // WebAuthn Passkey PRF / Zero-Knowledge Master Key
//   zkKeyHex = '';
//   passkeyLabel = '';
//   passkeyStatus = 'Locked (Metadata Plaintext)';

//   // Live clock & timers
//   nowMs = Date.now();
//   private tickInterval: any;
//   private watermarkInterval: any;
//   private shareAutoClearTimeout: any;
//   private deadManInterval: any;
//   deadManSecondsLeft = 0;

//   // Persistent browser device token
//   private deviceId = '';

//   // Toasts
//   toasts: ToastMessage[] = [];
//   private toastCounter = 0;

//   // Tab 1: Send & Lock
//   selectedFiles: File[] = [];
//   senderPreviewIndex = 0;
//   senderPreviewKind: 'none' | 'image' | 'pdf' | 'text' = 'none';
//   senderPreviewImageUrl = '';
//   senderPreviewText = '';
//   senderPreviewLoading = false;

//   senderName = '';
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   capsulePin = '';
//   ttlMinutes = 60;
//   readingTimerSecs = 90; // Dead-Man's reading timer (0 = off)
//   timeWindowStart = ''; // e.g. '10:00'
//   timeWindowEnd = ''; // e.g. '18:00'
//   quorumRequired = 1; // 1 = standard, 2 = 2-of-N approval
//   zkEncryptMetadata = false;
//   dynamicWatermark = true;
//   forensicWatermark = true;
//   oneTimeView = true;

//   isLocking = false;
//   lastCapsuleId = '';
//   lastRecipientLabel = '';
//   lastCplockFile: File | null = null;
//   lastPqTag = '';
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';
//   inboxDeliveryStatus: 'idle' | 'sending' | 'delivered' | 'failed' = 'idle';

//   // Tab 2: My Records
//   records: RecordEntry[] = [];
//   decryptedLabels = new Map<string, { doc_name: string; recipient_name: string }>();
//   isLoadingRecords = false;
//   expandedAuditId: string | null = null;

//   // Tab 3: Open a File (Receiver)
//   openCapsuleId = '';
//   openMobile = '';
//   openPin = '';
//   autoHighlightId = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   isDecrypted = false;
//   isBlurred = false;

//   openedCapsuleId = '';
//   openedDocName = '';
//   openedMimeType = '';
//   openedExpiresAt = '';
//   openedViewCount = 1;
//   openedOneTime = false;
//   openedSenderName = '';
//   openedSenderMobile = '';
//   openedPqTag = '';
//   currentRecipientLabel = '';
//   openedBundle: BundleFile[] = [];
//   openedBundleIndex = 0;
//   private currentOpenedBlob: Blob | null = null;

//   // Tab 4: Alerts & Vault
//   confirmPanic = false;
//   isPanicRevoking = false;

//   // Inbox
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   isFetchingChunks = false;
//   chunkProgressText = '';
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Viewer pagination
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentImageBlob: Blob | null = null;
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private advSecurity: AdvancedSecurityService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     this.deviceId = this.getOrCreateDeviceId();
//     this.registerPwaServiceWorker();
//     this.loadRecords();

//     this.tickInterval = setInterval(() => {
//       this.nowMs = Date.now();
//     }, 1000);

//     const params = new URLSearchParams(window.location.search);
//     const sharedId = params.get('id')?.trim();
//     const autoInbox = params.get('auto') === 'inbox';
//     if (sharedId) {
//       this.activeTab = 'open';
//       this.openCapsuleId = sharedId;
//       this.autoHighlightId = sharedId;
//       this.showToast(`Capsule ID ${sharedId} loaded from link.`, 'info');
//       if (autoInbox && this.openMobile.trim()) {
//         this.checkMyInbox();
//       }
//     }
//   }

//   ngOnDestroy(): void {
//     this.clearSenderPreview();
//     if (this.tickInterval) clearInterval(this.tickInterval);
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//   }

//   private registerPwaServiceWorker(): void {
//     if ('serviceWorker' in navigator) {
//       navigator.serviceWorker.register('/firebase-messaging-sw.js').catch(() => {});
//     }
//   }

//   // --- WEBAUTHN PASSKEY PRF ---
//   async setupPasskeyPrf(): Promise<void> {
//     try {
//       const result = await this.advSecurity.derivePasskeyMasterKey(this.senderName || this.teamWorkspace);
//       this.zkKeyHex = result.keyHex;
//       this.passkeyStatus = result.usedPrf
//         ? 'Active (Hardware Passkey PRF)'
//         : 'Active (Passkey Derived Key)';
//       this.zkEncryptMetadata = true;
//       await this.refreshDecryptedLabels();
//       this.showToast('Passkey PRF unlocked — Zero-Knowledge metadata encryption enabled.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Passkey setup cancelled.', 'error');
//     }
//   }

//   private async refreshDecryptedLabels(): Promise<void> {
//     this.decryptedLabels.clear();
//     if (!this.zkKeyHex) return;
//     for (const r of this.records) {
//       if (r.zk_encrypted) {
//         const doc_name = await this.advSecurity.decryptMetadataField(r.doc_name, this.zkKeyHex);
//         const recipient_name = await this.advSecurity.decryptMetadataField(r.recipient_name, this.zkKeyHex);
//         this.decryptedLabels.set(r.capsule_id, { doc_name, recipient_name });
//       }
//     }
//     this.cdr.detectChanges();
//   }

//   getDisplayDocName(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.doc_name || rec.doc_name;
//   }

//   getDisplayRecipient(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.recipient_name || rec.recipient_name;
//   }

//   get selectedFile(): File | null {
//     return this.selectedFiles[this.senderPreviewIndex] || this.selectedFiles[0] || null;
//   }

//   private getOrCreateDeviceId(): string {
//     try {
//       let id = localStorage.getItem('cipherlock_device_id');
//       if (!id) {
//         id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
//         localStorage.setItem('cipherlock_device_id', id);
//       }
//       return id;
//     } catch {
//       return `dev_ram_${Date.now().toString(36)}`;
//     }
//   }

//   get deviceHint(): string {
//     const ua = navigator.userAgent;
//     const os = /Android/i.test(ua)
//       ? 'Android'
//       : /iPhone|iPad/i.test(ua)
//       ? 'iOS'
//       : /Win/i.test(ua)
//       ? 'Windows'
//       : /Mac/i.test(ua)
//       ? 'macOS'
//       : 'Linux';
//     const browser = /Edg/i.test(ua)
//       ? 'Edge'
//       : /Chrome/i.test(ua)
//       ? 'Chrome'
//       : /Firefox/i.test(ua)
//       ? 'Firefox'
//       : /Safari/i.test(ua)
//       ? 'Safari'
//       : 'Browser';
//     const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
//     return `${os} ${browser}${tz ? ' • ' + tz : ''}`;
//   }

//   // private triggerLocalNotification(title: string, body: string): void {
//   //   if ('Notification' in window && Notification.permission === 'granted') {
//   //     new Notification(title, { body });
//   //   }
//   // }

//   // enablePushAlerts(): void {
//   //   if (!('Notification' in window)) {
//   //     this.showToast('Push notifications are not supported by this browser.', 'info');
//   //     return;
//   //   }
//   //   Notification.requestPermission().then((perm) => {
//   //     if (perm === 'granted') {
//   //       this.showToast('Live browser alerts enabled!', 'success');
//   //       this.triggerLocalNotification('CipherLock Alerts Active', 'You will be notified on opens & blocked attempts.');
//   //     } else {
//   //       this.showToast('Notification permission denied.', 'error');
//   //     }
//   //   });
//   // }


//   private async triggerLocalNotification(title: string, body: string): Promise<void> {
//     if (!('Notification' in window) || Notification.permission !== 'granted') return;
//     try {
//       if ('serviceWorker' in navigator) {
//         const reg = await navigator.serviceWorker.ready;
//         await reg.showNotification(title, { body, icon: '/favicon.ico' });
//         return;
//       }
//       // Desktop fallback only if SW is unavailable
//       if (!/Android/i.test(navigator.userAgent)) {
//         new Notification(title, { body });
//       }
//     } catch {
//       // Never break unlock/flow if notification API is blocked
//     }
//   }

//   enablePushAlerts(): void {
//     if (!('Notification' in window)) {
//       this.showToast('Push notifications are not supported by this browser.', 'info');
//       return;
//     }
//     Notification.requestPermission().then((perm) => {
//       if (perm === 'granted') {
//         this.showToast('Live browser alerts enabled!', 'success');
//         this.triggerLocalNotification(
//           'CipherLock Alerts Active',
//           'You will be notified on opens & blocked attempts.'
//         );
//       } else {
//         this.showToast('Notification permission denied.', 'error');
//       }
//     });
//   }

//   showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
//     const id = ++this.toastCounter;
//     this.toasts.push({ id, text, type });
//     this.cdr.detectChanges();
//     setTimeout(() => {
//       this.toasts = this.toasts.filter((t) => t.id !== id);
//       this.cdr.detectChanges();
//     }, 4500);
//   }

//   dismissToast(id: number): void {
//     this.toasts = this.toasts.filter((t) => t.id !== id);
//   }

//   getEffectiveStatus(rec: RecordEntry): 'Active' | 'Opened' | 'Revoked' | 'Expired' {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     if (new Date(rec.expires_at).getTime() <= this.nowMs) return 'Expired';
//     return rec.status;
//   }

//   getDeliveryStageLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Burned';
//     if (rec.status === 'Opened' || rec.delivery_stage === 'opened') return 'Opened / Burned';
//     if (rec.delivery_stage === 'pulled') return 'Pulled into RAM';
//     return 'Queued';
//   }

//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter(
//       (r) => this.getEffectiveStatus(r) === 'Active' || this.getEffectiveStatus(r) === 'Opened'
//     );
//   }

//   get expiredCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Expired');
//   }

//   get revokedCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Revoked');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => (r.blocked_attempts || 0) > 0);
//   }

//   get securityIncidents(): SecurityIncident[] {
//     const incidents: SecurityIncident[] = [];
//     for (const rec of this.records) {
//       const blockedEvents = (rec.audit_trail || []).filter((e) =>
//         e.event.toLowerCase().includes('blocked')
//       );
//       if (blockedEvents.length > 0) {
//         for (const ev of blockedEvents) {
//           incidents.push({
//             capsule_id: rec.capsule_id,
//             doc_name: this.getDisplayDocName(rec),
//             recipient_name: this.getDisplayRecipient(rec),
//             masked_mobile: rec.masked_mobile,
//             timestamp: ev.timestamp,
//             detail: ev.detail || 'Access blocked',
//             device_hint: ev.device_hint || '',
//           });
//         }
//       } else if ((rec.blocked_attempts || 0) > 0) {
//         incidents.push({
//           capsule_id: rec.capsule_id,
//           doc_name: this.getDisplayDocName(rec),
//           recipient_name: this.getDisplayRecipient(rec),
//           masked_mobile: rec.masked_mobile,
//           timestamp: rec.created_at,
//           detail: `${rec.blocked_attempts} unauthorized attempt(s) blocked`,
//         });
//       }
//     }
//     return incidents.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
//   }

//   get vaultHealthLabel(): string {
//     if (this.totalBlockedAttempts === 0) return 'Optimal';
//     if (this.totalBlockedAttempts <= 3) return 'Elevated';
//     return 'High Alert';
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     return this.records.filter((r) => {
//       const eff = this.getEffectiveStatus(r).toLowerCase();
//       const matchesFilter = this.recordFilter === 'all' || eff === this.recordFilter;
//       if (!matchesFilter) return false;
//       if (!q) return true;
//       return (
//         this.getDisplayDocName(r).toLowerCase().includes(q) ||
//         this.getDisplayRecipient(r).toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         r.purpose_note.toLowerCase().includes(q) ||
//         (r.team_workspace || '').toLowerCase().includes(q)
//       );
//     });
//   }

//   isRecordExpired(rec: RecordEntry): boolean {
//     const s = this.getEffectiveStatus(rec);
//     return s === 'Revoked' || s === 'Expired';
//   }

//   getInitials(name: string): string {
//     if (!name || name.startsWith('[')) return 'ZK';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     const s = this.getEffectiveStatus(rec);
//     if (s === 'Revoked') return 'Revoked';
//     if (s === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const totalSecs = Math.floor(diffMs / 1000);
//     const hrs = Math.floor(totalSecs / 3600);
//     const mins = Math.floor((totalSecs % 3600) / 60);
//     const secs = totalSecs % 60;
//     if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
//     if (hrs > 0) return `${hrs}h ${mins}m`;
//     return `${mins}m ${secs.toString().padStart(2, '0')}s`;
//   }

//   get viewerExpiresLabel(): string {
//     if (!this.openedExpiresAt) return 'Active';
//     const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
//   }

//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:beforeunload', ['$event'])
//   onBeforeUnload(event: BeforeUnloadEvent): void {
//     if (this.lastCplockFile) {
//       event.preventDefault();
//       event.returnValue = '';
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;
//     if (event.key === 'Escape') {
//       this.closeViewer();
//       this.showToast('Viewer closed & RAM wiped.', 'info');
//       return;
//     }
//     if (event.key === 'ArrowLeft' && this.isPdf) {
//       event.preventDefault();
//       this.prevPdfPage();
//       return;
//     }
//     if (event.key === 'ArrowRight' && this.isPdf) {
//       event.preventDefault();
//       this.nextPdfPage();
//       return;
//     }
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
//     }
//   }

//   // --- MULTI-FILE PICKER & LIVE PREVIEW ---
//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedFiles = Array.from(input.files).slice(0, 5);
//       this.senderPreviewIndex = 0;
//       this.buildSenderPreview(this.selectedFiles[0]);
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
//       this.selectedFiles = Array.from(event.dataTransfer.files).slice(0, 5);
//       this.senderPreviewIndex = 0;
//       this.buildSenderPreview(this.selectedFiles[0]);
//     }
//   }

//   selectSenderPreviewFile(index: number): void {
//     this.senderPreviewIndex = index;
//     const f = this.selectedFiles[index];
//     if (f) this.buildSenderPreview(f);
//   }

//   removeSelectedFile(index: number): void {
//     this.selectedFiles.splice(index, 1);
//     if (this.selectedFiles.length === 0) {
//       this.clearSenderPreview();
//       return;
//     }
//     this.senderPreviewIndex = Math.min(this.senderPreviewIndex, this.selectedFiles.length - 1);
//     this.buildSenderPreview(this.selectedFiles[this.senderPreviewIndex]);
//   }

//   private clearSenderPreview(): void {
//     if (this.senderPreviewImageUrl) {
//       URL.revokeObjectURL(this.senderPreviewImageUrl);
//       this.senderPreviewImageUrl = '';
//     }
//     this.senderPreviewKind = 'none';
//     this.senderPreviewText = '';
//     this.senderPreviewLoading = false;
//   }

//   async buildSenderPreview(file: File): Promise<void> {
//     this.clearSenderPreview();
//     this.senderPreviewLoading = true;
//     const nameLower = file.name.toLowerCase();

//     try {
//       if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nameLower)) {
//         this.senderPreviewImageUrl = URL.createObjectURL(file);
//         this.senderPreviewKind = 'image';
//         return;
//       }

//       if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.senderPreviewKind = 'pdf';
//         this.cdr.detectChanges();
//         const buf = await file.arrayBuffer();
//         const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
//         const doc = await loadingTask.promise;
//         const page = await doc.getPage(1);
//         const canvas = this.senderPreviewCanvas?.nativeElement;
//         if (canvas) {
//           const vp0 = page.getViewport({ scale: 1 });
//           const scale = Math.min(280 / vp0.width, 1.0);
//           const vp = page.getViewport({ scale });
//           canvas.width = Math.floor(vp.width);
//           canvas.height = Math.floor(vp.height);
//           const ctx = canvas.getContext('2d');
//           if (ctx) await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//         }
//         loadingTask.destroy().catch(() => {});
//         return;
//       }

//       if (nameLower.endsWith('.docx') || file.type.includes('wordprocessingml')) {
//         const buf = await file.arrayBuffer();
//         const res = await mammoth.extractRawText({ arrayBuffer: buf });
//         this.senderPreviewText = (res.value || '(Empty Word document)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || file.type.includes('spreadsheet')) {
//         const buf = await file.arrayBuffer();
//         const wb = XLSX.read(buf, { type: 'array' });
//         const first = wb.SheetNames[0];
//         const rows = first ? XLSX.utils.sheet_to_json<string[]>(wb.Sheets[first], { header: 1 }) : [];
//         this.senderPreviewText =
//           rows
//             .slice(0, 14)
//             .map((r) => r.map((c) => String(c ?? '')).join(' | '))
//             .join('\n') || '(Empty spreadsheet)';
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (file.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         const txt = await file.text();
//         this.senderPreviewText = (txt || '(Empty file)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       this.senderPreviewKind = 'none';
//     } catch {
//       this.senderPreviewKind = 'none';
//     } finally {
//       this.senderPreviewLoading = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private async packFilesIntoSingleFile(files: File[]): Promise<File> {
//     if (files.length === 1) return files[0];
//     const items: { name: string; mimeType: string; base64: string }[] = [];
//     for (const f of files) {
//       const buf = new Uint8Array(await f.arrayBuffer());
//       let bin = '';
//       for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
//       items.push({
//         name: f.name,
//         mimeType: f.type || 'application/octet-stream',
//         base64: btoa(bin),
//       });
//     }
//     const bundleJson = JSON.stringify({
//       __cipherlock_bundle__: true,
//       sender_name: this.senderName.trim() || 'CipherLock Sender',
//       files: items,
//     });
//     return new File([bundleJson], `Bundle_${files.length}_files.cpbundle.json`, {
//       type: 'application/json',
//     });
//   }

//   async copyText(value: string, label = 'Capsule ID'): Promise<void> {
//     try {
//       await navigator.clipboard.writeText(value);
//       this.showToast(`${label} copied: ${value}`, 'success');
//     } catch {
//       this.showToast(`Could not copy ${label} automatically.`, 'error');
//     }
//   }

//   toggleAuditTrail(capsuleId: string): void {
//     this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
//   }

//   jumpToRecordAudit(capsuleId: string): void {
//     this.activeTab = 'records';
//     this.recordFilter = 'all';
//     this.searchQuery = capsuleId;
//     this.expandedAuditId = capsuleId;
//   }

//   // --- TAB 1: LOCK & SEND ---
//   async lockAndSend(): Promise<void> {
//     if (this.selectedFiles.length === 0 || !this.recipientName.trim() || !this.mobile.trim()) {
//       this.showToast('Select 1–5 files and enter recipient name & mobile number.', 'error');
//       return;
//     }
//     if (this.capsulePin.trim() && !/^\d{4}$/.test(this.capsulePin.trim())) {
//       this.showToast('Optional Capsule PIN must be exactly 4 digits.', 'error');
//       return;
//     }

//     this.isLocking = true;
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'sending';
//     this.showToast('Encrypting with hybrid post-quantum envelope in RAM...', 'info');

//     try {
//       const fileCount = this.selectedFiles.length;
//       const packedFile = await this.packFilesIntoSingleFile(this.selectedFiles);
//       const originalName =
//         fileCount === 1
//           ? this.selectedFiles[0].name
//           : `Folder Bundle (${fileCount} files): ${this.selectedFiles[0].name}`;
//       const senderDisplay = this.senderName.trim() || this.teamWorkspace || 'CipherLock Sender';
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';
//       const isOneTime = this.oneTimeView;
//       const pinValue = this.capsulePin.trim();
//       const pinHash = pinValue ? await this.cryptoService.hashText(pinValue) : '';
//       const shouldZk = this.zkEncryptMetadata && !!this.zkKeyHex;

//       const split = await this.cryptoService.encryptAndSplit(
//         packedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       const pqTag = await this.advSecurity.buildHybridPqTag('pending', split.mobileHash);
//       const parsedEnvelope = JSON.parse(split.envelopeJson);
//       parsedEnvelope.sender_name = senderDisplay;
//       parsedEnvelope.pq_hybrid_tag = pqTag;
//       parsedEnvelope.sender_sig = await this.cryptoService.hashText(
//         `${senderDisplay}|${originalName}|${split.mobileHash}|${pqTag}`
//       );
//       const signedEnvelopeJson = JSON.stringify(parsedEnvelope);

//       const res = await fetch(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes),
//           one_time_view: isOneTime,
//         }),
//       });

//       if (!res.ok) throw new Error('Could not reach Rust backend on Render.');
//       const data = await res.json();
//       const capsuleId = data.capsule_id;

//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 40);
//       this.lastCapsuleId = capsuleId;
//       this.lastPqTag = pqTag;
//       this.lastRecipientLabel = `${recipientName} (${split.maskedMobile})`;
//       this.lastCplockFile = new File([signedEnvelopeJson], `${safeName}_${capsuleId}.cplock`, {
//         type: 'application/octet-stream',
//       });

//       if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//       this.shareAutoClearTimeout = setTimeout(() => {
//         this.clearLastShare();
//         this.showToast('In-memory .cplock cleared after 5 minutes for hygiene.', 'info');
//       }, 5 * 60 * 1000);

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}&auto=inbox`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock by ${senderDisplay}.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         (pinValue ? `Requires 4-digit PIN (shared separately).\n` : '') +
//         `Open securely with your mobile OTP:\n${this.shareLink}`;

//       // Zero-Knowledge encrypt metadata for Firestore if Passkey PRF is active
//       const storedDocName = shouldZk
//         ? await this.advSecurity.encryptMetadataField(originalName, this.zkKeyHex)
//         : originalName;
//       const storedRecipient = shouldZk
//         ? await this.advSecurity.encryptMetadataField(recipientName, this.zkKeyHex)
//         : recipientName;

//       this.selectedFiles = [];
//       this.clearSenderPreview();
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.capsulePin = '';
//       this.isLocking = false;
//       this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');
//       this.cdr.detectChanges();

//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           doc_name: storedDocName,
//           zk_encrypted: shouldZk,
//           file_count: fileCount,
//           sender_name: senderDisplay,
//           team_workspace: this.teamWorkspace,
//           recipient_name: storedRecipient,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           delivery_stage: 'queued',
//           open_count: 0,
//           blocked_attempts: 0,
//           one_time_view: isOneTime,
//           pin_protected: !!pinHash,
//           pin_hash: pinHash || undefined,
//           pq_hybrid_tag: pqTag,
//           reading_timer_secs: Number(this.readingTimerSecs) || 0,
//           time_window_start: this.timeWindowStart || undefined,
//           time_window_end: this.timeWindowEnd || undefined,
//           quorum_required: Number(this.quorumRequired) || 1,
//           quorum_approvals: 0,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() =>
//           this.inboxRelay.sendToInbox(
//             {
//               capsule_id: capsuleId,
//               doc_name: originalName,
//               file_count: fileCount,
//               sender_name: senderDisplay,
//               recipient_name: recipientName,
//               masked_mobile: split.maskedMobile,
//               recipient_mobile_hash: split.mobileHash,
//               purpose_note: purpose,
//               pin_protected: !!pinHash,
//               expires_at: data.expires_at,
//             },
//             signedEnvelopeJson
//           )
//         )
//         .then(() => {
//           this.inboxDeliveryStatus = 'delivered';
//           return this.ledgerService.appendAuditEvent(
//             capsuleId,
//             'Delivered to Inbox',
//             `Encrypted chunks queued (${pqTag})`,
//             this.deviceHint
//           );
//         })
//         .then(() => this.loadRecords())
//         .catch(() => {
//           this.inboxDeliveryStatus = 'failed';
//           this.cdr.detectChanges();
//         });
//     } catch (err: any) {
//       this.showToast(err.message || 'Something went wrong while locking the file.', 'error');
//       this.inboxDeliveryStatus = 'idle';
//       this.isLocking = false;
//     }
//   }

//   async notifyCipherLockRecipient(): Promise<void> {
//     if (!this.lastCapsuleId) return;
//     if (this.inboxDeliveryStatus === 'sending') {
//       this.showToast('Still delivering encrypted capsule to recipient Inbox...', 'info');
//       return;
//     }
//     await this.copyShareMessage();
//     this.shareHint = `Delivered to ${this.lastRecipientLabel}'s CipherLock Inbox! Share the copied magic link.`;
//     this.cdr.detectChanges();
//   }

//   // async shareViaApp(): Promise<void> {
//   //   if (!this.lastCplockFile) return;
//   //   this.shareHint = '';
//   //   const nav = navigator as any;
//   //   const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

//   //   if (!isMobile || !nav.share) {
//   //     await this.copyShareMessage();
//   //     this.shareHint = 'Native app share sheets are only available on mobile Chrome/Safari. Magic link copied instead.';
//   //     return;
//   //   }

//   //   const shareName = this.lastCplockFile.name.endsWith('.txt')
//   //     ? this.lastCplockFile.name
//   //     : `${this.lastCplockFile.name}.txt`;
//   //   const shareableFile = new File([this.lastCplockFile], shareName, { type: 'text/plain' });
//   //   const canShareFile =
//   //     typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

//   //   const payload = canShareFile
//   //     ? { title: `CipherLock Capsule (${this.lastCapsuleId})`, text: this.shareMessageText, files: [shareableFile] }
//   //     : { title: `CipherLock Capsule (${this.lastCapsuleId})`, text: this.shareMessageText };

//   //   try {
//   //     await nav.share(payload);
//   //   } catch (err: any) {
//   //     if (err?.name === 'AbortError') return;
//   //     await this.copyShareMessage();
//   //     this.shareHint = 'Could not open native share sheet — magic link copied instead.';
//   //   }
//   // }



//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = navigator as any;
//     if (typeof nav.share !== 'function') {
//       await this.copyShareMessage();
//       this.shareHint = 'Your browser does not support native app sharing — magic link copied instead.';
//       return;
//     }

//     const shareName = this.lastCplockFile.name.endsWith('.txt')
//       ? this.lastCplockFile.name
//       : `${this.lastCplockFile.name}.txt`;

//     const shareableFile = new File([this.lastCplockFile], shareName, {
//       type: 'text/plain',
//     });

//     const canShareFile =
//       typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

//     const payload = canShareFile
//       ? {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//           files: [shareableFile],
//         }
//       : {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//         };

//     try {
//       await nav.share(payload);
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return;
//       this.showToast(`Share error: ${err?.name || 'Error'} — ${err?.message || ''}`, 'error');
//       this.shareHint = `Browser blocked share sheet (${err?.name}). Open in Android Chrome (not WhatsApp browser).`;
//     }
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     const url = URL.createObjectURL(this.lastCplockFile);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = this.lastCplockFile.name;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       this.showToast('Magic link & Capsule ID copied!', 'success');
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.showToast('Could not copy automatically.', 'error');
//     }
//   }

//   clearLastShare(): void {
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     this.lastCplockFile = null;
//     this.lastPqTag = '';
//     this.lastRecipientLabel = '';
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'idle';
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords();
//       this.inboxRelay.cleanupExpiredInbox().catch(() => {});
//       try {
//         const res = await fetch(`${this.API_URL}/api/records`);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));
//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {}
//       this.records = firestoreList;
//       await this.refreshDecryptedLabels();
//     } finally {
//       this.isLoadingRecords = false;
//     }
//   }

//   async extendCapsuleTimer(rec: RecordEntry, minutes = 30): Promise<void> {
//     const baseMs = Math.max(Date.now(), new Date(rec.expires_at).getTime());
//     const newExpires = new Date(baseMs + minutes * 60_000).toISOString();
//     try {
//       await this.ledgerService.extendExpiry(rec.capsule_id, newExpires, minutes);
//       fetch(`${this.API_URL}/api/capsules/${rec.capsule_id}/extend`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ add_minutes: minutes }),
//       }).catch(() => {});
//       rec.expires_at = newExpires;
//       this.showToast(`Extended ${rec.capsule_id} by +${minutes} min.`, 'success');
//       await this.loadRecords();
//     } catch {
//       this.showToast('Could not extend capsule timer.', 'error');
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, { method: 'POST' });
//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       let receipt: BurnReceipt;
//       if (res.ok) {
//         receipt = await res.json();
//       } else {
//         receipt = {
//           capsule_id: capsuleId,
//           destroyed_at: new Date().toISOString(),
//           reason: 'Manually revoked (RAM cleared)',
//         };
//       }
//       if (!receipt.signature) {
//         receipt.signature = await this.advSecurity.computeReceiptDigest(JSON.stringify(receipt));
//       }
//       await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//       await this.loadRecords();
//       this.showToast(`Capsule ${capsuleId} revoked & burn receipt signed.`, 'success');
//     } catch {
//       this.showToast('Failed to revoke capsule.', 'error');
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `burn-receipt-${rec.capsule_id}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 3: OPEN A FILE ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first to check your Inbox.', 'error');
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.showToast(err?.message || 'Could not load CipherLock Inbox.', 'error');
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     if (this.isFetchingChunks) return;
//     this.openCapsuleId = item.capsule_id;
//     this.isFetchingChunks = true;
//     this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
//     this.inboxStatus = '';
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks,
//         (loaded, total) => {
//           this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
//           this.cdr.detectChanges();
//         }
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       await this.ledgerService.markPulledIntoRam(item.capsule_id, this.deviceHint);
//       this.inboxStatus = `Loaded "${item.doc_name}" into RAM — verify OTP${item.pin_protected ? ' & PIN' : ''} below.`;
//       this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to load encrypted capsule.', 'error');
//     } finally {
//       this.isFetchingChunks = false;
//       this.chunkProgressText = '';
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedCplockFile = input.files[0];
//       const match = this.selectedCplockFile.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first.', 'error');
//       return;
//     }
//     this.isSendingOtp = true;
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//       this.showToast('OTP sent via SMS.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to send OTP.', 'error');
//       this.otpSent = false;
//     } finally {
//       this.isSendingOtp = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private isWithinTimeWindow(start?: string, end?: string): boolean {
//     if (!start || !end) return true;
//     const now = new Date();
//     const cur = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
//     return cur >= start && cur <= end;
//   }

//   private startDeadManTimer(seconds: number): void {
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = seconds;
//     if (seconds <= 0) return;
//     this.deadManInterval = setInterval(() => {
//       this.deadManSecondsLeft -= 1;
//       if (this.deadManSecondsLeft <= 0) {
//         this.closeViewer();
//         this.showToast('Dead-Man Reading Timer expired — RAM wiped automatically.', 'info');
//       }
//       this.cdr.detectChanges();
//     }, 1000);
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
//       this.showToast('Enter Capsule ID, Mobile Number, and load or select the .cplock file.', 'error');
//       return;
//     }
//     if (!this.otpSent || !this.otpCode.trim()) {
//       this.showToast('Please request and enter the 6-digit OTP first.', 'error');
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     const matchedRec = this.records.find((r) => r.capsule_id === capsuleId);

//     // Time-window check
//     if (matchedRec && !this.isWithinTimeWindow(matchedRec.time_window_start, matchedRec.time_window_end)) {
//       await this.ledgerService.incrementBlocked(capsuleId, 'Outside allowed business-hours window', this.deviceHint).catch(() => {});
//       this.showToast(`Blocked: allowed only between ${matchedRec.time_window_start} and ${matchedRec.time_window_end}.`, 'error');
//       return;
//     }

//     // Device-bound check
//     if (matchedRec?.bound_device_id && matchedRec.bound_device_id !== this.deviceId) {
//       await this.ledgerService.incrementBlocked(capsuleId, 'Second device blocked (device-bound session)', this.deviceHint).catch(() => {});
//       this.triggerLocalNotification('Blocked Attempt', `Second device tried to open ${capsuleId}`);
//       this.showToast('Access blocked: this capsule is bound to the first unlocked device.', 'error');
//       return;
//     }

//     // Optional PIN check
//     if (matchedRec?.pin_protected && matchedRec.pin_hash) {
//       if (!this.openPin.trim()) {
//         this.showToast('This capsule requires a 4-digit PIN from the sender.', 'error');
//         return;
//       }
//       const enteredHash = await this.cryptoService.hashText(this.openPin.trim());
//       if (enteredHash !== matchedRec.pin_hash) {
//         await this.ledgerService.incrementBlocked(capsuleId, 'Incorrect 4-digit Capsule PIN', this.deviceHint).catch(() => {});
//         this.showToast('Incorrect 4-digit PIN. Access denied.', 'error');
//         return;
//       }
//     }

//     this.isUnlocking = true;
//     this.closeViewer();

//     try {
//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode);

//       // Multi-party Quorum check (M-of-N)
//       if (matchedRec?.quorum_required && matchedRec.quorum_required > 1) {
//         const currentApprovals = (matchedRec.quorum_approvals || 0) + 1;
//         await this.ledgerService.addQuorumApproval(capsuleId, this.deviceHint);
//         if (currentApprovals < matchedRec.quorum_required) {
//           this.showToast(`Quorum approval ${currentApprovals}/${matchedRec.quorum_required} recorded. Waiting for next approver.`, 'info');
//           await this.loadRecords();
//           return;
//         }
//       }

//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ mobile_hash: mobileHash, firebase_id_token: idToken }),
//       });

//       if (!res.ok) {
//         const msg = await res.text();
//         await this.ledgerService.incrementBlocked(capsuleId, msg || 'Access denied', this.deviceHint).catch(() => {});
//         this.triggerLocalNotification('Blocked Attempt', `Unauthorized access blocked on ${capsuleId}`);
//         await this.loadRecords();
//         throw new Error(msg || 'Access denied.');
//       }

//       const unlockData = await res.json();
//       const envelopeJson = await this.selectedCplockFile.text();
//       let envelopeMeta: any = {};
//       try { envelopeMeta = JSON.parse(envelopeJson); } catch {}

//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, unlockData.half_b);
//       const masked = this.cryptoService.maskMobile(this.openMobile);
//       await this.ledgerService.markOpened(capsuleId, masked, this.deviceHint, this.deviceId).catch(() => {});
//       this.triggerLocalNotification('Capsule Opened', `${decrypted.docName} opened by ${masked}`);

//       this.openedCapsuleId = capsuleId;
//       this.openedSenderName = envelopeMeta.sender_name || matchedRec?.sender_name || 'Verified Sender';
//       this.openedPqTag = envelopeMeta.pq_hybrid_tag || matchedRec?.pq_hybrid_tag || '';
//       this.openedExpiresAt = matchedRec?.expires_at || '';
//       this.openedViewCount = (matchedRec?.open_count || 0) + 1;
//       this.openedOneTime = !!matchedRec?.one_time_view;
//       this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
//       this.openPin = '';

//       if (decrypted.docName.endsWith('.cpbundle.json')) {
//         const bundleText = await decrypted.blob.text();
//         const parsed = JSON.parse(bundleText);
//         if (parsed.__cipherlock_bundle__ && Array.isArray(parsed.files)) {
//           this.openedBundle = parsed.files.map((f: any) => {
//             const raw = atob(f.base64);
//             const bytes = new Uint8Array(raw.length);
//             for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
//             return {
//               name: f.name,
//               mimeType: f.mimeType || 'application/octet-stream',
//               blob: new Blob([bytes], { type: f.mimeType || 'application/octet-stream' }),
//             };
//           });
//           this.openedBundleIndex = 0;
//           this.openedDocName = this.openedBundle[0].name;
//           this.openedMimeType = this.openedBundle[0].mimeType;
//           this.currentOpenedBlob = this.openedBundle[0].blob;
//         }
//       } else {
//         this.openedBundle = [];
//         this.openedDocName = decrypted.docName;
//         this.openedMimeType = decrypted.mimeType;
//         this.currentOpenedBlob = decrypted.blob;
//       }

//       this.isDecrypted = true;
//       this.cdr.detectChanges();
//       if (this.currentOpenedBlob) await this.renderDecryptedBlob(this.currentOpenedBlob);
//       this.startLiveWatermarkRefresh();
//       this.startDeadManTimer(matchedRec?.reading_timer_secs || 0);
//       await this.loadRecords();
//       this.showToast('Document decrypted safely in RAM.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to verify OTP or unlock document.', 'error');
//     } finally {
//       this.isUnlocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async switchOpenedBundleFile(index: number): Promise<void> {
//     const f = this.openedBundle[index];
//     if (!f) return;
//     this.openedBundleIndex = index;
//     this.openedDocName = f.name;
//     this.openedMimeType = f.mimeType;
//     this.currentOpenedBlob = f.blob;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     await this.renderDecryptedBlob(f.blob);
//   }

//   replySecurely(): void {
//     const targetName = this.openedSenderName || 'Original Sender';
//     const refId = this.openedCapsuleId;
//     this.closeViewer();
//     this.activeTab = 'send';
//     this.recipientName = targetName;
//     this.purposeNote = `Secure reply to ${refId}`;
//     this.showToast(`Ready to send an encrypted reply to ${targetName}.`, 'info');
//   }

//   private get liveWatermarkText(): string {
//     return `${this.currentRecipientLabel} • ${this.deviceHint} • ${new Date().toLocaleTimeString()}`;
//   }

//   private startLiveWatermarkRefresh(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     this.watermarkInterval = setInterval(() => {
//       if (!this.isDecrypted || !this.dynamicWatermark) return;
//       if (this.previewKind === 'pdf') this.renderPdfPage(this.pdfPage);
//       else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//       else if (this.previewKind === 'image' && this.currentImageBlob) this.drawImageCanvas(this.currentImageBlob);
//     }, 60_000);
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();
//     if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//       this.previewKind = 'pdf';
//       this.isPdf = true;
//       const arrayBuffer = await blob.arrayBuffer();
//       this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//       this.pdfDoc = await this.pdfLoadingTask.promise;
//       this.pdfTotalPages = this.pdfDoc.numPages;
//       this.pdfPage = 1;
//       await this.renderPdfPage(this.pdfPage);
//       return;
//     }
//     if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//       this.previewKind = 'image';
//       this.isPdf = false;
//       this.pdfTotalPages = 0;
//       this.currentImageBlob = blob;
//       this.drawImageCanvas(blob);
//       return;
//     }
//     if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//       const result = await mammoth.extractRawText({ arrayBuffer: await blob.arrayBuffer() });
//       this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX: ${this.openedDocName}`);
//       return;
//     }
//     if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//       const wb = XLSX.read(await blob.arrayBuffer(), { type: 'array' });
//       const lines: string[] = [];
//       for (const s of wb.SheetNames) {
//         lines.push(`=== Sheet: ${s} ===`);
//         for (const r of XLSX.utils.sheet_to_json<string[]>(wb.Sheets[s], { header: 1 })) {
//           lines.push(r.map((c) => String(c ?? '')).join('  |  '));
//         }
//       }
//       this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Sheet: ${this.openedDocName}`);
//       return;
//     }
//     if (blob.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//       this.setupPaginatedText((await blob.text()) || '(Empty file)', `Text: ${this.openedDocName}`);
//       return;
//     }
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrapped: string[] = [];
//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= 90) wrapped.push(rawLine);
//       else for (let i = 0; i < rawLine.length; i += 90) wrapped.push(rawLine.slice(i, i + 90));
//     }
//     this.textPages = [];
//     for (let i = 0; i < wrapped.length; i += 38) {
//       this.textPages.push([headerTitle, '─'.repeat(70), ...wrapped.slice(i, i + 38)]);
//     }
//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length || 1;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const lines = this.textPages[pageNum - 1] || [];
//     canvas.width = 800;
//     canvas.height = Math.max(420, lines.length * 22 + 50);
//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     lines.forEach((line, idx) => {
//       ctx.fillStyle = idx === 0 ? '#0B2545' : idx === 1 ? '#cbd5e1' : '#1e293b';
//       ctx.font = idx === 0 ? 'bold 14px Segoe UI' : '13px Consolas, monospace';
//       ctx.fillText(line, 24, 34 + idx * 22);
//     });
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseVp = page.getViewport({ scale: 1 });
//       const scale = (Math.min(baseVp.width, 820) / baseVp.width) * 1.25;
//       const vp = page.getViewport({ scale });
//       canvas.width = Math.floor(vp.width);
//       canvas.height = Math.floor(vp.height);
//       await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       this.cdr.detectChanges();
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       const w = Math.min(img.naturalWidth || 720, 760);
//       const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//       canvas.width = w;
//       canvas.height = h;
//       ctx.drawImage(img, 0, 0, w, h);
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
//       if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, w, h, this.liveWatermarkText);
//       URL.revokeObjectURL(url);
//       this.cdr.detectChanges();
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     ctx.fillStyle = '#fff';
//     ctx.font = 'bold 20px Segoe UI';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);
//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}`, 40, 168);
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, text: string): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 15px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 84) {
//       for (let x = -width; x < width; x += 390) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     const shouldAutoBurn = this.isDecrypted && this.openedOneTime && !!this.openedCapsuleId;
//     const burnId = this.openedCapsuleId;
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = 0;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.currentImageBlob = null;
//     this.currentOpenedBlob = null;
//     this.openedBundle = [];
//     this.isPdf = false;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);

//     if (shouldAutoBurn) {
//       this.inboxRelay.deleteFromInbox(burnId).catch(() => {});
//       this.ledgerService
//         .appendAuditEvent(burnId, 'Auto-Burned After Reading', 'Inbox chunks purged on close', this.deviceHint)
//         .catch(() => {});
//     }
//   }

//   printViaPangoShield(): void {
//     const printWin = window.open('https://print.bharatonlinesafetyservices.com/user', '_blank', 'noopener');
//     if (printWin && this.currentOpenedBlob) {
//       const blobToSend = this.currentOpenedBlob;
//       const docName = this.openedDocName;
//       setTimeout(() => {
//         try {
//           printWin.postMessage(
//             { type: 'CIPHERLOCK_RAM_HANDOFF', fileName: docName, mimeType: this.openedMimeType, blob: blobToSend },
//             'https://print.bharatonlinesafetyservices.com'
//           );
//         } catch {}
//       }, 1500);
//       this.showToast('Sent in-RAM document to PangoShield print queue.', 'success');
//     }
//   }

//   async panicRevokeAll(): Promise<void> {
//     if (!this.confirmPanic) {
//       this.confirmPanic = true;
//       setTimeout(() => (this.confirmPanic = false), 5000);
//       return;
//     }
//     this.confirmPanic = false;
//     this.isPanicRevoking = true;
//     try {
//       for (const rec of this.activeCapsules) await this.revokeCapsule(rec.capsule_id);
//       this.closeViewer();
//       this.clearLastShare();
//       this.showToast('Panic Revoke complete: all active keys & inbox capsules wiped.', 'success');
//     } finally {
//       this.isPanicRevoking = false;
//     }
//   }

//   exportSecurityReport(): void {
//     const report = {
//       exported_at: new Date().toISOString(),
//       workspace: this.teamWorkspace,
//       summary: {
//         active: this.activeCapsules.length,
//         expired: this.expiredCapsules.length,
//         revoked: this.revokedCapsules.length,
//         blocked_attempts: this.totalBlockedAttempts,
//         burn_receipts: this.burnReceiptsCount,
//         vault_health: this.vaultHealthLabel,
//       },
//       security_incidents: this.securityIncidents,
//       records: this.records,
//     };
//     const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-security-report-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   exportLedger(): void {
//     const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }
// }




// import {
//   Component,
//   OnInit,
//   OnDestroy,
//   HostListener,
//   ViewChild,
//   ElementRef,
//   ChangeDetectorRef,
// } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';
// import { AdvancedSecurityService } from './advanced-security.service';

// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// interface ToastMessage {
//   id: number;
//   text: string;
//   type: 'success' | 'error' | 'info';
// }

// interface SecurityIncident {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   timestamp: string;
//   detail: string;
//   device_hint?: string;
// }

// interface BundleFile {
//   name: string;
//   mimeType: string;
//   blob: Blob;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit, OnDestroy {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('senderPreviewCanvas') senderPreviewCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   isReceiverMode = false;
//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   recordFilter: 'all' | 'active' | 'opened' | 'expired' | 'revoked' = 'all';
//   isDragOver = false;

//   // Team Workspace
//   teamWorkspace = 'Personal Vault';

//   // WebAuthn Passkey PRF / Zero-Knowledge Master Key
//   zkKeyHex = '';
//   passkeyLabel = '';
//   passkeyStatus = 'Locked (Metadata Plaintext)';

//   // Live clock & timers
//   nowMs = Date.now();
//   private tickInterval: any;
//   private watermarkInterval: any;
//   private shareAutoClearTimeout: any;
//   private deadManInterval: any;
//   deadManSecondsLeft = 0;

//   // Persistent browser device token
//   private deviceId = '';

//   // Toasts
//   toasts: ToastMessage[] = [];
//   private toastCounter = 0;

//   // Tab 1: Send & Lock
//   selectedFiles: File[] = [];
//   senderPreviewIndex = 0;
//   senderPreviewKind: 'none' | 'image' | 'pdf' | 'text' = 'none';
//   senderPreviewImageUrl = '';
//   senderPreviewText = '';
//   senderPreviewLoading = false;

//   senderName = '';
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   capsulePin = '';
//   ttlMinutes = 60;
//   readingTimerSecs = 90;
//   timeWindowStart = '';
//   timeWindowEnd = '';
//   quorumRequired = 1;
//   zkEncryptMetadata = false;
//   dynamicWatermark = true;
//   forensicWatermark = true;
//   oneTimeView = true;

//   isLocking = false;
//   lastCapsuleId = '';
//   lastRecipientLabel = '';
//   lastCplockFile: File | null = null;
//   lastPqTag = '';
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';
//   inboxDeliveryStatus: 'idle' | 'sending' | 'delivered' | 'failed' = 'idle';

//   // Tab 2: My Records
//   records: RecordEntry[] = [];
//   decryptedLabels = new Map<string, { doc_name: string; recipient_name: string }>();
//   isLoadingRecords = false;
//   expandedAuditId: string | null = null;

//   // Tab 3: Open a File (Receiver)
//   openCapsuleId = '';
//   openMobile = '';
//   openPin = '';
//   autoHighlightId = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   isDecrypted = false;
//   isBlurred = false;

//   openedCapsuleId = '';
//   openedDocName = '';
//   openedMimeType = '';
//   openedExpiresAt = '';
//   openedViewCount = 1;
//   openedOneTime = false;
//   openedSenderName = '';
//   openedSenderMobile = '';
//   openedPqTag = '';
//   currentRecipientLabel = '';
//   openedBundle: BundleFile[] = [];
//   openedBundleIndex = 0;
//   private currentOpenedBlob: Blob | null = null;

//   // Tab 4: Alerts & Vault
//   confirmPanic = false;
//   isPanicRevoking = false;

//   // Inbox
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   isFetchingChunks = false;
//   chunkProgressText = '';
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Viewer pagination
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentImageBlob: Blob | null = null;
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private advSecurity: AdvancedSecurityService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     this.deviceId = this.getOrCreateDeviceId();
//     this.registerPwaServiceWorker();
//     this.loadRecords();

//     this.tickInterval = setInterval(() => {
//       this.nowMs = Date.now();
//     }, 1000);

//     const params = new URLSearchParams(window.location.search);
//     const sharedId = params.get('id')?.trim();
//     const autoInbox = params.get('auto') === 'inbox';
//     if (sharedId) {
//       this.isReceiverMode = true;
//       this.activeTab = 'open';
//       this.openCapsuleId = sharedId;
//       this.autoHighlightId = sharedId;
//       this.showToast(`Capsule ID ${sharedId} loaded from link.`, 'info');
//       if (autoInbox && this.openMobile.trim()) {
//         this.checkMyInbox();
//       }
//     }
//   }

//   ngOnDestroy(): void {
//     this.clearSenderPreview();
//     if (this.tickInterval) clearInterval(this.tickInterval);
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//   }

//   private registerPwaServiceWorker(): void {
//     if ('serviceWorker' in navigator) {
//       navigator.serviceWorker.register('/firebase-messaging-sw.js').catch(() => {});
//     }
//   }

//   // --- WEBAUTHN PASSKEY PRF ---
//   async setupPasskeyPrf(): Promise<void> {
//     try {
//       const result = await this.advSecurity.derivePasskeyMasterKey(this.senderName || this.teamWorkspace);
//       this.zkKeyHex = result.keyHex;
//       this.passkeyStatus = result.usedPrf
//         ? 'Active (Hardware Passkey PRF)'
//         : 'Active (Passkey Derived Key)';
//       this.zkEncryptMetadata = true;
//       await this.refreshDecryptedLabels();
//       this.showToast('Passkey PRF unlocked — Zero-Knowledge metadata encryption enabled.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Passkey setup cancelled.', 'error');
//     }
//   }

//   private async refreshDecryptedLabels(): Promise<void> {
//     this.decryptedLabels.clear();
//     if (!this.zkKeyHex) return;
//     for (const r of this.records) {
//       if (r.zk_encrypted) {
//         const doc_name = await this.advSecurity.decryptMetadataField(r.doc_name, this.zkKeyHex);
//         const recipient_name = await this.advSecurity.decryptMetadataField(r.recipient_name, this.zkKeyHex);
//         this.decryptedLabels.set(r.capsule_id, { doc_name, recipient_name });
//       }
//     }
//     this.cdr.detectChanges();
//   }

//   getDisplayDocName(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.doc_name || rec.doc_name;
//   }

//   getDisplayRecipient(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.recipient_name || rec.recipient_name;
//   }

//   get selectedFile(): File | null {
//     return this.selectedFiles[this.senderPreviewIndex] || this.selectedFiles[0] || null;
//   }

//   private getOrCreateDeviceId(): string {
//     try {
//       let id = localStorage.getItem('cipherlock_device_id');
//       if (!id) {
//         id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
//         localStorage.setItem('cipherlock_device_id', id);
//       }
//       return id;
//     } catch {
//       return `dev_ram_${Date.now().toString(36)}`;
//     }
//   }

//   get deviceHint(): string {
//     const ua = navigator.userAgent;
//     const os = /Android/i.test(ua)
//       ? 'Android'
//       : /iPhone|iPad/i.test(ua)
//       ? 'iOS'
//       : /Win/i.test(ua)
//       ? 'Windows'
//       : /Mac/i.test(ua)
//       ? 'macOS'
//       : 'Linux';
//     const browser = /Edg/i.test(ua)
//       ? 'Edge'
//       : /Chrome/i.test(ua)
//       ? 'Chrome'
//       : /Firefox/i.test(ua)
//       ? 'Firefox'
//       : /Safari/i.test(ua)
//       ? 'Safari'
//       : 'Browser';
//     const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
//     return `${os} ${browser}${tz ? ' • ' + tz : ''}`;
//   }

//   // Android-safe notifications via Service Worker (avoids Illegal constructor crash)
//   private async triggerLocalNotification(title: string, body: string): Promise<void> {
//     if (!('Notification' in window) || Notification.permission !== 'granted') return;
//     try {
//       if ('serviceWorker' in navigator) {
//         const reg = await navigator.serviceWorker.ready;
//         await reg.showNotification(title, { body, icon: '/favicon.ico' });
//         return;
//       }
//       if (!/Android/i.test((globalThis.navigator as Navigator).userAgent)) {
//         new Notification(title, { body });
//       }
//     } catch {
//       // Never break unlock or main flow if notification API is blocked
//     }
//   }

//   enablePushAlerts(): void {
//     if (!('Notification' in window)) {
//       this.showToast('Push notifications are not supported by this browser.', 'info');
//       return;
//     }
//     Notification.requestPermission().then((perm) => {
//       if (perm === 'granted') {
//         this.showToast('Live browser alerts enabled!', 'success');
//         this.triggerLocalNotification(
//           'CipherLock Alerts Active',
//           'You will be notified on opens & blocked attempts.'
//         );
//       } else {
//         this.showToast('Notification permission denied.', 'error');
//       }
//     });
//   }

//   showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
//     const id = ++this.toastCounter;
//     this.toasts.push({ id, text, type });
//     this.cdr.detectChanges();
//     setTimeout(() => {
//       this.toasts = this.toasts.filter((t) => t.id !== id);
//       this.cdr.detectChanges();
//     }, 4500);
//   }

//   dismissToast(id: number): void {
//     this.toasts = this.toasts.filter((t) => t.id !== id);
//   }

//   getEffectiveStatus(rec: RecordEntry): 'Active' | 'Opened' | 'Revoked' | 'Expired' {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     if (new Date(rec.expires_at).getTime() <= this.nowMs) return 'Expired';
//     return rec.status;
//   }

//   getDeliveryStageLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Burned';
//     if (rec.status === 'Opened' || rec.delivery_stage === 'opened') return 'Opened / Burned';
//     if (rec.delivery_stage === 'pulled') return 'Pulled into RAM';
//     return 'Queued';
//   }

//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter(
//       (r) => this.getEffectiveStatus(r) === 'Active' || this.getEffectiveStatus(r) === 'Opened'
//     );
//   }

//   get expiredCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Expired');
//   }

//   get revokedCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Revoked');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => (r.blocked_attempts || 0) > 0);
//   }

//   get securityIncidents(): SecurityIncident[] {
//     const incidents: SecurityIncident[] = [];
//     for (const rec of this.records) {
//       const blockedEvents = (rec.audit_trail || []).filter((e) =>
//         e.event.toLowerCase().includes('blocked')
//       );
//       if (blockedEvents.length > 0) {
//         for (const ev of blockedEvents) {
//           incidents.push({
//             capsule_id: rec.capsule_id,
//             doc_name: this.getDisplayDocName(rec),
//             recipient_name: this.getDisplayRecipient(rec),
//             masked_mobile: rec.masked_mobile,
//             timestamp: ev.timestamp,
//             detail: ev.detail || 'Access blocked',
//             device_hint: ev.device_hint || '',
//           });
//         }
//       } else if ((rec.blocked_attempts || 0) > 0) {
//         incidents.push({
//           capsule_id: rec.capsule_id,
//           doc_name: this.getDisplayDocName(rec),
//           recipient_name: this.getDisplayRecipient(rec),
//           masked_mobile: rec.masked_mobile,
//           timestamp: rec.created_at,
//           detail: `${rec.blocked_attempts} unauthorized attempt(s) blocked`,
//         });
//       }
//     }
//     return incidents.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
//   }

//   get vaultHealthLabel(): string {
//     if (this.totalBlockedAttempts === 0) return 'Optimal';
//     if (this.totalBlockedAttempts <= 3) return 'Elevated';
//     return 'High Alert';
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     return this.records.filter((r) => {
//       const eff = this.getEffectiveStatus(r).toLowerCase();
//       const matchesFilter = this.recordFilter === 'all' || eff === this.recordFilter;
//       if (!matchesFilter) return false;
//       if (!q) return true;
//       return (
//         this.getDisplayDocName(r).toLowerCase().includes(q) ||
//         this.getDisplayRecipient(r).toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         r.purpose_note.toLowerCase().includes(q) ||
//         (r.team_workspace || '').toLowerCase().includes(q)
//       );
//     });
//   }

//   isRecordExpired(rec: RecordEntry): boolean {
//     const s = this.getEffectiveStatus(rec);
//     return s === 'Revoked' || s === 'Expired';
//   }

//   getInitials(name: string): string {
//     if (!name || name.startsWith('[')) return 'ZK';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     const s = this.getEffectiveStatus(rec);
//     if (s === 'Revoked') return 'Revoked';
//     if (s === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const totalSecs = Math.floor(diffMs / 1000);
//     const hrs = Math.floor(totalSecs / 3600);
//     const mins = Math.floor((totalSecs % 3600) / 60);
//     const secs = totalSecs % 60;
//     if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
//     if (hrs > 0) return `${hrs}h ${mins}m`;
//     return `${mins}m ${secs.toString().padStart(2, '0')}s`;
//   }

//   get viewerExpiresLabel(): string {
//     if (!this.openedExpiresAt) return 'Active';
//     const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
//   }

//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:beforeunload', ['$event'])
//   onBeforeUnload(event: BeforeUnloadEvent): void {
//     if (this.lastCplockFile) {
//       event.preventDefault();
//       event.returnValue = '';
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;
//     if (event.key === 'Escape') {
//       this.closeViewer();
//       this.showToast('Viewer closed & RAM wiped.', 'info');
//       return;
//     }
//     if (event.key === 'ArrowLeft' && this.isPdf) {
//       event.preventDefault();
//       this.prevPdfPage();
//       return;
//     }
//     if (event.key === 'ArrowRight' && this.isPdf) {
//       event.preventDefault();
//       this.nextPdfPage();
//       return;
//     }
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
//     }
//   }

//   // --- MULTI-FILE PICKER & LIVE PREVIEW ---
//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedFiles = Array.from(input.files).slice(0, 5);
//       this.senderPreviewIndex = 0;
//       this.buildSenderPreview(this.selectedFiles[0]);
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
//       this.selectedFiles = Array.from(event.dataTransfer.files).slice(0, 5);
//       this.senderPreviewIndex = 0;
//       this.buildSenderPreview(this.selectedFiles[0]);
//     }
//   }

//   selectSenderPreviewFile(index: number): void {
//     this.senderPreviewIndex = index;
//     const f = this.selectedFiles[index];
//     if (f) this.buildSenderPreview(f);
//   }

//   removeSelectedFile(index: number): void {
//     this.selectedFiles.splice(index, 1);
//     if (this.selectedFiles.length === 0) {
//       this.clearSenderPreview();
//       return;
//     }
//     this.senderPreviewIndex = Math.min(this.senderPreviewIndex, this.selectedFiles.length - 1);
//     this.buildSenderPreview(this.selectedFiles[this.senderPreviewIndex]);
//   }

//   private clearSenderPreview(): void {
//     if (this.senderPreviewImageUrl) {
//       URL.revokeObjectURL(this.senderPreviewImageUrl);
//       this.senderPreviewImageUrl = '';
//     }
//     this.senderPreviewKind = 'none';
//     this.senderPreviewText = '';
//     this.senderPreviewLoading = false;
//   }

//   async buildSenderPreview(file: File): Promise<void> {
//     this.clearSenderPreview();
//     this.senderPreviewLoading = true;
//     const nameLower = file.name.toLowerCase();

//     try {
//       if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nameLower)) {
//         this.senderPreviewImageUrl = URL.createObjectURL(file);
//         this.senderPreviewKind = 'image';
//         return;
//       }

//       if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.senderPreviewKind = 'pdf';
//         this.cdr.detectChanges();
//         const buf = await file.arrayBuffer();
//         const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
//         const doc = await loadingTask.promise;
//         const page = await doc.getPage(1);
//         const canvas = this.senderPreviewCanvas?.nativeElement;
//         if (canvas) {
//           const vp0 = page.getViewport({ scale: 1 });
//           const scale = Math.min(280 / vp0.width, 1.0);
//           const vp = page.getViewport({ scale });
//           canvas.width = Math.floor(vp.width);
//           canvas.height = Math.floor(vp.height);
//           const ctx = canvas.getContext('2d');
//           if (ctx) await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//         }
//         loadingTask.destroy().catch(() => {});
//         return;
//       }

//       if (nameLower.endsWith('.docx') || file.type.includes('wordprocessingml')) {
//         const buf = await file.arrayBuffer();
//         const res = await mammoth.extractRawText({ arrayBuffer: buf });
//         this.senderPreviewText = (res.value || '(Empty Word document)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || file.type.includes('spreadsheet')) {
//         const buf = await file.arrayBuffer();
//         const wb = XLSX.read(buf, { type: 'array' });
//         const first = wb.SheetNames[0];
//         const rows = first ? XLSX.utils.sheet_to_json<string[]>(wb.Sheets[first], { header: 1 }) : [];
//         this.senderPreviewText =
//           rows
//             .slice(0, 14)
//             .map((r) => r.map((c) => String(c ?? '')).join(' | '))
//             .join('\n') || '(Empty spreadsheet)';
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (file.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         const txt = await file.text();
//         this.senderPreviewText = (txt || '(Empty file)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       this.senderPreviewKind = 'none';
//     } catch {
//       this.senderPreviewKind = 'none';
//     } finally {
//       this.senderPreviewLoading = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private async packFilesIntoSingleFile(files: File[]): Promise<File> {
//     if (files.length === 1) return files[0];
//     const items: { name: string; mimeType: string; base64: string }[] = [];
//     for (const f of files) {
//       const buf = new Uint8Array(await f.arrayBuffer());
//       let bin = '';
//       for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
//       items.push({
//         name: f.name,
//         mimeType: f.type || 'application/octet-stream',
//         base64: btoa(bin),
//       });
//     }
//     const bundleJson = JSON.stringify({
//       __cipherlock_bundle__: true,
//       sender_name: this.senderName.trim() || 'CipherLock Sender',
//       files: items,
//     });
//     return new File([bundleJson], `Bundle_${files.length}_files.cpbundle.json`, {
//       type: 'application/json',
//     });
//   }

//   async copyText(value: string, label = 'Capsule ID'): Promise<void> {
//     try {
//       await navigator.clipboard.writeText(value);
//       this.showToast(`${label} copied: ${value}`, 'success');
//     } catch {
//       this.showToast(`Could not copy ${label} automatically.`, 'error');
//     }
//   }

//   toggleAuditTrail(capsuleId: string): void {
//     this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
//   }

//   jumpToRecordAudit(capsuleId: string): void {
//     this.activeTab = 'records';
//     this.recordFilter = 'all';
//     this.searchQuery = capsuleId;
//     this.expandedAuditId = capsuleId;
//   }

//   // --- TAB 1: LOCK & SEND ---
//   async lockAndSend(): Promise<void> {
//     if (this.selectedFiles.length === 0 || !this.recipientName.trim() || !this.mobile.trim()) {
//       this.showToast('Select 1–5 files and enter recipient name & mobile number.', 'error');
//       return;
//     }
//     if (this.capsulePin.trim() && !/^\d{4}$/.test(this.capsulePin.trim())) {
//       this.showToast('Optional Capsule PIN must be exactly 4 digits.', 'error');
//       return;
//     }

//     this.isLocking = true;
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'sending';
//     this.showToast('Encrypting with hybrid post-quantum envelope in RAM...', 'info');

//     try {
//       const fileCount = this.selectedFiles.length;
//       const packedFile = await this.packFilesIntoSingleFile(this.selectedFiles);
//       const originalName =
//         fileCount === 1
//           ? this.selectedFiles[0].name
//           : `Folder Bundle (${fileCount} files): ${this.selectedFiles[0].name}`;
//       const senderDisplay = this.senderName.trim() || this.teamWorkspace || 'CipherLock Sender';
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';
//       const isOneTime = this.oneTimeView;
//       const pinValue = this.capsulePin.trim();
//       const pinHash = pinValue ? await this.cryptoService.hashText(pinValue) : '';
//       const shouldZk = this.zkEncryptMetadata && !!this.zkKeyHex;

//       const split = await this.cryptoService.encryptAndSplit(
//         packedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       const pqTag = await this.advSecurity.buildHybridPqTag('pending', split.mobileHash);
//       const parsedEnvelope = JSON.parse(split.envelopeJson);
//       parsedEnvelope.sender_name = senderDisplay;
//       parsedEnvelope.pq_hybrid_tag = pqTag;
//       parsedEnvelope.sender_sig = await this.cryptoService.hashText(
//         `${senderDisplay}|${originalName}|${split.mobileHash}|${pqTag}`
//       );
//       const signedEnvelopeJson = JSON.stringify(parsedEnvelope);

//       const res = await fetch(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes),
//           one_time_view: isOneTime,
//         }),
//       });

//       if (!res.ok) throw new Error('Could not reach Rust backend on Render.');
//       const data = await res.json();
//       const capsuleId = data.capsule_id;

//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 40);
//       this.lastCapsuleId = capsuleId;
//       this.lastPqTag = pqTag;
//       this.lastRecipientLabel = `${recipientName} (${split.maskedMobile})`;
//       this.lastCplockFile = new File([signedEnvelopeJson], `${safeName}_${capsuleId}.cplock`, {
//         type: 'application/octet-stream',
//       });

//       if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//       this.shareAutoClearTimeout = setTimeout(() => {
//         this.clearLastShare();
//         this.showToast('In-memory .cplock cleared after 5 minutes for hygiene.', 'info');
//       }, 5 * 60 * 1000);

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}&auto=inbox`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock by ${senderDisplay}.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         (pinValue ? `Requires 4-digit PIN (shared separately).\n` : '') +
//         `Open securely with your mobile OTP:\n${this.shareLink}`;

//       const storedDocName = shouldZk
//         ? await this.advSecurity.encryptMetadataField(originalName, this.zkKeyHex)
//         : originalName;
//       const storedRecipient = shouldZk
//         ? await this.advSecurity.encryptMetadataField(recipientName, this.zkKeyHex)
//         : recipientName;

//       this.selectedFiles = [];
//       this.clearSenderPreview();
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.capsulePin = '';
//       this.isLocking = false;
//       this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');
//       this.cdr.detectChanges();

//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           doc_name: storedDocName,
//           zk_encrypted: shouldZk,
//           file_count: fileCount,
//           sender_name: senderDisplay,
//           team_workspace: this.teamWorkspace,
//           recipient_name: storedRecipient,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           delivery_stage: 'queued',
//           open_count: 0,
//           blocked_attempts: 0,
//           one_time_view: isOneTime,
//           pin_protected: !!pinHash,
//           pin_hash: pinHash || undefined,
//           pq_hybrid_tag: pqTag,
//           reading_timer_secs: Number(this.readingTimerSecs) || 0,
//           time_window_start: this.timeWindowStart || undefined,
//           time_window_end: this.timeWindowEnd || undefined,
//           quorum_required: Number(this.quorumRequired) || 1,
//           quorum_approvals: 0,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() =>
//           this.inboxRelay.sendToInbox(
//             {
//               capsule_id: capsuleId,
//               doc_name: originalName,
//               file_count: fileCount,
//               sender_name: senderDisplay,
//               recipient_name: recipientName,
//               masked_mobile: split.maskedMobile,
//               recipient_mobile_hash: split.mobileHash,
//               purpose_note: purpose,
//               pin_protected: !!pinHash,
//               expires_at: data.expires_at,
//             },
//             signedEnvelopeJson
//           )
//         )
//         .then(() => {
//           this.inboxDeliveryStatus = 'delivered';
//           return this.ledgerService.appendAuditEvent(
//             capsuleId,
//             'Delivered to Inbox',
//             `Encrypted chunks queued (${pqTag})`,
//             this.deviceHint
//           );
//         })
//         .then(() => this.loadRecords())
//         .catch(() => {
//           this.inboxDeliveryStatus = 'failed';
//           this.cdr.detectChanges();
//         });
//     } catch (err: any) {
//       this.showToast(err.message || 'Something went wrong while locking the file.', 'error');
//       this.inboxDeliveryStatus = 'idle';
//       this.isLocking = false;
//     }
//   }

//   async notifyCipherLockRecipient(): Promise<void> {
//     if (!this.lastCapsuleId) return;
//     if (this.inboxDeliveryStatus === 'sending') {
//       this.showToast('Still delivering encrypted capsule to recipient Inbox...', 'info');
//       return;
//     }
//     await this.copyShareMessage();
//     this.shareHint = `Delivered to ${this.lastRecipientLabel}'s CipherLock Inbox! Share the copied magic link.`;
//     this.cdr.detectChanges();
//   }

//   // Calls navigator.share() directly inside the click gesture (no prior await)
//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = navigator as any;
//     if (typeof nav.share !== 'function') {
//       await this.copyShareMessage();
//       this.shareHint = 'Your browser does not support native app sharing — magic link copied instead.';
//       return;
//     }

//     const shareName = this.lastCplockFile.name.endsWith('.txt')
//       ? this.lastCplockFile.name
//       : `${this.lastCplockFile.name}.txt`;

//     const shareableFile = new File([this.lastCplockFile], shareName, {
//       type: 'text/plain',
//     });

//     const canShareFile =
//       typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

//     const payload = canShareFile
//       ? {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//           files: [shareableFile],
//         }
//       : {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//         };

//     try {
//       await nav.share(payload);
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return;
//       this.showToast(`Share error: ${err?.name || 'Error'} — ${err?.message || ''}`, 'error');
//       this.shareHint = `Browser blocked share sheet (${err?.name}). Open in Android Chrome (not WhatsApp browser).`;
//     }
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     const url = URL.createObjectURL(this.lastCplockFile);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = this.lastCplockFile.name;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       this.showToast('Magic link & Capsule ID copied!', 'success');
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.showToast('Could not copy automatically.', 'error');
//     }
//   }

//   clearLastShare(): void {
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     this.lastCplockFile = null;
//     this.lastPqTag = '';
//     this.lastRecipientLabel = '';
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'idle';
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords();
//       this.inboxRelay.cleanupExpiredInbox().catch(() => {});
//       try {
//         const res = await fetch(`${this.API_URL}/api/records`);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));
//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {}
//       this.records = firestoreList;
//       await this.refreshDecryptedLabels();
//     } finally {
//       this.isLoadingRecords = false;
//     }
//   }

//   async extendCapsuleTimer(rec: RecordEntry, minutes = 30): Promise<void> {
//     const baseMs = Math.max(Date.now(), new Date(rec.expires_at).getTime());
//     const newExpires = new Date(baseMs + minutes * 60_000).toISOString();
//     try {
//       await this.ledgerService.extendExpiry(rec.capsule_id, newExpires, minutes);
//       fetch(`${this.API_URL}/api/capsules/${rec.capsule_id}/extend`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ add_minutes: minutes }),
//       }).catch(() => {});
//       rec.expires_at = newExpires;
//       this.showToast(`Extended ${rec.capsule_id} by +${minutes} min.`, 'success');
//       await this.loadRecords();
//     } catch {
//       this.showToast('Could not extend capsule timer.', 'error');
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, { method: 'POST' });
//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       let receipt: BurnReceipt;
//       if (res.ok) {
//         receipt = await res.json();
//       } else {
//         receipt = {
//           capsule_id: capsuleId,
//           destroyed_at: new Date().toISOString(),
//           reason: 'Manually revoked (RAM cleared)',
//         };
//       }
//       if (!receipt.signature) {
//         receipt.signature = await this.advSecurity.computeReceiptDigest(JSON.stringify(receipt));
//       }
//       await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//       await this.loadRecords();
//       this.showToast(`Capsule ${capsuleId} revoked & burn receipt signed.`, 'success');
//     } catch {
//       this.showToast('Failed to revoke capsule.', 'error');
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `burn-receipt-${rec.capsule_id}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 3: OPEN A FILE ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first to check your Inbox.', 'error');
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.showToast(err?.message || 'Could not load CipherLock Inbox.', 'error');
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     if (this.isFetchingChunks) return;
//     this.openCapsuleId = item.capsule_id;
//     this.isFetchingChunks = true;
//     this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
//     this.inboxStatus = '';
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks,
//         (loaded, total) => {
//           this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
//           this.cdr.detectChanges();
//         }
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       await this.ledgerService.markPulledIntoRam(item.capsule_id, this.deviceHint);
//       this.inboxStatus = `Loaded "${item.doc_name}" into RAM — verify OTP${item.pin_protected ? ' & PIN' : ''} below.`;
//       this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to load encrypted capsule.', 'error');
//     } finally {
//       this.isFetchingChunks = false;
//       this.chunkProgressText = '';
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedCplockFile = input.files[0];
//       const match = this.selectedCplockFile.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first.', 'error');
//       return;
//     }
//     this.isSendingOtp = true;
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//       this.showToast('OTP sent via SMS.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to send OTP.', 'error');
//       this.otpSent = false;
//     } finally {
//       this.isSendingOtp = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private isWithinTimeWindow(start?: string, end?: string): boolean {
//     if (!start || !end) return true;
//     const now = new Date();
//     const cur = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
//     return cur >= start && cur <= end;
//   }

//   private startDeadManTimer(seconds: number): void {
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = seconds;
//     if (seconds <= 0) return;
//     this.deadManInterval = setInterval(() => {
//       this.deadManSecondsLeft -= 1;
//       if (this.deadManSecondsLeft <= 0) {
//         this.closeViewer();
//         this.showToast('Dead-Man Reading Timer expired — RAM wiped automatically.', 'info');
//       }
//       this.cdr.detectChanges();
//     }, 1000);
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
//       this.showToast('Enter Capsule ID, Mobile Number, and load or select the .cplock file.', 'error');
//       return;
//     }
//     if (!this.otpSent || !this.otpCode.trim()) {
//       this.showToast('Please request and enter the 6-digit OTP first.', 'error');
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     const matchedRec = this.records.find((r) => r.capsule_id === capsuleId);

//     // Time-window check
//     if (matchedRec && !this.isWithinTimeWindow(matchedRec.time_window_start, matchedRec.time_window_end)) {
//       await this.ledgerService.incrementBlocked(capsuleId, 'Outside allowed business-hours window', this.deviceHint).catch(() => {});
//       this.showToast(`Blocked: allowed only between ${matchedRec.time_window_start} and ${matchedRec.time_window_end}.`, 'error');
//       return;
//     }

//     // Device-bound check
//     if (matchedRec?.bound_device_id && matchedRec.bound_device_id !== this.deviceId) {
//       await this.ledgerService.incrementBlocked(capsuleId, 'Second device blocked (device-bound session)', this.deviceHint).catch(() => {});
//       this.triggerLocalNotification('Blocked Attempt', `Second device tried to open ${capsuleId}`);
//       this.showToast('Access blocked: this capsule is bound to the first unlocked device.', 'error');
//       return;
//     }

//     // Optional PIN check
//     if (matchedRec?.pin_protected && matchedRec.pin_hash) {
//       if (!this.openPin.trim()) {
//         this.showToast('This capsule requires a 4-digit PIN from the sender.', 'error');
//         return;
//       }
//       const enteredHash = await this.cryptoService.hashText(this.openPin.trim());
//       if (enteredHash !== matchedRec.pin_hash) {
//         await this.ledgerService.incrementBlocked(capsuleId, 'Incorrect 4-digit Capsule PIN', this.deviceHint).catch(() => {});
//         this.showToast('Incorrect 4-digit PIN. Access denied.', 'error');
//         return;
//       }
//     }

//     this.isUnlocking = true;
//     this.closeViewer();

//     try {
//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode);

//       if (matchedRec?.quorum_required && matchedRec.quorum_required > 1) {
//         const currentApprovals = (matchedRec.quorum_approvals || 0) + 1;
//         await this.ledgerService.addQuorumApproval(capsuleId, this.deviceHint);
//         if (currentApprovals < matchedRec.quorum_required) {
//           this.showToast(`Quorum approval ${currentApprovals}/${matchedRec.quorum_required} recorded. Waiting for next approver.`, 'info');
//           await this.loadRecords();
//           return;
//         }
//       }

//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ mobile_hash: mobileHash, firebase_id_token: idToken }),
//       });

//       if (!res.ok) {
//         const msg = await res.text();
//         await this.ledgerService.incrementBlocked(capsuleId, msg || 'Access denied', this.deviceHint).catch(() => {});
//         this.triggerLocalNotification('Blocked Attempt', `Unauthorized access blocked on ${capsuleId}`);
//         await this.loadRecords();
//         throw new Error(msg || 'Access denied.');
//       }

//       const unlockData = await res.json();
//       const envelopeJson = await this.selectedCplockFile.text();
//       let envelopeMeta: any = {};
//       try { envelopeMeta = JSON.parse(envelopeJson); } catch {}

//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, unlockData.half_b);
//       const masked = this.cryptoService.maskMobile(this.openMobile);
//       await this.ledgerService.markOpened(capsuleId, masked, this.deviceHint, this.deviceId).catch(() => {});
//       this.triggerLocalNotification('Capsule Opened', `${decrypted.docName} opened by ${masked}`);

//       this.openedCapsuleId = capsuleId;
//       this.openedSenderName = envelopeMeta.sender_name || matchedRec?.sender_name || 'Verified Sender';
//       this.openedPqTag = envelopeMeta.pq_hybrid_tag || matchedRec?.pq_hybrid_tag || '';
//       this.openedExpiresAt = matchedRec?.expires_at || '';
//       this.openedViewCount = (matchedRec?.open_count || 0) + 1;
//       this.openedOneTime = !!matchedRec?.one_time_view;
//       this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
//       this.openPin = '';

//       if (decrypted.docName.endsWith('.cpbundle.json')) {
//         const bundleText = await decrypted.blob.text();
//         const parsed = JSON.parse(bundleText);
//         if (parsed.__cipherlock_bundle__ && Array.isArray(parsed.files)) {
//           this.openedBundle = parsed.files.map((f: any) => {
//             const raw = atob(f.base64);
//             const bytes = new Uint8Array(raw.length);
//             for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
//             return {
//               name: f.name,
//               mimeType: f.mimeType || 'application/octet-stream',
//               blob: new Blob([bytes], { type: f.mimeType || 'application/octet-stream' }),
//             };
//           });
//           this.openedBundleIndex = 0;
//           this.openedDocName = this.openedBundle[0].name;
//           this.openedMimeType = this.openedBundle[0].mimeType;
//           this.currentOpenedBlob = this.openedBundle[0].blob;
//         }
//       } else {
//         this.openedBundle = [];
//         this.openedDocName = decrypted.docName;
//         this.openedMimeType = decrypted.mimeType;
//         this.currentOpenedBlob = decrypted.blob;
//       }

//       this.isDecrypted = true;
//       this.cdr.detectChanges();
//       if (this.currentOpenedBlob) await this.renderDecryptedBlob(this.currentOpenedBlob);
//       this.startLiveWatermarkRefresh();
//       this.startDeadManTimer(matchedRec?.reading_timer_secs || 0);
//       await this.loadRecords();
//       this.showToast('Document decrypted safely in RAM.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to verify OTP or unlock document.', 'error');
//     } finally {
//       this.isUnlocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async switchOpenedBundleFile(index: number): Promise<void> {
//     const f = this.openedBundle[index];
//     if (!f) return;
//     this.openedBundleIndex = index;
//     this.openedDocName = f.name;
//     this.openedMimeType = f.mimeType;
//     this.currentOpenedBlob = f.blob;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     await this.renderDecryptedBlob(f.blob);
//   }

//   replySecurely(): void {
//     const targetName = this.openedSenderName || 'Original Sender';
//     const refId = this.openedCapsuleId;
//     this.closeViewer();
//     this.isReceiverMode = false;
//     this.activeTab = 'send';
//     this.recipientName = targetName;
//     this.purposeNote = `Secure reply to ${refId}`;
//     this.showToast(`Ready to send an encrypted reply to ${targetName}.`, 'info');
//   }

//   private get liveWatermarkText(): string {
//     return `${this.currentRecipientLabel} • ${this.deviceHint} • ${new Date().toLocaleTimeString()}`;
//   }

//   private startLiveWatermarkRefresh(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     this.watermarkInterval = setInterval(() => {
//       if (!this.isDecrypted || !this.dynamicWatermark) return;
//       if (this.previewKind === 'pdf') this.renderPdfPage(this.pdfPage);
//       else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//       else if (this.previewKind === 'image' && this.currentImageBlob) this.drawImageCanvas(this.currentImageBlob);
//     }, 60_000);
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();
//     if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//       this.previewKind = 'pdf';
//       this.isPdf = true;
//       const arrayBuffer = await blob.arrayBuffer();
//       this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//       this.pdfDoc = await this.pdfLoadingTask.promise;
//       this.pdfTotalPages = this.pdfDoc.numPages;
//       this.pdfPage = 1;
//       await this.renderPdfPage(this.pdfPage);
//       return;
//     }
//     if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//       this.previewKind = 'image';
//       this.isPdf = false;
//       this.pdfTotalPages = 0;
//       this.currentImageBlob = blob;
//       this.drawImageCanvas(blob);
//       return;
//     }
//     if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//       const result = await mammoth.extractRawText({ arrayBuffer: await blob.arrayBuffer() });
//       this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX: ${this.openedDocName}`);
//       return;
//     }
//     if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//       const wb = XLSX.read(await blob.arrayBuffer(), { type: 'array' });
//       const lines: string[] = [];
//       for (const s of wb.SheetNames) {
//         lines.push(`=== Sheet: ${s} ===`);
//         for (const r of XLSX.utils.sheet_to_json<string[]>(wb.Sheets[s], { header: 1 })) {
//           lines.push(r.map((c) => String(c ?? '')).join('  |  '));
//         }
//       }
//       this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Sheet: ${this.openedDocName}`);
//       return;
//     }
//     if (blob.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//       this.setupPaginatedText((await blob.text()) || '(Empty file)', `Text: ${this.openedDocName}`);
//       return;
//     }
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrapped: string[] = [];
//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= 90) wrapped.push(rawLine);
//       else for (let i = 0; i < rawLine.length; i += 90) wrapped.push(rawLine.slice(i, i + 90));
//     }
//     this.textPages = [];
//     for (let i = 0; i < wrapped.length; i += 38) {
//       this.textPages.push([headerTitle, '─'.repeat(70), ...wrapped.slice(i, i + 38)]);
//     }
//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length || 1;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const lines = this.textPages[pageNum - 1] || [];
//     canvas.width = 800;
//     canvas.height = Math.max(420, lines.length * 22 + 50);
//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     lines.forEach((line, idx) => {
//       ctx.fillStyle = idx === 0 ? '#0B2545' : idx === 1 ? '#cbd5e1' : '#1e293b';
//       ctx.font = idx === 0 ? 'bold 14px Segoe UI' : '13px Consolas, monospace';
//       ctx.fillText(line, 24, 34 + idx * 22);
//     });
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseVp = page.getViewport({ scale: 1 });
//       const scale = (Math.min(baseVp.width, 820) / baseVp.width) * 1.25;
//       const vp = page.getViewport({ scale });
//       canvas.width = Math.floor(vp.width);
//       canvas.height = Math.floor(vp.height);
//       await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       this.cdr.detectChanges();
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       const w = Math.min(img.naturalWidth || 720, 760);
//       const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//       canvas.width = w;
//       canvas.height = h;
//       ctx.drawImage(img, 0, 0, w, h);
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
//       if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, w, h, this.liveWatermarkText);
//       URL.revokeObjectURL(url);
//       this.cdr.detectChanges();
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     ctx.fillStyle = '#fff';
//     ctx.font = 'bold 20px Segoe UI';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);
//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}`, 40, 168);
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, text: string): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 15px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 84) {
//       for (let x = -width; x < width; x += 390) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     const shouldAutoBurn = this.isDecrypted && this.openedOneTime && !!this.openedCapsuleId;
//     const burnId = this.openedCapsuleId;
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = 0;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.currentImageBlob = null;
//     this.currentOpenedBlob = null;
//     this.openedBundle = [];
//     this.isPdf = false;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);

//     if (shouldAutoBurn) {
//       this.inboxRelay.deleteFromInbox(burnId).catch(() => {});
//       this.ledgerService
//         .appendAuditEvent(burnId, 'Auto-Burned After Reading', 'Inbox chunks purged on close', this.deviceHint)
//         .catch(() => {});
//     }
//   }

//   printViaPangoShield(): void {
//     const printWin = window.open('https://print.bharatonlinesafetyservices.com/user', '_blank', 'noopener');
//     if (printWin && this.currentOpenedBlob) {
//       const blobToSend = this.currentOpenedBlob;
//       const docName = this.openedDocName;
//       setTimeout(() => {
//         try {
//           printWin.postMessage(
//             { type: 'CIPHERLOCK_RAM_HANDOFF', fileName: docName, mimeType: this.openedMimeType, blob: blobToSend },
//             'https://print.bharatonlinesafetyservices.com'
//           );
//         } catch {}
//       }, 1500);
//       this.showToast('Sent in-RAM document to PangoShield print queue.', 'success');
//     }
//   }

//   async panicRevokeAll(): Promise<void> {
//     if (!this.confirmPanic) {
//       this.confirmPanic = true;
//       setTimeout(() => (this.confirmPanic = false), 5000);
//       return;
//     }
//     this.confirmPanic = false;
//     this.isPanicRevoking = true;
//     try {
//       for (const rec of this.activeCapsules) await this.revokeCapsule(rec.capsule_id);
//       this.closeViewer();
//       this.clearLastShare();
//       this.showToast('Panic Revoke complete: all active keys & inbox capsules wiped.', 'success');
//     } finally {
//       this.isPanicRevoking = false;
//     }
//   }

//   exportSecurityReport(): void {
//     const report = {
//       exported_at: new Date().toISOString(),
//       workspace: this.teamWorkspace,
//       summary: {
//         active: this.activeCapsules.length,
//         expired: this.expiredCapsules.length,
//         revoked: this.revokedCapsules.length,
//         blocked_attempts: this.totalBlockedAttempts,
//         burn_receipts: this.burnReceiptsCount,
//         vault_health: this.vaultHealthLabel,
//       },
//       security_incidents: this.securityIncidents,
//       records: this.records,
//     };
//     const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-security-report-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   exportLedger(): void {
//     const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }
// }


// import {
//   Component,
//   OnInit,
//   OnDestroy,
//   HostListener,
//   ViewChild,
//   ElementRef,
//   ChangeDetectorRef,
// } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';
// import { AdvancedSecurityService } from './advanced-security.service';

// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// interface ToastMessage {
//   id: number;
//   text: string;
//   type: 'success' | 'error' | 'info';
// }

// interface SecurityIncident {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   timestamp: string;
//   detail: string;
//   device_hint?: string;
// }

// interface BundleFile {
//   name: string;
//   mimeType: string;
//   blob: Blob;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit, OnDestroy {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('senderPreviewCanvas') senderPreviewCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   recordFilter: 'all' | 'active' | 'opened' | 'expired' | 'revoked' = 'all';
//   isDragOver = false;

//   // Team Workspace
//   teamWorkspace = 'Personal Vault';

//   // WebAuthn Passkey PRF / Zero-Knowledge Master Key
//   zkKeyHex = '';
//   passkeyLabel = '';
//   passkeyStatus = 'Locked (Metadata Plaintext)';

//   // Live clock & timers
//   nowMs = Date.now();
//   private tickInterval: any;
//   private watermarkInterval: any;
//   private shareAutoClearTimeout: any;
//   private deadManInterval: any;
//   deadManSecondsLeft = 0;

//   // Persistent browser device token (isolates records & alerts per device)
//   private deviceId = '';

//   // Toasts
//   toasts: ToastMessage[] = [];
//   private toastCounter = 0;

//   // Tab 1: Send & Lock
//   selectedFiles: File[] = [];
//   senderPreviewIndex = 0;
//   senderPreviewKind: 'none' | 'image' | 'pdf' | 'text' = 'none';
//   senderPreviewImageUrl = '';
//   senderPreviewText = '';
//   senderPreviewLoading = false;

//   senderName = '';
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   capsulePin = '';
//   ttlMinutes = 60;
//   readingTimerSecs = 90;
//   timeWindowStart = '';
//   timeWindowEnd = '';
//   quorumRequired = 1;
//   zkEncryptMetadata = false;
//   dynamicWatermark = true;
//   forensicWatermark = true;
//   oneTimeView = true;

//   isLocking = false;
//   lastCapsuleId = '';
//   lastRecipientLabel = '';
//   lastCplockFile: File | null = null;
//   lastPqTag = '';
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';
//   inboxDeliveryStatus: 'idle' | 'sending' | 'delivered' | 'failed' = 'idle';

//   // Tab 2: My Records (Isolated per device)
//   records: RecordEntry[] = [];
//   decryptedLabels = new Map<string, { doc_name: string; recipient_name: string }>();
//   isLoadingRecords = false;
//   expandedAuditId: string | null = null;

//   // Tab 3: Open a File (Receiver)
//   openCapsuleId = '';
//   openMobile = '';
//   openPin = '';
//   autoHighlightId = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   isDecrypted = false;
//   isBlurred = false;

//   openedCapsuleId = '';
//   openedDocName = '';
//   openedMimeType = '';
//   openedExpiresAt = '';
//   openedViewCount = 1;
//   openedOneTime = false;
//   openedSenderName = '';
//   openedSenderMobile = '';
//   openedPqTag = '';
//   currentRecipientLabel = '';
//   openedBundle: BundleFile[] = [];
//   openedBundleIndex = 0;
//   private currentOpenedBlob: Blob | null = null;

//   // Tab 4: Alerts & Vault
//   confirmPanic = false;
//   isPanicRevoking = false;

//   // Inbox
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   isFetchingChunks = false;
//   chunkProgressText = '';
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Viewer pagination
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentImageBlob: Blob | null = null;
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private advSecurity: AdvancedSecurityService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     this.deviceId = this.getOrCreateDeviceId();
//     this.registerPwaServiceWorker();
//     this.loadRecords();

//     this.tickInterval = setInterval(() => {
//       this.nowMs = Date.now();
//     }, 1000);

//     const params = new URLSearchParams(window.location.search);
//     const sharedId = params.get('id')?.trim();
//     const autoInbox = params.get('auto') === 'inbox';
//     if (sharedId) {
//       this.activeTab = 'open';
//       this.openCapsuleId = sharedId;
//       this.autoHighlightId = sharedId;
//       this.showToast(`Capsule ID ${sharedId} loaded from link.`, 'info');
//       if (autoInbox && this.openMobile.trim()) {
//         this.checkMyInbox();
//       }
//     }
//   }

//   ngOnDestroy(): void {
//     this.clearSenderPreview();
//     if (this.tickInterval) clearInterval(this.tickInterval);
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//   }

//   private registerPwaServiceWorker(): void {
//     if ('serviceWorker' in navigator) {
//       navigator.serviceWorker.register('/firebase-messaging-sw.js').catch(() => {});
//     }
//   }

//   // --- WEBAUTHN PASSKEY PRF ---
//   async setupPasskeyPrf(): Promise<void> {
//     try {
//       const result = await this.advSecurity.derivePasskeyMasterKey(this.senderName || this.teamWorkspace);
//       this.zkKeyHex = result.keyHex;
//       this.passkeyStatus = result.usedPrf
//         ? 'Active (Hardware Passkey PRF)'
//         : 'Active (Passkey Derived Key)';
//       this.zkEncryptMetadata = true;
//       await this.refreshDecryptedLabels();
//       this.showToast('Passkey PRF unlocked — Zero-Knowledge metadata encryption enabled.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Passkey setup cancelled.', 'error');
//     }
//   }

//   private async refreshDecryptedLabels(): Promise<void> {
//     this.decryptedLabels.clear();
//     if (!this.zkKeyHex) return;
//     for (const r of this.records) {
//       if (r.zk_encrypted) {
//         const doc_name = await this.advSecurity.decryptMetadataField(r.doc_name, this.zkKeyHex);
//         const recipient_name = await this.advSecurity.decryptMetadataField(r.recipient_name, this.zkKeyHex);
//         this.decryptedLabels.set(r.capsule_id, { doc_name, recipient_name });
//       }
//     }
//     this.cdr.detectChanges();
//   }

//   getDisplayDocName(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.doc_name || rec.doc_name;
//   }

//   getDisplayRecipient(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.recipient_name || rec.recipient_name;
//   }

//   get selectedFile(): File | null {
//     return this.selectedFiles[this.senderPreviewIndex] || this.selectedFiles[0] || null;
//   }

//   private getOrCreateDeviceId(): string {
//     try {
//       let id = localStorage.getItem('cipherlock_device_id');
//       if (!id) {
//         id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
//         localStorage.setItem('cipherlock_device_id', id);
//       }
//       return id;
//     } catch {
//       return `dev_ram_${Date.now().toString(36)}`;
//     }
//   }

//   get deviceHint(): string {
//     const ua = (globalThis.navigator as Navigator).userAgent;
//     const os = /Android/i.test(ua)
//       ? 'Android'
//       : /iPhone|iPad/i.test(ua)
//       ? 'iOS'
//       : /Win/i.test(ua)
//       ? 'Windows'
//       : /Mac/i.test(ua)
//       ? 'macOS'
//       : 'Linux';
//     const browser = /Edg/i.test(ua)
//       ? 'Edge'
//       : /Chrome/i.test(ua)
//       ? 'Chrome'
//       : /Firefox/i.test(ua)
//       ? 'Firefox'
//       : /Safari/i.test(ua)
//       ? 'Safari'
//       : 'Browser';
//     const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
//     return `${os} ${browser}${tz ? ' • ' + tz : ''}`;
//   }

//   // Android-safe notifications via Service Worker (avoids Illegal constructor crash)
//   private async triggerLocalNotification(title: string, body: string): Promise<void> {
//     if (!('Notification' in window) || Notification.permission !== 'granted') return;
//     try {
//       if ('serviceWorker' in navigator) {
//         const reg = await navigator.serviceWorker.ready;
//         await reg.showNotification(title, { body, icon: '/favicon.ico' });
//         return;
//       }
//       if (!/Android/i.test((globalThis.navigator as Navigator).userAgent)) {
//         new Notification(title, { body });
//       }
//     } catch {
//       // Never break unlock or main flow if notification API is blocked
//     }
//   }

//   enablePushAlerts(): void {
//     if (!('Notification' in window)) {
//       this.showToast('Push notifications are not supported by this browser.', 'info');
//       return;
//     }
//     Notification.requestPermission().then((perm) => {
//       if (perm === 'granted') {
//         this.showToast('Live browser alerts enabled!', 'success');
//         this.triggerLocalNotification(
//           'CipherLock Alerts Active',
//           'You will be notified on opens & blocked attempts.'
//         );
//       } else {
//         this.showToast('Notification permission denied.', 'error');
//       }
//     });
//   }

//   showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
//     const id = ++this.toastCounter;
//     this.toasts.push({ id, text, type });
//     this.cdr.detectChanges();
//     setTimeout(() => {
//       this.toasts = this.toasts.filter((t) => t.id !== id);
//       this.cdr.detectChanges();
//     }, 4500);
//   }

//   dismissToast(id: number): void {
//     this.toasts = this.toasts.filter((t) => t.id !== id);
//   }

//   getEffectiveStatus(rec: RecordEntry): 'Active' | 'Opened' | 'Revoked' | 'Expired' {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     if (new Date(rec.expires_at).getTime() <= this.nowMs) return 'Expired';
//     return rec.status;
//   }

//   getDeliveryStageLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Burned';
//     if (rec.status === 'Opened' || rec.delivery_stage === 'opened') return 'Opened / Burned';
//     if (rec.delivery_stage === 'pulled') return 'Pulled into RAM';
//     return 'Queued';
//   }

//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter(
//       (r) => this.getEffectiveStatus(r) === 'Active' || this.getEffectiveStatus(r) === 'Opened'
//     );
//   }

//   get expiredCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Expired');
//   }

//   get revokedCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Revoked');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => (r.blocked_attempts || 0) > 0);
//   }

//   get securityIncidents(): SecurityIncident[] {
//     const incidents: SecurityIncident[] = [];
//     for (const rec of this.records) {
//       const blockedEvents = (rec.audit_trail || []).filter((e) =>
//         e.event.toLowerCase().includes('blocked')
//       );
//       if (blockedEvents.length > 0) {
//         for (const ev of blockedEvents) {
//           incidents.push({
//             capsule_id: rec.capsule_id,
//             doc_name: this.getDisplayDocName(rec),
//             recipient_name: this.getDisplayRecipient(rec),
//             masked_mobile: rec.masked_mobile,
//             timestamp: ev.timestamp,
//             detail: ev.detail || 'Access blocked',
//             device_hint: ev.device_hint || '',
//           });
//         }
//       } else if ((rec.blocked_attempts || 0) > 0) {
//         incidents.push({
//           capsule_id: rec.capsule_id,
//           doc_name: this.getDisplayDocName(rec),
//           recipient_name: this.getDisplayRecipient(rec),
//           masked_mobile: rec.masked_mobile,
//           timestamp: rec.created_at,
//           detail: `${rec.blocked_attempts} unauthorized attempt(s) blocked`,
//         });
//       }
//     }
//     return incidents.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
//   }

//   get vaultHealthLabel(): string {
//     if (this.totalBlockedAttempts === 0) return 'Optimal';
//     if (this.totalBlockedAttempts <= 3) return 'Elevated';
//     return 'High Alert';
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     return this.records.filter((r) => {
//       const eff = this.getEffectiveStatus(r).toLowerCase();
//       const matchesFilter = this.recordFilter === 'all' || eff === this.recordFilter;
//       if (!matchesFilter) return false;
//       if (!q) return true;
//       return (
//         this.getDisplayDocName(r).toLowerCase().includes(q) ||
//         this.getDisplayRecipient(r).toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         r.purpose_note.toLowerCase().includes(q) ||
//         (r.team_workspace || '').toLowerCase().includes(q)
//       );
//     });
//   }

//   isRecordExpired(rec: RecordEntry): boolean {
//     const s = this.getEffectiveStatus(rec);
//     return s === 'Revoked' || s === 'Expired';
//   }

//   getInitials(name: string): string {
//     if (!name || name.startsWith('[')) return 'ZK';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     const s = this.getEffectiveStatus(rec);
//     if (s === 'Revoked') return 'Revoked';
//     if (s === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const totalSecs = Math.floor(diffMs / 1000);
//     const hrs = Math.floor(totalSecs / 3600);
//     const mins = Math.floor((totalSecs % 3600) / 60);
//     const secs = totalSecs % 60;
//     if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
//     if (hrs > 0) return `${hrs}h ${mins}m`;
//     return `${mins}m ${secs.toString().padStart(2, '0')}s`;
//   }

//   get viewerExpiresLabel(): string {
//     if (!this.openedExpiresAt) return 'Active';
//     const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
//     if (diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
//   }

//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:beforeunload', ['$event'])
//   onBeforeUnload(event: BeforeUnloadEvent): void {
//     if (this.lastCplockFile) {
//       event.preventDefault();
//       event.returnValue = '';
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;
//     if (event.key === 'Escape') {
//       this.closeViewer();
//       this.showToast('Viewer closed & RAM wiped.', 'info');
//       return;
//     }
//     if (event.key === 'ArrowLeft' && this.isPdf) {
//       event.preventDefault();
//       this.prevPdfPage();
//       return;
//     }
//     if (event.key === 'ArrowRight' && this.isPdf) {
//       event.preventDefault();
//       this.nextPdfPage();
//       return;
//     }
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
//     }
//   }

//   // --- MULTI-FILE PICKER & LIVE PREVIEW ---
//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedFiles = Array.from(input.files).slice(0, 5);
//       this.senderPreviewIndex = 0;
//       this.buildSenderPreview(this.selectedFiles[0]);
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
//       this.selectedFiles = Array.from(event.dataTransfer.files).slice(0, 5);
//       this.senderPreviewIndex = 0;
//       this.buildSenderPreview(this.selectedFiles[0]);
//     }
//   }

//   selectSenderPreviewFile(index: number): void {
//     this.senderPreviewIndex = index;
//     const f = this.selectedFiles[index];
//     if (f) this.buildSenderPreview(f);
//   }

//   removeSelectedFile(index: number): void {
//     this.selectedFiles.splice(index, 1);
//     if (this.selectedFiles.length === 0) {
//       this.clearSenderPreview();
//       return;
//     }
//     this.senderPreviewIndex = Math.min(this.senderPreviewIndex, this.selectedFiles.length - 1);
//     this.buildSenderPreview(this.selectedFiles[this.senderPreviewIndex]);
//   }

//   private clearSenderPreview(): void {
//     if (this.senderPreviewImageUrl) {
//       URL.revokeObjectURL(this.senderPreviewImageUrl);
//       this.senderPreviewImageUrl = '';
//     }
//     this.senderPreviewKind = 'none';
//     this.senderPreviewText = '';
//     this.senderPreviewLoading = false;
//   }

//   async buildSenderPreview(file: File): Promise<void> {
//     this.clearSenderPreview();
//     this.senderPreviewLoading = true;
//     const nameLower = file.name.toLowerCase();

//     try {
//       if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nameLower)) {
//         this.senderPreviewImageUrl = URL.createObjectURL(file);
//         this.senderPreviewKind = 'image';
//         return;
//       }

//       if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.senderPreviewKind = 'pdf';
//         this.cdr.detectChanges();
//         const buf = await file.arrayBuffer();
//         const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
//         const doc = await loadingTask.promise;
//         const page = await doc.getPage(1);
//         const canvas = this.senderPreviewCanvas?.nativeElement;
//         if (canvas) {
//           const vp0 = page.getViewport({ scale: 1 });
//           const scale = Math.min(280 / vp0.width, 1.0);
//           const vp = page.getViewport({ scale });
//           canvas.width = Math.floor(vp.width);
//           canvas.height = Math.floor(vp.height);
//           const ctx = canvas.getContext('2d');
//           if (ctx) await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//         }
//         loadingTask.destroy().catch(() => {});
//         return;
//       }

//       if (nameLower.endsWith('.docx') || file.type.includes('wordprocessingml')) {
//         const buf = await file.arrayBuffer();
//         const res = await mammoth.extractRawText({ arrayBuffer: buf });
//         this.senderPreviewText = (res.value || '(Empty Word document)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || file.type.includes('spreadsheet')) {
//         const buf = await file.arrayBuffer();
//         const wb = XLSX.read(buf, { type: 'array' });
//         const first = wb.SheetNames[0];
//         const rows = first ? XLSX.utils.sheet_to_json<string[]>(wb.Sheets[first], { header: 1 }) : [];
//         this.senderPreviewText =
//           rows
//             .slice(0, 14)
//             .map((r) => r.map((c) => String(c ?? '')).join(' | '))
//             .join('\n') || '(Empty spreadsheet)';
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (file.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         const txt = await file.text();
//         this.senderPreviewText = (txt || '(Empty file)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       this.senderPreviewKind = 'none';
//     } catch {
//       this.senderPreviewKind = 'none';
//     } finally {
//       this.senderPreviewLoading = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private async packFilesIntoSingleFile(files: File[]): Promise<File> {
//     if (files.length === 1) return files[0];
//     const items: { name: string; mimeType: string; base64: string }[] = [];
//     for (const f of files) {
//       const buf = new Uint8Array(await f.arrayBuffer());
//       let bin = '';
//       for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
//       items.push({
//         name: f.name,
//         mimeType: f.type || 'application/octet-stream',
//         base64: btoa(bin),
//       });
//     }
//     const bundleJson = JSON.stringify({
//       __cipherlock_bundle__: true,
//       sender_name: this.senderName.trim() || 'CipherLock Sender',
//       files: items,
//     });
//     return new File([bundleJson], `Bundle_${files.length}_files.cpbundle.json`, {
//       type: 'application/json',
//     });
//   }

//   async copyText(value: string, label = 'Capsule ID'): Promise<void> {
//     try {
//       await navigator.clipboard.writeText(value);
//       this.showToast(`${label} copied: ${value}`, 'success');
//     } catch {
//       this.showToast(`Could not copy ${label} automatically.`, 'error');
//     }
//   }

//   toggleAuditTrail(capsuleId: string): void {
//     this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
//   }

//   jumpToRecordAudit(capsuleId: string): void {
//     this.activeTab = 'records';
//     this.recordFilter = 'all';
//     this.searchQuery = capsuleId;
//     this.expandedAuditId = capsuleId;
//   }

//   // --- TAB 1: LOCK & SEND ---
//   async lockAndSend(): Promise<void> {
//     if (this.selectedFiles.length === 0 || !this.recipientName.trim() || !this.mobile.trim()) {
//       this.showToast('Select 1–5 files and enter recipient name & mobile number.', 'error');
//       return;
//     }
//     if (this.capsulePin.trim() && !/^\d{4}$/.test(this.capsulePin.trim())) {
//       this.showToast('Optional Capsule PIN must be exactly 4 digits.', 'error');
//       return;
//     }

//     this.isLocking = true;
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'sending';
//     this.showToast('Encrypting with hybrid post-quantum envelope in RAM...', 'info');

//     try {
//       const fileCount = this.selectedFiles.length;
//       const packedFile = await this.packFilesIntoSingleFile(this.selectedFiles);
//       const originalName =
//         fileCount === 1
//           ? this.selectedFiles[0].name
//           : `Folder Bundle (${fileCount} files): ${this.selectedFiles[0].name}`;
//       const senderDisplay = this.senderName.trim() || this.teamWorkspace || 'CipherLock Sender';
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';
//       const isOneTime = this.oneTimeView;
//       const pinValue = this.capsulePin.trim();
//       const pinHash = pinValue ? await this.cryptoService.hashText(pinValue) : '';
//       const shouldZk = this.zkEncryptMetadata && !!this.zkKeyHex;

//       const split = await this.cryptoService.encryptAndSplit(
//         packedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       const pqTag = await this.advSecurity.buildHybridPqTag('pending', split.mobileHash);
//       const parsedEnvelope = JSON.parse(split.envelopeJson);
//       parsedEnvelope.sender_name = senderDisplay;
//       parsedEnvelope.pq_hybrid_tag = pqTag;
//       parsedEnvelope.sender_sig = await this.cryptoService.hashText(
//         `${senderDisplay}|${originalName}|${split.mobileHash}|${pqTag}`
//       );
//       const signedEnvelopeJson = JSON.stringify(parsedEnvelope);

//       const res = await fetch(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes),
//           one_time_view: isOneTime,
//         }),
//       });

//       if (!res.ok) throw new Error('Could not reach Rust backend on Render.');
//       const data = await res.json();
//       const capsuleId = data.capsule_id;

//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 40);
//       this.lastCapsuleId = capsuleId;
//       this.lastPqTag = pqTag;
//       this.lastRecipientLabel = `${recipientName} (${split.maskedMobile})`;
//       this.lastCplockFile = new File([signedEnvelopeJson], `${safeName}_${capsuleId}.cplock`, {
//         type: 'application/octet-stream',
//       });

//       if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//       this.shareAutoClearTimeout = setTimeout(() => {
//         this.clearLastShare();
//         this.showToast('In-memory .cplock cleared after 5 minutes for hygiene.', 'info');
//       }, 5 * 60 * 1000);

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}&auto=inbox`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock by ${senderDisplay}.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         (pinValue ? `Requires 4-digit PIN (shared separately).\n` : '') +
//         `Open securely with your mobile OTP:\n${this.shareLink}`;

//       const storedDocName = shouldZk
//         ? await this.advSecurity.encryptMetadataField(originalName, this.zkKeyHex)
//         : originalName;
//       const storedRecipient = shouldZk
//         ? await this.advSecurity.encryptMetadataField(recipientName, this.zkKeyHex)
//         : recipientName;

//       this.selectedFiles = [];
//       this.clearSenderPreview();
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.capsulePin = '';
//       this.isLocking = false;
//       this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');
//       this.cdr.detectChanges();

//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           owner_device_id: this.deviceId,
//           doc_name: storedDocName,
//           zk_encrypted: shouldZk,
//           file_count: fileCount,
//           sender_name: senderDisplay,
//           team_workspace: this.teamWorkspace,
//           recipient_name: storedRecipient,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           delivery_stage: 'queued',
//           open_count: 0,
//           blocked_attempts: 0,
//           one_time_view: isOneTime,
//           pin_protected: !!pinHash,
//           pin_hash: pinHash || undefined,
//           pq_hybrid_tag: pqTag,
//           reading_timer_secs: Number(this.readingTimerSecs) || 0,
//           time_window_start: this.timeWindowStart || undefined,
//           time_window_end: this.timeWindowEnd || undefined,
//           quorum_required: Number(this.quorumRequired) || 1,
//           quorum_approvals: 0,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() =>
//           this.inboxRelay.sendToInbox(
//             {
//               capsule_id: capsuleId,
//               doc_name: originalName,
//               file_count: fileCount,
//               sender_name: senderDisplay,
//               recipient_name: recipientName,
//               masked_mobile: split.maskedMobile,
//               recipient_mobile_hash: split.mobileHash,
//               purpose_note: purpose,
//               pin_protected: !!pinHash,
//               expires_at: data.expires_at,
//             },
//             signedEnvelopeJson
//           )
//         )
//         .then(() => {
//           this.inboxDeliveryStatus = 'delivered';
//           return this.ledgerService.appendAuditEvent(
//             capsuleId,
//             'Delivered to Inbox',
//             `Encrypted chunks queued (${pqTag})`,
//             this.deviceHint
//           );
//         })
//         .then(() => this.loadRecords())
//         .catch(() => {
//           this.inboxDeliveryStatus = 'failed';
//           this.cdr.detectChanges();
//         });
//     } catch (err: any) {
//       this.showToast(err.message || 'Something went wrong while locking the file.', 'error');
//       this.inboxDeliveryStatus = 'idle';
//       this.isLocking = false;
//     }
//   }

//   async notifyCipherLockRecipient(): Promise<void> {
//     if (!this.lastCapsuleId) return;
//     if (this.inboxDeliveryStatus === 'sending') {
//       this.showToast('Still delivering encrypted capsule to recipient Inbox...', 'info');
//       return;
//     }
//     await this.copyShareMessage();
//     this.shareHint = `Delivered to ${this.lastRecipientLabel}'s CipherLock Inbox! Share the copied magic link.`;
//     this.cdr.detectChanges();
//   }

//   // Calls navigator.share() directly inside the click gesture (no prior await)
//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = globalThis.navigator as any;
//     if (typeof nav.share !== 'function') {
//       await this.copyShareMessage();
//       this.shareHint = 'Your browser does not support native app sharing — magic link copied instead.';
//       return;
//     }

//     const shareName = this.lastCplockFile.name.endsWith('.txt')
//       ? this.lastCplockFile.name
//       : `${this.lastCplockFile.name}.txt`;

//     const shareableFile = new File([this.lastCplockFile], shareName, {
//       type: 'text/plain',
//     });

//     const canShareFile =
//       typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

//     const payload = canShareFile
//       ? {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//           files: [shareableFile],
//         }
//       : {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//         };

//     try {
//       await nav.share(payload);
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return;
//       this.showToast(`Share error: ${err?.name || 'Error'} — ${err?.message || ''}`, 'error');
//       this.shareHint = `Browser blocked share sheet (${err?.name}). Open in Android Chrome (not WhatsApp browser).`;
//     }
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     const url = URL.createObjectURL(this.lastCplockFile);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = this.lastCplockFile.name;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       this.showToast('Magic link & Capsule ID copied!', 'success');
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.showToast('Could not copy automatically.', 'error');
//     }
//   }

//   clearLastShare(): void {
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     this.lastCplockFile = null;
//     this.lastPqTag = '';
//     this.lastRecipientLabel = '';
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'idle';
//   }

//   // --- TAB 2: MY RECORDS (strictly isolated to this device) ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords(this.deviceId);
//       this.inboxRelay.cleanupExpiredInbox().catch(() => {});
//       try {
//         const res = await fetch(`${this.API_URL}/api/records`);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));
//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {}
//       this.records = firestoreList;
//       await this.refreshDecryptedLabels();
//     } finally {
//       this.isLoadingRecords = false;
//     }
//   }

//   async extendCapsuleTimer(rec: RecordEntry, minutes = 30): Promise<void> {
//     const baseMs = Math.max(Date.now(), new Date(rec.expires_at).getTime());
//     const newExpires = new Date(baseMs + minutes * 60_000).toISOString();
//     try {
//       await this.ledgerService.extendExpiry(rec.capsule_id, newExpires, minutes);
//       fetch(`${this.API_URL}/api/capsules/${rec.capsule_id}/extend`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ add_minutes: minutes }),
//       }).catch(() => {});
//       rec.expires_at = newExpires;
//       this.showToast(`Extended ${rec.capsule_id} by +${minutes} min.`, 'success');
//       await this.loadRecords();
//     } catch {
//       this.showToast('Could not extend capsule timer.', 'error');
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, { method: 'POST' });
//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       let receipt: BurnReceipt;
//       if (res.ok) {
//         receipt = await res.json();
//       } else {
//         receipt = {
//           capsule_id: capsuleId,
//           destroyed_at: new Date().toISOString(),
//           reason: 'Manually revoked (RAM cleared)',
//         };
//       }
//       if (!receipt.signature) {
//         receipt.signature = await this.advSecurity.computeReceiptDigest(JSON.stringify(receipt));
//       }
//       await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//       await this.loadRecords();
//       this.showToast(`Capsule ${capsuleId} revoked & burn receipt signed.`, 'success');
//     } catch {
//       this.showToast('Failed to revoke capsule.', 'error');
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `burn-receipt-${rec.capsule_id}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   // --- TAB 3: OPEN A FILE ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first to check your Inbox.', 'error');
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.showToast(err?.message || 'Could not load CipherLock Inbox.', 'error');
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     if (this.isFetchingChunks) return;
//     this.openCapsuleId = item.capsule_id;
//     this.isFetchingChunks = true;
//     this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
//     this.inboxStatus = '';
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks,
//         (loaded, total) => {
//           this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
//           this.cdr.detectChanges();
//         }
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       await this.ledgerService.markPulledIntoRam(item.capsule_id, this.deviceHint);
//       this.inboxStatus = `Loaded "${item.doc_name}" into RAM — verify OTP${item.pin_protected ? ' & PIN' : ''} below.`;
//       this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to load encrypted capsule.', 'error');
//     } finally {
//       this.isFetchingChunks = false;
//       this.chunkProgressText = '';
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       this.selectedCplockFile = input.files[0];
//       const match = this.selectedCplockFile.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.openMobile.trim()) {
//       this.showToast('Enter your mobile number first.', 'error');
//       return;
//     }
//     this.isSendingOtp = true;
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//       this.showToast('OTP sent via SMS.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to send OTP.', 'error');
//       this.otpSent = false;
//     } finally {
//       this.isSendingOtp = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private isWithinTimeWindow(start?: string, end?: string): boolean {
//     if (!start || !end) return true;
//     const now = new Date();
//     const cur = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
//     return cur >= start && cur <= end;
//   }

//   private startDeadManTimer(seconds: number): void {
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = seconds;
//     if (seconds <= 0) return;
//     this.deadManInterval = setInterval(() => {
//       this.deadManSecondsLeft -= 1;
//       if (this.deadManSecondsLeft <= 0) {
//         this.closeViewer();
//         this.showToast('Dead-Man Reading Timer expired — RAM wiped automatically.', 'info');
//       }
//       this.cdr.detectChanges();
//     }, 1000);
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
//       this.showToast('Enter Capsule ID, Mobile Number, and load or select the .cplock file.', 'error');
//       return;
//     }
//     if (!this.otpSent || !this.otpCode.trim()) {
//       this.showToast('Please request and enter the 6-digit OTP first.', 'error');
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     const matchedRec = this.records.find((r) => r.capsule_id === capsuleId);

//     if (matchedRec && !this.isWithinTimeWindow(matchedRec.time_window_start, matchedRec.time_window_end)) {
//       await this.ledgerService.incrementBlocked(capsuleId, 'Outside allowed business-hours window', this.deviceHint).catch(() => {});
//       this.showToast(`Blocked: allowed only between ${matchedRec.time_window_start} and ${matchedRec.time_window_end}.`, 'error');
//       return;
//     }

//     if (matchedRec?.bound_device_id && matchedRec.bound_device_id !== this.deviceId) {
//       await this.ledgerService.incrementBlocked(capsuleId, 'Second device blocked (device-bound session)', this.deviceHint).catch(() => {});
//       this.triggerLocalNotification('Blocked Attempt', `Second device tried to open ${capsuleId}`);
//       this.showToast('Access blocked: this capsule is bound to the first unlocked device.', 'error');
//       return;
//     }

//     if (matchedRec?.pin_protected && matchedRec.pin_hash) {
//       if (!this.openPin.trim()) {
//         this.showToast('This capsule requires a 4-digit PIN from the sender.', 'error');
//         return;
//       }
//       const enteredHash = await this.cryptoService.hashText(this.openPin.trim());
//       if (enteredHash !== matchedRec.pin_hash) {
//         await this.ledgerService.incrementBlocked(capsuleId, 'Incorrect 4-digit Capsule PIN', this.deviceHint).catch(() => {});
//         this.showToast('Incorrect 4-digit PIN. Access denied.', 'error');
//         return;
//       }
//     }

//     this.isUnlocking = true;
//     this.closeViewer();

//     try {
//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode);

//       if (matchedRec?.quorum_required && matchedRec.quorum_required > 1) {
//         const currentApprovals = (matchedRec.quorum_approvals || 0) + 1;
//         await this.ledgerService.addQuorumApproval(capsuleId, this.deviceHint);
//         if (currentApprovals < matchedRec.quorum_required) {
//           this.showToast(`Quorum approval ${currentApprovals}/${matchedRec.quorum_required} recorded. Waiting for next approver.`, 'info');
//           await this.loadRecords();
//           return;
//         }
//       }

//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ mobile_hash: mobileHash, firebase_id_token: idToken }),
//       });

//       if (!res.ok) {
//         const msg = await res.text();
//         await this.ledgerService.incrementBlocked(capsuleId, msg || 'Access denied', this.deviceHint).catch(() => {});
//         this.triggerLocalNotification('Blocked Attempt', `Unauthorized access blocked on ${capsuleId}`);
//         await this.loadRecords();
//         throw new Error(msg || 'Access denied.');
//       }

//       const unlockData = await res.json();
//       const envelopeJson = await this.selectedCplockFile.text();
//       let envelopeMeta: any = {};
//       try { envelopeMeta = JSON.parse(envelopeJson); } catch {}

//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, unlockData.half_b);
//       const masked = this.cryptoService.maskMobile(this.openMobile);
//       await this.ledgerService.markOpened(capsuleId, masked, this.deviceHint, this.deviceId).catch(() => {});
//       this.triggerLocalNotification('Capsule Opened', `${decrypted.docName} opened by ${masked}`);

//       this.openedCapsuleId = capsuleId;
//       this.openedSenderName = envelopeMeta.sender_name || matchedRec?.sender_name || 'Verified Sender';
//       this.openedPqTag = envelopeMeta.pq_hybrid_tag || matchedRec?.pq_hybrid_tag || '';
//       this.openedExpiresAt = matchedRec?.expires_at || '';
//       this.openedViewCount = (matchedRec?.open_count || 0) + 1;
//       this.openedOneTime = !!matchedRec?.one_time_view;
//       this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
//       this.openPin = '';

//       if (decrypted.docName.endsWith('.cpbundle.json')) {
//         const bundleText = await decrypted.blob.text();
//         const parsed = JSON.parse(bundleText);
//         if (parsed.__cipherlock_bundle__ && Array.isArray(parsed.files)) {
//           this.openedBundle = parsed.files.map((f: any) => {
//             const raw = atob(f.base64);
//             const bytes = new Uint8Array(raw.length);
//             for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
//             return {
//               name: f.name,
//               mimeType: f.mimeType || 'application/octet-stream',
//               blob: new Blob([bytes], { type: f.mimeType || 'application/octet-stream' }),
//             };
//           });
//           this.openedBundleIndex = 0;
//           this.openedDocName = this.openedBundle[0].name;
//           this.openedMimeType = this.openedBundle[0].mimeType;
//           this.currentOpenedBlob = this.openedBundle[0].blob;
//         }
//       } else {
//         this.openedBundle = [];
//         this.openedDocName = decrypted.docName;
//         this.openedMimeType = decrypted.mimeType;
//         this.currentOpenedBlob = decrypted.blob;
//       }

//       this.isDecrypted = true;
//       this.cdr.detectChanges();
//       if (this.currentOpenedBlob) await this.renderDecryptedBlob(this.currentOpenedBlob);
//       this.startLiveWatermarkRefresh();
//       this.startDeadManTimer(matchedRec?.reading_timer_secs || 0);
//       await this.loadRecords();
//       this.showToast('Document decrypted safely in RAM.', 'success');
//     } catch (err: any) {
//       this.showToast(err?.message || 'Failed to verify OTP or unlock document.', 'error');
//     } finally {
//       this.isUnlocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async switchOpenedBundleFile(index: number): Promise<void> {
//     const f = this.openedBundle[index];
//     if (!f) return;
//     this.openedBundleIndex = index;
//     this.openedDocName = f.name;
//     this.openedMimeType = f.mimeType;
//     this.currentOpenedBlob = f.blob;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     await this.renderDecryptedBlob(f.blob);
//   }

//   replySecurely(): void {
//     const targetName = this.openedSenderName || 'Original Sender';
//     const refId = this.openedCapsuleId;
//     this.closeViewer();
//     this.activeTab = 'send';
//     this.recipientName = targetName;
//     this.purposeNote = `Secure reply to ${refId}`;
//     this.showToast(`Ready to send an encrypted reply to ${targetName}.`, 'info');
//   }

//   private get liveWatermarkText(): string {
//     return `${this.currentRecipientLabel} • ${this.deviceHint} • ${new Date().toLocaleTimeString()}`;
//   }

//   private startLiveWatermarkRefresh(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     this.watermarkInterval = setInterval(() => {
//       if (!this.isDecrypted || !this.dynamicWatermark) return;
//       if (this.previewKind === 'pdf') this.renderPdfPage(this.pdfPage);
//       else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//       else if (this.previewKind === 'image' && this.currentImageBlob) this.drawImageCanvas(this.currentImageBlob);
//     }, 60_000);
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();
//     if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//       this.previewKind = 'pdf';
//       this.isPdf = true;
//       const arrayBuffer = await blob.arrayBuffer();
//       this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//       this.pdfDoc = await this.pdfLoadingTask.promise;
//       this.pdfTotalPages = this.pdfDoc.numPages;
//       this.pdfPage = 1;
//       await this.renderPdfPage(this.pdfPage);
//       return;
//     }
//     if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//       this.previewKind = 'image';
//       this.isPdf = false;
//       this.pdfTotalPages = 0;
//       this.currentImageBlob = blob;
//       this.drawImageCanvas(blob);
//       return;
//     }
//     if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//       const result = await mammoth.extractRawText({ arrayBuffer: await blob.arrayBuffer() });
//       this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX: ${this.openedDocName}`);
//       return;
//     }
//     if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//       const wb = XLSX.read(await blob.arrayBuffer(), { type: 'array' });
//       const lines: string[] = [];
//       for (const s of wb.SheetNames) {
//         lines.push(`=== Sheet: ${s} ===`);
//         for (const r of XLSX.utils.sheet_to_json<string[]>(wb.Sheets[s], { header: 1 })) {
//           lines.push(r.map((c) => String(c ?? '')).join('  |  '));
//         }
//       }
//       this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Sheet: ${this.openedDocName}`);
//       return;
//     }
//     if (blob.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//       this.setupPaginatedText((await blob.text()) || '(Empty file)', `Text: ${this.openedDocName}`);
//       return;
//     }
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrapped: string[] = [];
//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= 90) wrapped.push(rawLine);
//       else for (let i = 0; i < rawLine.length; i += 90) wrapped.push(rawLine.slice(i, i + 90));
//     }
//     this.textPages = [];
//     for (let i = 0; i < wrapped.length; i += 38) {
//       this.textPages.push([headerTitle, '─'.repeat(70), ...wrapped.slice(i, i + 38)]);
//     }
//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length || 1;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const lines = this.textPages[pageNum - 1] || [];
//     canvas.width = 800;
//     canvas.height = Math.max(420, lines.length * 22 + 50);
//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     lines.forEach((line, idx) => {
//       ctx.fillStyle = idx === 0 ? '#0B2545' : idx === 1 ? '#cbd5e1' : '#1e293b';
//       ctx.font = idx === 0 ? 'bold 14px Segoe UI' : '13px Consolas, monospace';
//       ctx.fillText(line, 24, 34 + idx * 22);
//     });
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseVp = page.getViewport({ scale: 1 });
//       const scale = (Math.min(baseVp.width, 820) / baseVp.width) * 1.25;
//       const vp = page.getViewport({ scale });
//       canvas.width = Math.floor(vp.width);
//       canvas.height = Math.floor(vp.height);
//       await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       this.cdr.detectChanges();
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       const w = Math.min(img.naturalWidth || 720, 760);
//       const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//       canvas.width = w;
//       canvas.height = h;
//       ctx.drawImage(img, 0, 0, w, h);
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
//       if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, w, h, this.liveWatermarkText);
//       URL.revokeObjectURL(url);
//       this.cdr.detectChanges();
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     ctx.fillStyle = '#fff';
//     ctx.font = 'bold 20px Segoe UI';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);
//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}`, 40, 168);
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, text: string): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 15px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 84) {
//       for (let x = -width; x < width; x += 390) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     const shouldAutoBurn = this.isDecrypted && this.openedOneTime && !!this.openedCapsuleId;
//     const burnId = this.openedCapsuleId;
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = 0;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.currentImageBlob = null;
//     this.currentOpenedBlob = null;
//     this.openedBundle = [];
//     this.isPdf = false;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);

//     if (shouldAutoBurn) {
//       this.inboxRelay.deleteFromInbox(burnId).catch(() => {});
//       this.ledgerService
//         .appendAuditEvent(burnId, 'Auto-Burned After Reading', 'Inbox chunks purged on close', this.deviceHint)
//         .catch(() => {});
//     }
//   }

//   printViaPangoShield(): void {
//     const printWin = window.open('https://print.bharatonlinesafetyservices.com/user', '_blank', 'noopener');
//     if (printWin && this.currentOpenedBlob) {
//       const blobToSend = this.currentOpenedBlob;
//       const docName = this.openedDocName;
//       setTimeout(() => {
//         try {
//           printWin.postMessage(
//             { type: 'CIPHERLOCK_RAM_HANDOFF', fileName: docName, mimeType: this.openedMimeType, blob: blobToSend },
//             'https://print.bharatonlinesafetyservices.com'
//           );
//         } catch {}
//       }, 1500);
//       this.showToast('Sent in-RAM document to PangoShield print queue.', 'success');
//     }
//   }

//   async panicRevokeAll(): Promise<void> {
//     if (!this.confirmPanic) {
//       this.confirmPanic = true;
//       setTimeout(() => (this.confirmPanic = false), 5000);
//       return;
//     }
//     this.confirmPanic = false;
//     this.isPanicRevoking = true;
//     try {
//       for (const rec of this.activeCapsules) await this.revokeCapsule(rec.capsule_id);
//       this.closeViewer();
//       this.clearLastShare();
//       this.showToast('Panic Revoke complete: all active keys & inbox capsules wiped.', 'success');
//     } finally {
//       this.isPanicRevoking = false;
//     }
//   }

//   exportSecurityReport(): void {
//     const report = {
//       exported_at: new Date().toISOString(),
//       workspace: this.teamWorkspace,
//       summary: {
//         active: this.activeCapsules.length,
//         expired: this.expiredCapsules.length,
//         revoked: this.revokedCapsules.length,
//         blocked_attempts: this.totalBlockedAttempts,
//         burn_receipts: this.burnReceiptsCount,
//         vault_health: this.vaultHealthLabel,
//       },
//       security_incidents: this.securityIncidents,
//       records: this.records,
//     };
//     const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-security-report-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }

//   exportLedger(): void {
//     const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//     a.click();
//     URL.revokeObjectURL(url);
//   }
// }





// import {
//   Component,
//   OnInit,
//   OnDestroy,
//   HostListener,
//   ViewChild,
//   ElementRef,
//   ChangeDetectorRef,
// } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';
// import { AdvancedSecurityService } from './advanced-security.service';

// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// interface ToastMessage {
//   id: number;
//   text: string;
//   type: 'success' | 'error' | 'info';
// }

// interface SecurityIncident {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   timestamp: string;
//   detail: string;
//   device_hint?: string;
// }

// interface BundleFile {
//   name: string;
//   mimeType: string;
//   blob: Blob;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit, OnDestroy {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';
//   private readonly MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB per file

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('senderPreviewCanvas') senderPreviewCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   recordFilter: 'all' | 'active' | 'opened' | 'expired' | 'revoked' = 'all';
//   isDragOver = false;

//   teamWorkspace = 'Personal Vault';
//   zkKeyHex = '';
//   passkeyLabel = '';
//   passkeyStatus = 'Locked (Metadata Plaintext)';

//   nowMs = Date.now();
//   private tickInterval: any;
//   private watermarkInterval: any;
//   private shareAutoClearTimeout: any;
//   private deadManInterval: any;
//   deadManSecondsLeft = 0;

//   private deviceId = '';
//   toasts: ToastMessage[] = [];
//   private toastCounter = 0;

//   // Tab 1: Send & Lock
//   selectedFiles: File[] = [];
//   senderPreviewIndex = 0;
//   senderPreviewKind: 'none' | 'image' | 'pdf' | 'text' = 'none';
//   senderPreviewImageUrl = '';
//   senderPreviewText = '';
//   senderPreviewLoading = false;

//   senderName = '';
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   capsulePin = '';
//   ttlMinutes = 60;
//   readingTimerSecs = 90;
//   timeWindowStart = '';
//   timeWindowEnd = '';
//   quorumRequired = 1;
//   zkEncryptMetadata = false;
//   dynamicWatermark = true;
//   forensicWatermark = true;
//   oneTimeView = true;

//   isLocking = false;
//   lastCapsuleId = '';
//   lastRecipientLabel = '';
//   lastCplockFile: File | null = null;
//   lastPqTag = '';
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';
//   inboxDeliveryStatus: 'idle' | 'sending' | 'delivered' | 'failed' = 'idle';

//   // Tab 2: My Records
//   records: RecordEntry[] = [];
//   decryptedLabels = new Map<string, { doc_name: string; recipient_name: string }>();
//   isLoadingRecords = false;
//   expandedAuditId: string | null = null;

//   // Tab 3: Open a File
//   openCapsuleId = '';
//   openMobile = '';
//   openPin = '';
//   autoHighlightId = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   isDecrypted = false;
//   isBlurred = false;

//   openedCapsuleId = '';
//   openedDocName = '';
//   openedMimeType = '';
//   openedExpiresAt = '';
//   openedViewCount = 1;
//   openedOneTime = false;
//   openedSenderName = '';
//   openedSenderMobile = '';
//   openedPqTag = '';
//   currentRecipientLabel = '';
//   openedBundle: BundleFile[] = [];
//   openedBundleIndex = 0;
//   private currentOpenedBlob: Blob | null = null;

//   // Tab 4: Alerts & Vault
//   confirmPanic = false;
//   isPanicRevoking = false;

//   // Inbox
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   isFetchingChunks = false;
//   chunkProgressText = '';
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Viewer pagination
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentImageBlob: Blob | null = null;
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   private globalErrorListener = (event: Event) => {
//     const custom = event as CustomEvent<{ message?: string }>;
//     const msg = this.humanizeError(custom?.detail?.message || 'Unexpected application error.');
//     this.showToast(msg, 'error');
//   };

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private advSecurity: AdvancedSecurityService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     window.addEventListener('cipherlock:global-error', this.globalErrorListener);
//     this.deviceId = this.getOrCreateDeviceId();
//     this.registerPwaServiceWorker();
//     this.loadRecords();

//     this.tickInterval = setInterval(() => {
//       this.nowMs = Date.now();
//     }, 1000);

//     try {
//       const params = new URLSearchParams(window.location.search);
//       const sharedId = params.get('id')?.trim();
//       const autoInbox = params.get('auto') === 'inbox';
//       if (sharedId) {
//         this.activeTab = 'open';
//         this.openCapsuleId = sharedId;
//         this.autoHighlightId = sharedId;
//         this.showToast(`Capsule ID ${sharedId} loaded from link.`, 'info');
//         if (autoInbox && this.openMobile.trim()) {
//           this.checkMyInbox();
//         }
//       }
//     } catch {
//       // Ignore malformed URL query parameters
//     }
//   }

//   ngOnDestroy(): void {
//     window.removeEventListener('cipherlock:global-error', this.globalErrorListener);
//     this.clearSenderPreview();
//     this.closeViewer();
//     if (this.tickInterval) clearInterval(this.tickInterval);
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//   }

//   // --- CENTRALIZED RESILIENT HELPERS ---
//   private async fetchWithTimeout(
//     url: string,
//     options: RequestInit = {},
//     timeoutMs = 25000
//   ): Promise<Response> {
//     if (!navigator.onLine) {
//       throw new Error('You appear to be offline. Check your internet connection and try again.');
//     }
//     const controller = new AbortController();
//     const timer = setTimeout(() => controller.abort(), timeoutMs);
//     try {
//       return await fetch(url, { ...options, signal: controller.signal });
//     } catch (err: any) {
//       if (err?.name === 'AbortError') {
//         throw new Error('Server took too long to respond (Render may be waking up). Please retry in a few seconds.');
//       }
//       throw new Error('Network error: could not reach CipherLock backend.');
//     } finally {
//       clearTimeout(timer);
//     }
//   }

//   private async readErrorText(res: Response, fallback: string): Promise<string> {
//     try {
//       const text = await res.text();
//       if (!text) return `${fallback} (HTTP ${res.status})`;
//       try {
//         const parsed = JSON.parse(text);
//         return parsed.error || parsed.message || text;
//       } catch {
//         return text.slice(0, 180);
//       }
//     } catch {
//       return `${fallback} (HTTP ${res.status})`;
//     }
//   }

//   private humanizeError(err: any): string {
//     const msg = typeof err === 'string' ? err : err?.message || '';
//     const code = err?.code || '';

//     if (code === 'auth/invalid-verification-code') return 'Invalid 6-digit OTP code. Please check your SMS and try again.';
//     if (code === 'auth/code-expired') return 'OTP expired. Request a new 6-digit OTP.';
//     if (code === 'auth/too-many-requests') return 'Too many OTP attempts. Please wait a few minutes before retrying.';
//     if (code === 'auth/invalid-phone-number') return 'Invalid mobile number format. Enter a valid 10-digit number.';
//     if (code === 'auth/quota-exceeded') return 'SMS OTP quota reached for today. Try again later.';
//     if (code === 'permission-denied') return 'Database permission denied. Check your Firestore security rules.';
//     if (code === 'resource-exhausted') return 'Firestore quota limit reached. Try again later.';
//     if (code === 'unavailable') return 'Cloud database is temporarily unavailable. Check your internet connection.';
//     if (msg.includes('Failed to fetch')) return 'Could not connect to the backend server. Check your internet or retry.';
//     if (msg.includes('Illegal constructor')) return 'Browser blocked an optional API (notifications). Core vault actions still work.';
//     if (err?.name === 'OperationError') return 'Decryption failed: wrong key, tampered file, or mismatched Capsule ID.';
//     if (err?.name === 'NotAllowedError') return 'Action cancelled or blocked by browser permissions.';

//     return msg || 'Something went wrong. Please try again.';
//   }

//   private validateMobile(raw: string): boolean {
//     const digits = raw.replace(/\D/g, '');
//     return digits.length >= 10 && digits.length <= 15;
//   }

//   private registerPwaServiceWorker(): void {
//     if ('serviceWorker' in navigator) {
//       navigator.serviceWorker.register('/firebase-messaging-sw.js').catch(() => {});
//     }
//   }

//   // --- WEBAUTHN PASSKEY PRF ---
//   async setupPasskeyPrf(): Promise<void> {
//     try {
//       const result = await this.advSecurity.derivePasskeyMasterKey(this.senderName || this.teamWorkspace);
//       this.zkKeyHex = result.keyHex;
//       this.passkeyStatus = result.usedPrf
//         ? 'Active (Hardware Passkey PRF)'
//         : 'Active (Passkey Derived Key)';
//       this.zkEncryptMetadata = true;
//       await this.refreshDecryptedLabels();
//       this.showToast('Passkey PRF unlocked — Zero-Knowledge metadata encryption enabled.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   private async refreshDecryptedLabels(): Promise<void> {
//     this.decryptedLabels.clear();
//     if (!this.zkKeyHex) return;
//     for (const r of this.records) {
//       if (r.zk_encrypted) {
//         try {
//           const doc_name = await this.advSecurity.decryptMetadataField(r.doc_name, this.zkKeyHex);
//           const recipient_name = await this.advSecurity.decryptMetadataField(r.recipient_name, this.zkKeyHex);
//           this.decryptedLabels.set(r.capsule_id, { doc_name, recipient_name });
//         } catch {
//           this.decryptedLabels.set(r.capsule_id, {
//             doc_name: '[Encrypted — Unlock Passkey]',
//             recipient_name: '[Encrypted]',
//           });
//         }
//       }
//     }
//     this.cdr.detectChanges();
//   }

//   getDisplayDocName(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.doc_name || rec.doc_name;
//   }

//   getDisplayRecipient(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.recipient_name || rec.recipient_name;
//   }

//   get selectedFile(): File | null {
//     return this.selectedFiles[this.senderPreviewIndex] || this.selectedFiles[0] || null;
//   }

//   private getOrCreateDeviceId(): string {
//     try {
//       let id = localStorage.getItem('cipherlock_device_id');
//       if (!id) {
//         id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
//         localStorage.setItem('cipherlock_device_id', id);
//       }
//       return id;
//     } catch {
//       return `dev_ram_${Date.now().toString(36)}`;
//     }
//   }

//   get deviceHint(): string {
//     try {
//       const ua = (globalThis.navigator as Navigator).userAgent;
//       const os = /Android/i.test(ua)
//         ? 'Android'
//         : /iPhone|iPad/i.test(ua)
//         ? 'iOS'
//         : /Win/i.test(ua)
//         ? 'Windows'
//         : /Mac/i.test(ua)
//         ? 'macOS'
//         : 'Linux';
//       const browser = /Edg/i.test(ua)
//         ? 'Edge'
//         : /Chrome/i.test(ua)
//         ? 'Chrome'
//         : /Firefox/i.test(ua)
//         ? 'Firefox'
//         : /Safari/i.test(ua)
//         ? 'Safari'
//         : 'Browser';
//       const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
//       return `${os} ${browser}${tz ? ' • ' + tz : ''}`;
//     } catch {
//       return 'Web Browser';
//     }
//   }

//   private async triggerLocalNotification(title: string, body: string): Promise<void> {
//     if (!('Notification' in window) || Notification.permission !== 'granted') return;
//     try {
//       if ('serviceWorker' in navigator) {
//         const reg = await navigator.serviceWorker.ready;
//         await reg.showNotification(title, { body, icon: '/favicon.ico' });
//         return;
//       }
//       if (!/Android/i.test((globalThis.navigator as Navigator).userAgent)) {
//         new Notification(title, { body });
//       }
//     } catch {
//       // Never interrupt main vault flow
//     }
//   }

//   enablePushAlerts(): void {
//     if (!('Notification' in window)) {
//       this.showToast('Push notifications are not supported by this browser.', 'info');
//       return;
//     }
//     Notification.requestPermission()
//       .then((perm) => {
//         if (perm === 'granted') {
//           this.showToast('Live browser alerts enabled!', 'success');
//           this.triggerLocalNotification(
//             'CipherLock Alerts Active',
//             'You will be notified on opens & blocked attempts.'
//           );
//         } else {
//           this.showToast('Notification permission denied.', 'error');
//         }
//       })
//       .catch(() => {
//         this.showToast('Could not request notification permission.', 'error');
//       });
//   }

//   showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
//     const id = ++this.toastCounter;
//     this.toasts.push({ id, text, type });
//     if (this.toasts.length > 5) {
//       this.toasts.shift();
//     }
//     this.cdr.detectChanges();
//     setTimeout(() => {
//       this.toasts = this.toasts.filter((t) => t.id !== id);
//       this.cdr.detectChanges();
//     }, 4500);
//   }

//   dismissToast(id: number): void {
//     this.toasts = this.toasts.filter((t) => t.id !== id);
//   }

//   getEffectiveStatus(rec: RecordEntry): 'Active' | 'Opened' | 'Revoked' | 'Expired' {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     const expMs = new Date(rec.expires_at).getTime();
//     if (Number.isNaN(expMs) || expMs <= this.nowMs) return 'Expired';
//     return rec.status;
//   }

//   getDeliveryStageLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Burned';
//     if (rec.status === 'Opened' || rec.delivery_stage === 'opened') return 'Opened / Burned';
//     if (rec.delivery_stage === 'pulled') return 'Pulled into RAM';
//     return 'Queued';
//   }

//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter(
//       (r) => this.getEffectiveStatus(r) === 'Active' || this.getEffectiveStatus(r) === 'Opened'
//     );
//   }

//   get expiredCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Expired');
//   }

//   get revokedCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Revoked');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => (r.blocked_attempts || 0) > 0);
//   }

//   get securityIncidents(): SecurityIncident[] {
//     const incidents: SecurityIncident[] = [];
//     for (const rec of this.records) {
//       const blockedEvents = (rec.audit_trail || []).filter((e) =>
//         (e.event || '').toLowerCase().includes('blocked')
//       );
//       if (blockedEvents.length > 0) {
//         for (const ev of blockedEvents) {
//           incidents.push({
//             capsule_id: rec.capsule_id,
//             doc_name: this.getDisplayDocName(rec),
//             recipient_name: this.getDisplayRecipient(rec),
//             masked_mobile: rec.masked_mobile,
//             timestamp: ev.timestamp,
//             detail: ev.detail || 'Access blocked',
//             device_hint: ev.device_hint || '',
//           });
//         }
//       } else if ((rec.blocked_attempts || 0) > 0) {
//         incidents.push({
//           capsule_id: rec.capsule_id,
//           doc_name: this.getDisplayDocName(rec),
//           recipient_name: this.getDisplayRecipient(rec),
//           masked_mobile: rec.masked_mobile,
//           timestamp: rec.created_at,
//           detail: `${rec.blocked_attempts} unauthorized attempt(s) blocked`,
//         });
//       }
//     }
//     return incidents.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
//   }

//   get vaultHealthLabel(): string {
//     if (this.totalBlockedAttempts === 0) return 'Optimal';
//     if (this.totalBlockedAttempts <= 3) return 'Elevated';
//     return 'High Alert';
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     return this.records.filter((r) => {
//       const eff = this.getEffectiveStatus(r).toLowerCase();
//       const matchesFilter = this.recordFilter === 'all' || eff === this.recordFilter;
//       if (!matchesFilter) return false;
//       if (!q) return true;
//       return (
//         this.getDisplayDocName(r).toLowerCase().includes(q) ||
//         this.getDisplayRecipient(r).toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         (r.purpose_note || '').toLowerCase().includes(q) ||
//         (r.team_workspace || '').toLowerCase().includes(q)
//       );
//     });
//   }

//   isRecordExpired(rec: RecordEntry): boolean {
//     const s = this.getEffectiveStatus(rec);
//     return s === 'Revoked' || s === 'Expired';
//   }

//   getInitials(name: string): string {
//     if (!name || name.startsWith('[')) return 'ZK';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     const s = this.getEffectiveStatus(rec);
//     if (s === 'Revoked') return 'Revoked';
//     if (s === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
//     if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired';
//     const totalSecs = Math.floor(diffMs / 1000);
//     const hrs = Math.floor(totalSecs / 3600);
//     const mins = Math.floor((totalSecs % 3600) / 60);
//     const secs = totalSecs % 60;
//     if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
//     if (hrs > 0) return `${hrs}h ${mins}m`;
//     return `${mins}m ${secs.toString().padStart(2, '0')}s`;
//   }

//   get viewerExpiresLabel(): string {
//     if (!this.openedExpiresAt) return 'Active';
//     const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
//     if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
//   }

//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:beforeunload', ['$event'])
//   onBeforeUnload(event: BeforeUnloadEvent): void {
//     if (this.lastCplockFile) {
//       event.preventDefault();
//       event.returnValue = '';
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;
//     if (event.key === 'Escape') {
//       this.closeViewer();
//       this.showToast('Viewer closed & RAM wiped.', 'info');
//       return;
//     }
//     if (event.key === 'ArrowLeft' && this.isPdf) {
//       event.preventDefault();
//       this.prevPdfPage();
//       return;
//     }
//     if (event.key === 'ArrowRight' && this.isPdf) {
//       event.preventDefault();
//       this.nextPdfPage();
//       return;
//     }
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
//     }
//   }

//   // --- MULTI-FILE PICKER & VALIDATION ---
//   private ingestSelectedFiles(rawFiles: FileList | File[]): void {
//     const incoming = Array.from(rawFiles);
//     if (incoming.length === 0) return;

//     const valid: File[] = [];
//     for (const f of incoming) {
//       if (f.size === 0) {
//         this.showToast(`Skipped "${f.name}" — file is empty (0 bytes).`, 'error');
//         continue;
//       }
//       if (f.size > this.MAX_FILE_BYTES) {
//         this.showToast(`Skipped "${f.name}" — exceeds 50 MB limit.`, 'error');
//         continue;
//       }
//       valid.push(f);
//     }

//     if (valid.length === 0) return;
//     if (incoming.length > 5) {
//       this.showToast('Maximum 5 files per bundle — kept the first 5.', 'info');
//     }

//     this.selectedFiles = valid.slice(0, 5);
//     this.senderPreviewIndex = 0;
//     this.buildSenderPreview(this.selectedFiles[0]);
//   }

//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files) {
//       this.ingestSelectedFiles(input.files);
//       input.value = ''; // Allow re-selecting the same file later
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files) {
//       this.ingestSelectedFiles(event.dataTransfer.files);
//     }
//   }

//   selectSenderPreviewFile(index: number): void {
//     this.senderPreviewIndex = index;
//     const f = this.selectedFiles[index];
//     if (f) this.buildSenderPreview(f);
//   }

//   removeSelectedFile(index: number): void {
//     this.selectedFiles.splice(index, 1);
//     if (this.selectedFiles.length === 0) {
//       this.clearSenderPreview();
//       return;
//     }
//     this.senderPreviewIndex = Math.min(this.senderPreviewIndex, this.selectedFiles.length - 1);
//     this.buildSenderPreview(this.selectedFiles[this.senderPreviewIndex]);
//   }

//   private clearSenderPreview(): void {
//     if (this.senderPreviewImageUrl) {
//       try { URL.revokeObjectURL(this.senderPreviewImageUrl); } catch {}
//       this.senderPreviewImageUrl = '';
//     }
//     this.senderPreviewKind = 'none';
//     this.senderPreviewText = '';
//     this.senderPreviewLoading = false;
//   }

//   async buildSenderPreview(file: File): Promise<void> {
//     this.clearSenderPreview();
//     this.senderPreviewLoading = true;
//     const nameLower = file.name.toLowerCase();

//     try {
//       if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nameLower)) {
//         this.senderPreviewImageUrl = URL.createObjectURL(file);
//         this.senderPreviewKind = 'image';
//         return;
//       }

//       if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.senderPreviewKind = 'pdf';
//         this.cdr.detectChanges();
//         const buf = await file.arrayBuffer();
//         const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
//         try {
//           const doc = await loadingTask.promise;
//           const page = await doc.getPage(1);
//           const canvas = this.senderPreviewCanvas?.nativeElement;
//           if (canvas) {
//             const vp0 = page.getViewport({ scale: 1 });
//             const scale = Math.min(280 / vp0.width, 1.0);
//             const vp = page.getViewport({ scale });
//             canvas.width = Math.floor(vp.width);
//             canvas.height = Math.floor(vp.height);
//             const ctx = canvas.getContext('2d');
//             if (ctx) await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//           }
//         } finally {
//           loadingTask.destroy().catch(() => {});
//         }
//         return;
//       }

//       if (nameLower.endsWith('.docx') || file.type.includes('wordprocessingml')) {
//         const buf = await file.arrayBuffer();
//         const res = await mammoth.extractRawText({ arrayBuffer: buf });
//         this.senderPreviewText = (res.value || '(Empty Word document)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || file.type.includes('spreadsheet')) {
//         const buf = await file.arrayBuffer();
//         const wb = XLSX.read(buf, { type: 'array' });
//         const first = wb.SheetNames[0];
//         const rows = first ? XLSX.utils.sheet_to_json<string[]>(wb.Sheets[first], { header: 1 }) : [];
//         this.senderPreviewText =
//           rows
//             .slice(0, 14)
//             .map((r) => r.map((c) => String(c ?? '')).join(' | '))
//             .join('\n') || '(Empty spreadsheet)';
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (file.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         const txt = await file.text();
//         this.senderPreviewText = (txt || '(Empty file)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       this.senderPreviewKind = 'none';
//     } catch {
//       this.senderPreviewKind = 'none';
//     } finally {
//       this.senderPreviewLoading = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private async packFilesIntoSingleFile(files: File[]): Promise<File> {
//     if (files.length === 1) return files[0];
//     const items: { name: string; mimeType: string; base64: string }[] = [];
//     for (const f of files) {
//       const buf = new Uint8Array(await f.arrayBuffer());
//       let bin = '';
//       for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
//       items.push({
//         name: f.name,
//         mimeType: f.type || 'application/octet-stream',
//         base64: btoa(bin),
//       });
//     }
//     const bundleJson = JSON.stringify({
//       __cipherlock_bundle__: true,
//       sender_name: this.senderName.trim() || 'CipherLock Sender',
//       files: items,
//     });
//     return new File([bundleJson], `Bundle_${files.length}_files.cpbundle.json`, {
//       type: 'application/json',
//     });
//   }

//   async copyText(value: string, label = 'Capsule ID'): Promise<void> {
//     try {
//       await navigator.clipboard.writeText(value);
//       this.showToast(`${label} copied: ${value}`, 'success');
//     } catch {
//       this.showToast(`Could not copy ${label} automatically. Copy it manually.`, 'error');
//     }
//   }

//   toggleAuditTrail(capsuleId: string): void {
//     this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
//   }

//   jumpToRecordAudit(capsuleId: string): void {
//     this.activeTab = 'records';
//     this.recordFilter = 'all';
//     this.searchQuery = capsuleId;
//     this.expandedAuditId = capsuleId;
//   }

//   // --- TAB 1: LOCK & SEND ---
//   async lockAndSend(): Promise<void> {
//     if (this.selectedFiles.length === 0) {
//       this.showToast('Please select 1–5 files first.', 'error');
//       return;
//     }
//     if (!this.recipientName.trim()) {
//       this.showToast('Please enter the recipient name.', 'error');
//       return;
//     }
//     if (!this.validateMobile(this.mobile)) {
//       this.showToast('Please enter a valid 10-digit recipient mobile number.', 'error');
//       return;
//     }
//     if (this.capsulePin.trim() && !/^\d{4}$/.test(this.capsulePin.trim())) {
//       this.showToast('Optional Capsule PIN must be exactly 4 digits.', 'error');
//       return;
//     }
//     if ((this.timeWindowStart && !this.timeWindowEnd) || (!this.timeWindowStart && this.timeWindowEnd)) {
//       this.showToast('Set both Open From and Open Until times, or leave both blank.', 'error');
//       return;
//     }

//     this.isLocking = true;
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'sending';
//     this.showToast('Encrypting with hybrid post-quantum envelope in RAM...', 'info');

//     try {
//       const fileCount = this.selectedFiles.length;
//       const packedFile = await this.packFilesIntoSingleFile(this.selectedFiles);
//       const originalName =
//         fileCount === 1
//           ? this.selectedFiles[0].name
//           : `Folder Bundle (${fileCount} files): ${this.selectedFiles[0].name}`;
//       const senderDisplay = this.senderName.trim() || this.teamWorkspace || 'CipherLock Sender';
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';
//       const isOneTime = this.oneTimeView;
//       const pinValue = this.capsulePin.trim();
//       const pinHash = pinValue ? await this.cryptoService.hashText(pinValue) : '';
//       const shouldZk = this.zkEncryptMetadata && !!this.zkKeyHex;

//       const split = await this.cryptoService.encryptAndSplit(
//         packedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       const pqTag = await this.advSecurity.buildHybridPqTag('pending', split.mobileHash);
//       const parsedEnvelope = JSON.parse(split.envelopeJson);
//       parsedEnvelope.sender_name = senderDisplay;
//       parsedEnvelope.pq_hybrid_tag = pqTag;
//       parsedEnvelope.sender_sig = await this.cryptoService.hashText(
//         `${senderDisplay}|${originalName}|${split.mobileHash}|${pqTag}`
//       );
//       const signedEnvelopeJson = JSON.stringify(parsedEnvelope);

//       const res = await this.fetchWithTimeout(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes) || 60,
//           one_time_view: isOneTime,
//         }),
//       });

//       if (!res.ok) {
//         const msg = await this.readErrorText(res, 'Backend rejected capsule creation');
//         throw new Error(msg);
//       }

//       const data = await res.json();
//       if (!data?.capsule_id) {
//         throw new Error('Backend returned an invalid response (missing Capsule ID).');
//       }
//       const capsuleId = data.capsule_id;

//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 40);
//       this.lastCapsuleId = capsuleId;
//       this.lastPqTag = pqTag;
//       this.lastRecipientLabel = `${recipientName} (${split.maskedMobile})`;
//       this.lastCplockFile = new File([signedEnvelopeJson], `${safeName}_${capsuleId}.cplock`, {
//         type: 'application/octet-stream',
//       });

//       if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//       this.shareAutoClearTimeout = setTimeout(() => {
//         this.clearLastShare();
//         this.showToast('In-memory .cplock cleared after 5 minutes for hygiene.', 'info');
//       }, 5 * 60 * 1000);

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}&auto=inbox`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock by ${senderDisplay}.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         (pinValue ? `Requires 4-digit PIN (shared separately).\n` : '') +
//         `Open securely with your mobile OTP:\n${this.shareLink}`;

//       const storedDocName = shouldZk
//         ? await this.advSecurity.encryptMetadataField(originalName, this.zkKeyHex)
//         : originalName;
//       const storedRecipient = shouldZk
//         ? await this.advSecurity.encryptMetadataField(recipientName, this.zkKeyHex)
//         : recipientName;

//       this.selectedFiles = [];
//       this.clearSenderPreview();
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.capsulePin = '';
//       this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');

//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           owner_device_id: this.deviceId,
//           doc_name: storedDocName,
//           zk_encrypted: shouldZk,
//           file_count: fileCount,
//           sender_name: senderDisplay,
//           team_workspace: this.teamWorkspace,
//           recipient_name: storedRecipient,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           delivery_stage: 'queued',
//           open_count: 0,
//           blocked_attempts: 0,
//           one_time_view: isOneTime,
//           pin_protected: !!pinHash,
//           pin_hash: pinHash || undefined,
//           pq_hybrid_tag: pqTag,
//           reading_timer_secs: Number(this.readingTimerSecs) || 0,
//           time_window_start: this.timeWindowStart || undefined,
//           time_window_end: this.timeWindowEnd || undefined,
//           quorum_required: Number(this.quorumRequired) || 1,
//           quorum_approvals: 0,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() =>
//           this.inboxRelay.sendToInbox(
//             {
//               capsule_id: capsuleId,
//               doc_name: originalName,
//               file_count: fileCount,
//               sender_name: senderDisplay,
//               recipient_name: recipientName,
//               masked_mobile: split.maskedMobile,
//               recipient_mobile_hash: split.mobileHash,
//               purpose_note: purpose,
//               pin_protected: !!pinHash,
//               expires_at: data.expires_at,
//             },
//             signedEnvelopeJson
//           )
//         )
//         .then(() => {
//           this.inboxDeliveryStatus = 'delivered';
//           return this.ledgerService.appendAuditEvent(
//             capsuleId,
//             'Delivered to Inbox',
//             `Encrypted chunks queued (${pqTag})`,
//             this.deviceHint
//           );
//         })
//         .then(() => this.loadRecords())
//         .catch((err) => {
//           this.inboxDeliveryStatus = 'failed';
//           this.showToast(`Inbox relay warning: ${this.humanizeError(err)}`, 'error');
//           this.cdr.detectChanges();
//         });
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//       this.inboxDeliveryStatus = 'idle';
//     } finally {
//       this.isLocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async notifyCipherLockRecipient(): Promise<void> {
//     if (!this.lastCapsuleId) return;
//     if (this.inboxDeliveryStatus === 'sending') {
//       this.showToast('Still delivering encrypted capsule to recipient Inbox...', 'info');
//       return;
//     }
//     if (this.inboxDeliveryStatus === 'failed') {
//       this.showToast('Inbox delivery failed earlier. Use Share via Device Apps or Download.', 'error');
//       return;
//     }
//     await this.copyShareMessage();
//     this.shareHint = `Delivered to ${this.lastRecipientLabel}'s CipherLock Inbox! Share the copied magic link.`;
//     this.cdr.detectChanges();
//   }

//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = globalThis.navigator as any;
//     if (typeof nav.share !== 'function') {
//       await this.copyShareMessage();
//       this.shareHint = 'Your browser does not support native app sharing — magic link copied instead.';
//       return;
//     }

//     const shareName = this.lastCplockFile.name.endsWith('.txt')
//       ? this.lastCplockFile.name
//       : `${this.lastCplockFile.name}.txt`;

//     const shareableFile = new File([this.lastCplockFile], shareName, { type: 'text/plain' });
//     const canShareFile =
//       typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

//     const payload = canShareFile
//       ? {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//           files: [shareableFile],
//         }
//       : {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//         };

//     try {
//       await nav.share(payload);
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return;
//       this.showToast(`Share error: ${this.humanizeError(err)}`, 'error');
//       this.shareHint = `Browser blocked share sheet (${err?.name || 'Error'}). Open in Android Chrome (not WhatsApp browser).`;
//     }
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     try {
//       const url = URL.createObjectURL(this.lastCplockFile);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = this.lastCplockFile.name;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       this.showToast('Magic link & Capsule ID copied!', 'success');
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.showToast('Could not copy automatically. Long-press or select the ID manually.', 'error');
//     }
//   }

//   clearLastShare(): void {
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     this.lastCplockFile = null;
//     this.lastPqTag = '';
//     this.lastRecipientLabel = '';
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'idle';
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords(this.deviceId);
//       this.inboxRelay.cleanupExpiredInbox().catch(() => {});
//       try {
//         const res = await this.fetchWithTimeout(`${this.API_URL}/api/records`, {}, 12000);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));
//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {
//         // Render may be sleeping — Firestore ledger still loads cleanly
//       }
//       this.records = firestoreList;
//       await this.refreshDecryptedLabels();
//     } catch (err: any) {
//       this.showToast(`Could not load records: ${this.humanizeError(err)}`, 'error');
//     } finally {
//       this.isLoadingRecords = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async extendCapsuleTimer(rec: RecordEntry, minutes = 30): Promise<void> {
//     const baseMs = Math.max(Date.now(), new Date(rec.expires_at).getTime());
//     const newExpires = new Date(baseMs + minutes * 60_000).toISOString();
//     try {
//       await this.ledgerService.extendExpiry(rec.capsule_id, newExpires, minutes);
//       this.fetchWithTimeout(`${this.API_URL}/api/capsules/${rec.capsule_id}/extend`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ add_minutes: minutes }),
//       }, 10000).catch(() => {});
//       rec.expires_at = newExpires;
//       this.showToast(`Extended ${rec.capsule_id} by +${minutes} min.`, 'success');
//       await this.loadRecords();
//     } catch (err: any) {
//       this.showToast(`Could not extend timer: ${this.humanizeError(err)}`, 'error');
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       let receipt: BurnReceipt;
//       try {
//         const res = await this.fetchWithTimeout(
//           `${this.API_URL}/api/capsules/${capsuleId}/revoke`,
//           { method: 'POST' },
//           15000
//         );
//         receipt = res.ok
//           ? await res.json()
//           : {
//               capsule_id: capsuleId,
//               destroyed_at: new Date().toISOString(),
//               reason: 'Manually revoked (RAM already cleared)',
//             };
//       } catch {
//         receipt = {
//           capsule_id: capsuleId,
//           destroyed_at: new Date().toISOString(),
//           reason: 'Manually revoked (backend offline / RAM cleared)',
//         };
//       }

//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       if (!receipt.signature) {
//         receipt.signature = await this.advSecurity.computeReceiptDigest(JSON.stringify(receipt));
//       }
//       await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//       await this.loadRecords();
//       this.showToast(`Capsule ${capsuleId} revoked & burn receipt signed.`, 'success');
//     } catch (err: any) {
//       this.showToast(`Failed to revoke capsule: ${this.humanizeError(err)}`, 'error');
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     try {
//       const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `burn-receipt-${rec.capsule_id}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   // --- TAB 3: OPEN A FILE ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Enter a valid 10-digit mobile number first to check your Inbox.', 'error');
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     if (this.isFetchingChunks) return;
//     this.openCapsuleId = item.capsule_id;
//     this.isFetchingChunks = true;
//     this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
//     this.inboxStatus = '';
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks,
//         (loaded, total) => {
//           this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
//           this.cdr.detectChanges();
//         }
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       await this.ledgerService.markPulledIntoRam(item.capsule_id, this.deviceHint);
//       this.inboxStatus = `Loaded "${item.doc_name}" into RAM — verify OTP${item.pin_protected ? ' & PIN' : ''} below.`;
//       this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isFetchingChunks = false;
//       this.chunkProgressText = '';
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       const f = input.files[0];
//       if (f.size === 0) {
//         this.showToast('Selected capsule file is empty.', 'error');
//         return;
//       }
//       this.selectedCplockFile = f;
//       const match = f.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Enter a valid 10-digit mobile number first.', 'error');
//       return;
//     }
//     this.isSendingOtp = true;
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//       this.showToast('OTP sent via SMS.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//       this.otpSent = false;
//     } finally {
//       this.isSendingOtp = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private isWithinTimeWindow(start?: string, end?: string): boolean {
//     if (!start || !end) return true;
//     const now = new Date();
//     const cur = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
//     return cur >= start && cur <= end;
//   }

//   private startDeadManTimer(seconds: number): void {
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = seconds;
//     if (seconds <= 0) return;
//     this.deadManInterval = setInterval(() => {
//       this.deadManSecondsLeft -= 1;
//       if (this.deadManSecondsLeft <= 0) {
//         this.closeViewer();
//         this.showToast('Dead-Man Reading Timer expired — RAM wiped automatically.', 'info');
//       }
//       this.cdr.detectChanges();
//     }, 1000);
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim()) {
//       this.showToast('Please enter the Capsule ID.', 'error');
//       return;
//     }
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Please enter a valid 10-digit mobile number.', 'error');
//       return;
//     }
//     if (!this.selectedCplockFile) {
//       this.showToast('Load the capsule from your Inbox or select the .cplock / .txt file.', 'error');
//       return;
//     }
//     if (!this.otpSent || !/^\d{6}$/.test(this.otpCode.trim())) {
//       this.showToast('Request and enter the valid 6-digit SMS OTP first.', 'error');
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     const matchedRec = this.records.find((r) => r.capsule_id === capsuleId);

//     if (matchedRec && !this.isWithinTimeWindow(matchedRec.time_window_start, matchedRec.time_window_end)) {
//       await this.ledgerService.incrementBlocked(capsuleId, 'Outside allowed business-hours window', this.deviceHint).catch(() => {});
//       this.showToast(`Blocked: allowed only between ${matchedRec.time_window_start} and ${matchedRec.time_window_end}.`, 'error');
//       return;
//     }

//     if (matchedRec?.bound_device_id && matchedRec.bound_device_id !== this.deviceId) {
//       await this.ledgerService.incrementBlocked(capsuleId, 'Second device blocked (device-bound session)', this.deviceHint).catch(() => {});
//       this.triggerLocalNotification('Blocked Attempt', `Second device tried to open ${capsuleId}`);
//       this.showToast('Access blocked: this capsule is bound to the first unlocked device.', 'error');
//       return;
//     }

//     if (matchedRec?.pin_protected && matchedRec.pin_hash) {
//       if (!this.openPin.trim()) {
//         this.showToast('This capsule requires a 4-digit PIN from the sender.', 'error');
//         return;
//       }
//       const enteredHash = await this.cryptoService.hashText(this.openPin.trim());
//       if (enteredHash !== matchedRec.pin_hash) {
//         await this.ledgerService.incrementBlocked(capsuleId, 'Incorrect 4-digit Capsule PIN', this.deviceHint).catch(() => {});
//         this.showToast('Incorrect 4-digit PIN. Access denied.', 'error');
//         return;
//       }
//     }

//     this.isUnlocking = true;
//     this.closeViewer();

//     try {
//       // Pre-validate envelope JSON before spending the OTP
//       const envelopeJson = await this.selectedCplockFile.text();
//       let envelopeMeta: any;
//       try {
//         envelopeMeta = JSON.parse(envelopeJson);
//       } catch {
//         throw new Error('The selected file is not a valid CipherLock (.cplock) capsule.');
//       }

//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode.trim());

//       if (matchedRec?.quorum_required && matchedRec.quorum_required > 1) {
//         const currentApprovals = (matchedRec.quorum_approvals || 0) + 1;
//         await this.ledgerService.addQuorumApproval(capsuleId, this.deviceHint);
//         if (currentApprovals < matchedRec.quorum_required) {
//           this.showToast(`Quorum approval ${currentApprovals}/${matchedRec.quorum_required} recorded. Waiting for next approver.`, 'info');
//           await this.loadRecords();
//           return;
//         }
//       }

//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       const res = await this.fetchWithTimeout(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ mobile_hash: mobileHash, firebase_id_token: idToken }),
//       });

//       if (!res.ok) {
//         const msg = await this.readErrorText(res, 'Access denied');
//         await this.ledgerService.incrementBlocked(capsuleId, msg, this.deviceHint).catch(() => {});
//         this.triggerLocalNotification('Blocked Attempt', `Unauthorized access blocked on ${capsuleId}`);
//         await this.loadRecords();
//         throw new Error(msg);
//       }

//       const unlockData = await res.json();
//       if (!unlockData?.half_b) {
//         throw new Error('Backend did not return a valid unlock key (capsule may have expired).');
//       }

//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, unlockData.half_b);
//       const masked = this.cryptoService.maskMobile(this.openMobile);
//       await this.ledgerService.markOpened(capsuleId, masked, this.deviceHint, this.deviceId).catch(() => {});
//       this.triggerLocalNotification('Capsule Opened', `${decrypted.docName} opened by ${masked}`);

//       this.openedCapsuleId = capsuleId;
//       this.openedSenderName = envelopeMeta.sender_name || matchedRec?.sender_name || 'Verified Sender';
//       this.openedPqTag = envelopeMeta.pq_hybrid_tag || matchedRec?.pq_hybrid_tag || '';
//       this.openedExpiresAt = matchedRec?.expires_at || '';
//       this.openedViewCount = (matchedRec?.open_count || 0) + 1;
//       this.openedOneTime = !!matchedRec?.one_time_view;
//       this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
//       this.openPin = '';

//       if (decrypted.docName.endsWith('.cpbundle.json')) {
//         try {
//           const bundleText = await decrypted.blob.text();
//           const parsed = JSON.parse(bundleText);
//           if (!parsed.__cipherlock_bundle__ || !Array.isArray(parsed.files) || parsed.files.length === 0) {
//             throw new Error('Empty or invalid bundle structure.');
//           }
//           this.openedBundle = parsed.files.map((f: any) => {
//             const raw = atob(f.base64);
//             const bytes = new Uint8Array(raw.length);
//             for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
//             return {
//               name: f.name || 'document',
//               mimeType: f.mimeType || 'application/octet-stream',
//               blob: new Blob([bytes], { type: f.mimeType || 'application/octet-stream' }),
//             };
//           });
//           this.openedBundleIndex = 0;
//           this.openedDocName = this.openedBundle[0].name;
//           this.openedMimeType = this.openedBundle[0].mimeType;
//           this.currentOpenedBlob = this.openedBundle[0].blob;
//         } catch {
//           throw new Error('Failed to unpack the multi-file capsule bundle.');
//         }
//       } else {
//         this.openedBundle = [];
//         this.openedDocName = decrypted.docName;
//         this.openedMimeType = decrypted.mimeType;
//         this.currentOpenedBlob = decrypted.blob;
//       }

//       this.isDecrypted = true;
//       this.cdr.detectChanges();
//       if (this.currentOpenedBlob) await this.renderDecryptedBlob(this.currentOpenedBlob);
//       this.startLiveWatermarkRefresh();
//       this.startDeadManTimer(matchedRec?.reading_timer_secs || 0);
//       await this.loadRecords();
//       this.showToast('Document decrypted safely in RAM.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isUnlocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async switchOpenedBundleFile(index: number): Promise<void> {
//     const f = this.openedBundle[index];
//     if (!f) return;
//     this.openedBundleIndex = index;
//     this.openedDocName = f.name;
//     this.openedMimeType = f.mimeType;
//     this.currentOpenedBlob = f.blob;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     await this.renderDecryptedBlob(f.blob);
//   }

//   replySecurely(): void {
//     const targetName = this.openedSenderName || 'Original Sender';
//     const refId = this.openedCapsuleId;
//     this.closeViewer();
//     this.activeTab = 'send';
//     this.recipientName = targetName;
//     this.purposeNote = `Secure reply to ${refId}`;
//     this.showToast(`Ready to send an encrypted reply to ${targetName}.`, 'info');
//   }

//   private get liveWatermarkText(): string {
//     return `${this.currentRecipientLabel} • ${this.deviceHint} • ${new Date().toLocaleTimeString()}`;
//   }

//   private startLiveWatermarkRefresh(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     this.watermarkInterval = setInterval(() => {
//       if (!this.isDecrypted || !this.dynamicWatermark) return;
//       if (this.previewKind === 'pdf') this.renderPdfPage(this.pdfPage);
//       else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//       else if (this.previewKind === 'image' && this.currentImageBlob) this.drawImageCanvas(this.currentImageBlob);
//     }, 60_000);
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();
//     try {
//       if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.previewKind = 'pdf';
//         this.isPdf = true;
//         const arrayBuffer = await blob.arrayBuffer();
//         this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//         this.pdfDoc = await this.pdfLoadingTask.promise;
//         this.pdfTotalPages = this.pdfDoc.numPages;
//         this.pdfPage = 1;
//         await this.renderPdfPage(this.pdfPage);
//         return;
//       }
//       if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//         this.previewKind = 'image';
//         this.isPdf = false;
//         this.pdfTotalPages = 0;
//         this.currentImageBlob = blob;
//         this.drawImageCanvas(blob);
//         return;
//       }
//       if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//         const result = await mammoth.extractRawText({ arrayBuffer: await blob.arrayBuffer() });
//         this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX: ${this.openedDocName}`);
//         return;
//       }
//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//         const wb = XLSX.read(await blob.arrayBuffer(), { type: 'array' });
//         const lines: string[] = [];
//         for (const s of wb.SheetNames) {
//           lines.push(`=== Sheet: ${s} ===`);
//           for (const r of XLSX.utils.sheet_to_json<string[]>(wb.Sheets[s], { header: 1 })) {
//             lines.push(r.map((c) => String(c ?? '')).join('  |  '));
//           }
//         }
//         this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Sheet: ${this.openedDocName}`);
//         return;
//       }
//       if (blob.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         this.setupPaginatedText((await blob.text()) || '(Empty file)', `Text: ${this.openedDocName}`);
//         return;
//       }
//     } catch (err: any) {
//       this.showToast(`Preview fallback used: ${this.humanizeError(err)}`, 'info');
//     }
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrapped: string[] = [];
//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= 90) wrapped.push(rawLine);
//       else for (let i = 0; i < rawLine.length; i += 90) wrapped.push(rawLine.slice(i, i + 90));
//     }
//     this.textPages = [];
//     for (let i = 0; i < wrapped.length; i += 38) {
//       this.textPages.push([headerTitle, '─'.repeat(70), ...wrapped.slice(i, i + 38)]);
//     }
//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length || 1;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const lines = this.textPages[pageNum - 1] || [];
//     canvas.width = 800;
//     canvas.height = Math.max(420, lines.length * 22 + 50);
//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     lines.forEach((line, idx) => {
//       ctx.fillStyle = idx === 0 ? '#0B2545' : idx === 1 ? '#cbd5e1' : '#1e293b';
//       ctx.font = idx === 0 ? 'bold 14px Segoe UI' : '13px Consolas, monospace';
//       ctx.fillText(line, 24, 34 + idx * 22);
//     });
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseVp = page.getViewport({ scale: 1 });
//       const scale = (Math.min(baseVp.width, 820) / baseVp.width) * 1.25;
//       const vp = page.getViewport({ scale });
//       canvas.width = Math.floor(vp.width);
//       canvas.height = Math.floor(vp.height);
//       await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       this.cdr.detectChanges();
//     } catch (err: any) {
//       this.showToast(`Could not render page ${pageNum}: ${this.humanizeError(err)}`, 'error');
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       try {
//         const w = Math.min(img.naturalWidth || 720, 760);
//         const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//         canvas.width = w;
//         canvas.height = h;
//         ctx.drawImage(img, 0, 0, w, h);
//         if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
//         if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, w, h, this.liveWatermarkText);
//       } finally {
//         URL.revokeObjectURL(url);
//         this.cdr.detectChanges();
//       }
//     };
//     img.onerror = () => {
//       URL.revokeObjectURL(url);
//       this.showToast('Could not decode image bytes — showing safe fallback view.', 'error');
//       this.drawFallbackCanvas(blob);
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     ctx.fillStyle = '#fff';
//     ctx.font = 'bold 20px Segoe UI';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);
//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}`, 40, 168);
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, text: string): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 15px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 84) {
//       for (let x = -width; x < width; x += 390) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     const shouldAutoBurn = this.isDecrypted && this.openedOneTime && !!this.openedCapsuleId;
//     const burnId = this.openedCapsuleId;
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = 0;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.currentImageBlob = null;
//     this.currentOpenedBlob = null;
//     this.openedBundle = [];
//     this.isPdf = false;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);

//     if (shouldAutoBurn) {
//       this.inboxRelay.deleteFromInbox(burnId).catch(() => {});
//       this.ledgerService
//         .appendAuditEvent(burnId, 'Auto-Burned After Reading', 'Inbox chunks purged on close', this.deviceHint)
//         .catch(() => {});
//     }
//   }

//   printViaPangoShield(): void {
//     try {
//       const printWin = window.open('https://print.bharatonlinesafetyservices.com/user', '_blank', 'noopener');
//       if (!printWin) {
//         this.showToast('Popup blocked — allow popups for CipherLock to open PangoShield.', 'error');
//         return;
//       }
//       if (this.currentOpenedBlob) {
//         const blobToSend = this.currentOpenedBlob;
//         const docName = this.openedDocName;
//         setTimeout(() => {
//           try {
//             printWin.postMessage(
//               { type: 'CIPHERLOCK_RAM_HANDOFF', fileName: docName, mimeType: this.openedMimeType, blob: blobToSend },
//               'https://print.bharatonlinesafetyservices.com'
//             );
//           } catch {}
//         }, 1500);
//         this.showToast('Sent in-RAM document to PangoShield print queue.', 'success');
//       }
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   async panicRevokeAll(): Promise<void> {
//     if (!this.confirmPanic) {
//       this.confirmPanic = true;
//       setTimeout(() => (this.confirmPanic = false), 5000);
//       return;
//     }
//     this.confirmPanic = false;
//     this.isPanicRevoking = true;
//     try {
//       for (const rec of this.activeCapsules) await this.revokeCapsule(rec.capsule_id);
//       this.closeViewer();
//       this.clearLastShare();
//       this.showToast('Panic Revoke complete: all active keys & inbox capsules wiped.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isPanicRevoking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   exportSecurityReport(): void {
//     try {
//       const report = {
//         exported_at: new Date().toISOString(),
//         workspace: this.teamWorkspace,
//         summary: {
//           active: this.activeCapsules.length,
//           expired: this.expiredCapsules.length,
//           revoked: this.revokedCapsules.length,
//           blocked_attempts: this.totalBlockedAttempts,
//           burn_receipts: this.burnReceiptsCount,
//           vault_health: this.vaultHealthLabel,
//         },
//         security_incidents: this.securityIncidents,
//         records: this.records,
//       };
//       const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `cipherlock-security-report-${new Date().toISOString().slice(0, 10)}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   exportLedger(): void {
//     try {
//       const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }
// }





// import {
//   Component,
//   OnInit,
//   OnDestroy,
//   HostListener,
//   ViewChild,
//   ElementRef,
//   ChangeDetectorRef,
// } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';
// import { AdvancedSecurityService } from './advanced-security.service';

// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// interface ToastMessage {
//   id: number;
//   text: string;
//   type: 'success' | 'error' | 'info';
// }

// interface SecurityIncident {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   timestamp: string;
//   detail: string;
//   device_hint?: string;
// }

// interface BundleFile {
//   name: string;
//   mimeType: string;
//   blob: Blob;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit, OnDestroy {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';
//   private readonly MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB per file

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('senderPreviewCanvas') senderPreviewCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   recordFilter: 'all' | 'active' | 'opened' | 'expired' | 'revoked' = 'all';
//   isDragOver = false;

//   teamWorkspace = 'Personal Vault';
//   zkKeyHex = '';
//   passkeyLabel = '';
//   passkeyStatus = 'Locked (Metadata Plaintext)';

//   nowMs = Date.now();
//   private tickInterval: any;
//   private watermarkInterval: any;
//   private shareAutoClearTimeout: any;
//   private deadManInterval: any;
//   deadManSecondsLeft = 0;

//   private deviceId = '';
//   toasts: ToastMessage[] = [];
//   private toastCounter = 0;

//   // Tab 1: Send & Lock
//   selectedFiles: File[] = [];
//   senderPreviewIndex = 0;
//   senderPreviewKind: 'none' | 'image' | 'pdf' | 'text' = 'none';
//   senderPreviewImageUrl = '';
//   senderPreviewText = '';
//   senderPreviewLoading = false;

//   senderName = '';
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   capsulePin = '';
//   ttlMinutes = 60;
//   readingTimerSecs = 90;
//   timeWindowStart = '';
//   timeWindowEnd = '';
//   quorumRequired = 1;
//   zkEncryptMetadata = false;
//   dynamicWatermark = true;
//   forensicWatermark = true;
//   oneTimeView = true;

//   isLocking = false;
//   lastCapsuleId = '';
//   lastRecipientLabel = '';
//   lastCplockFile: File | null = null;
//   lastPqTag = '';
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';
//   inboxDeliveryStatus: 'idle' | 'sending' | 'delivered' | 'failed' = 'idle';

//   // Tab 2: My Records
//   records: RecordEntry[] = [];
//   decryptedLabels = new Map<string, { doc_name: string; recipient_name: string }>();
//   isLoadingRecords = false;
//   expandedAuditId: string | null = null;

//   // Tab 3: Open a File
//   openCapsuleId = '';
//   openMobile = '';
//   openPin = '';
//   autoHighlightId = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   isDecrypted = false;
//   isBlurred = false;

//   openedCapsuleId = '';
//   openedDocName = '';
//   openedMimeType = '';
//   openedExpiresAt = '';
//   openedViewCount = 1;
//   openedOneTime = false;
//   openedSenderName = '';
//   openedSenderMobile = '';
//   openedPqTag = '';
//   currentRecipientLabel = '';
//   openedBundle: BundleFile[] = [];
//   openedBundleIndex = 0;
//   private currentOpenedBlob: Blob | null = null;

//   // Tab 4: Alerts & Vault
//   confirmPanic = false;
//   isPanicRevoking = false;

//   // Inbox
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   isFetchingChunks = false;
//   chunkProgressText = '';
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Viewer pagination
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentImageBlob: Blob | null = null;
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   private globalErrorListener = (event: Event) => {
//     const custom = event as CustomEvent<{ message?: string }>;
//     const msg = this.humanizeError(custom?.detail?.message || 'Unexpected application error.');
//     this.showToast(msg, 'error');
//   };

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private advSecurity: AdvancedSecurityService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     window.addEventListener('cipherlock:global-error', this.globalErrorListener);
//     this.deviceId = this.getOrCreateDeviceId();
//     this.registerPwaServiceWorker();
//     this.loadRecords();

//     this.tickInterval = setInterval(() => {
//       this.nowMs = Date.now();
//     }, 1000);

//     try {
//       const params = new URLSearchParams(window.location.search);
//       const sharedId = params.get('id')?.trim();
//       const autoInbox = params.get('auto') === 'inbox';
//       if (sharedId) {
//         this.activeTab = 'open';
//         this.openCapsuleId = sharedId;
//         this.autoHighlightId = sharedId;
//         this.showToast(`Capsule ID ${sharedId} loaded from link.`, 'info');
//         if (autoInbox && this.openMobile.trim()) {
//           this.checkMyInbox();
//         }
//       }
//     } catch {
//       // Ignore malformed URL query parameters
//     }
//   }

//   ngOnDestroy(): void {
//     window.removeEventListener('cipherlock:global-error', this.globalErrorListener);
//     this.clearSenderPreview();
//     this.closeViewer();
//     if (this.tickInterval) clearInterval(this.tickInterval);
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//   }

//   // --- CENTRALIZED RESILIENT HELPERS ---
//   private async fetchWithTimeout(
//     url: string,
//     options: RequestInit = {},
//     timeoutMs = 25000
//   ): Promise<Response> {
//     if (!navigator.onLine) {
//       throw new Error('You appear to be offline. Check your internet connection and try again.');
//     }
//     const controller = new AbortController();
//     const timer = setTimeout(() => controller.abort(), timeoutMs);
//     try {
//       return await fetch(url, { ...options, signal: controller.signal });
//     } catch (err: any) {
//       if (err?.name === 'AbortError') {
//         throw new Error('Server took too long to respond (Render may be waking up). Please retry in a few seconds.');
//       }
//       throw new Error('Network error: could not reach CipherLock backend.');
//     } finally {
//       clearTimeout(timer);
//     }
//   }

//   private async readErrorText(res: Response, fallback: string): Promise<string> {
//     try {
//       const text = await res.text();
//       if (!text) return `${fallback} (HTTP ${res.status})`;
//       try {
//         const parsed = JSON.parse(text);
//         return parsed.error || parsed.message || text;
//       } catch {
//         return text.slice(0, 180);
//       }
//     } catch {
//       return `${fallback} (HTTP ${res.status})`;
//     }
//   }

//   private humanizeError(err: any): string {
//     const msg = typeof err === 'string' ? err : err?.message || '';
//     const code = err?.code || '';

//     if (code === 'auth/invalid-verification-code') return 'Invalid 6-digit OTP code. Please check your SMS and try again.';
//     if (code === 'auth/code-expired') return 'OTP expired. Request a new 6-digit OTP.';
//     if (code === 'auth/too-many-requests') return 'Too many OTP attempts. Please wait a few minutes before retrying.';
//     if (code === 'auth/invalid-phone-number') return 'Invalid mobile number format. Enter a valid 10-digit number.';
//     if (code === 'auth/quota-exceeded') return 'SMS OTP quota reached for today. Try again later.';
//     if (code === 'permission-denied') return 'Database permission denied. Check your Firestore security rules.';
//     if (code === 'resource-exhausted') return 'Firestore quota limit reached. Try again later.';
//     if (code === 'unavailable') return 'Cloud database is temporarily unavailable. Check your internet connection.';
//     if (msg.includes('Failed to fetch')) return 'Could not connect to the backend server. Check your internet or retry.';
//     if (msg.includes('Illegal constructor')) return 'Browser blocked an optional API (notifications). Core vault actions still work.';
//     if (err?.name === 'OperationError') return 'Decryption failed: wrong key, tampered file, or mismatched Capsule ID.';
//     if (err?.name === 'NotAllowedError') return 'Action cancelled or blocked by browser permissions.';

//     return msg || 'Something went wrong. Please try again.';
//   }

//   private validateMobile(raw: string): boolean {
//     const digits = raw.replace(/\D/g, '');
//     return digits.length >= 10 && digits.length <= 15;
//   }

//   // Dedicated scope prevents competing with Angular's ngsw-worker.js at root '/'
//   private registerPwaServiceWorker(): void {
//     if ('serviceWorker' in navigator) {
//       navigator.serviceWorker
//         .register('/firebase-messaging-sw.js', {
//           scope: '/firebase-cloud-messaging-push-scope',
//         })
//         .catch(() => {});
//     }
//   }

//   // --- WEBAUTHN PASSKEY PRF ---
//   async setupPasskeyPrf(): Promise<void> {
//     try {
//       const result = await this.advSecurity.derivePasskeyMasterKey(this.senderName || this.teamWorkspace);
//       this.zkKeyHex = result.keyHex;
//       this.passkeyStatus = result.usedPrf
//         ? 'Active (Hardware Passkey PRF)'
//         : 'Active (Passkey Derived Key)';
//       this.zkEncryptMetadata = true;
//       await this.refreshDecryptedLabels();
//       this.showToast('Passkey PRF unlocked — Zero-Knowledge metadata encryption enabled.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   private async refreshDecryptedLabels(): Promise<void> {
//     this.decryptedLabels.clear();
//     if (!this.zkKeyHex) return;
//     for (const r of this.records) {
//       if (r.zk_encrypted) {
//         try {
//           const doc_name = await this.advSecurity.decryptMetadataField(r.doc_name, this.zkKeyHex);
//           const recipient_name = await this.advSecurity.decryptMetadataField(r.recipient_name, this.zkKeyHex);
//           this.decryptedLabels.set(r.capsule_id, { doc_name, recipient_name });
//         } catch {
//           this.decryptedLabels.set(r.capsule_id, {
//             doc_name: '[Encrypted — Unlock Passkey]',
//             recipient_name: '[Encrypted]',
//           });
//         }
//       }
//     }
//     this.cdr.detectChanges();
//   }

//   getDisplayDocName(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.doc_name || rec.doc_name;
//   }

//   getDisplayRecipient(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.recipient_name || rec.recipient_name;
//   }

//   get selectedFile(): File | null {
//     return this.selectedFiles[this.senderPreviewIndex] || this.selectedFiles[0] || null;
//   }

//   private getOrCreateDeviceId(): string {
//     try {
//       let id = localStorage.getItem('cipherlock_device_id');
//       if (!id) {
//         id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
//         localStorage.setItem('cipherlock_device_id', id);
//       }
//       return id;
//     } catch {
//       return `dev_ram_${Date.now().toString(36)}`;
//     }
//   }

//   get deviceHint(): string {
//     try {
//       const ua = (globalThis.navigator as Navigator).userAgent;
//       const os = /Android/i.test(ua)
//         ? 'Android'
//         : /iPhone|iPad/i.test(ua)
//         ? 'iOS'
//         : /Win/i.test(ua)
//         ? 'Windows'
//         : /Mac/i.test(ua)
//         ? 'macOS'
//         : 'Linux';
//       const browser = /Edg/i.test(ua)
//         ? 'Edge'
//         : /Chrome/i.test(ua)
//         ? 'Chrome'
//         : /Firefox/i.test(ua)
//         ? 'Firefox'
//         : /Safari/i.test(ua)
//         ? 'Safari'
//         : 'Browser';
//       const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
//       return `${os} ${browser}${tz ? ' • ' + tz : ''}`;
//     } catch {
//       return 'Web Browser';
//     }
//   }

//   private async triggerLocalNotification(title: string, body: string): Promise<void> {
//     if (!('Notification' in window) || Notification.permission !== 'granted') return;
//     try {
//       if ('serviceWorker' in navigator) {
//         const reg = await navigator.serviceWorker.ready;
//         await reg.showNotification(title, { body, icon: '/favicon.ico' });
//         return;
//       }
//       if (!/Android/i.test((globalThis.navigator as Navigator).userAgent)) {
//         new Notification(title, { body });
//       }
//     } catch {
//       // Never interrupt main vault flow
//     }
//   }

//   enablePushAlerts(): void {
//     if (!('Notification' in window)) {
//       this.showToast('Push notifications are not supported by this browser.', 'info');
//       return;
//     }
//     Notification.requestPermission()
//       .then((perm) => {
//         if (perm === 'granted') {
//           this.showToast('Live browser alerts enabled!', 'success');
//           this.triggerLocalNotification(
//             'CipherLock Alerts Active',
//             'You will be notified on opens & blocked attempts.'
//           );
//         } else {
//           this.showToast('Notification permission denied.', 'error');
//         }
//       })
//       .catch(() => {
//         this.showToast('Could not request notification permission.', 'error');
//       });
//   }

//   showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
//     const id = ++this.toastCounter;
//     this.toasts.push({ id, text, type });
//     if (this.toasts.length > 5) {
//       this.toasts.shift();
//     }
//     this.cdr.detectChanges();
//     setTimeout(() => {
//       this.toasts = this.toasts.filter((t) => t.id !== id);
//       this.cdr.detectChanges();
//     }, 4500);
//   }

//   dismissToast(id: number): void {
//     this.toasts = this.toasts.filter((t) => t.id !== id);
//   }

//   getEffectiveStatus(rec: RecordEntry): 'Active' | 'Opened' | 'Revoked' | 'Expired' {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     const expMs = new Date(rec.expires_at).getTime();
//     if (Number.isNaN(expMs) || expMs <= this.nowMs) return 'Expired';
//     return rec.status;
//   }

//   getDeliveryStageLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Burned';
//     if (rec.status === 'Opened' || rec.delivery_stage === 'opened') return 'Opened / Burned';
//     if (rec.delivery_stage === 'pulled') return 'Pulled into RAM';
//     return 'Queued';
//   }

//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter(
//       (r) => this.getEffectiveStatus(r) === 'Active' || this.getEffectiveStatus(r) === 'Opened'
//     );
//   }

//   get expiredCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Expired');
//   }

//   get revokedCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Revoked');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => (r.blocked_attempts || 0) > 0);
//   }

//   get securityIncidents(): SecurityIncident[] {
//     const incidents: SecurityIncident[] = [];
//     for (const rec of this.records) {
//       const blockedEvents = (rec.audit_trail || []).filter((e) =>
//         (e.event || '').toLowerCase().includes('blocked')
//       );
//       if (blockedEvents.length > 0) {
//         for (const ev of blockedEvents) {
//           incidents.push({
//             capsule_id: rec.capsule_id,
//             doc_name: this.getDisplayDocName(rec),
//             recipient_name: this.getDisplayRecipient(rec),
//             masked_mobile: rec.masked_mobile,
//             timestamp: ev.timestamp,
//             detail: ev.detail || 'Access blocked',
//             device_hint: ev.device_hint || '',
//           });
//         }
//       } else if ((rec.blocked_attempts || 0) > 0) {
//         incidents.push({
//           capsule_id: rec.capsule_id,
//           doc_name: this.getDisplayDocName(rec),
//           recipient_name: this.getDisplayRecipient(rec),
//           masked_mobile: rec.masked_mobile,
//           timestamp: rec.created_at,
//           detail: `${rec.blocked_attempts} unauthorized attempt(s) blocked`,
//         });
//       }
//     }
//     return incidents.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
//   }

//   get vaultHealthLabel(): string {
//     if (this.totalBlockedAttempts === 0) return 'Optimal';
//     if (this.totalBlockedAttempts <= 3) return 'Elevated';
//     return 'High Alert';
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     return this.records.filter((r) => {
//       const eff = this.getEffectiveStatus(r).toLowerCase();
//       const matchesFilter = this.recordFilter === 'all' || eff === this.recordFilter;
//       if (!matchesFilter) return false;
//       if (!q) return true;
//       return (
//         this.getDisplayDocName(r).toLowerCase().includes(q) ||
//         this.getDisplayRecipient(r).toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         (r.purpose_note || '').toLowerCase().includes(q) ||
//         (r.team_workspace || '').toLowerCase().includes(q)
//       );
//     });
//   }

//   isRecordExpired(rec: RecordEntry): boolean {
//     const s = this.getEffectiveStatus(rec);
//     return s === 'Revoked' || s === 'Expired';
//   }

//   getInitials(name: string): string {
//     if (!name || name.startsWith('[')) return 'ZK';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     const s = this.getEffectiveStatus(rec);
//     if (s === 'Revoked') return 'Revoked';
//     if (s === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
//     if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired';
//     const totalSecs = Math.floor(diffMs / 1000);
//     const hrs = Math.floor(totalSecs / 3600);
//     const mins = Math.floor((totalSecs % 3600) / 60);
//     const secs = totalSecs % 60;
//     if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
//     if (hrs > 0) return `${hrs}h ${mins}m`;
//     return `${mins}m ${secs.toString().padStart(2, '0')}s`;
//   }

//   get viewerExpiresLabel(): string {
//     if (!this.openedExpiresAt) return 'Active';
//     const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
//     if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
//   }

//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:beforeunload', ['$event'])
//   onBeforeUnload(event: BeforeUnloadEvent): void {
//     if (this.lastCplockFile) {
//       event.preventDefault();
//       event.returnValue = '';
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;
//     if (event.key === 'Escape') {
//       this.closeViewer();
//       this.showToast('Viewer closed & RAM wiped.', 'info');
//       return;
//     }
//     if (event.key === 'ArrowLeft' && this.isPdf) {
//       event.preventDefault();
//       this.prevPdfPage();
//       return;
//     }
//     if (event.key === 'ArrowRight' && this.isPdf) {
//       event.preventDefault();
//       this.nextPdfPage();
//       return;
//     }
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
//     }
//   }

//   // --- MULTI-FILE PICKER & VALIDATION ---
//   private ingestSelectedFiles(rawFiles: FileList | File[]): void {
//     const incoming = Array.from(rawFiles);
//     if (incoming.length === 0) return;

//     const valid: File[] = [];
//     for (const f of incoming) {
//       if (f.size === 0) {
//         this.showToast(`Skipped "${f.name}" — file is empty (0 bytes).`, 'error');
//         continue;
//       }
//       if (f.size > this.MAX_FILE_BYTES) {
//         this.showToast(`Skipped "${f.name}" — exceeds 50 MB limit.`, 'error');
//         continue;
//       }
//       valid.push(f);
//     }

//     if (valid.length === 0) return;
//     if (incoming.length > 5) {
//       this.showToast('Maximum 5 files per bundle — kept the first 5.', 'info');
//     }

//     this.selectedFiles = valid.slice(0, 5);
//     this.senderPreviewIndex = 0;
//     this.buildSenderPreview(this.selectedFiles[0]);
//   }

//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files) {
//       this.ingestSelectedFiles(input.files);
//       input.value = '';
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files) {
//       this.ingestSelectedFiles(event.dataTransfer.files);
//     }
//   }

//   selectSenderPreviewFile(index: number): void {
//     this.senderPreviewIndex = index;
//     const f = this.selectedFiles[index];
//     if (f) this.buildSenderPreview(f);
//   }

//   removeSelectedFile(index: number): void {
//     this.selectedFiles.splice(index, 1);
//     if (this.selectedFiles.length === 0) {
//       this.clearSenderPreview();
//       return;
//     }
//     this.senderPreviewIndex = Math.min(this.senderPreviewIndex, this.selectedFiles.length - 1);
//     this.buildSenderPreview(this.selectedFiles[this.senderPreviewIndex]);
//   }

//   private clearSenderPreview(): void {
//     if (this.senderPreviewImageUrl) {
//       try { URL.revokeObjectURL(this.senderPreviewImageUrl); } catch {}
//       this.senderPreviewImageUrl = '';
//     }
//     this.senderPreviewKind = 'none';
//     this.senderPreviewText = '';
//     this.senderPreviewLoading = false;
//   }

//   async buildSenderPreview(file: File): Promise<void> {
//     this.clearSenderPreview();
//     this.senderPreviewLoading = true;
//     const nameLower = file.name.toLowerCase();

//     try {
//       if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nameLower)) {
//         this.senderPreviewImageUrl = URL.createObjectURL(file);
//         this.senderPreviewKind = 'image';
//         return;
//       }

//       if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.senderPreviewKind = 'pdf';
//         this.cdr.detectChanges();
//         const buf = await file.arrayBuffer();
//         const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
//         try {
//           const doc = await loadingTask.promise;
//           const page = await doc.getPage(1);
//           const canvas = this.senderPreviewCanvas?.nativeElement;
//           if (canvas) {
//             const vp0 = page.getViewport({ scale: 1 });
//             const scale = Math.min(280 / vp0.width, 1.0);
//             const vp = page.getViewport({ scale });
//             canvas.width = Math.floor(vp.width);
//             canvas.height = Math.floor(vp.height);
//             const ctx = canvas.getContext('2d');
//             if (ctx) await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//           }
//         } finally {
//           loadingTask.destroy().catch(() => {});
//         }
//         return;
//       }

//       if (nameLower.endsWith('.docx') || file.type.includes('wordprocessingml')) {
//         const buf = await file.arrayBuffer();
//         const res = await mammoth.extractRawText({ arrayBuffer: buf });
//         this.senderPreviewText = (res.value || '(Empty Word document)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || file.type.includes('spreadsheet')) {
//         const buf = await file.arrayBuffer();
//         const wb = XLSX.read(buf, { type: 'array' });
//         const first = wb.SheetNames[0];
//         const rows = first ? XLSX.utils.sheet_to_json<string[]>(wb.Sheets[first], { header: 1 }) : [];
//         this.senderPreviewText =
//           rows
//             .slice(0, 14)
//             .map((r) => r.map((c) => String(c ?? '')).join(' | '))
//             .join('\n') || '(Empty spreadsheet)';
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (file.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         const txt = await file.text();
//         this.senderPreviewText = (txt || '(Empty file)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       this.senderPreviewKind = 'none';
//     } catch {
//       this.senderPreviewKind = 'none';
//     } finally {
//       this.senderPreviewLoading = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private async packFilesIntoSingleFile(files: File[]): Promise<File> {
//     if (files.length === 1) return files[0];
//     const items: { name: string; mimeType: string; base64: string }[] = [];
//     for (const f of files) {
//       const buf = new Uint8Array(await f.arrayBuffer());
//       let bin = '';
//       for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
//       items.push({
//         name: f.name,
//         mimeType: f.type || 'application/octet-stream',
//         base64: btoa(bin),
//       });
//     }
//     const bundleJson = JSON.stringify({
//       __cipherlock_bundle__: true,
//       sender_name: this.senderName.trim() || 'CipherLock Sender',
//       files: items,
//     });
//     return new File([bundleJson], `Bundle_${files.length}_files.cpbundle.json`, {
//       type: 'application/json',
//     });
//   }

//   async copyText(value: string, label = 'Capsule ID'): Promise<void> {
//     try {
//       await navigator.clipboard.writeText(value);
//       this.showToast(`${label} copied: ${value}`, 'success');
//     } catch {
//       this.showToast(`Could not copy ${label} automatically. Copy it manually.`, 'error');
//     }
//   }

//   toggleAuditTrail(capsuleId: string): void {
//     this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
//   }

//   jumpToRecordAudit(capsuleId: string): void {
//     this.activeTab = 'records';
//     this.recordFilter = 'all';
//     this.searchQuery = capsuleId;
//     this.expandedAuditId = capsuleId;
//   }

//   // --- TAB 1: LOCK & SEND ---
//   async lockAndSend(): Promise<void> {
//     if (this.selectedFiles.length === 0) {
//       this.showToast('Please select 1–5 files first.', 'error');
//       return;
//     }
//     if (!this.recipientName.trim()) {
//       this.showToast('Please enter the recipient name.', 'error');
//       return;
//     }
//     if (!this.validateMobile(this.mobile)) {
//       this.showToast('Please enter a valid 10-digit recipient mobile number.', 'error');
//       return;
//     }
//     if (this.capsulePin.trim() && !/^\d{4}$/.test(this.capsulePin.trim())) {
//       this.showToast('Optional Capsule PIN must be exactly 4 digits.', 'error');
//       return;
//     }
//     if ((this.timeWindowStart && !this.timeWindowEnd) || (!this.timeWindowStart && this.timeWindowEnd)) {
//       this.showToast('Set both Open From and Open Until times, or leave both blank.', 'error');
//       return;
//     }

//     this.isLocking = true;
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'sending';
//     this.showToast('Encrypting with hybrid post-quantum envelope in RAM...', 'info');

//     try {
//       const fileCount = this.selectedFiles.length;
//       const packedFile = await this.packFilesIntoSingleFile(this.selectedFiles);
//       const originalName =
//         fileCount === 1
//           ? this.selectedFiles[0].name
//           : `Folder Bundle (${fileCount} files): ${this.selectedFiles[0].name}`;
//       const senderDisplay = this.senderName.trim() || this.teamWorkspace || 'CipherLock Sender';
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';
//       const isOneTime = this.oneTimeView;
//       const pinValue = this.capsulePin.trim();
//       const pinHash = pinValue ? await this.cryptoService.hashText(pinValue) : '';
//       const shouldZk = this.zkEncryptMetadata && !!this.zkKeyHex;

//       const split = await this.cryptoService.encryptAndSplit(
//         packedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       // Register capsule in Rust RAM FIRST so we have the real capsule_id before signing/tagging
//       const res = await this.fetchWithTimeout(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes) || 60,
//           one_time_view: isOneTime,
//         }),
//       });

//       if (!res.ok) {
//         const msg = await this.readErrorText(res, 'Backend rejected capsule creation');
//         throw new Error(msg);
//       }

//       const data = await res.json();
//       if (!data?.capsule_id) {
//         throw new Error('Backend returned an invalid response (missing Capsule ID).');
//       }
//       const capsuleId = data.capsule_id;

//       // Compute PQ hybrid tag & sender signature bound to the REAL capsuleId
//       const pqTag = await this.advSecurity.buildHybridPqTag(capsuleId, split.mobileHash);
//       const parsedEnvelope = JSON.parse(split.envelopeJson);
//       parsedEnvelope.sender_name = senderDisplay;
//       parsedEnvelope.capsule_id = capsuleId;
//       parsedEnvelope.pq_hybrid_tag = pqTag;
//       parsedEnvelope.sender_sig = await this.cryptoService.hashText(
//         `${capsuleId}|${senderDisplay}|${originalName}|${split.mobileHash}|${pqTag}`
//       );
//       const signedEnvelopeJson = JSON.stringify(parsedEnvelope);

//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 40);
//       this.lastCapsuleId = capsuleId;
//       this.lastPqTag = pqTag;
//       this.lastRecipientLabel = `${recipientName} (${split.maskedMobile})`;
//       this.lastCplockFile = new File([signedEnvelopeJson], `${safeName}_${capsuleId}.cplock`, {
//         type: 'application/octet-stream',
//       });

//       if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//       this.shareAutoClearTimeout = setTimeout(() => {
//         this.clearLastShare();
//         this.showToast('In-memory .cplock cleared after 5 minutes for hygiene.', 'info');
//       }, 5 * 60 * 1000);

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}&auto=inbox`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock by ${senderDisplay}.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         (pinValue ? `Requires 4-digit PIN (shared separately).\n` : '') +
//         `Open securely with your mobile OTP:\n${this.shareLink}`;

//       const storedDocName = shouldZk
//         ? await this.advSecurity.encryptMetadataField(originalName, this.zkKeyHex)
//         : originalName;
//       const storedRecipient = shouldZk
//         ? await this.advSecurity.encryptMetadataField(recipientName, this.zkKeyHex)
//         : recipientName;

//       this.selectedFiles = [];
//       this.clearSenderPreview();
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.capsulePin = '';
//       this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');

//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           owner_device_id: this.deviceId,
//           doc_name: storedDocName,
//           zk_encrypted: shouldZk,
//           file_count: fileCount,
//           sender_name: senderDisplay,
//           team_workspace: this.teamWorkspace,
//           recipient_name: storedRecipient,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           delivery_stage: 'queued',
//           open_count: 0,
//           blocked_attempts: 0,
//           one_time_view: isOneTime,
//           pin_protected: !!pinHash,
//           pin_hash: pinHash || undefined,
//           pq_hybrid_tag: pqTag,
//           reading_timer_secs: Number(this.readingTimerSecs) || 0,
//           time_window_start: this.timeWindowStart || undefined,
//           time_window_end: this.timeWindowEnd || undefined,
//           quorum_required: Number(this.quorumRequired) || 1,
//           quorum_approvals: 0,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() =>
//           this.inboxRelay.sendToInbox(
//             {
//               capsule_id: capsuleId,
//               doc_name: originalName,
//               file_count: fileCount,
//               sender_name: senderDisplay,
//               recipient_name: recipientName,
//               masked_mobile: split.maskedMobile,
//               recipient_mobile_hash: split.mobileHash,
//               purpose_note: purpose,
//               pin_protected: !!pinHash,
//               expires_at: data.expires_at,
//             },
//             signedEnvelopeJson
//           )
//         )
//         .then(() => {
//           this.inboxDeliveryStatus = 'delivered';
//           return this.ledgerService.appendAuditEvent(
//             capsuleId,
//             'Delivered to Inbox',
//             `Encrypted chunks queued (${pqTag})`,
//             this.deviceHint
//           );
//         })
//         .then(() => this.loadRecords())
//         .catch((err) => {
//           this.inboxDeliveryStatus = 'failed';
//           this.showToast(`Inbox relay warning: ${this.humanizeError(err)}`, 'error');
//           this.cdr.detectChanges();
//         });
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//       this.inboxDeliveryStatus = 'idle';
//     } finally {
//       this.isLocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async notifyCipherLockRecipient(): Promise<void> {
//     if (!this.lastCapsuleId) return;
//     if (this.inboxDeliveryStatus === 'sending') {
//       this.showToast('Still delivering encrypted capsule to recipient Inbox...', 'info');
//       return;
//     }
//     if (this.inboxDeliveryStatus === 'failed') {
//       this.showToast('Inbox delivery failed earlier. Use Share via Device Apps or Download.', 'error');
//       return;
//     }
//     await this.copyShareMessage();
//     this.shareHint = `Delivered to ${this.lastRecipientLabel}'s CipherLock Inbox! Share the copied magic link.`;
//     this.cdr.detectChanges();
//   }

//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = globalThis.navigator as any;
//     if (typeof nav.share !== 'function') {
//       await this.copyShareMessage();
//       this.shareHint = 'Your browser does not support native app sharing — magic link copied instead.';
//       return;
//     }

//     const shareName = this.lastCplockFile.name.endsWith('.txt')
//       ? this.lastCplockFile.name
//       : `${this.lastCplockFile.name}.txt`;

//     const shareableFile = new File([this.lastCplockFile], shareName, { type: 'text/plain' });
//     const canShareFile =
//       typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

//     const payload = canShareFile
//       ? {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//           files: [shareableFile],
//         }
//       : {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//         };

//     try {
//       await nav.share(payload);
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return;
//       this.showToast(`Share error: ${this.humanizeError(err)}`, 'error');
//       this.shareHint = `Browser blocked share sheet (${err?.name || 'Error'}). Open in Android Chrome (not WhatsApp browser).`;
//     }
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     try {
//       const url = URL.createObjectURL(this.lastCplockFile);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = this.lastCplockFile.name;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       this.showToast('Magic link & Capsule ID copied!', 'success');
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.showToast('Could not copy automatically. Long-press or select the ID manually.', 'error');
//     }
//   }

//   clearLastShare(): void {
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     this.lastCplockFile = null;
//     this.lastPqTag = '';
//     this.lastRecipientLabel = '';
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'idle';
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords(this.deviceId);
//       this.inboxRelay.cleanupExpiredInbox().catch(() => {});
//       try {
//         const res = await this.fetchWithTimeout(`${this.API_URL}/api/records`, {}, 12000);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));
//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {
//         // Render may be sleeping — Firestore ledger still loads cleanly
//       }
//       this.records = firestoreList;
//       await this.refreshDecryptedLabels();
//     } catch (err: any) {
//       this.showToast(`Could not load records: ${this.humanizeError(err)}`, 'error');
//     } finally {
//       this.isLoadingRecords = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async extendCapsuleTimer(rec: RecordEntry, minutes = 30): Promise<void> {
//     const baseMs = Math.max(Date.now(), new Date(rec.expires_at).getTime());
//     const newExpires = new Date(baseMs + minutes * 60_000).toISOString();
//     try {
//       await this.ledgerService.extendExpiry(rec.capsule_id, newExpires, minutes);
//       this.fetchWithTimeout(`${this.API_URL}/api/capsules/${rec.capsule_id}/extend`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ add_minutes: minutes }),
//       }, 10000).catch(() => {});
//       rec.expires_at = newExpires;
//       this.showToast(`Extended ${rec.capsule_id} by +${minutes} min.`, 'success');
//       await this.loadRecords();
//     } catch (err: any) {
//       this.showToast(`Could not extend timer: ${this.humanizeError(err)}`, 'error');
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       let receipt: BurnReceipt;
//       try {
//         const res = await this.fetchWithTimeout(
//           `${this.API_URL}/api/capsules/${capsuleId}/revoke`,
//           { method: 'POST' },
//           15000
//         );
//         receipt = res.ok
//           ? await res.json()
//           : {
//               capsule_id: capsuleId,
//               destroyed_at: new Date().toISOString(),
//               reason: 'Manually revoked (RAM already cleared)',
//             };
//       } catch {
//         receipt = {
//           capsule_id: capsuleId,
//           destroyed_at: new Date().toISOString(),
//           reason: 'Manually revoked (backend offline / RAM cleared)',
//         };
//       }

//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       if (!receipt.signature) {
//         receipt.signature = await this.advSecurity.computeReceiptDigest(JSON.stringify(receipt));
//       }
//       await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//       await this.loadRecords();
//       this.showToast(`Capsule ${capsuleId} revoked & burn receipt signed.`, 'success');
//     } catch (err: any) {
//       this.showToast(`Failed to revoke capsule: ${this.humanizeError(err)}`, 'error');
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     try {
//       const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `burn-receipt-${rec.capsule_id}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   // --- TAB 3: OPEN A FILE ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Enter a valid 10-digit mobile number first to check your Inbox.', 'error');
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     if (this.isFetchingChunks) return;
//     this.openCapsuleId = item.capsule_id;
//     this.isFetchingChunks = true;
//     this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
//     this.inboxStatus = '';
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks,
//         (loaded, total) => {
//           this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
//           this.cdr.detectChanges();
//         }
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       await this.ledgerService.markPulledIntoRam(item.capsule_id, this.deviceHint);
//       this.inboxStatus = `Loaded "${item.doc_name}" into RAM — verify OTP${item.pin_protected ? ' & PIN' : ''} below.`;
//       this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isFetchingChunks = false;
//       this.chunkProgressText = '';
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       const f = input.files[0];
//       if (f.size === 0) {
//         this.showToast('Selected capsule file is empty.', 'error');
//         return;
//       }
//       this.selectedCplockFile = f;
//       const match = f.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Enter a valid 10-digit mobile number first.', 'error');
//       return;
//     }
//     this.isSendingOtp = true;
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//       this.showToast('OTP sent via SMS.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//       this.otpSent = false;
//     } finally {
//       this.isSendingOtp = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private isWithinTimeWindow(start?: string, end?: string): boolean {
//     if (!start || !end) return true;
//     const now = new Date();
//     const cur = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
//     return cur >= start && cur <= end;
//   }

//   private startDeadManTimer(seconds: number): void {
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = seconds;
//     if (seconds <= 0) return;
//     this.deadManInterval = setInterval(() => {
//       this.deadManSecondsLeft -= 1;
//       if (this.deadManSecondsLeft <= 0) {
//         this.closeViewer();
//         this.showToast('Dead-Man Reading Timer expired — RAM wiped automatically.', 'info');
//       }
//       this.cdr.detectChanges();
//     }, 1000);
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim()) {
//       this.showToast('Please enter the Capsule ID.', 'error');
//       return;
//     }
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Please enter a valid 10-digit mobile number.', 'error');
//       return;
//     }
//     if (!this.selectedCplockFile) {
//       this.showToast('Load the capsule from your Inbox or select the .cplock / .txt file.', 'error');
//       return;
//     }
//     if (!this.otpSent || !/^\d{6}$/.test(this.otpCode.trim())) {
//       this.showToast('Request and enter the valid 6-digit SMS OTP first.', 'error');
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     this.isUnlocking = true;
//     this.closeViewer();

//     try {
//       // Fetch the single capsule's security policy directly from Firestore (works across separate devices)
//       const matchedRec =
//         this.records.find((r) => r.capsule_id === capsuleId) ||
//         (await this.ledgerService.getRecordById(capsuleId));

//       if (matchedRec && !this.isWithinTimeWindow(matchedRec.time_window_start, matchedRec.time_window_end)) {
//         await this.ledgerService.incrementBlocked(capsuleId, 'Outside allowed business-hours window', this.deviceHint).catch(() => {});
//         this.showToast(`Blocked: allowed only between ${matchedRec.time_window_start} and ${matchedRec.time_window_end}.`, 'error');
//         return;
//       }

//       if (matchedRec?.bound_device_id && matchedRec.bound_device_id !== this.deviceId) {
//         await this.ledgerService.incrementBlocked(capsuleId, 'Second device blocked (device-bound session)', this.deviceHint).catch(() => {});
//         this.triggerLocalNotification('Blocked Attempt', `Second device tried to open ${capsuleId}`);
//         this.showToast('Access blocked: this capsule is bound to the first unlocked device.', 'error');
//         return;
//       }

//       if (matchedRec?.pin_protected && matchedRec.pin_hash) {
//         if (!this.openPin.trim()) {
//           this.showToast('This capsule requires a 4-digit PIN from the sender.', 'error');
//           return;
//         }
//         const enteredHash = await this.cryptoService.hashText(this.openPin.trim());
//         if (enteredHash !== matchedRec.pin_hash) {
//           await this.ledgerService.incrementBlocked(capsuleId, 'Incorrect 4-digit Capsule PIN', this.deviceHint).catch(() => {});
//           this.showToast('Incorrect 4-digit PIN. Access denied.', 'error');
//           return;
//         }
//       }

//       const envelopeJson = await this.selectedCplockFile.text();
//       let envelopeMeta: any;
//       try {
//         envelopeMeta = JSON.parse(envelopeJson);
//       } catch {
//         throw new Error('The selected file is not a valid CipherLock (.cplock) capsule.');
//       }

//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode.trim());

//       if (matchedRec?.quorum_required && matchedRec.quorum_required > 1) {
//         const currentApprovals = (matchedRec.quorum_approvals || 0) + 1;
//         await this.ledgerService.addQuorumApproval(capsuleId, this.deviceHint);
//         if (currentApprovals < matchedRec.quorum_required) {
//           this.showToast(`Quorum approval ${currentApprovals}/${matchedRec.quorum_required} recorded. Waiting for next approver.`, 'info');
//           await this.loadRecords();
//           return;
//         }
//       }

//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       const res = await this.fetchWithTimeout(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ mobile_hash: mobileHash, firebase_id_token: idToken }),
//       });

//       if (!res.ok) {
//         const msg = await this.readErrorText(res, 'Access denied');
//         await this.ledgerService.incrementBlocked(capsuleId, msg, this.deviceHint).catch(() => {});
//         this.triggerLocalNotification('Blocked Attempt', `Unauthorized access blocked on ${capsuleId}`);
//         await this.loadRecords();
//         throw new Error(msg);
//       }

//       const unlockData = await res.json();
//       if (!unlockData?.half_b) {
//         throw new Error('Backend did not return a valid unlock key (capsule may have expired).');
//       }

//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, unlockData.half_b);
//       const masked = this.cryptoService.maskMobile(this.openMobile);
//       await this.ledgerService.markOpened(capsuleId, masked, this.deviceHint, this.deviceId).catch(() => {});
//       this.triggerLocalNotification('Capsule Opened', `${decrypted.docName} opened by ${masked}`);

//       this.openedCapsuleId = capsuleId;
//       this.openedSenderName = envelopeMeta.sender_name || matchedRec?.sender_name || 'Verified Sender';
//       this.openedPqTag = envelopeMeta.pq_hybrid_tag || matchedRec?.pq_hybrid_tag || '';
//       this.openedExpiresAt = matchedRec?.expires_at || '';
//       this.openedViewCount = (matchedRec?.open_count || 0) + 1;
//       this.openedOneTime = !!matchedRec?.one_time_view;
//       this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
//       this.openPin = '';

//       if (decrypted.docName.endsWith('.cpbundle.json')) {
//         try {
//           const bundleText = await decrypted.blob.text();
//           const parsed = JSON.parse(bundleText);
//           if (!parsed.__cipherlock_bundle__ || !Array.isArray(parsed.files) || parsed.files.length === 0) {
//             throw new Error('Empty or invalid bundle structure.');
//           }
//           this.openedBundle = parsed.files.map((f: any) => {
//             const raw = atob(f.base64);
//             const bytes = new Uint8Array(raw.length);
//             for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
//             return {
//               name: f.name || 'document',
//               mimeType: f.mimeType || 'application/octet-stream',
//               blob: new Blob([bytes], { type: f.mimeType || 'application/octet-stream' }),
//             };
//           });
//           this.openedBundleIndex = 0;
//           this.openedDocName = this.openedBundle[0].name;
//           this.openedMimeType = this.openedBundle[0].mimeType;
//           this.currentOpenedBlob = this.openedBundle[0].blob;
//         } catch {
//           throw new Error('Failed to unpack the multi-file capsule bundle.');
//         }
//       } else {
//         this.openedBundle = [];
//         this.openedDocName = decrypted.docName;
//         this.openedMimeType = decrypted.mimeType;
//         this.currentOpenedBlob = decrypted.blob;
//       }

//       this.isDecrypted = true;
//       this.cdr.detectChanges();
//       if (this.currentOpenedBlob) await this.renderDecryptedBlob(this.currentOpenedBlob);
//       this.startLiveWatermarkRefresh();
//       this.startDeadManTimer(matchedRec?.reading_timer_secs || 0);
//       await this.loadRecords();
//       this.showToast('Document decrypted safely in RAM.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isUnlocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async switchOpenedBundleFile(index: number): Promise<void> {
//     const f = this.openedBundle[index];
//     if (!f) return;
//     this.openedBundleIndex = index;
//     this.openedDocName = f.name;
//     this.openedMimeType = f.mimeType;
//     this.currentOpenedBlob = f.blob;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     await this.renderDecryptedBlob(f.blob);
//   }

//   replySecurely(): void {
//     const targetName = this.openedSenderName || 'Original Sender';
//     const refId = this.openedCapsuleId;
//     this.closeViewer();
//     this.activeTab = 'send';
//     this.recipientName = targetName;
//     this.purposeNote = `Secure reply to ${refId}`;
//     this.showToast(`Ready to send an encrypted reply to ${targetName}.`, 'info');
//   }

//   private get liveWatermarkText(): string {
//     return `${this.currentRecipientLabel} • ${this.deviceHint} • ${new Date().toLocaleTimeString()}`;
//   }

//   private startLiveWatermarkRefresh(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     this.watermarkInterval = setInterval(() => {
//       if (!this.isDecrypted || !this.dynamicWatermark) return;
//       if (this.previewKind === 'pdf') this.renderPdfPage(this.pdfPage);
//       else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//       else if (this.previewKind === 'image' && this.currentImageBlob) this.drawImageCanvas(this.currentImageBlob);
//     }, 60_000);
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();
//     try {
//       if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.previewKind = 'pdf';
//         this.isPdf = true;
//         const arrayBuffer = await blob.arrayBuffer();
//         this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//         this.pdfDoc = await this.pdfLoadingTask.promise;
//         this.pdfTotalPages = this.pdfDoc.numPages;
//         this.pdfPage = 1;
//         await this.renderPdfPage(this.pdfPage);
//         return;
//       }
//       if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//         this.previewKind = 'image';
//         this.isPdf = false;
//         this.pdfTotalPages = 0;
//         this.currentImageBlob = blob;
//         this.drawImageCanvas(blob);
//         return;
//       }
//       if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//         const result = await mammoth.extractRawText({ arrayBuffer: await blob.arrayBuffer() });
//         this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX: ${this.openedDocName}`);
//         return;
//       }
//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//         const wb = XLSX.read(await blob.arrayBuffer(), { type: 'array' });
//         const lines: string[] = [];
//         for (const s of wb.SheetNames) {
//           lines.push(`=== Sheet: ${s} ===`);
//           for (const r of XLSX.utils.sheet_to_json<string[]>(wb.Sheets[s], { header: 1 })) {
//             lines.push(r.map((c) => String(c ?? '')).join('  |  '));
//           }
//         }
//         this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Sheet: ${this.openedDocName}`);
//         return;
//       }
//       if (blob.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         this.setupPaginatedText((await blob.text()) || '(Empty file)', `Text: ${this.openedDocName}`);
//         return;
//       }
//     } catch (err: any) {
//       this.showToast(`Preview fallback used: ${this.humanizeError(err)}`, 'info');
//     }
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrapped: string[] = [];
//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= 90) wrapped.push(rawLine);
//       else for (let i = 0; i < rawLine.length; i += 90) wrapped.push(rawLine.slice(i, i + 90));
//     }
//     this.textPages = [];
//     for (let i = 0; i < wrapped.length; i += 38) {
//       this.textPages.push([headerTitle, '─'.repeat(70), ...wrapped.slice(i, i + 38)]);
//     }
//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length || 1;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const lines = this.textPages[pageNum - 1] || [];
//     canvas.width = 800;
//     canvas.height = Math.max(420, lines.length * 22 + 50);
//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     lines.forEach((line, idx) => {
//       ctx.fillStyle = idx === 0 ? '#0B2545' : idx === 1 ? '#cbd5e1' : '#1e293b';
//       ctx.font = idx === 0 ? 'bold 14px Segoe UI' : '13px Consolas, monospace';
//       ctx.fillText(line, 24, 34 + idx * 22);
//     });
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseVp = page.getViewport({ scale: 1 });
//       const scale = (Math.min(baseVp.width, 820) / baseVp.width) * 1.25;
//       const vp = page.getViewport({ scale });
//       canvas.width = Math.floor(vp.width);
//       canvas.height = Math.floor(vp.height);
//       await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       this.cdr.detectChanges();
//     } catch (err: any) {
//       this.showToast(`Could not render page ${pageNum}: ${this.humanizeError(err)}`, 'error');
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       try {
//         const w = Math.min(img.naturalWidth || 720, 760);
//         const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//         canvas.width = w;
//         canvas.height = h;
//         ctx.drawImage(img, 0, 0, w, h);
//         if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
//         if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, w, h, this.liveWatermarkText);
//       } finally {
//         URL.revokeObjectURL(url);
//         this.cdr.detectChanges();
//       }
//     };
//     img.onerror = () => {
//       URL.revokeObjectURL(url);
//       this.showToast('Could not decode image bytes — showing safe fallback view.', 'error');
//       this.drawFallbackCanvas(blob);
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     ctx.fillStyle = '#fff';
//     ctx.font = 'bold 20px Segoe UI';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);
//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}`, 40, 168);
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, text: string): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 15px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 84) {
//       for (let x = -width; x < width; x += 390) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     const shouldAutoBurn = this.isDecrypted && this.openedOneTime && !!this.openedCapsuleId;
//     const burnId = this.openedCapsuleId;
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = 0;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.currentImageBlob = null;
//     this.currentOpenedBlob = null;
//     this.openedBundle = [];
//     this.isPdf = false;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);

//     if (shouldAutoBurn) {
//       this.inboxRelay.deleteFromInbox(burnId).catch(() => {});
//       this.ledgerService
//         .appendAuditEvent(burnId, 'Auto-Burned After Reading', 'Inbox chunks purged on close', this.deviceHint)
//         .catch(() => {});
//     }
//   }

//   printViaPangoShield(): void {
//     try {
//       const printWin = window.open('https://print.bharatonlinesafetyservices.com/user', '_blank', 'noopener');
//       if (!printWin) {
//         this.showToast('Popup blocked — allow popups for CipherLock to open PangoShield.', 'error');
//         return;
//       }
//       if (this.currentOpenedBlob) {
//         const blobToSend = this.currentOpenedBlob;
//         const docName = this.openedDocName;
//         setTimeout(() => {
//           try {
//             printWin.postMessage(
//               { type: 'CIPHERLOCK_RAM_HANDOFF', fileName: docName, mimeType: this.openedMimeType, blob: blobToSend },
//               'https://print.bharatonlinesafetyservices.com'
//             );
//           } catch {}
//         }, 1500);
//         this.showToast('Sent in-RAM document to PangoShield print queue.', 'success');
//       }
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   async panicRevokeAll(): Promise<void> {
//     if (!this.confirmPanic) {
//       this.confirmPanic = true;
//       setTimeout(() => (this.confirmPanic = false), 5000);
//       return;
//     }
//     this.confirmPanic = false;
//     this.isPanicRevoking = true;
//     try {
//       for (const rec of this.activeCapsules) await this.revokeCapsule(rec.capsule_id);
//       this.closeViewer();
//       this.clearLastShare();
//       this.showToast('Panic Revoke complete: all active keys & inbox capsules wiped.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isPanicRevoking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   exportSecurityReport(): void {
//     try {
//       const report = {
//         exported_at: new Date().toISOString(),
//         workspace: this.teamWorkspace,
//         summary: {
//           active: this.activeCapsules.length,
//           expired: this.expiredCapsules.length,
//           revoked: this.revokedCapsules.length,
//           blocked_attempts: this.totalBlockedAttempts,
//           burn_receipts: this.burnReceiptsCount,
//           vault_health: this.vaultHealthLabel,
//         },
//         security_incidents: this.securityIncidents,
//         records: this.records,
//       };
//       const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `cipherlock-security-report-${new Date().toISOString().slice(0, 10)}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   exportLedger(): void {
//     try {
//       const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }
// }





// import {
//   Component,
//   OnInit,
//   OnDestroy,
//   HostListener,
//   ViewChild,
//   ElementRef,
//   ChangeDetectorRef,
// } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';
// import { AdvancedSecurityService } from './advanced-security.service';

// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// interface ToastMessage {
//   id: number;
//   text: string;
//   type: 'success' | 'error' | 'info';
// }

// interface SecurityIncident {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   timestamp: string;
//   detail: string;
//   device_hint?: string;
// }

// interface BundleFile {
//   name: string;
//   mimeType: string;
//   blob: Blob;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit, OnDestroy {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';
//   private readonly MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB per file

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('senderPreviewCanvas') senderPreviewCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   recordFilter: 'all' | 'active' | 'opened' | 'expired' | 'revoked' = 'all';
//   isDragOver = false;

//   teamWorkspace = 'Personal Vault';
//   zkKeyHex = '';
//   passkeyLabel = '';
//   passkeyStatus = 'Locked (Metadata Plaintext)';

//   nowMs = Date.now();
//   private tickInterval: any;
//   private watermarkInterval: any;
//   private shareAutoClearTimeout: any;
//   private deadManInterval: any;
//   deadManSecondsLeft = 0;

//   private deviceId = '';
//   toasts: ToastMessage[] = [];
//   private toastCounter = 0;

//   // Tab 1: Send & Lock
//   selectedFiles: File[] = [];
//   senderPreviewIndex = 0;
//   senderPreviewKind: 'none' | 'image' | 'pdf' | 'text' = 'none';
//   senderPreviewImageUrl = '';
//   senderPreviewText = '';
//   senderPreviewLoading = false;

//   senderName = '';
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   capsulePin = '';
//   ttlMinutes = 60;
//   readingTimerSecs = 90;
//   timeWindowStart = '';
//   timeWindowEnd = '';
//   quorumRequired = 1;
//   zkEncryptMetadata = false;
//   dynamicWatermark = true;
//   forensicWatermark = true;
//   oneTimeView = true;

//   isLocking = false;
//   lastCapsuleId = '';
//   lastRecipientLabel = '';
//   lastCplockFile: File | null = null;
//   lastPqTag = '';
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';
//   inboxDeliveryStatus: 'idle' | 'sending' | 'delivered' | 'failed' = 'idle';

//   // Tab 2: My Records
//   records: RecordEntry[] = [];
//   decryptedLabels = new Map<string, { doc_name: string; recipient_name: string }>();
//   isLoadingRecords = false;
//   expandedAuditId: string | null = null;

//   // Tab 3: Open a File
//   openCapsuleId = '';
//   openMobile = '';
//   openPin = '';
//   autoHighlightId = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   isDecrypted = false;
//   isBlurred = false;

//   openedCapsuleId = '';
//   openedDocName = '';
//   openedMimeType = '';
//   openedExpiresAt = '';
//   openedViewCount = 1;
//   openedOneTime = false;
//   openedSenderName = '';
//   openedSenderMobile = '';
//   openedPqTag = '';
//   currentRecipientLabel = '';
//   openedBundle: BundleFile[] = [];
//   openedBundleIndex = 0;
//   private currentOpenedBlob: Blob | null = null;

//   // Tab 4: Alerts & Vault
//   confirmPanic = false;
//   isPanicRevoking = false;

//   // Inbox
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   isFetchingChunks = false;
//   chunkProgressText = '';
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Viewer pagination
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentImageBlob: Blob | null = null;
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   private globalErrorListener = (event: Event) => {
//     const custom = event as CustomEvent<{ message?: string }>;
//     const msg = this.humanizeError(custom?.detail?.message || 'Unexpected application error.');
//     this.showToast(msg, 'error');
//   };

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private advSecurity: AdvancedSecurityService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     window.addEventListener('cipherlock:global-error', this.globalErrorListener);
//     this.deviceId = this.getOrCreateDeviceId();
//     this.registerPwaServiceWorker();
//     this.loadRecords();

//     this.tickInterval = setInterval(() => {
//       this.nowMs = Date.now();
//     }, 1000);

//     try {
//       const params = new URLSearchParams(window.location.search);
//       const sharedId = params.get('id')?.trim();
//       const autoInbox = params.get('auto') === 'inbox';
//       if (sharedId) {
//         this.activeTab = 'open';
//         this.openCapsuleId = sharedId;
//         this.autoHighlightId = sharedId;
//         this.showToast(`Capsule ID ${sharedId} loaded from link.`, 'info');
//         if (autoInbox && this.openMobile.trim()) {
//           this.checkMyInbox();
//         }
//       }
//     } catch {
//       // Ignore malformed URL query parameters
//     }
//   }

//   ngOnDestroy(): void {
//     window.removeEventListener('cipherlock:global-error', this.globalErrorListener);
//     this.clearSenderPreview();
//     this.closeViewer();
//     if (this.tickInterval) clearInterval(this.tickInterval);
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//   }

//   // --- CENTRALIZED RESILIENT HELPERS ---
//   private async fetchWithTimeout(
//     url: string,
//     options: RequestInit = {},
//     timeoutMs = 25000
//   ): Promise<Response> {
//     if (!navigator.onLine) {
//       throw new Error('You appear to be offline. Check your internet connection and try again.');
//     }
//     const controller = new AbortController();
//     const timer = setTimeout(() => controller.abort(), timeoutMs);
//     try {
//       return await fetch(url, { ...options, signal: controller.signal });
//     } catch (err: any) {
//       if (err?.name === 'AbortError') {
//         throw new Error('Server took too long to respond (Render may be waking up). Please retry in a few seconds.');
//       }
//       throw new Error('Network error: could not reach CipherLock backend.');
//     } finally {
//       clearTimeout(timer);
//     }
//   }

//   private async readErrorText(res: Response, fallback: string): Promise<string> {
//     try {
//       const text = await res.text();
//       if (!text) return `${fallback} (HTTP ${res.status})`;
//       try {
//         const parsed = JSON.parse(text);
//         return parsed.error || parsed.message || text;
//       } catch {
//         return text.slice(0, 180);
//       }
//     } catch {
//       return `${fallback} (HTTP ${res.status})`;
//     }
//   }

//   private humanizeError(err: any): string {
//     const msg = typeof err === 'string' ? err : err?.message || '';
//     const code = err?.code || '';

//     if (code === 'auth/invalid-verification-code') return 'Invalid 6-digit OTP code. Please check your SMS and try again.';
//     if (code === 'auth/code-expired') return 'OTP expired. Request a new 6-digit OTP.';
//     if (code === 'auth/too-many-requests') return 'Too many OTP attempts. Please wait a few minutes before retrying.';
//     if (code === 'auth/invalid-phone-number') return 'Invalid mobile number format. Enter a valid 10-digit number.';
//     if (code === 'auth/quota-exceeded') return 'SMS OTP quota reached for today. Try again later.';
//     if (code === 'permission-denied') return 'Database permission denied. Check your Firestore security rules.';
//     if (code === 'resource-exhausted') return 'Firestore quota limit reached. Try again later.';
//     if (code === 'unavailable') return 'Cloud database is temporarily unavailable. Check your internet connection.';
//     if (msg.includes('Failed to fetch')) return 'Could not connect to the backend server. Check your internet or retry.';
//     if (msg.includes('Illegal constructor')) return 'Browser blocked an optional API (notifications). Core vault actions still work.';
//     if (err?.name === 'OperationError') return 'Decryption failed: wrong key, tampered file, or mismatched Capsule ID.';
//     if (err?.name === 'NotAllowedError') return 'Action cancelled or blocked by browser permissions.';

//     return msg || 'Something went wrong. Please try again.';
//   }

//   private validateMobile(raw: string): boolean {
//     const digits = raw.replace(/\D/g, '');
//     return digits.length >= 10 && digits.length <= 15;
//   }

//   private registerPwaServiceWorker(): void {
//     if ('serviceWorker' in navigator) {
//       navigator.serviceWorker
//         .register('/firebase-messaging-sw.js', {
//           scope: '/firebase-cloud-messaging-push-scope',
//         })
//         .catch(() => {});
//     }
//   }

//   // --- WEBAUTHN PASSKEY PRF ---
//   async setupPasskeyPrf(): Promise<void> {
//     try {
//       const result = await this.advSecurity.derivePasskeyMasterKey(this.senderName || this.teamWorkspace);
//       this.zkKeyHex = result.keyHex;
//       this.passkeyStatus = 'Active (Hardware Passkey PRF)';
//       this.zkEncryptMetadata = true;
//       await this.refreshDecryptedLabels();
//       this.showToast('Passkey PRF unlocked — Zero-Knowledge metadata encryption enabled.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   private async refreshDecryptedLabels(): Promise<void> {
//     this.decryptedLabels.clear();
//     if (!this.zkKeyHex) return;
//     for (const r of this.records) {
//       if (r.zk_encrypted) {
//         try {
//           const doc_name = await this.advSecurity.decryptMetadataField(r.doc_name, this.zkKeyHex);
//           const recipient_name = await this.advSecurity.decryptMetadataField(r.recipient_name, this.zkKeyHex);
//           this.decryptedLabels.set(r.capsule_id, { doc_name, recipient_name });
//         } catch {
//           this.decryptedLabels.set(r.capsule_id, {
//             doc_name: '[Encrypted — Unlock Passkey]',
//             recipient_name: '[Encrypted]',
//           });
//         }
//       }
//     }
//     this.cdr.detectChanges();
//   }

//   getDisplayDocName(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.doc_name || rec.doc_name;
//   }

//   getDisplayRecipient(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.recipient_name || rec.recipient_name;
//   }

//   get selectedFile(): File | null {
//     return this.selectedFiles[this.senderPreviewIndex] || this.selectedFiles[0] || null;
//   }

//   private getOrCreateDeviceId(): string {
//     try {
//       let id = localStorage.getItem('cipherlock_device_id');
//       if (!id) {
//         id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
//         localStorage.setItem('cipherlock_device_id', id);
//       }
//       return id;
//     } catch {
//       return `dev_ram_${Date.now().toString(36)}`;
//     }
//   }

//   get deviceHint(): string {
//     try {
//       const ua = (globalThis.navigator as Navigator).userAgent;
//       const os = /Android/i.test(ua)
//         ? 'Android'
//         : /iPhone|iPad/i.test(ua)
//         ? 'iOS'
//         : /Win/i.test(ua)
//         ? 'Windows'
//         : /Mac/i.test(ua)
//         ? 'macOS'
//         : 'Linux';
//       const browser = /Edg/i.test(ua)
//         ? 'Edge'
//         : /Chrome/i.test(ua)
//         ? 'Chrome'
//         : /Firefox/i.test(ua)
//         ? 'Firefox'
//         : /Safari/i.test(ua)
//         ? 'Safari'
//         : 'Browser';
//       const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
//       return `${os} ${browser}${tz ? ' • ' + tz : ''}`;
//     } catch {
//       return 'Web Browser';
//     }
//   }

//   private async triggerLocalNotification(title: string, body: string): Promise<void> {
//     if (!('Notification' in window) || Notification.permission !== 'granted') return;
//     try {
//       if ('serviceWorker' in navigator) {
//         const fcmReg = await navigator.serviceWorker.getRegistration(
//           '/firebase-cloud-messaging-push-scope'
//         );
//         const reg = fcmReg || (await navigator.serviceWorker.ready);
//         await reg.showNotification(title, { body, icon: '/favicon.ico' });
//         return;
//       }
//       if (!/Android/i.test((globalThis.navigator as Navigator).userAgent)) {
//         new Notification(title, { body });
//       }
//     } catch {
//       // Never interrupt main vault flow
//     }
//   }

//   enablePushAlerts(): void {
//     if (!('Notification' in window)) {
//       this.showToast('Push notifications are not supported by this browser.', 'info');
//       return;
//     }
//     Notification.requestPermission()
//       .then((perm) => {
//         if (perm === 'granted') {
//           this.showToast('Live browser alerts enabled!', 'success');
//           this.triggerLocalNotification(
//             'CipherLock Alerts Active',
//             'You will be notified on opens & blocked attempts.'
//           );
//         } else {
//           this.showToast('Notification permission denied.', 'error');
//         }
//       })
//       .catch(() => {
//         this.showToast('Could not request notification permission.', 'error');
//       });
//   }

//   showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
//     const id = ++this.toastCounter;
//     this.toasts.push({ id, text, type });
//     if (this.toasts.length > 5) {
//       this.toasts.shift();
//     }
//     this.cdr.detectChanges();
//     setTimeout(() => {
//       this.toasts = this.toasts.filter((t) => t.id !== id);
//       this.cdr.detectChanges();
//     }, 4500);
//   }

//   dismissToast(id: number): void {
//     this.toasts = this.toasts.filter((t) => t.id !== id);
//   }

//   getEffectiveStatus(rec: RecordEntry): 'Active' | 'Opened' | 'Revoked' | 'Expired' {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     const expMs = new Date(rec.expires_at).getTime();
//     if (Number.isNaN(expMs) || expMs <= this.nowMs) return 'Expired';
//     return rec.status;
//   }

//   getDeliveryStageLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Burned';
//     if (rec.status === 'Opened' || rec.delivery_stage === 'opened') return 'Opened / Burned';
//     if (rec.delivery_stage === 'pulled') return 'Pulled into RAM';
//     return 'Queued';
//   }

//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter(
//       (r) => this.getEffectiveStatus(r) === 'Active' || this.getEffectiveStatus(r) === 'Opened'
//     );
//   }

//   get expiredCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Expired');
//   }

//   get revokedCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Revoked');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => (r.blocked_attempts || 0) > 0);
//   }

//   get securityIncidents(): SecurityIncident[] {
//     const incidents: SecurityIncident[] = [];
//     for (const rec of this.records) {
//       const blockedEvents = (rec.audit_trail || []).filter((e) =>
//         (e.event || '').toLowerCase().includes('blocked')
//       );
//       if (blockedEvents.length > 0) {
//         for (const ev of blockedEvents) {
//           incidents.push({
//             capsule_id: rec.capsule_id,
//             doc_name: this.getDisplayDocName(rec),
//             recipient_name: this.getDisplayRecipient(rec),
//             masked_mobile: rec.masked_mobile,
//             timestamp: ev.timestamp,
//             detail: ev.detail || 'Access blocked',
//             device_hint: ev.device_hint || '',
//           });
//         }
//       } else if ((rec.blocked_attempts || 0) > 0) {
//         incidents.push({
//           capsule_id: rec.capsule_id,
//           doc_name: this.getDisplayDocName(rec),
//           recipient_name: this.getDisplayRecipient(rec),
//           masked_mobile: rec.masked_mobile,
//           timestamp: rec.created_at,
//           detail: `${rec.blocked_attempts} unauthorized attempt(s) blocked`,
//         });
//       }
//     }
//     return incidents.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
//   }

//   get vaultHealthLabel(): string {
//     if (this.totalBlockedAttempts === 0) return 'Optimal';
//     if (this.totalBlockedAttempts <= 3) return 'Elevated';
//     return 'High Alert';
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     return this.records.filter((r) => {
//       const eff = this.getEffectiveStatus(r).toLowerCase();
//       const matchesFilter = this.recordFilter === 'all' || eff === this.recordFilter;
//       if (!matchesFilter) return false;
//       if (!q) return true;
//       return (
//         this.getDisplayDocName(r).toLowerCase().includes(q) ||
//         this.getDisplayRecipient(r).toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         (r.purpose_note || '').toLowerCase().includes(q) ||
//         (r.team_workspace || '').toLowerCase().includes(q)
//       );
//     });
//   }

//   isRecordExpired(rec: RecordEntry): boolean {
//     const s = this.getEffectiveStatus(rec);
//     return s === 'Revoked' || s === 'Expired';
//   }

//   getInitials(name: string): string {
//     if (!name || name.startsWith('[')) return 'ZK';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     const s = this.getEffectiveStatus(rec);
//     if (s === 'Revoked') return 'Revoked';
//     if (s === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
//     if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired';
//     const totalSecs = Math.floor(diffMs / 1000);
//     const hrs = Math.floor(totalSecs / 3600);
//     const mins = Math.floor((totalSecs % 3600) / 60);
//     const secs = totalSecs % 60;
//     if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
//     if (hrs > 0) return `${hrs}h ${mins}m`;
//     return `${mins}m ${secs.toString().padStart(2, '0')}s`;
//   }

//   get viewerExpiresLabel(): string {
//     if (!this.openedExpiresAt) return 'Active';
//     const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
//     if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
//   }

//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:beforeunload', ['$event'])
//   onBeforeUnload(event: BeforeUnloadEvent): void {
//     if (this.lastCplockFile) {
//       event.preventDefault();
//       event.returnValue = '';
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;
//     if (event.key === 'Escape') {
//       this.closeViewer();
//       this.showToast('Viewer closed & RAM wiped.', 'info');
//       return;
//     }
//     if (event.key === 'ArrowLeft' && this.isPdf) {
//       event.preventDefault();
//       this.prevPdfPage();
//       return;
//     }
//     if (event.key === 'ArrowRight' && this.isPdf) {
//       event.preventDefault();
//       this.nextPdfPage();
//       return;
//     }
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
//     }
//   }

//   // --- MULTI-FILE PICKER & VALIDATION ---
//   private ingestSelectedFiles(rawFiles: FileList | File[]): void {
//     const incoming = Array.from(rawFiles);
//     if (incoming.length === 0) return;

//     const valid: File[] = [];
//     for (const f of incoming) {
//       if (f.size === 0) {
//         this.showToast(`Skipped "${f.name}" — file is empty (0 bytes).`, 'error');
//         continue;
//       }
//       if (f.size > this.MAX_FILE_BYTES) {
//         this.showToast(`Skipped "${f.name}" — exceeds 50 MB limit.`, 'error');
//         continue;
//       }
//       valid.push(f);
//     }

//     if (valid.length === 0) return;
//     if (incoming.length > 5) {
//       this.showToast('Maximum 5 files per bundle — kept the first 5.', 'info');
//     }

//     this.selectedFiles = valid.slice(0, 5);
//     this.senderPreviewIndex = 0;
//     this.buildSenderPreview(this.selectedFiles[0]);
//   }

//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files) {
//       this.ingestSelectedFiles(input.files);
//       input.value = '';
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files) {
//       this.ingestSelectedFiles(event.dataTransfer.files);
//     }
//   }

//   selectSenderPreviewFile(index: number): void {
//     this.senderPreviewIndex = index;
//     const f = this.selectedFiles[index];
//     if (f) this.buildSenderPreview(f);
//   }

//   removeSelectedFile(index: number): void {
//     this.selectedFiles.splice(index, 1);
//     if (this.selectedFiles.length === 0) {
//       this.clearSenderPreview();
//       return;
//     }
//     this.senderPreviewIndex = Math.min(this.senderPreviewIndex, this.selectedFiles.length - 1);
//     this.buildSenderPreview(this.selectedFiles[this.senderPreviewIndex]);
//   }

//   private clearSenderPreview(): void {
//     if (this.senderPreviewImageUrl) {
//       try { URL.revokeObjectURL(this.senderPreviewImageUrl); } catch {}
//       this.senderPreviewImageUrl = '';
//     }
//     this.senderPreviewKind = 'none';
//     this.senderPreviewText = '';
//     this.senderPreviewLoading = false;
//   }

//   async buildSenderPreview(file: File): Promise<void> {
//     this.clearSenderPreview();
//     this.senderPreviewLoading = true;
//     const nameLower = file.name.toLowerCase();

//     try {
//       if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nameLower)) {
//         this.senderPreviewImageUrl = URL.createObjectURL(file);
//         this.senderPreviewKind = 'image';
//         return;
//       }

//       if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.senderPreviewKind = 'pdf';
//         this.cdr.detectChanges();
//         const buf = await file.arrayBuffer();
//         const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
//         try {
//           const doc = await loadingTask.promise;
//           const page = await doc.getPage(1);
//           const canvas = this.senderPreviewCanvas?.nativeElement;
//           if (canvas) {
//             const vp0 = page.getViewport({ scale: 1 });
//             const scale = Math.min(280 / vp0.width, 1.0);
//             const vp = page.getViewport({ scale });
//             canvas.width = Math.floor(vp.width);
//             canvas.height = Math.floor(vp.height);
//             const ctx = canvas.getContext('2d');
//             if (ctx) await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//           }
//         } finally {
//           loadingTask.destroy().catch(() => {});
//         }
//         return;
//       }

//       if (nameLower.endsWith('.docx') || file.type.includes('wordprocessingml')) {
//         const buf = await file.arrayBuffer();
//         const res = await mammoth.extractRawText({ arrayBuffer: buf });
//         this.senderPreviewText = (res.value || '(Empty Word document)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || file.type.includes('spreadsheet')) {
//         const buf = await file.arrayBuffer();
//         const wb = XLSX.read(buf, { type: 'array' });
//         const first = wb.SheetNames[0];
//         const rows = first ? XLSX.utils.sheet_to_json<string[]>(wb.Sheets[first], { header: 1 }) : [];
//         this.senderPreviewText =
//           rows
//             .slice(0, 14)
//             .map((r) => r.map((c) => String(c ?? '')).join(' | '))
//             .join('\n') || '(Empty spreadsheet)';
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (file.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         const txt = await file.text();
//         this.senderPreviewText = (txt || '(Empty file)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       this.senderPreviewKind = 'none';
//     } catch {
//       this.senderPreviewKind = 'none';
//     } finally {
//       this.senderPreviewLoading = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private async packFilesIntoSingleFile(files: File[]): Promise<File> {
//     if (files.length === 1) return files[0];
//     const items: { name: string; mimeType: string; base64: string }[] = [];
//     for (const f of files) {
//       const buf = new Uint8Array(await f.arrayBuffer());
//       let bin = '';
//       for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
//       items.push({
//         name: f.name,
//         mimeType: f.type || 'application/octet-stream',
//         base64: btoa(bin),
//       });
//     }
//     const bundleJson = JSON.stringify({
//       __cipherlock_bundle__: true,
//       sender_name: this.senderName.trim() || 'CipherLock Sender',
//       files: items,
//     });
//     return new File([bundleJson], `Bundle_${files.length}_files.cpbundle.json`, {
//       type: 'application/json',
//     });
//   }

//   async copyText(value: string, label = 'Capsule ID'): Promise<void> {
//     try {
//       await navigator.clipboard.writeText(value);
//       this.showToast(`${label} copied: ${value}`, 'success');
//     } catch {
//       this.showToast(`Could not copy ${label} automatically. Copy it manually.`, 'error');
//     }
//   }

//   toggleAuditTrail(capsuleId: string): void {
//     this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
//   }

//   jumpToRecordAudit(capsuleId: string): void {
//     this.activeTab = 'records';
//     this.recordFilter = 'all';
//     this.searchQuery = capsuleId;
//     this.expandedAuditId = capsuleId;
//   }

//   // --- TAB 1: LOCK & SEND ---
//   async lockAndSend(): Promise<void> {
//     if (this.selectedFiles.length === 0) {
//       this.showToast('Please select 1–5 files first.', 'error');
//       return;
//     }
//     if (!this.recipientName.trim()) {
//       this.showToast('Please enter the recipient name.', 'error');
//       return;
//     }
//     if (!this.validateMobile(this.mobile)) {
//       this.showToast('Please enter a valid 10-digit recipient mobile number.', 'error');
//       return;
//     }
//     if (this.capsulePin.trim() && !/^\d{4}$/.test(this.capsulePin.trim())) {
//       this.showToast('Optional Capsule PIN must be exactly 4 digits.', 'error');
//       return;
//     }
//     if ((this.timeWindowStart && !this.timeWindowEnd) || (!this.timeWindowStart && this.timeWindowEnd)) {
//       this.showToast('Set both Open From and Open Until times, or leave both blank.', 'error');
//       return;
//     }

//     this.isLocking = true;
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'sending';
//     this.showToast('Encrypting with AES-256-GCM split-key envelope in RAM...', 'info');

//     try {
//       const fileCount = this.selectedFiles.length;
//       const packedFile = await this.packFilesIntoSingleFile(this.selectedFiles);
//       const originalName =
//         fileCount === 1
//           ? this.selectedFiles[0].name
//           : `Folder Bundle (${fileCount} files): ${this.selectedFiles[0].name}`;
//       const senderDisplay = this.senderName.trim() || this.teamWorkspace || 'CipherLock Sender';
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';
//       const isOneTime = this.oneTimeView;
//       const pinValue = this.capsulePin.trim();
//       const pinHash = pinValue ? await this.cryptoService.hashText(pinValue) : '';
//       const shouldZk = this.zkEncryptMetadata && !!this.zkKeyHex;

//       const split = await this.cryptoService.encryptAndSplit(
//         packedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       // Register capsule in Rust RAM FIRST so we have the real capsule_id before signing/tagging
//       const res = await this.fetchWithTimeout(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes) || 60,
//           one_time_view: isOneTime,
//           pin_hash: pinHash || undefined,
//           time_window_start: this.timeWindowStart || undefined,
//           time_window_end: this.timeWindowEnd || undefined,
//           quorum_required: Number(this.quorumRequired) || 1,
//         }),
//       });

//       if (!res.ok) {
//         const msg = await this.readErrorText(res, 'Backend rejected capsule creation');
//         throw new Error(msg);
//       }

//       const data = await res.json();
//       if (!data?.capsule_id) {
//         throw new Error('Backend returned an invalid response (missing Capsule ID).');
//       }
//       const capsuleId = data.capsule_id;

//       // Compute honest SHA-256 capsule integrity tag bound to the REAL capsuleId
//       const integrityTag = await this.advSecurity.buildCapsuleIntegrityTag(capsuleId, split.mobileHash);
//       const halfBBackup = await this.advSecurity.wrapHalfB(split.halfBHex, split.mobileHash, capsuleId);

//       const parsedEnvelope = JSON.parse(split.envelopeJson);
//       parsedEnvelope.sender_name = senderDisplay;
//       parsedEnvelope.capsule_id = capsuleId;
//       parsedEnvelope.pq_hybrid_tag = integrityTag;
//       parsedEnvelope.sender_sig = await this.cryptoService.hashText(
//         `${capsuleId}|${senderDisplay}|${originalName}|${split.mobileHash}|${integrityTag}`
//       );
//       const signedEnvelopeJson = JSON.stringify(parsedEnvelope);

//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 40);
//       this.lastCapsuleId = capsuleId;
//       this.lastPqTag = integrityTag;
//       this.lastRecipientLabel = `${recipientName} (${split.maskedMobile})`;
//       this.lastCplockFile = new File([signedEnvelopeJson], `${safeName}_${capsuleId}.cplock`, {
//         type: 'application/octet-stream',
//       });

//       if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//       this.shareAutoClearTimeout = setTimeout(() => {
//         this.clearLastShare();
//         this.showToast('In-memory .cplock cleared after 5 minutes for hygiene.', 'info');
//       }, 5 * 60 * 1000);

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}&auto=inbox`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock by ${senderDisplay}.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         (pinValue ? `Requires 4-digit PIN (shared separately).\n` : '') +
//         `Open securely with your mobile OTP:\n${this.shareLink}`;

//       const storedDocName = shouldZk
//         ? await this.advSecurity.encryptMetadataField(originalName, this.zkKeyHex)
//         : originalName;
//       const storedRecipient = shouldZk
//         ? await this.advSecurity.encryptMetadataField(recipientName, this.zkKeyHex)
//         : recipientName;

//       this.selectedFiles = [];
//       this.clearSenderPreview();
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.capsulePin = '';
//       this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');

//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           owner_device_id: this.deviceId,
//           doc_name: storedDocName,
//           zk_encrypted: shouldZk,
//           file_count: fileCount,
//           sender_name: senderDisplay,
//           team_workspace: this.teamWorkspace,
//           recipient_name: storedRecipient,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           delivery_stage: 'queued',
//           open_count: 0,
//           blocked_attempts: 0,
//           one_time_view: isOneTime,
//           pin_protected: !!pinHash,
//           pin_hash: pinHash || undefined,
//           pq_hybrid_tag: integrityTag,
//           half_b_backup: halfBBackup,
//           reading_timer_secs: Number(this.readingTimerSecs) || 0,
//           time_window_start: this.timeWindowStart || undefined,
//           time_window_end: this.timeWindowEnd || undefined,
//           quorum_required: Number(this.quorumRequired) || 1,
//           quorum_approvals: 0,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() =>
//           this.inboxRelay.sendToInbox(
//             {
//               capsule_id: capsuleId,
//               doc_name: originalName,
//               file_count: fileCount,
//               sender_name: senderDisplay,
//               recipient_name: recipientName,
//               masked_mobile: split.maskedMobile,
//               recipient_mobile_hash: split.mobileHash,
//               purpose_note: purpose,
//               pin_protected: !!pinHash,
//               expires_at: data.expires_at,
//             },
//             signedEnvelopeJson
//           )
//         )
//         .then(() => {
//           this.inboxDeliveryStatus = 'delivered';
//           return this.ledgerService.appendAuditEvent(
//             capsuleId,
//             'Delivered to Inbox',
//             `Encrypted chunks queued (${integrityTag})`,
//             this.deviceHint
//           );
//         })
//         .then(() => this.loadRecords())
//         .catch((err) => {
//           this.inboxDeliveryStatus = 'failed';
//           this.showToast(`Inbox relay warning: ${this.humanizeError(err)}`, 'error');
//           this.cdr.detectChanges();
//         });
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//       this.inboxDeliveryStatus = 'idle';
//     } finally {
//       this.isLocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async notifyCipherLockRecipient(): Promise<void> {
//     if (!this.lastCapsuleId) return;
//     if (this.inboxDeliveryStatus === 'sending') {
//       this.showToast('Still delivering encrypted capsule to recipient Inbox...', 'info');
//       return;
//     }
//     if (this.inboxDeliveryStatus === 'failed') {
//       this.showToast('Inbox delivery failed earlier. Use Share via Device Apps or Download.', 'error');
//       return;
//     }
//     await this.copyShareMessage();
//     this.shareHint = `Delivered to ${this.lastRecipientLabel}'s CipherLock Inbox! Share the copied magic link.`;
//     this.cdr.detectChanges();
//   }

//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = globalThis.navigator as any;
//     if (typeof nav.share !== 'function') {
//       await this.copyShareMessage();
//       this.shareHint = 'Your browser does not support native app sharing — magic link copied instead.';
//       return;
//     }

//     const shareName = this.lastCplockFile.name.endsWith('.txt')
//       ? this.lastCplockFile.name
//       : `${this.lastCplockFile.name}.txt`;

//     const shareableFile = new File([this.lastCplockFile], shareName, { type: 'text/plain' });
//     const canShareFile =
//       typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

//     const payload = canShareFile
//       ? {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//           files: [shareableFile],
//         }
//       : {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//         };

//     try {
//       await nav.share(payload);
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return;
//       this.showToast(`Share error: ${this.humanizeError(err)}`, 'error');
//       this.shareHint = `Browser blocked share sheet (${err?.name || 'Error'}). Open in Android Chrome (not WhatsApp browser).`;
//     }
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     try {
//       const url = URL.createObjectURL(this.lastCplockFile);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = this.lastCplockFile.name;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       this.showToast('Magic link & Capsule ID copied!', 'success');
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.showToast('Could not copy automatically. Long-press or select the ID manually.', 'error');
//     }
//   }

//   clearLastShare(): void {
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     this.lastCplockFile = null;
//     this.lastPqTag = '';
//     this.lastRecipientLabel = '';
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'idle';
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords(this.deviceId);
//       this.inboxRelay.cleanupExpiredInbox().catch(() => {});
//       try {
//         const res = await this.fetchWithTimeout(`${this.API_URL}/api/records`, {}, 12000);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));
//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {
//         // Render may be sleeping — Firestore ledger still loads cleanly
//       }
//       this.records = firestoreList;
//       await this.refreshDecryptedLabels();
//     } catch (err: any) {
//       this.showToast(`Could not load records: ${this.humanizeError(err)}`, 'error');
//     } finally {
//       this.isLoadingRecords = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async extendCapsuleTimer(rec: RecordEntry, minutes = 30): Promise<void> {
//     const baseMs = Math.max(Date.now(), new Date(rec.expires_at).getTime());
//     const newExpires = new Date(baseMs + minutes * 60_000).toISOString();
//     try {
//       await this.ledgerService.extendExpiry(rec.capsule_id, newExpires, minutes);
//       this.fetchWithTimeout(`${this.API_URL}/api/capsules/${rec.capsule_id}/extend`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ add_minutes: minutes }),
//       }, 10000).catch(() => {});
//       rec.expires_at = newExpires;
//       this.showToast(`Extended ${rec.capsule_id} by +${minutes} min.`, 'success');
//       await this.loadRecords();
//     } catch (err: any) {
//       this.showToast(`Could not extend timer: ${this.humanizeError(err)}`, 'error');
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       let receipt: BurnReceipt;
//       try {
//         const res = await this.fetchWithTimeout(
//           `${this.API_URL}/api/capsules/${capsuleId}/revoke`,
//           { method: 'POST' },
//           15000
//         );
//         receipt = res.ok
//           ? await res.json()
//           : {
//               capsule_id: capsuleId,
//               destroyed_at: new Date().toISOString(),
//               reason: 'Manually revoked (RAM already cleared)',
//             };
//       } catch {
//         receipt = {
//           capsule_id: capsuleId,
//           destroyed_at: new Date().toISOString(),
//           reason: 'Manually revoked (backend offline / RAM cleared)',
//         };
//       }

//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       if (!receipt.signature) {
//         receipt.signature = await this.advSecurity.computeReceiptDigest(JSON.stringify(receipt));
//       }
//       await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//       await this.loadRecords();
//       this.showToast(`Capsule ${capsuleId} revoked & burn receipt signed.`, 'success');
//     } catch (err: any) {
//       this.showToast(`Failed to revoke capsule: ${this.humanizeError(err)}`, 'error');
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     try {
//       const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `burn-receipt-${rec.capsule_id}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   // --- TAB 3: OPEN A FILE ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Enter a valid 10-digit mobile number first to check your Inbox.', 'error');
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     if (this.isFetchingChunks) return;
//     this.openCapsuleId = item.capsule_id;
//     this.isFetchingChunks = true;
//     this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
//     this.inboxStatus = '';
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks,
//         (loaded, total) => {
//           this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
//           this.cdr.detectChanges();
//         }
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       await this.ledgerService.markPulledIntoRam(item.capsule_id, this.deviceHint);
//       this.inboxStatus = `Loaded "${item.doc_name}" into RAM — verify OTP${item.pin_protected ? ' & PIN' : ''} below.`;
//       this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isFetchingChunks = false;
//       this.chunkProgressText = '';
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       const f = input.files[0];
//       if (f.size === 0) {
//         this.showToast('Selected capsule file is empty.', 'error');
//         return;
//       }
//       this.selectedCplockFile = f;
//       const match = f.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Enter a valid 10-digit mobile number first.', 'error');
//       return;
//     }
//     this.isSendingOtp = true;
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//       this.showToast('OTP sent via SMS.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//       this.otpSent = false;
//     } finally {
//       this.isSendingOtp = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private isWithinTimeWindow(start?: string, end?: string): boolean {
//     if (!start || !end) return true;
//     const now = new Date();
//     const cur = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
//     return cur >= start && cur <= end;
//   }

//   private startDeadManTimer(seconds: number): void {
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = seconds;
//     if (seconds <= 0) return;
//     this.deadManInterval = setInterval(() => {
//       this.deadManSecondsLeft -= 1;
//       if (this.deadManSecondsLeft <= 0) {
//         this.closeViewer();
//         this.showToast('Dead-Man Reading Timer expired — RAM wiped automatically.', 'info');
//       }
//       this.cdr.detectChanges();
//     }, 1000);
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim()) {
//       this.showToast('Please enter the Capsule ID.', 'error');
//       return;
//     }
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Please enter a valid 10-digit mobile number.', 'error');
//       return;
//     }
//     if (!this.selectedCplockFile) {
//       this.showToast('Load the capsule from your Inbox or select the .cplock / .txt file.', 'error');
//       return;
//     }
//     if (!this.otpSent || !/^\d{6}$/.test(this.otpCode.trim())) {
//       this.showToast('Request and enter the valid 6-digit SMS OTP first.', 'error');
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     this.isUnlocking = true;
//     this.closeViewer();

//     try {
//       const matchedRec =
//         this.records.find((r) => r.capsule_id === capsuleId) ||
//         (await this.ledgerService.getRecordById(capsuleId));

//       if (matchedRec && this.getEffectiveStatus(matchedRec) === 'Revoked') {
//         throw new Error('This capsule was revoked by the sender and permanently burned.');
//       }
//       if (matchedRec && this.getEffectiveStatus(matchedRec) === 'Expired') {
//         throw new Error('This capsule has expired and its unlock key was purged.');
//       }

//       if (matchedRec && !this.isWithinTimeWindow(matchedRec.time_window_start, matchedRec.time_window_end)) {
//         await this.ledgerService.incrementBlocked(capsuleId, 'Outside allowed business-hours window', this.deviceHint).catch(() => {});
//         this.showToast(`Blocked: allowed only between ${matchedRec.time_window_start} and ${matchedRec.time_window_end}.`, 'error');
//         return;
//       }

//       if (matchedRec?.bound_device_id && matchedRec.bound_device_id !== this.deviceId) {
//         await this.ledgerService.incrementBlocked(capsuleId, 'Second device blocked (device-bound session)', this.deviceHint).catch(() => {});
//         this.triggerLocalNotification('Blocked Attempt', `Second device tried to open ${capsuleId}`);
//         this.showToast('Access blocked: this capsule is bound to the first unlocked device.', 'error');
//         return;
//       }

//       let enteredPinHash = '';
//       if (matchedRec?.pin_protected && matchedRec.pin_hash) {
//         if (!this.openPin.trim()) {
//           this.showToast('This capsule requires a 4-digit PIN from the sender.', 'error');
//           return;
//         }
//         enteredPinHash = await this.cryptoService.hashText(this.openPin.trim());
//         if (enteredHashCheck(enteredPinHash, matchedRec.pin_hash)) {
//           await this.ledgerService.incrementBlocked(capsuleId, 'Incorrect 4-digit Capsule PIN', this.deviceHint).catch(() => {});
//           this.showToast('Incorrect 4-digit PIN. Access denied.', 'error');
//           return;
//         }
//       }

//       const envelopeJson = await this.selectedCplockFile.text();
//       let envelopeMeta: any;
//       try {
//         envelopeMeta = JSON.parse(envelopeJson);
//       } catch {
//         throw new Error('The selected file is not a valid CipherLock (.cplock) capsule.');
//       }

//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode.trim());

//       if (matchedRec?.quorum_required && matchedRec.quorum_required > 1) {
//         const currentApprovals = (matchedRec.quorum_approvals || 0) + 1;
//         await this.ledgerService.addQuorumApproval(capsuleId, this.deviceHint);
//         if (currentApprovals < matchedRec.quorum_required) {
//           this.showToast(`Quorum approval ${currentApprovals}/${matchedRec.quorum_required} recorded. Waiting for next approver.`, 'info');
//           await this.loadRecords();
//           return;
//         }
//       }

//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       let halfBHex = '';

//       // Primary: Rust RAM relay (also receives PIN hash, device ID & time for server-side enforcement)
//       try {
//         const res = await this.fetchWithTimeout(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//           method: 'POST',
//           headers: { 'Content-Type': 'application/json' },
//           body: JSON.stringify({
//             mobile_hash: mobileHash,
//             firebase_id_token: idToken,
//             pin_hash: enteredPinHash || undefined,
//             device_id: this.deviceId,
//             client_time: new Date().toISOString(),
//           }),
//         });

//         if (res.ok) {
//           const unlockData = await res.json();
//           halfBHex = unlockData?.half_b || '';
//         } else if (res.status === 404 && matchedRec?.half_b_backup) {
//           // Render slept/restarted: fall back seamlessly to PBKDF2+AES-GCM wrapped Half B backup
//           halfBHex = await this.advSecurity.unwrapHalfB(matchedRec.half_b_backup, mobileHash, capsuleId);
//           this.showToast('Recovered key from encrypted backup after relay restart.', 'info');
//         } else {
//           const msg = await this.readErrorText(res, 'Access denied');
//           await this.ledgerService.incrementBlocked(capsuleId, msg, this.deviceHint).catch(() => {});
//           this.triggerLocalNotification('Blocked Attempt', `Unauthorized access blocked on ${capsuleId}`);
//           await this.loadRecords();
//           throw new Error(msg);
//         }
//       } catch (netErr: any) {
//         if (matchedRec?.half_b_backup && this.getEffectiveStatus(matchedRec) !== 'Revoked') {
//           halfBHex = await this.advSecurity.unwrapHalfB(matchedRec.half_b_backup, mobileHash, capsuleId);
//           this.showToast('Backend unreachable — recovered key from encrypted backup.', 'info');
//         } else {
//           throw netErr;
//         }
//       }

//       if (!halfBHex) {
//         throw new Error('Could not retrieve a valid unlock key (capsule may have expired or been revoked).');
//       }

//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, halfBHex);
//       const masked = this.cryptoService.maskMobile(this.openMobile);
//       await this.ledgerService.markOpened(capsuleId, masked, this.deviceHint, this.deviceId).catch(() => {});
//       this.triggerLocalNotification('Capsule Opened', `${decrypted.docName} opened by ${masked}`);

//       this.openedCapsuleId = capsuleId;
//       this.openedSenderName = envelopeMeta.sender_name || matchedRec?.sender_name || 'Verified Sender';
//       this.openedPqTag = envelopeMeta.pq_hybrid_tag || matchedRec?.pq_hybrid_tag || '';
//       this.openedExpiresAt = matchedRec?.expires_at || '';
//       this.openedViewCount = (matchedRec?.open_count || 0) + 1;
//       this.openedOneTime = !!matchedRec?.one_time_view;
//       this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
//       this.openPin = '';

//       if (decrypted.docName.endsWith('.cpbundle.json')) {
//         try {
//           const bundleText = await decrypted.blob.text();
//           const parsed = JSON.parse(bundleText);
//           if (!parsed.__cipherlock_bundle__ || !Array.isArray(parsed.files) || parsed.files.length === 0) {
//             throw new Error('Empty or invalid bundle structure.');
//           }
//           this.openedBundle = parsed.files.map((f: any) => {
//             const raw = atob(f.base64);
//             const bytes = new Uint8Array(raw.length);
//             for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
//             return {
//               name: f.name || 'document',
//               mimeType: f.mimeType || 'application/octet-stream',
//               blob: new Blob([bytes], { type: f.mimeType || 'application/octet-stream' }),
//             };
//           });
//           this.openedBundleIndex = 0;
//           this.openedDocName = this.openedBundle[0].name;
//           this.openedMimeType = this.openedBundle[0].mimeType;
//           this.currentOpenedBlob = this.openedBundle[0].blob;
//         } catch {
//           throw new Error('Failed to unpack the multi-file capsule bundle.');
//         }
//       } else {
//         this.openedBundle = [];
//         this.openedDocName = decrypted.docName;
//         this.openedMimeType = decrypted.mimeType;
//         this.currentOpenedBlob = decrypted.blob;
//       }

//       this.isDecrypted = true;
//       this.cdr.detectChanges();
//       if (this.currentOpenedBlob) await this.renderDecryptedBlob(this.currentOpenedBlob);
//       this.startLiveWatermarkRefresh();
//       this.startDeadManTimer(matchedRec?.reading_timer_secs || 0);
//       await this.loadRecords();
//       this.showToast('Document decrypted safely in RAM.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isUnlocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async switchOpenedBundleFile(index: number): Promise<void> {
//     const f = this.openedBundle[index];
//     if (!f) return;
//     this.openedBundleIndex = index;
//     this.openedDocName = f.name;
//     this.openedMimeType = f.mimeType;
//     this.currentOpenedBlob = f.blob;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     await this.renderDecryptedBlob(f.blob);
//   }

//   replySecurely(): void {
//     const targetName = this.openedSenderName || 'Original Sender';
//     const refId = this.openedCapsuleId;
//     this.closeViewer();
//     this.activeTab = 'send';
//     this.recipientName = targetName;
//     this.purposeNote = `Secure reply to ${refId}`;
//     this.showToast(`Ready to send an encrypted reply to ${targetName}.`, 'info');
//   }

//   private get liveWatermarkText(): string {
//     return `${this.currentRecipientLabel} • ${this.deviceHint} • ${new Date().toLocaleTimeString()}`;
//   }

//   private startLiveWatermarkRefresh(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     this.watermarkInterval = setInterval(() => {
//       if (!this.isDecrypted || !this.dynamicWatermark) return;
//       if (this.previewKind === 'pdf') this.renderPdfPage(this.pdfPage);
//       else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//       else if (this.previewKind === 'image' && this.currentImageBlob) this.drawImageCanvas(this.currentImageBlob);
//     }, 60_000);
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();
//     try {
//       if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.previewKind = 'pdf';
//         this.isPdf = true;
//         const arrayBuffer = await blob.arrayBuffer();
//         this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//         this.pdfDoc = await this.pdfLoadingTask.promise;
//         this.pdfTotalPages = this.pdfDoc.numPages;
//         this.pdfPage = 1;
//         await this.renderPdfPage(this.pdfPage);
//         return;
//       }
//       if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//         this.previewKind = 'image';
//         this.isPdf = false;
//         this.pdfTotalPages = 0;
//         this.currentImageBlob = blob;
//         this.drawImageCanvas(blob);
//         return;
//       }
//       if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//         const result = await mammoth.extractRawText({ arrayBuffer: await blob.arrayBuffer() });
//         this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX: ${this.openedDocName}`);
//         return;
//       }
//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//         const wb = XLSX.read(await blob.arrayBuffer(), { type: 'array' });
//         const lines: string[] = [];
//         for (const s of wb.SheetNames) {
//           lines.push(`=== Sheet: ${s} ===`);
//           for (const r of XLSX.utils.sheet_to_json<string[]>(wb.Sheets[s], { header: 1 })) {
//             lines.push(r.map((c) => String(c ?? '')).join('  |  '));
//           }
//         }
//         this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Sheet: ${this.openedDocName}`);
//         return;
//       }
//       if (blob.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         this.setupPaginatedText((await blob.text()) || '(Empty file)', `Text: ${this.openedDocName}`);
//         return;
//       }
//     } catch (err: any) {
//       this.showToast(`Preview fallback used: ${this.humanizeError(err)}`, 'info');
//     }
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrapped: string[] = [];
//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= 90) wrapped.push(rawLine);
//       else for (let i = 0; i < rawLine.length; i += 90) wrapped.push(rawLine.slice(i, i + 90));
//     }
//     this.textPages = [];
//     for (let i = 0; i < wrapped.length; i += 38) {
//       this.textPages.push([headerTitle, '─'.repeat(70), ...wrapped.slice(i, i + 38)]);
//     }
//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length || 1;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const lines = this.textPages[pageNum - 1] || [];
//     canvas.width = 800;
//     canvas.height = Math.max(420, lines.length * 22 + 50);
//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     lines.forEach((line, idx) => {
//       ctx.fillStyle = idx === 0 ? '#0B2545' : idx === 1 ? '#cbd5e1' : '#1e293b';
//       ctx.font = idx === 0 ? 'bold 14px Segoe UI' : '13px Consolas, monospace';
//       ctx.fillText(line, 24, 34 + idx * 22);
//     });
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseVp = page.getViewport({ scale: 1 });
//       const scale = (Math.min(baseVp.width, 820) / baseVp.width) * 1.25;
//       const vp = page.getViewport({ scale });
//       canvas.width = Math.floor(vp.width);
//       canvas.height = Math.floor(vp.height);
//       await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       this.cdr.detectChanges();
//     } catch (err: any) {
//       this.showToast(`Could not render page ${pageNum}: ${this.humanizeError(err)}`, 'error');
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       try {
//         const w = Math.min(img.naturalWidth || 720, 760);
//         const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//         canvas.width = w;
//         canvas.height = h;
//         ctx.drawImage(img, 0, 0, w, h);
//         if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
//         if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, w, h, this.liveWatermarkText);
//       } finally {
//         URL.revokeObjectURL(url);
//         this.cdr.detectChanges();
//       }
//     };
//     img.onerror = () => {
//       URL.revokeObjectURL(url);
//       this.showToast('Could not decode image bytes — showing safe fallback view.', 'error');
//       this.drawFallbackCanvas(blob);
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     ctx.fillStyle = '#fff';
//     ctx.font = 'bold 20px Segoe UI';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);
//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}`, 40, 168);
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, text: string): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 15px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 84) {
//       for (let x = -width; x < width; x += 390) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     const shouldAutoBurn = this.isDecrypted && this.openedOneTime && !!this.openedCapsuleId;
//     const burnId = this.openedCapsuleId;
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = 0;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.currentImageBlob = null;
//     this.currentOpenedBlob = null;
//     this.openedBundle = [];
//     this.isPdf = false;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);

//     if (shouldAutoBurn) {
//       this.inboxRelay.deleteFromInbox(burnId).catch(() => {});
//       this.ledgerService
//         .appendAuditEvent(burnId, 'Auto-Burned After Reading', 'Inbox chunks purged on close', this.deviceHint)
//         .catch(() => {});
//     }
//   }

//   printViaPangoShield(): void {
//     try {
//       const printWin = window.open('https://print.bharatonlinesafetyservices.com/user', '_blank', 'noopener');
//       if (!printWin) {
//         this.showToast('Popup blocked — allow popups for CipherLock to open PangoShield.', 'error');
//         return;
//       }
//       if (this.currentOpenedBlob) {
//         const blobToSend = this.currentOpenedBlob;
//         const docName = this.openedDocName;
//         setTimeout(() => {
//           try {
//             printWin.postMessage(
//               { type: 'CIPHERLOCK_RAM_HANDOFF', fileName: docName, mimeType: this.openedMimeType, blob: blobToSend },
//               'https://print.bharatonlinesafetyservices.com'
//             );
//           } catch {}
//         }, 1500);
//         this.showToast('Sent in-RAM document to PangoShield print queue.', 'success');
//       }
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   async panicRevokeAll(): Promise<void> {
//     if (!this.confirmPanic) {
//       this.confirmPanic = true;
//       setTimeout(() => (this.confirmPanic = false), 5000);
//       return;
//     }
//     this.confirmPanic = false;
//     this.isPanicRevoking = true;
//     try {
//       for (const rec of this.activeCapsules) await this.revokeCapsule(rec.capsule_id);
//       this.closeViewer();
//       this.clearLastShare();
//       this.showToast('Panic Revoke complete: all active keys & inbox capsules wiped.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isPanicRevoking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   exportSecurityReport(): void {
//     try {
//       const report = {
//         exported_at: new Date().toISOString(),
//         workspace: this.teamWorkspace,
//         summary: {
//           active: this.activeCapsules.length,
//           expired: this.expiredCapsules.length,
//           revoked: this.revokedCapsules.length,
//           blocked_attempts: this.totalBlockedAttempts,
//           burn_receipts: this.burnReceiptsCount,
//           vault_health: this.vaultHealthLabel,
//         },
//         security_incidents: this.securityIncidents,
//         records: this.records,
//       };
//       const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `cipherlock-security-report-${new Date().toISOString().slice(0, 10)}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   exportLedger(): void {
//     try {
//       const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }
// }

// function enteredHashCheck(entered: string, expected: string): boolean {
//   return entered !== expected;
// }






// import {
//   Component,
//   OnInit,
//   OnDestroy,
//   HostListener,
//   ViewChild,
//   ElementRef,
//   ChangeDetectorRef,
// } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import * as mammoth from 'mammoth';
// import * as XLSX from 'xlsx';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';
// import {
//   BurnReceipt,
//   FirestoreLedgerService,
//   RecordEntry,
// } from './firestore-ledger.service';
// import { InboxItem, InboxRelayService } from './inbox-relay.service';
// import { AdvancedSecurityService } from './advanced-security.service';

// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

// interface ToastMessage {
//   id: number;
//   text: string;
//   type: 'success' | 'error' | 'info';
// }

// interface SecurityIncident {
//   capsule_id: string;
//   doc_name: string;
//   recipient_name: string;
//   masked_mobile: string;
//   timestamp: string;
//   detail: string;
//   device_hint?: string;
// }

// interface BundleFile {
//   name: string;
//   mimeType: string;
//   blob: Blob;
// }

// @Component({
//   selector: 'app-root',
//   standalone: true,
//   imports: [CommonModule, FormsModule],
//   templateUrl: './app.html',
//   styleUrl: './app.css',
// })
// export class App implements OnInit, OnDestroy {
//   private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
//   private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';
//   private readonly MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB per file

//   @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('senderPreviewCanvas') senderPreviewCanvas!: ElementRef<HTMLCanvasElement>;
//   @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

//   activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
//   searchQuery = '';
//   recordFilter: 'all' | 'active' | 'opened' | 'expired' | 'revoked' = 'all';
//   isDragOver = false;

//   teamWorkspace = 'Personal Vault';
//   zkKeyHex = '';
//   passkeyLabel = '';
//   passkeyStatus = 'Locked (Metadata Plaintext)';

//   nowMs = Date.now();
//   private tickInterval: any;
//   private watermarkInterval: any;
//   private shareAutoClearTimeout: any;
//   private deadManInterval: any;
//   deadManSecondsLeft = 0;

//   private deviceId = '';
//   toasts: ToastMessage[] = [];
//   private toastCounter = 0;

//   // Tab 1: Send & Lock
//   selectedFiles: File[] = [];
//   senderPreviewIndex = 0;
//   senderPreviewKind: 'none' | 'image' | 'pdf' | 'text' = 'none';
//   senderPreviewImageUrl = '';
//   senderPreviewText = '';
//   senderPreviewLoading = false;

//   senderName = '';
//   recipientName = '';
//   mobile = '';
//   purposeNote = '';
//   capsulePin = '';
//   ttlMinutes = 60;
//   readingTimerSecs = 90;
//   timeWindowStart = '';
//   timeWindowEnd = '';
//   quorumRequired = 1;
//   zkEncryptMetadata = false;
//   dynamicWatermark = true;
//   forensicWatermark = true;
//   oneTimeView = true;

//   isLocking = false;
//   lastCapsuleId = '';
//   lastRecipientLabel = '';
//   lastCplockFile: File | null = null;
//   lastPqTag = '';
//   shareMessageText = '';
//   shareLink = '';
//   copiedShare = false;
//   shareHint = '';
//   inboxDeliveryStatus: 'idle' | 'sending' | 'delivered' | 'failed' = 'idle';

//   // Tab 2: My Records
//   records: RecordEntry[] = [];
//   decryptedLabels = new Map<string, { doc_name: string; recipient_name: string }>();
//   isLoadingRecords = false;
//   expandedAuditId: string | null = null;

//   // Tab 3: Open a File
//   openCapsuleId = '';
//   openMobile = '';
//   openPin = '';
//   autoHighlightId = '';
//   selectedCplockFile: File | null = null;
//   otpCode = '';
//   otpSent = false;
//   isSendingOtp = false;
//   otpStatus = '';
//   isUnlocking = false;
//   isDecrypted = false;
//   isBlurred = false;

//   openedCapsuleId = '';
//   openedDocName = '';
//   openedMimeType = '';
//   openedExpiresAt = '';
//   openedViewCount = 1;
//   openedOneTime = false;
//   openedSenderName = '';
//   openedSenderMobile = '';
//   openedPqTag = '';
//   currentRecipientLabel = '';
//   openedBundle: BundleFile[] = [];
//   openedBundleIndex = 0;
//   private currentOpenedBlob: Blob | null = null;

//   // Tab 4: Alerts & Vault
//   confirmPanic = false;
//   isPanicRevoking = false;

//   // Inbox
//   inboxItems: InboxItem[] = [];
//   isLoadingInbox = false;
//   isFetchingChunks = false;
//   chunkProgressText = '';
//   inboxStatus = '';
//   private inboxEnvelopeJson = '';

//   // Viewer pagination
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private textPages: string[][] = [];
//   private currentImageBlob: Blob | null = null;
//   private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

//   private globalErrorListener = (event: Event) => {
//     const custom = event as CustomEvent<{ message?: string }>;
//     const msg = this.humanizeError(custom?.detail?.message || 'Unexpected application error.');
//     this.showToast(msg, 'error');
//   };

//   constructor(
//     private cryptoService: CryptoService,
//     private authService: AuthService,
//     private ledgerService: FirestoreLedgerService,
//     private inboxRelay: InboxRelayService,
//     private advSecurity: AdvancedSecurityService,
//     private cdr: ChangeDetectorRef
//   ) {}

//   ngOnInit(): void {
//     window.addEventListener('cipherlock:global-error', this.globalErrorListener);
//     this.deviceId = this.getOrCreateDeviceId();
//     this.registerPwaServiceWorker();
//     this.loadRecords();

//     this.tickInterval = setInterval(() => {
//       this.nowMs = Date.now();
//     }, 1000);

//     try {
//       const params = new URLSearchParams(window.location.search);
//       const sharedId = params.get('id')?.trim();
//       const autoInbox = params.get('auto') === 'inbox';
//       if (sharedId) {
//         this.activeTab = 'open';
//         this.openCapsuleId = sharedId;
//         this.autoHighlightId = sharedId;
//         this.showToast(`Capsule ID ${sharedId} loaded from link.`, 'info');
//         if (autoInbox && this.openMobile.trim()) {
//           this.checkMyInbox();
//         }
//       }
//     } catch {
//       // Ignore malformed URL query parameters
//     }
//   }

//   ngOnDestroy(): void {
//     window.removeEventListener('cipherlock:global-error', this.globalErrorListener);
//     this.clearSenderPreview();
//     this.closeViewer();
//     if (this.tickInterval) clearInterval(this.tickInterval);
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//   }

//   // --- CENTRALIZED RESILIENT HELPERS ---
//   private async fetchWithTimeout(
//     url: string,
//     options: RequestInit = {},
//     timeoutMs = 25000
//   ): Promise<Response> {
//     if (!navigator.onLine) {
//       throw new Error('You appear to be offline. Check your internet connection and try again.');
//     }
//     const controller = new AbortController();
//     const timer = setTimeout(() => controller.abort(), timeoutMs);
//     try {
//       return await fetch(url, { ...options, signal: controller.signal });
//     } catch (err: any) {
//       if (err?.name === 'AbortError') {
//         throw new Error('Server took too long to respond (Render may be waking up). Please retry in a few seconds.');
//       }
//       throw new Error('Network error: could not reach CipherLock backend.');
//     } finally {
//       clearTimeout(timer);
//     }
//   }

//   private async readErrorText(res: Response, fallback: string): Promise<string> {
//     try {
//       const text = await res.text();
//       if (!text) return `${fallback} (HTTP ${res.status})`;
//       try {
//         const parsed = JSON.parse(text);
//         return parsed.error || parsed.message || text;
//       } catch {
//         return text.slice(0, 180);
//       }
//     } catch {
//       return `${fallback} (HTTP ${res.status})`;
//     }
//   }

//   private humanizeError(err: any): string {
//     const msg = typeof err === 'string' ? err : err?.message || '';
//     const code = err?.code || '';

//     if (code === 'auth/invalid-verification-code') return 'Invalid 6-digit OTP code. Please check your SMS and try again.';
//     if (code === 'auth/code-expired') return 'OTP expired. Request a new 6-digit OTP.';
//     if (code === 'auth/too-many-requests') return 'Too many OTP attempts. Please wait a few minutes before retrying.';
//     if (code === 'auth/invalid-phone-number') return 'Invalid mobile number format. Enter a valid 10-digit number.';
//     if (code === 'auth/quota-exceeded') return 'SMS OTP quota reached for today. Try again later.';
//     if (code === 'permission-denied') return 'Database permission denied. Check your Firestore security rules.';
//     if (code === 'resource-exhausted') return 'Firestore quota limit reached. Try again later.';
//     if (code === 'unavailable') return 'Cloud database is temporarily unavailable. Check your internet connection.';
//     if (msg.includes('Failed to fetch')) return 'Could not connect to the backend server. Check your internet or retry.';
//     if (msg.includes('Illegal constructor')) return 'Browser blocked an optional API (notifications). Core vault actions still work.';
//     if (err?.name === 'OperationError') return 'Decryption failed: wrong key, tampered file, or mismatched Capsule ID.';
//     if (err?.name === 'NotAllowedError') return 'Action cancelled or blocked by browser permissions.';

//     return msg || 'Something went wrong. Please try again.';
//   }

//   private validateMobile(raw: string): boolean {
//     const digits = raw.replace(/\D/g, '');
//     return digits.length >= 10 && digits.length <= 15;
//   }

//   private registerPwaServiceWorker(): void {
//     if ('serviceWorker' in navigator) {
//       navigator.serviceWorker
//         .register('/firebase-messaging-sw.js', {
//           scope: '/firebase-cloud-messaging-push-scope',
//         })
//         .catch(() => {});
//     }
//   }

//   // --- WEBAUTHN PASSKEY PRF ---
//   async setupPasskeyPrf(): Promise<void> {
//     try {
//       const result = await this.advSecurity.derivePasskeyMasterKey(this.senderName || this.teamWorkspace);
//       this.zkKeyHex = result.keyHex;
//       this.passkeyStatus = 'Active (Hardware Passkey PRF)';
//       this.zkEncryptMetadata = true;
//       await this.refreshDecryptedLabels();
//       this.showToast('Passkey PRF unlocked — Zero-Knowledge metadata encryption enabled.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   private async refreshDecryptedLabels(): Promise<void> {
//     this.decryptedLabels.clear();
//     if (!this.zkKeyHex) return;
//     for (const r of this.records) {
//       if (r.zk_encrypted) {
//         try {
//           const doc_name = await this.advSecurity.decryptMetadataField(r.doc_name, this.zkKeyHex);
//           const recipient_name = await this.advSecurity.decryptMetadataField(r.recipient_name, this.zkKeyHex);
//           this.decryptedLabels.set(r.capsule_id, { doc_name, recipient_name });
//         } catch {
//           this.decryptedLabels.set(r.capsule_id, {
//             doc_name: '[Encrypted — Unlock Passkey]',
//             recipient_name: '[Encrypted]',
//           });
//         }
//       }
//     }
//     this.cdr.detectChanges();
//   }

//   getDisplayDocName(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.doc_name || rec.doc_name;
//   }

//   getDisplayRecipient(rec: RecordEntry): string {
//     return this.decryptedLabels.get(rec.capsule_id)?.recipient_name || rec.recipient_name;
//   }

//   get selectedFile(): File | null {
//     return this.selectedFiles[this.senderPreviewIndex] || this.selectedFiles[0] || null;
//   }

//   private getOrCreateDeviceId(): string {
//     try {
//       let id = localStorage.getItem('cipherlock_device_id');
//       if (!id) {
//         id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
//         localStorage.setItem('cipherlock_device_id', id);
//       }
//       return id;
//     } catch {
//       return `dev_ram_${Date.now().toString(36)}`;
//     }
//   }

//   get deviceHint(): string {
//     try {
//       const ua = (globalThis.navigator as Navigator).userAgent;
//       const os = /Android/i.test(ua)
//         ? 'Android'
//         : /iPhone|iPad/i.test(ua)
//         ? 'iOS'
//         : /Win/i.test(ua)
//         ? 'Windows'
//         : /Mac/i.test(ua)
//         ? 'macOS'
//         : 'Linux';
//       const browser = /Edg/i.test(ua)
//         ? 'Edge'
//         : /Chrome/i.test(ua)
//         ? 'Chrome'
//         : /Firefox/i.test(ua)
//         ? 'Firefox'
//         : /Safari/i.test(ua)
//         ? 'Safari'
//         : 'Browser';
//       const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
//       return `${os} ${browser}${tz ? ' • ' + tz : ''}`;
//     } catch {
//       return 'Web Browser';
//     }
//   }

//   private async triggerLocalNotification(title: string, body: string): Promise<void> {
//     if (!('Notification' in window) || Notification.permission !== 'granted') return;
//     try {
//       if ('serviceWorker' in navigator) {
//         const fcmReg = await navigator.serviceWorker.getRegistration(
//           '/firebase-cloud-messaging-push-scope'
//         );
//         const reg = fcmReg || (await navigator.serviceWorker.ready);
//         await reg.showNotification(title, { body, icon: '/favicon.ico' });
//         return;
//       }
//       if (!/Android/i.test((globalThis.navigator as Navigator).userAgent)) {
//         new Notification(title, { body });
//       }
//     } catch {
//       // Never interrupt main vault flow
//     }
//   }

//   enablePushAlerts(): void {
//     if (!('Notification' in window)) {
//       this.showToast('Push notifications are not supported by this browser.', 'info');
//       return;
//     }
//     Notification.requestPermission()
//       .then((perm) => {
//         if (perm === 'granted') {
//           this.showToast('Live browser alerts enabled!', 'success');
//           this.triggerLocalNotification(
//             'CipherLock Alerts Active',
//             'You will be notified on opens & blocked attempts.'
//           );
//         } else {
//           this.showToast('Notification permission denied.', 'error');
//         }
//       })
//       .catch(() => {
//         this.showToast('Could not request notification permission.', 'error');
//       });
//   }

//   showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
//     const id = ++this.toastCounter;
//     this.toasts.push({ id, text, type });
//     if (this.toasts.length > 5) {
//       this.toasts.shift();
//     }
//     this.cdr.detectChanges();
//     setTimeout(() => {
//       this.toasts = this.toasts.filter((t) => t.id !== id);
//       this.cdr.detectChanges();
//     }, 4500);
//   }

//   dismissToast(id: number): void {
//     this.toasts = this.toasts.filter((t) => t.id !== id);
//   }

//   getEffectiveStatus(rec: RecordEntry): 'Active' | 'Opened' | 'Revoked' | 'Expired' {
//     if (rec.status === 'Revoked') return 'Revoked';
//     if (rec.status === 'Expired') return 'Expired';
//     const expMs = new Date(rec.expires_at).getTime();
//     if (Number.isNaN(expMs) || expMs <= this.nowMs) return 'Expired';
//     return rec.status;
//   }

//   getDeliveryStageLabel(rec: RecordEntry): string {
//     if (rec.status === 'Revoked') return 'Burned';
//     if (rec.status === 'Opened' || rec.delivery_stage === 'opened') return 'Opened / Burned';
//     if (rec.delivery_stage === 'pulled') return 'Pulled into RAM';
//     return 'Queued';
//   }

//   get activeCapsules(): RecordEntry[] {
//     return this.records.filter(
//       (r) => this.getEffectiveStatus(r) === 'Active' || this.getEffectiveStatus(r) === 'Opened'
//     );
//   }

//   get expiredCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Expired');
//   }

//   get revokedCapsules(): RecordEntry[] {
//     return this.records.filter((r) => this.getEffectiveStatus(r) === 'Revoked');
//   }

//   get totalBlockedAttempts(): number {
//     return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
//   }

//   get burnReceiptsCount(): number {
//     return this.records.filter((r) => !!r.burn_receipt).length;
//   }

//   get blockedAlerts(): RecordEntry[] {
//     return this.records.filter((r) => (r.blocked_attempts || 0) > 0);
//   }

//   get securityIncidents(): SecurityIncident[] {
//     const incidents: SecurityIncident[] = [];
//     for (const rec of this.records) {
//       const blockedEvents = (rec.audit_trail || []).filter((e) =>
//         (e.event || '').toLowerCase().includes('blocked')
//       );
//       if (blockedEvents.length > 0) {
//         for (const ev of blockedEvents) {
//           incidents.push({
//             capsule_id: rec.capsule_id,
//             doc_name: this.getDisplayDocName(rec),
//             recipient_name: this.getDisplayRecipient(rec),
//             masked_mobile: rec.masked_mobile,
//             timestamp: ev.timestamp,
//             detail: ev.detail || 'Access blocked',
//             device_hint: ev.device_hint || '',
//           });
//         }
//       } else if ((rec.blocked_attempts || 0) > 0) {
//         incidents.push({
//           capsule_id: rec.capsule_id,
//           doc_name: this.getDisplayDocName(rec),
//           recipient_name: this.getDisplayRecipient(rec),
//           masked_mobile: rec.masked_mobile,
//           timestamp: rec.created_at,
//           detail: `${rec.blocked_attempts} unauthorized attempt(s) blocked`,
//         });
//       }
//     }
//     return incidents.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
//   }

//   get vaultHealthLabel(): string {
//     if (this.totalBlockedAttempts === 0) return 'Optimal';
//     if (this.totalBlockedAttempts <= 3) return 'Elevated';
//     return 'High Alert';
//   }

//   get filteredRecords(): RecordEntry[] {
//     const q = this.searchQuery.trim().toLowerCase();
//     return this.records.filter((r) => {
//       const eff = this.getEffectiveStatus(r).toLowerCase();
//       const matchesFilter = this.recordFilter === 'all' || eff === this.recordFilter;
//       if (!matchesFilter) return false;
//       if (!q) return true;
//       return (
//         this.getDisplayDocName(r).toLowerCase().includes(q) ||
//         this.getDisplayRecipient(r).toLowerCase().includes(q) ||
//         r.capsule_id.toLowerCase().includes(q) ||
//         (r.purpose_note || '').toLowerCase().includes(q) ||
//         (r.team_workspace || '').toLowerCase().includes(q)
//       );
//     });
//   }

//   isRecordExpired(rec: RecordEntry): boolean {
//     const s = this.getEffectiveStatus(rec);
//     return s === 'Revoked' || s === 'Expired';
//   }

//   getInitials(name: string): string {
//     if (!name || name.startsWith('[')) return 'ZK';
//     return name
//       .trim()
//       .split(/\s+/)
//       .slice(0, 2)
//       .map((part) => part[0]?.toUpperCase() || '')
//       .join('');
//   }

//   formatFileSize(bytes: number): string {
//     if (bytes < 1024) return `${bytes} B`;
//     if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
//     return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
//   }

//   getTimeLeftLabel(rec: RecordEntry): string {
//     const s = this.getEffectiveStatus(rec);
//     if (s === 'Revoked') return 'Revoked';
//     if (s === 'Expired') return 'Expired';
//     const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
//     if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired';
//     const totalSecs = Math.floor(diffMs / 1000);
//     const hrs = Math.floor(totalSecs / 3600);
//     const mins = Math.floor((totalSecs % 3600) / 60);
//     const secs = totalSecs % 60;
//     if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
//     if (hrs > 0) return `${hrs}h ${mins}m`;
//     return `${mins}m ${secs.toString().padStart(2, '0')}s`;
//   }

//   get viewerExpiresLabel(): string {
//     if (!this.openedExpiresAt) return 'Active';
//     const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
//     if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired';
//     const mins = Math.floor(diffMs / 60000);
//     return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
//   }

//   @HostListener('window:blur')
//   onWindowBlur(): void {
//     if (this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:focus')
//   onWindowFocus(): void {
//     this.isBlurred = false;
//   }

//   @HostListener('document:visibilitychange')
//   onVisibilityChange(): void {
//     if (document.hidden && this.isDecrypted) this.isBlurred = true;
//   }

//   @HostListener('window:beforeunload', ['$event'])
//   onBeforeUnload(event: BeforeUnloadEvent): void {
//     if (this.lastCplockFile) {
//       event.preventDefault();
//       event.returnValue = '';
//     }
//   }

//   @HostListener('document:keydown', ['$event'])
//   onKeyDown(event: KeyboardEvent): void {
//     if (!this.isDecrypted) return;
//     if (event.key === 'Escape') {
//       this.closeViewer();
//       this.showToast('Viewer closed & RAM wiped.', 'info');
//       return;
//     }
//     if (event.key === 'ArrowLeft' && this.isPdf) {
//       event.preventDefault();
//       this.prevPdfPage();
//       return;
//     }
//     if (event.key === 'ArrowRight' && this.isPdf) {
//       event.preventDefault();
//       this.nextPdfPage();
//       return;
//     }
//     if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
//       event.preventDefault();
//       this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
//     }
//   }

//   // --- MULTI-FILE PICKER & VALIDATION ---
//   private ingestSelectedFiles(rawFiles: FileList | File[]): void {
//     const incoming = Array.from(rawFiles);
//     if (incoming.length === 0) return;

//     const valid: File[] = [];
//     for (const f of incoming) {
//       if (f.size === 0) {
//         this.showToast(`Skipped "${f.name}" — file is empty (0 bytes).`, 'error');
//         continue;
//       }
//       if (f.size > this.MAX_FILE_BYTES) {
//         this.showToast(`Skipped "${f.name}" — exceeds 50 MB limit.`, 'error');
//         continue;
//       }
//       valid.push(f);
//     }

//     if (valid.length === 0) return;
//     if (incoming.length > 5) {
//       this.showToast('Maximum 5 files per bundle — kept the first 5.', 'info');
//     }

//     this.selectedFiles = valid.slice(0, 5);
//     this.senderPreviewIndex = 0;
//     this.buildSenderPreview(this.selectedFiles[0]);
//   }

//   triggerFileInput(): void {
//     this.fileInput?.nativeElement?.click();
//   }

//   onFileSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files) {
//       this.ingestSelectedFiles(input.files);
//       input.value = '';
//     }
//   }

//   onDragOver(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = true;
//   }

//   onDragLeave(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//   }

//   onDrop(event: DragEvent): void {
//     event.preventDefault();
//     this.isDragOver = false;
//     if (event.dataTransfer?.files) {
//       this.ingestSelectedFiles(event.dataTransfer.files);
//     }
//   }

//   selectSenderPreviewFile(index: number): void {
//     this.senderPreviewIndex = index;
//     const f = this.selectedFiles[index];
//     if (f) this.buildSenderPreview(f);
//   }

//   removeSelectedFile(index: number): void {
//     this.selectedFiles.splice(index, 1);
//     if (this.selectedFiles.length === 0) {
//       this.clearSenderPreview();
//       return;
//     }
//     this.senderPreviewIndex = Math.min(this.senderPreviewIndex, this.selectedFiles.length - 1);
//     this.buildSenderPreview(this.selectedFiles[this.senderPreviewIndex]);
//   }

//   private clearSenderPreview(): void {
//     if (this.senderPreviewImageUrl) {
//       try { URL.revokeObjectURL(this.senderPreviewImageUrl); } catch {}
//       this.senderPreviewImageUrl = '';
//     }
//     this.senderPreviewKind = 'none';
//     this.senderPreviewText = '';
//     this.senderPreviewLoading = false;
//   }

//   async buildSenderPreview(file: File): Promise<void> {
//     this.clearSenderPreview();
//     this.senderPreviewLoading = true;
//     const nameLower = file.name.toLowerCase();

//     try {
//       if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nameLower)) {
//         this.senderPreviewImageUrl = URL.createObjectURL(file);
//         this.senderPreviewKind = 'image';
//         return;
//       }

//       if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.senderPreviewKind = 'pdf';
//         this.cdr.detectChanges();
//         const buf = await file.arrayBuffer();
//         const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
//         try {
//           const doc = await loadingTask.promise;
//           const page = await doc.getPage(1);
//           const canvas = this.senderPreviewCanvas?.nativeElement;
//           if (canvas) {
//             const vp0 = page.getViewport({ scale: 1 });
//             const scale = Math.min(280 / vp0.width, 1.0);
//             const vp = page.getViewport({ scale });
//             canvas.width = Math.floor(vp.width);
//             canvas.height = Math.floor(vp.height);
//             const ctx = canvas.getContext('2d');
//             if (ctx) await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//           }
//         } finally {
//           loadingTask.destroy().catch(() => {});
//         }
//         return;
//       }

//       if (nameLower.endsWith('.docx') || file.type.includes('wordprocessingml')) {
//         const buf = await file.arrayBuffer();
//         const res = await mammoth.extractRawText({ arrayBuffer: buf });
//         this.senderPreviewText = (res.value || '(Empty Word document)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || file.type.includes('spreadsheet')) {
//         const buf = await file.arrayBuffer();
//         const wb = XLSX.read(buf, { type: 'array' });
//         const first = wb.SheetNames[0];
//         const rows = first ? XLSX.utils.sheet_to_json<string[]>(wb.Sheets[first], { header: 1 }) : [];
//         this.senderPreviewText =
//           rows
//             .slice(0, 14)
//             .map((r) => r.map((c) => String(c ?? '')).join(' | '))
//             .join('\n') || '(Empty spreadsheet)';
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       if (file.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         const txt = await file.text();
//         this.senderPreviewText = (txt || '(Empty file)').slice(0, 700);
//         this.senderPreviewKind = 'text';
//         return;
//       }

//       this.senderPreviewKind = 'none';
//     } catch {
//       this.senderPreviewKind = 'none';
//     } finally {
//       this.senderPreviewLoading = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private async packFilesIntoSingleFile(files: File[]): Promise<File> {
//     if (files.length === 1) return files[0];
//     const items: { name: string; mimeType: string; base64: string }[] = [];
//     for (const f of files) {
//       const buf = new Uint8Array(await f.arrayBuffer());
//       let bin = '';
//       for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
//       items.push({
//         name: f.name,
//         mimeType: f.type || 'application/octet-stream',
//         base64: btoa(bin),
//       });
//     }
//     const bundleJson = JSON.stringify({
//       __cipherlock_bundle__: true,
//       sender_name: this.senderName.trim() || 'CipherLock Sender',
//       files: items,
//     });
//     return new File([bundleJson], `Bundle_${files.length}_files.cpbundle.json`, {
//       type: 'application/json',
//     });
//   }

//   async copyText(value: string, label = 'Capsule ID'): Promise<void> {
//     try {
//       await navigator.clipboard.writeText(value);
//       this.showToast(`${label} copied: ${value}`, 'success');
//     } catch {
//       this.showToast(`Could not copy ${label} automatically. Copy it manually.`, 'error');
//     }
//   }

//   toggleAuditTrail(capsuleId: string): void {
//     this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
//   }

//   jumpToRecordAudit(capsuleId: string): void {
//     this.activeTab = 'records';
//     this.recordFilter = 'all';
//     this.searchQuery = capsuleId;
//     this.expandedAuditId = capsuleId;
//   }

//   // --- TAB 1: LOCK & SEND ---
//   async lockAndSend(): Promise<void> {
//     if (this.selectedFiles.length === 0) {
//       this.showToast('Please select 1–5 files first.', 'error');
//       return;
//     }
//     if (!this.recipientName.trim()) {
//       this.showToast('Please enter the recipient name.', 'error');
//       return;
//     }
//     if (!this.validateMobile(this.mobile)) {
//       this.showToast('Please enter a valid 10-digit recipient mobile number.', 'error');
//       return;
//     }
//     if (this.capsulePin.trim() && !/^\d{4}$/.test(this.capsulePin.trim())) {
//       this.showToast('Optional Capsule PIN must be exactly 4 digits.', 'error');
//       return;
//     }
//     if ((this.timeWindowStart && !this.timeWindowEnd) || (!this.timeWindowStart && this.timeWindowEnd)) {
//       this.showToast('Set both Open From and Open Until times, or leave both blank.', 'error');
//       return;
//     }

//     this.isLocking = true;
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'sending';
//     this.showToast('Encrypting with AES-256-GCM split-key envelope in RAM...', 'info');

//     try {
//       const fileCount = this.selectedFiles.length;
//       const packedFile = await this.packFilesIntoSingleFile(this.selectedFiles);
//       const originalName =
//         fileCount === 1
//           ? this.selectedFiles[0].name
//           : `Folder Bundle (${fileCount} files): ${this.selectedFiles[0].name}`;
//       const senderDisplay = this.senderName.trim() || this.teamWorkspace || 'CipherLock Sender';
//       const recipientName = this.recipientName.trim();
//       const recipientMobile = this.mobile.trim();
//       const purpose = this.purposeNote.trim() || 'Shared document';
//       const isOneTime = this.oneTimeView;
//       const pinValue = this.capsulePin.trim();
//       const pinHash = pinValue ? await this.cryptoService.hashText(pinValue) : '';
//       const shouldZk = this.zkEncryptMetadata && !!this.zkKeyHex;

//       const split = await this.cryptoService.encryptAndSplit(
//         packedFile,
//         recipientName,
//         recipientMobile,
//         purpose,
//         this.ttlMinutes
//       );

//       // Register capsule in Rust RAM FIRST so we have the real capsule_id before signing/tagging
//       const res = await this.fetchWithTimeout(`${this.API_URL}/api/capsules`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({
//           doc_name: originalName,
//           recipient_name: recipientName,
//           masked_mobile: split.maskedMobile,
//           allowed_mobile_hash: split.mobileHash,
//           purpose_note: purpose,
//           half_b: split.halfBHex,
//           ttl_minutes: Number(this.ttlMinutes) || 60,
//           one_time_view: isOneTime,
//           pin_hash: pinHash || undefined,
//           time_window_start: this.timeWindowStart || undefined,
//           time_window_end: this.timeWindowEnd || undefined,
//           quorum_required: Number(this.quorumRequired) || 1,
//         }),
//       });

//       if (!res.ok) {
//         const msg = await this.readErrorText(res, 'Backend rejected capsule creation');
//         throw new Error(msg);
//       }

//       const data = await res.json();
//       if (!data?.capsule_id) {
//         throw new Error('Backend returned an invalid response (missing Capsule ID).');
//       }
//       const capsuleId = data.capsule_id;

//       // Compute honest SHA-256 capsule integrity tag bound to the REAL capsuleId
//       const integrityTag = await this.advSecurity.buildCapsuleIntegrityTag(capsuleId, split.mobileHash);
//       const halfBBackup = await this.advSecurity.wrapHalfB(split.halfBHex, split.mobileHash, capsuleId);

//       const parsedEnvelope = JSON.parse(split.envelopeJson);
//       parsedEnvelope.sender_name = senderDisplay;
//       parsedEnvelope.capsule_id = capsuleId;
//       parsedEnvelope.pq_hybrid_tag = integrityTag;
//       parsedEnvelope.sender_sig = await this.cryptoService.hashText(
//         `${capsuleId}|${senderDisplay}|${originalName}|${split.mobileHash}|${integrityTag}`
//       );
//       const signedEnvelopeJson = JSON.stringify(parsedEnvelope);

//       const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 40);
//       this.lastCapsuleId = capsuleId;
//       this.lastPqTag = integrityTag;
//       this.lastRecipientLabel = `${recipientName} (${split.maskedMobile})`;
//       this.lastCplockFile = new File([signedEnvelopeJson], `${safeName}_${capsuleId}.cplock`, {
//         type: 'application/octet-stream',
//       });

//       if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//       this.shareAutoClearTimeout = setTimeout(() => {
//         this.clearLastShare();
//         this.showToast('In-memory .cplock cleared after 5 minutes for hygiene.', 'info');
//       }, 5 * 60 * 1000);

//       this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}&auto=inbox`;
//       this.shareMessageText =
//         `Protected document shared via CipherLock by ${senderDisplay}.\n` +
//         `Capsule ID: ${capsuleId}\n` +
//         (pinValue ? `Requires 4-digit PIN (shared separately).\n` : '') +
//         `Open securely with your mobile OTP:\n${this.shareLink}`;

//       const storedDocName = shouldZk
//         ? await this.advSecurity.encryptMetadataField(originalName, this.zkKeyHex)
//         : originalName;
//       const storedRecipient = shouldZk
//         ? await this.advSecurity.encryptMetadataField(recipientName, this.zkKeyHex)
//         : recipientName;

//       this.selectedFiles = [];
//       this.clearSenderPreview();
//       this.recipientName = '';
//       this.mobile = '';
//       this.purposeNote = '';
//       this.capsulePin = '';
//       this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');

//       this.ledgerService
//         .saveRecord({
//           capsule_id: capsuleId,
//           owner_device_id: this.deviceId,
//           doc_name: storedDocName,
//           zk_encrypted: shouldZk,
//           file_count: fileCount,
//           sender_name: senderDisplay,
//           team_workspace: this.teamWorkspace,
//           recipient_name: storedRecipient,
//           masked_mobile: split.maskedMobile,
//           purpose_note: purpose,
//           status: 'Active',
//           delivery_stage: 'queued',
//           open_count: 0,
//           blocked_attempts: 0,
//           one_time_view: isOneTime,
//           pin_protected: !!pinHash,
//           pin_hash: pinHash || undefined,
//           pq_hybrid_tag: integrityTag,
//           half_b_backup: halfBBackup,
//           reading_timer_secs: Number(this.readingTimerSecs) || 0,
//           time_window_start: this.timeWindowStart || undefined,
//           time_window_end: this.timeWindowEnd || undefined,
//           quorum_required: Number(this.quorumRequired) || 1,
//           quorum_approvals: 0,
//           expires_at: data.expires_at,
//           created_at: new Date().toISOString(),
//         })
//         .then(() =>
//           this.inboxRelay.sendToInbox(
//             {
//               capsule_id: capsuleId,
//               doc_name: originalName,
//               file_count: fileCount,
//               sender_name: senderDisplay,
//               recipient_name: recipientName,
//               masked_mobile: split.maskedMobile,
//               recipient_mobile_hash: split.mobileHash,
//               purpose_note: purpose,
//               pin_protected: !!pinHash,
//               expires_at: data.expires_at,
//             },
//             signedEnvelopeJson
//           )
//         )
//         .then(() => {
//           this.inboxDeliveryStatus = 'delivered';
//           return this.ledgerService.appendAuditEvent(
//             capsuleId,
//             'Delivered to Inbox',
//             `Encrypted chunks queued (${integrityTag})`,
//             this.deviceHint
//           );
//         })
//         .then(() => this.loadRecords())
//         .catch((err) => {
//           this.inboxDeliveryStatus = 'failed';
//           this.showToast(`Inbox relay warning: ${this.humanizeError(err)}`, 'error');
//           this.cdr.detectChanges();
//         });
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//       this.inboxDeliveryStatus = 'idle';
//     } finally {
//       this.isLocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async notifyCipherLockRecipient(): Promise<void> {
//     if (!this.lastCapsuleId) return;
//     if (this.inboxDeliveryStatus === 'sending') {
//       this.showToast('Still delivering encrypted capsule to recipient Inbox...', 'info');
//       return;
//     }
//     if (this.inboxDeliveryStatus === 'failed') {
//       this.showToast('Inbox delivery failed earlier. Use Share via Device Apps or Download.', 'error');
//       return;
//     }
//     await this.copyShareMessage();
//     this.shareHint = `Delivered to ${this.lastRecipientLabel}'s CipherLock Inbox! Share the copied magic link.`;
//     this.cdr.detectChanges();
//   }

//   async shareViaApp(): Promise<void> {
//     if (!this.lastCplockFile) return;
//     this.shareHint = '';

//     const nav = globalThis.navigator as any;
//     if (typeof nav.share !== 'function') {
//       await this.copyShareMessage();
//       this.shareHint = 'Your browser does not support native app sharing — magic link copied instead.';
//       return;
//     }

//     const shareName = this.lastCplockFile.name.endsWith('.txt')
//       ? this.lastCplockFile.name
//       : `${this.lastCplockFile.name}.txt`;

//     const shareableFile = new File([this.lastCplockFile], shareName, { type: 'text/plain' });
//     const canShareFile =
//       typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

//     const payload = canShareFile
//       ? {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//           files: [shareableFile],
//         }
//       : {
//           title: `CipherLock Capsule (${this.lastCapsuleId})`,
//           text: this.shareMessageText,
//         };

//     try {
//       await nav.share(payload);
//     } catch (err: any) {
//       if (err?.name === 'AbortError') return;
//       this.showToast(`Share error: ${this.humanizeError(err)}`, 'error');
//       this.shareHint = `Browser blocked share sheet (${err?.name || 'Error'}). Open in Android Chrome (not WhatsApp browser).`;
//     }
//   }

//   downloadLastCplock(): void {
//     if (!this.lastCplockFile) return;
//     try {
//       const url = URL.createObjectURL(this.lastCplockFile);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = this.lastCplockFile.name;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   async copyShareMessage(): Promise<void> {
//     if (!this.shareMessageText) return;
//     try {
//       await navigator.clipboard.writeText(this.shareMessageText);
//       this.copiedShare = true;
//       this.showToast('Magic link & Capsule ID copied!', 'success');
//       setTimeout(() => (this.copiedShare = false), 2500);
//     } catch {
//       this.showToast('Could not copy automatically. Long-press or select the ID manually.', 'error');
//     }
//   }

//   clearLastShare(): void {
//     if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
//     this.lastCplockFile = null;
//     this.lastPqTag = '';
//     this.lastRecipientLabel = '';
//     this.shareMessageText = '';
//     this.shareLink = '';
//     this.shareHint = '';
//     this.copiedShare = false;
//     this.inboxDeliveryStatus = 'idle';
//   }

//   // --- TAB 2: MY RECORDS ---
//   async loadRecords(): Promise<void> {
//     this.isLoadingRecords = true;
//     try {
//       const firestoreList = await this.ledgerService.loadAllRecords(this.deviceId);
//       this.inboxRelay.cleanupExpiredInbox().catch(() => {});
//       try {
//         const res = await this.fetchWithTimeout(`${this.API_URL}/api/records`, {}, 12000);
//         if (res.ok) {
//           const ramList: RecordEntry[] = await res.json();
//           const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));
//           for (const rec of firestoreList) {
//             const live = ramMap.get(rec.capsule_id);
//             if (live) {
//               if (live.burn_receipt && !rec.burn_receipt) {
//                 await this.ledgerService.saveBurnReceipt(
//                   rec.capsule_id,
//                   live.status === 'Revoked' ? 'Revoked' : 'Expired',
//                   live.burn_receipt
//                 );
//                 rec.burn_receipt = live.burn_receipt;
//                 rec.status = live.status;
//               }
//               rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
//               rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
//             }
//           }
//         }
//       } catch {
//         // Render may be sleeping — Firestore ledger still loads cleanly
//       }
//       this.records = firestoreList;
//       await this.refreshDecryptedLabels();
//     } catch (err: any) {
//       this.showToast(`Could not load records: ${this.humanizeError(err)}`, 'error');
//     } finally {
//       this.isLoadingRecords = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async extendCapsuleTimer(rec: RecordEntry, minutes = 30): Promise<void> {
//     const baseMs = Math.max(Date.now(), new Date(rec.expires_at).getTime());
//     const newExpires = new Date(baseMs + minutes * 60_000).toISOString();
//     try {
//       await this.ledgerService.extendExpiry(rec.capsule_id, newExpires, minutes);
//       this.fetchWithTimeout(`${this.API_URL}/api/capsules/${rec.capsule_id}/extend`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ add_minutes: minutes }),
//       }, 10000).catch(() => {});
//       rec.expires_at = newExpires;
//       this.showToast(`Extended ${rec.capsule_id} by +${minutes} min.`, 'success');
//       await this.loadRecords();
//     } catch (err: any) {
//       this.showToast(`Could not extend timer: ${this.humanizeError(err)}`, 'error');
//     }
//   }

//   async revokeCapsule(capsuleId: string): Promise<void> {
//     try {
//       let receipt: BurnReceipt;
//       try {
//         const res = await this.fetchWithTimeout(
//           `${this.API_URL}/api/capsules/${capsuleId}/revoke`,
//           { method: 'POST' },
//           15000
//         );
//         receipt = res.ok
//           ? await res.json()
//           : {
//               capsule_id: capsuleId,
//               destroyed_at: new Date().toISOString(),
//               reason: 'Manually revoked (RAM already cleared)',
//             };
//       } catch {
//         receipt = {
//           capsule_id: capsuleId,
//           destroyed_at: new Date().toISOString(),
//           reason: 'Manually revoked (backend offline / RAM cleared)',
//         };
//       }

//       this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
//       if (!receipt.signature) {
//         receipt.signature = await this.advSecurity.computeReceiptDigest(JSON.stringify(receipt));
//       }
//       await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
//       await this.loadRecords();
//       this.showToast(`Capsule ${capsuleId} revoked & burn receipt signed.`, 'success');
//     } catch (err: any) {
//       this.showToast(`Failed to revoke capsule: ${this.humanizeError(err)}`, 'error');
//     }
//   }

//   viewReceipt(rec: RecordEntry): void {
//     if (!rec.burn_receipt) return;
//     try {
//       const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `burn-receipt-${rec.capsule_id}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   // --- TAB 3: OPEN A FILE ---
//   async checkMyInbox(): Promise<void> {
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Enter a valid 10-digit mobile number first to check your Inbox.', 'error');
//       return;
//     }
//     this.isLoadingInbox = true;
//     this.inboxStatus = '';
//     try {
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
//       this.inboxStatus = this.inboxItems.length
//         ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
//         : 'No locked capsules found for this mobile number.';
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isLoadingInbox = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async selectInboxItem(item: InboxItem): Promise<void> {
//     if (this.isFetchingChunks) return;
//     this.openCapsuleId = item.capsule_id;
//     this.isFetchingChunks = true;
//     this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
//     this.inboxStatus = '';
//     try {
//       this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
//         item.capsule_id,
//         item.total_chunks,
//         (loaded, total) => {
//           this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
//           this.cdr.detectChanges();
//         }
//       );
//       this.selectedCplockFile = new File(
//         [this.inboxEnvelopeJson],
//         `${item.doc_name}_${item.capsule_id}.cplock`,
//         { type: 'application/octet-stream' }
//       );
//       await this.ledgerService.markPulledIntoRam(item.capsule_id, this.deviceHint);
//       this.inboxStatus = `Loaded "${item.doc_name}" into RAM — verify OTP${item.pin_protected ? ' & PIN' : ''} below.`;
//       this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isFetchingChunks = false;
//       this.chunkProgressText = '';
//       this.cdr.detectChanges();
//     }
//   }

//   onCplockSelected(event: Event): void {
//     const input = event.target as HTMLInputElement;
//     if (input.files && input.files.length > 0) {
//       const f = input.files[0];
//       if (f.size === 0) {
//         this.showToast('Selected capsule file is empty.', 'error');
//         return;
//       }
//       this.selectedCplockFile = f;
//       const match = f.name.match(/(cp_[a-zA-Z0-9]+)/);
//       if (match && !this.openCapsuleId.trim()) {
//         this.openCapsuleId = match[1];
//       }
//     }
//   }

//   async requestOtp(): Promise<void> {
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Enter a valid 10-digit mobile number first.', 'error');
//       return;
//     }
//     this.isSendingOtp = true;
//     this.otpStatus = '';
//     try {
//       await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
//       this.otpSent = true;
//       this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
//       this.showToast('OTP sent via SMS.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//       this.otpSent = false;
//     } finally {
//       this.isSendingOtp = false;
//       this.cdr.detectChanges();
//     }
//   }

//   private isWithinTimeWindow(start?: string, end?: string): boolean {
//     if (!start || !end) return true;
//     const now = new Date();
//     const cur = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
//     return cur >= start && cur <= end;
//   }

//   private startDeadManTimer(seconds: number): void {
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = seconds;
//     if (seconds <= 0) return;
//     this.deadManInterval = setInterval(() => {
//       this.deadManSecondsLeft -= 1;
//       if (this.deadManSecondsLeft <= 0) {
//         this.closeViewer();
//         this.showToast('Dead-Man Reading Timer expired — RAM wiped automatically.', 'info');
//       }
//       this.cdr.detectChanges();
//     }, 1000);
//   }

//   async unlockAndView(): Promise<void> {
//     if (!this.openCapsuleId.trim()) {
//       this.showToast('Please enter the Capsule ID.', 'error');
//       return;
//     }
//     if (!this.validateMobile(this.openMobile)) {
//       this.showToast('Please enter a valid 10-digit mobile number.', 'error');
//       return;
//     }
//     if (!this.selectedCplockFile) {
//       this.showToast('Load the capsule from your Inbox or select the .cplock / .txt file.', 'error');
//       return;
//     }
//     if (!this.otpSent || !/^\d{6}$/.test(this.otpCode.trim())) {
//       this.showToast('Request and enter the valid 6-digit SMS OTP first.', 'error');
//       return;
//     }

//     const capsuleId = this.openCapsuleId.trim();
//     this.isUnlocking = true;
//     this.closeViewer();

//     try {
//       const matchedRec =
//         this.records.find((r) => r.capsule_id === capsuleId) ||
//         (await this.ledgerService.getRecordById(capsuleId));

//       if (matchedRec && this.getEffectiveStatus(matchedRec) === 'Revoked') {
//         throw new Error('This capsule was revoked by the sender and permanently burned.');
//       }
//       if (matchedRec && this.getEffectiveStatus(matchedRec) === 'Expired') {
//         throw new Error('This capsule has expired and its unlock key was purged.');
//       }

//       if (matchedRec && !this.isWithinTimeWindow(matchedRec.time_window_start, matchedRec.time_window_end)) {
//         await this.ledgerService.incrementBlocked(capsuleId, 'Outside allowed business-hours window', this.deviceHint).catch(() => {});
//         this.showToast(`Blocked: allowed only between ${matchedRec.time_window_start} and ${matchedRec.time_window_end}.`, 'error');
//         return;
//       }

//       if (matchedRec?.bound_device_id && matchedRec.bound_device_id !== this.deviceId) {
//         await this.ledgerService.incrementBlocked(capsuleId, 'Second device blocked (device-bound session)', this.deviceHint).catch(() => {});
//         this.triggerLocalNotification('Blocked Attempt', `Second device tried to open ${capsuleId}`);
//         this.showToast('Access blocked: this capsule is bound to the first unlocked device.', 'error');
//         return;
//       }

//       let enteredPinHash = '';
//       if (matchedRec?.pin_protected && matchedRec.pin_hash) {
//         if (!this.openPin.trim()) {
//           this.showToast('This capsule requires a 4-digit PIN from the sender.', 'error');
//           return;
//         }
//         enteredPinHash = await this.cryptoService.hashText(this.openPin.trim());
//         if (enteredHashCheck(enteredPinHash, matchedRec.pin_hash)) {
//           await this.ledgerService.incrementBlocked(capsuleId, 'Incorrect 4-digit Capsule PIN', this.deviceHint).catch(() => {});
//           this.showToast('Incorrect 4-digit PIN. Access denied.', 'error');
//           return;
//         }
//       }

//       const envelopeJson = await this.selectedCplockFile.text();
//       let envelopeMeta: any;
//       try {
//         envelopeMeta = JSON.parse(envelopeJson);
//       } catch {
//         throw new Error('The selected file is not a valid CipherLock (.cplock) capsule.');
//       }

//       const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode.trim());
//       const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
//       let halfBHex = '';

//       // Primary: Rust RAM relay (enforces PIN, IST time window, device lock & 2-of-N quorum)
//       try {
//         const res = await this.fetchWithTimeout(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
//           method: 'POST',
//           headers: { 'Content-Type': 'application/json' },
//           body: JSON.stringify({
//             mobile_hash: mobileHash,
//             firebase_id_token: idToken,
//             pin_hash: enteredPinHash || undefined,
//             device_id: this.deviceId,
//             client_time: new Date().toISOString(),
//           }),
//         });

//         // Handle 2-of-N Quorum intermediate approval (HTTP 202 Accepted)
//         if (res.status === 202) {
//           const quorumData = await res.json().catch(() => ({}));
//           const approvals = quorumData?.quorum_approvals ?? 1;
//           const required = quorumData?.quorum_required ?? (matchedRec?.quorum_required || 2);
//           await this.ledgerService.addQuorumApproval(capsuleId, this.deviceHint).catch(() => {});
//           this.showToast(
//             `Approval ${approvals}/${required} recorded! Waiting for a second mobile number OTP to unlock.`,
//             'info'
//           );
//           await this.loadRecords();
//           return;
//         }

//         if (res.ok) {
//           const unlockData = await res.json();
//           halfBHex = unlockData?.half_b || '';
//         } else if (res.status === 404 && matchedRec?.half_b_backup) {
//           // Render slept/restarted: fall back seamlessly to PBKDF2+AES-GCM wrapped Half B backup
//           halfBHex = await this.advSecurity.unwrapHalfB(matchedRec.half_b_backup, mobileHash, capsuleId);
//           this.showToast('Recovered key from encrypted backup after relay restart.', 'info');
//         } else {
//           const msg = await this.readErrorText(res, 'Access denied');
//           await this.ledgerService.incrementBlocked(capsuleId, msg, this.deviceHint).catch(() => {});
//           this.triggerLocalNotification('Blocked Attempt', `Unauthorized access blocked on ${capsuleId}`);
//           await this.loadRecords();
//           throw new Error(msg);
//         }
//       } catch (netErr: any) {
//         if (matchedRec?.half_b_backup && this.getEffectiveStatus(matchedRec) !== 'Revoked') {
//           halfBHex = await this.advSecurity.unwrapHalfB(matchedRec.half_b_backup, mobileHash, capsuleId);
//           this.showToast('Backend unreachable — recovered key from encrypted backup.', 'info');
//         } else {
//           throw netErr;
//         }
//       }

//       if (!halfBHex) {
//         throw new Error('Could not retrieve a valid unlock key (capsule may have expired or been revoked).');
//       }

//       const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, halfBHex);
//       const masked = this.cryptoService.maskMobile(this.openMobile);
//       await this.ledgerService.markOpened(capsuleId, masked, this.deviceHint, this.deviceId).catch(() => {});
//       this.triggerLocalNotification('Capsule Opened', `${decrypted.docName} opened by ${masked}`);

//       this.openedCapsuleId = capsuleId;
//       this.openedSenderName = envelopeMeta.sender_name || matchedRec?.sender_name || 'Verified Sender';
//       this.openedPqTag = envelopeMeta.pq_hybrid_tag || matchedRec?.pq_hybrid_tag || '';
//       this.openedExpiresAt = matchedRec?.expires_at || '';
//       this.openedViewCount = (matchedRec?.open_count || 0) + 1;
//       this.openedOneTime = !!matchedRec?.one_time_view;
//       this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
//       this.openPin = '';

//       if (decrypted.docName.endsWith('.cpbundle.json')) {
//         try {
//           const bundleText = await decrypted.blob.text();
//           const parsed = JSON.parse(bundleText);
//           if (!parsed.__cipherlock_bundle__ || !Array.isArray(parsed.files) || parsed.files.length === 0) {
//             throw new Error('Empty or invalid bundle structure.');
//           }
//           this.openedBundle = parsed.files.map((f: any) => {
//             const raw = atob(f.base64);
//             const bytes = new Uint8Array(raw.length);
//             for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
//             return {
//               name: f.name || 'document',
//               mimeType: f.mimeType || 'application/octet-stream',
//               blob: new Blob([bytes], { type: f.mimeType || 'application/octet-stream' }),
//             };
//           });
//           this.openedBundleIndex = 0;
//           this.openedDocName = this.openedBundle[0].name;
//           this.openedMimeType = this.openedBundle[0].mimeType;
//           this.currentOpenedBlob = this.openedBundle[0].blob;
//         } catch {
//           throw new Error('Failed to unpack the multi-file capsule bundle.');
//         }
//       } else {
//         this.openedBundle = [];
//         this.openedDocName = decrypted.docName;
//         this.openedMimeType = decrypted.mimeType;
//         this.currentOpenedBlob = decrypted.blob;
//       }

//       this.isDecrypted = true;
//       this.cdr.detectChanges();
//       if (this.currentOpenedBlob) await this.renderDecryptedBlob(this.currentOpenedBlob);
//       this.startLiveWatermarkRefresh();
//       this.startDeadManTimer(matchedRec?.reading_timer_secs || 0);
//       await this.loadRecords();
//       this.showToast('Document decrypted safely in RAM.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isUnlocking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   async switchOpenedBundleFile(index: number): Promise<void> {
//     const f = this.openedBundle[index];
//     if (!f) return;
//     this.openedBundleIndex = index;
//     this.openedDocName = f.name;
//     this.openedMimeType = f.mimeType;
//     this.currentOpenedBlob = f.blob;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     await this.renderDecryptedBlob(f.blob);
//   }

//   replySecurely(): void {
//     const targetName = this.openedSenderName || 'Original Sender';
//     const refId = this.openedCapsuleId;
//     this.closeViewer();
//     this.activeTab = 'send';
//     this.recipientName = targetName;
//     this.purposeNote = `Secure reply to ${refId}`;
//     this.showToast(`Ready to send an encrypted reply to ${targetName}.`, 'info');
//   }

//   private get liveWatermarkText(): string {
//     return `${this.currentRecipientLabel} • ${this.deviceHint} • ${new Date().toLocaleTimeString()}`;
//   }

//   private startLiveWatermarkRefresh(): void {
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     this.watermarkInterval = setInterval(() => {
//       if (!this.isDecrypted || !this.dynamicWatermark) return;
//       if (this.previewKind === 'pdf') this.renderPdfPage(this.pdfPage);
//       else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//       else if (this.previewKind === 'image' && this.currentImageBlob) this.drawImageCanvas(this.currentImageBlob);
//     }, 60_000);
//   }

//   private async renderDecryptedBlob(blob: Blob): Promise<void> {
//     const nameLower = this.openedDocName.toLowerCase();
//     try {
//       if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
//         this.previewKind = 'pdf';
//         this.isPdf = true;
//         const arrayBuffer = await blob.arrayBuffer();
//         this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//         this.pdfDoc = await this.pdfLoadingTask.promise;
//         this.pdfTotalPages = this.pdfDoc.numPages;
//         this.pdfPage = 1;
//         await this.renderPdfPage(this.pdfPage);
//         return;
//       }
//       if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
//         this.previewKind = 'image';
//         this.isPdf = false;
//         this.pdfTotalPages = 0;
//         this.currentImageBlob = blob;
//         this.drawImageCanvas(blob);
//         return;
//       }
//       if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
//         const result = await mammoth.extractRawText({ arrayBuffer: await blob.arrayBuffer() });
//         this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX: ${this.openedDocName}`);
//         return;
//       }
//       if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
//         const wb = XLSX.read(await blob.arrayBuffer(), { type: 'array' });
//         const lines: string[] = [];
//         for (const s of wb.SheetNames) {
//           lines.push(`=== Sheet: ${s} ===`);
//           for (const r of XLSX.utils.sheet_to_json<string[]>(wb.Sheets[s], { header: 1 })) {
//             lines.push(r.map((c) => String(c ?? '')).join('  |  '));
//           }
//         }
//         this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Sheet: ${this.openedDocName}`);
//         return;
//       }
//       if (blob.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
//         this.setupPaginatedText((await blob.text()) || '(Empty file)', `Text: ${this.openedDocName}`);
//         return;
//       }
//     } catch (err: any) {
//       this.showToast(`Preview fallback used: ${this.humanizeError(err)}`, 'info');
//     }
//     this.previewKind = 'fallback';
//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawFallbackCanvas(blob);
//   }

//   private setupPaginatedText(rawText: string, headerTitle: string): void {
//     const wrapped: string[] = [];
//     for (const rawLine of rawText.split(/\r?\n/)) {
//       if (rawLine.length <= 90) wrapped.push(rawLine);
//       else for (let i = 0; i < rawLine.length; i += 90) wrapped.push(rawLine.slice(i, i + 90));
//     }
//     this.textPages = [];
//     for (let i = 0; i < wrapped.length; i += 38) {
//       this.textPages.push([headerTitle, '─'.repeat(70), ...wrapped.slice(i, i + 38)]);
//     }
//     this.previewKind = 'text-pages';
//     this.isPdf = true;
//     this.pdfTotalPages = this.textPages.length || 1;
//     this.pdfPage = 1;
//     this.renderTextPage(1);
//   }

//   private renderTextPage(pageNum: number): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const lines = this.textPages[pageNum - 1] || [];
//     canvas.width = 800;
//     canvas.height = Math.max(420, lines.length * 22 + 50);
//     ctx.fillStyle = '#ffffff';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     lines.forEach((line, idx) => {
//       ctx.fillStyle = idx === 0 ? '#0B2545' : idx === 1 ? '#cbd5e1' : '#1e293b';
//       ctx.font = idx === 0 ? 'bold 14px Segoe UI' : '13px Consolas, monospace';
//       ctx.fillText(line, 24, 34 + idx * 22);
//     });
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   async renderPdfPage(pageNum: number): Promise<void> {
//     if (!this.pdfDoc) return;
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     this.isRenderingPage = true;
//     try {
//       const page = await this.pdfDoc.getPage(pageNum);
//       const baseVp = page.getViewport({ scale: 1 });
//       const scale = (Math.min(baseVp.width, 820) / baseVp.width) * 1.25;
//       const vp = page.getViewport({ scale });
//       canvas.width = Math.floor(vp.width);
//       canvas.height = Math.floor(vp.height);
//       await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
//       if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//       this.cdr.detectChanges();
//     } catch (err: any) {
//       this.showToast(`Could not render page ${pageNum}: ${this.humanizeError(err)}`, 'error');
//     } finally {
//       this.isRenderingPage = false;
//     }
//   }

//   async prevPdfPage(): Promise<void> {
//     if (this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
//     else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
//   }

//   private drawImageCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     const url = URL.createObjectURL(blob);
//     const img = new Image();
//     img.onload = () => {
//       try {
//         const w = Math.min(img.naturalWidth || 720, 760);
//         const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
//         canvas.width = w;
//         canvas.height = h;
//         ctx.drawImage(img, 0, 0, w, h);
//         if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
//         if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, w, h, this.liveWatermarkText);
//       } finally {
//         URL.revokeObjectURL(url);
//         this.cdr.detectChanges();
//       }
//     };
//     img.onerror = () => {
//       URL.revokeObjectURL(url);
//       this.showToast('Could not decode image bytes — showing safe fallback view.', 'error');
//       this.drawFallbackCanvas(blob);
//     };
//     img.src = url;
//   }

//   private drawFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;
//     canvas.width = 720;
//     canvas.height = 360;
//     ctx.fillStyle = '#0B2545';
//     ctx.fillRect(0, 0, canvas.width, canvas.height);
//     ctx.fillStyle = '#fff';
//     ctx.font = 'bold 20px Segoe UI';
//     ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);
//     ctx.fillStyle = '#cbd5e1';
//     ctx.font = '14px Segoe UI';
//     ctx.fillText(`Size: ${this.formatFileSize(blob.size)}`, 40, 168);
//     if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
//     this.cdr.detectChanges();
//   }

//   private applyWatermarkOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, text: string): void {
//     ctx.save();
//     ctx.globalAlpha = 0.22;
//     ctx.fillStyle = '#dc2626';
//     ctx.font = 'bold 15px Segoe UI, sans-serif';
//     ctx.translate(width / 2, height / 2);
//     ctx.rotate(-Math.PI / 6);
//     for (let y = -height; y < height; y += 84) {
//       for (let x = -width; x < width; x += 390) {
//         ctx.fillText(text, x, y);
//       }
//     }
//     ctx.restore();
//   }

//   closeViewer(): void {
//     const shouldAutoBurn = this.isDecrypted && this.openedOneTime && !!this.openedCapsuleId;
//     const burnId = this.openedCapsuleId;
//     if (this.watermarkInterval) clearInterval(this.watermarkInterval);
//     if (this.deadManInterval) clearInterval(this.deadManInterval);
//     this.deadManSecondsLeft = 0;
//     if (this.pdfLoadingTask) {
//       this.pdfLoadingTask.destroy().catch(() => {});
//       this.pdfLoadingTask = null;
//     }
//     this.pdfDoc = null;
//     this.textPages = [];
//     this.currentImageBlob = null;
//     this.currentOpenedBlob = null;
//     this.openedBundle = [];
//     this.isPdf = false;
//     this.isDecrypted = false;
//     this.isBlurred = false;
//     const canvas = this.viewerCanvas?.nativeElement;
//     canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);

//     if (shouldAutoBurn) {
//       this.inboxRelay.deleteFromInbox(burnId).catch(() => {});
//       this.ledgerService
//         .appendAuditEvent(burnId, 'Auto-Burned After Reading', 'Inbox chunks purged on close', this.deviceHint)
//         .catch(() => {});
//     }
//   }

//   printViaPangoShield(): void {
//     try {
//       const printWin = window.open('https://print.bharatonlinesafetyservices.com/user', '_blank', 'noopener');
//       if (!printWin) {
//         this.showToast('Popup blocked — allow popups for CipherLock to open PangoShield.', 'error');
//         return;
//       }
//       if (this.currentOpenedBlob) {
//         const blobToSend = this.currentOpenedBlob;
//         const docName = this.openedDocName;
//         setTimeout(() => {
//           try {
//             printWin.postMessage(
//               { type: 'CIPHERLOCK_RAM_HANDOFF', fileName: docName, mimeType: this.openedMimeType, blob: blobToSend },
//               'https://print.bharatonlinesafetyservices.com'
//             );
//           } catch {}
//         }, 1500);
//         this.showToast('Sent in-RAM document to PangoShield print queue.', 'success');
//       }
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   async panicRevokeAll(): Promise<void> {
//     if (!this.confirmPanic) {
//       this.confirmPanic = true;
//       setTimeout(() => (this.confirmPanic = false), 5000);
//       return;
//     }
//     this.confirmPanic = false;
//     this.isPanicRevoking = true;
//     try {
//       for (const rec of this.activeCapsules) await this.revokeCapsule(rec.capsule_id);
//       this.closeViewer();
//       this.clearLastShare();
//       this.showToast('Panic Revoke complete: all active keys & inbox capsules wiped.', 'success');
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     } finally {
//       this.isPanicRevoking = false;
//       this.cdr.detectChanges();
//     }
//   }

//   exportSecurityReport(): void {
//     try {
//       const report = {
//         exported_at: new Date().toISOString(),
//         workspace: this.teamWorkspace,
//         summary: {
//           active: this.activeCapsules.length,
//           expired: this.expiredCapsules.length,
//           revoked: this.revokedCapsules.length,
//           blocked_attempts: this.totalBlockedAttempts,
//           burn_receipts: this.burnReceiptsCount,
//           vault_health: this.vaultHealthLabel,
//         },
//         security_incidents: this.securityIncidents,
//         records: this.records,
//       };
//       const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `cipherlock-security-report-${new Date().toISOString().slice(0, 10)}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }

//   exportLedger(): void {
//     try {
//       const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
//       const url = URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 1000);
//     } catch (err: any) {
//       this.showToast(this.humanizeError(err), 'error');
//     }
//   }
// }

// function enteredHashCheck(entered: string, expected: string): boolean {
//   return entered !== expected;
// }






import {
  Component,
  OnInit,
  OnDestroy,
  HostListener,
  ViewChild,
  ElementRef,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as pdfjsLib from 'pdfjs-dist';
import * as mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { CryptoService } from './crypto.service';
import { AuthService } from './auth.service';
import {
  BurnReceipt,
  FirestoreLedgerService,
  RecordEntry,
} from './firestore-ledger.service';
import { InboxItem, InboxRelayService } from './inbox-relay.service';
import { AdvancedSecurityService } from './advanced-security.service';

pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface SecurityIncident {
  capsule_id: string;
  doc_name: string;
  recipient_name: string;
  masked_mobile: string;
  timestamp: string;
  detail: string;
  device_hint?: string;
}

interface BundleFile {
  name: string;
  mimeType: string;
  blob: Blob;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit, OnDestroy {
  private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';
  private readonly APP_BASE_URL = 'https://boss-lock-angular-frontend.krushanagawali9.workers.dev';
  private readonly MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB per file

  @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('senderPreviewCanvas') senderPreviewCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
  searchQuery = '';
  recordFilter: 'all' | 'active' | 'opened' | 'expired' | 'revoked' = 'all';
  isDragOver = false;

  teamWorkspace = 'Personal Vault';
  zkKeyHex = '';
  passkeyLabel = '';
  passkeyStatus = 'Locked (Metadata Plaintext)';

  nowMs = Date.now();
  private tickInterval: any;
  private watermarkInterval: any;
  private shareAutoClearTimeout: any;
  private deadManInterval: any;
  deadManSecondsLeft = 0;

  private deviceId = '';
  toasts: ToastMessage[] = [];
  private toastCounter = 0;

  // Tab 1: Send & Lock
  selectedFiles: File[] = [];
  senderPreviewIndex = 0;
  senderPreviewKind: 'none' | 'image' | 'pdf' | 'text' = 'none';
  senderPreviewImageUrl = '';
  senderPreviewText = '';
  senderPreviewLoading = false;

  senderName = '';
  recipientName = '';
  mobile = '';
  secondMobile = '';
  purposeNote = '';
  capsulePin = '';
  ttlMinutes = 60;
  readingTimerSecs = 90;
  timeWindowStart = '';
  timeWindowEnd = '';
  quorumRequired = 1;
  zkEncryptMetadata = false;
  dynamicWatermark = true;
  forensicWatermark = true;
  oneTimeView = true;

  isLocking = false;
  lastCapsuleId = '';
  lastRecipientLabel = '';
  lastCplockFile: File | null = null;
  lastPqTag = '';
  shareMessageText = '';
  shareLink = '';
  copiedShare = false;
  shareHint = '';
  inboxDeliveryStatus: 'idle' | 'sending' | 'delivered' | 'failed' = 'idle';

  // Tab 2: My Records
  records: RecordEntry[] = [];
  decryptedLabels = new Map<string, { doc_name: string; recipient_name: string }>();
  isLoadingRecords = false;
  expandedAuditId: string | null = null;

  // Tab 3: Open a File
  openCapsuleId = '';
  openMobile = '';
  openPin = '';
  autoHighlightId = '';
  selectedCplockFile: File | null = null;
  otpCode = '';
  otpSent = false;
  isSendingOtp = false;
  otpStatus = '';
  isUnlocking = false;
  isDecrypted = false;
  isBlurred = false;

  openedCapsuleId = '';
  openedDocName = '';
  openedMimeType = '';
  openedExpiresAt = '';
  openedViewCount = 1;
  openedOneTime = false;
  openedSenderName = '';
  openedSenderMobile = '';
  openedPqTag = '';
  currentRecipientLabel = '';
  openedBundle: BundleFile[] = [];
  openedBundleIndex = 0;
  private currentOpenedBlob: Blob | null = null;

  // Tab 4: Alerts & Vault
  confirmPanic = false;
  isPanicRevoking = false;

  // Inbox
  inboxItems: InboxItem[] = [];
  isLoadingInbox = false;
  isFetchingChunks = false;
  chunkProgressText = '';
  inboxStatus = '';
  private inboxEnvelopeJson = '';

  // Viewer pagination
  private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
  private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
  private textPages: string[][] = [];
  private currentImageBlob: Blob | null = null;
  private previewKind: 'pdf' | 'text-pages' | 'image' | 'fallback' = 'fallback';
  isPdf = false;
  pdfPage = 1;
  pdfTotalPages = 0;
  isRenderingPage = false;

  private globalErrorListener = (event: Event) => {
    const custom = event as CustomEvent<{ message?: string }>;
    const msg = this.humanizeError(custom?.detail?.message || 'Unexpected application error.');
    this.showToast(msg, 'error');
  };

  constructor(
    private cryptoService: CryptoService,
    private authService: AuthService,
    private ledgerService: FirestoreLedgerService,
    private inboxRelay: InboxRelayService,
    private advSecurity: AdvancedSecurityService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    window.addEventListener('cipherlock:global-error', this.globalErrorListener);
    this.deviceId = this.getOrCreateDeviceId();
    this.registerPwaServiceWorker();
    this.loadRecords();

    this.tickInterval = setInterval(() => {
      this.nowMs = Date.now();
    }, 1000);

    try {
      const params = new URLSearchParams(window.location.search);
      const sharedId = params.get('id')?.trim();
      const autoInbox = params.get('auto') === 'inbox';
      if (sharedId) {
        this.activeTab = 'open';
        this.openCapsuleId = sharedId;
        this.autoHighlightId = sharedId;
        this.showToast(`Capsule ID ${sharedId} loaded from link.`, 'info');
        if (autoInbox && this.openMobile.trim()) {
          this.checkMyInbox();
        }
      }
    } catch {
      // Ignore malformed URL query parameters
    }
  }

  ngOnDestroy(): void {
    window.removeEventListener('cipherlock:global-error', this.globalErrorListener);
    this.clearSenderPreview();
    this.closeViewer();
    if (this.tickInterval) clearInterval(this.tickInterval);
    if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
  }

  // --- CENTRALIZED RESILIENT HELPERS ---
  private async fetchWithTimeout(
    url: string,
    options: RequestInit = {},
    timeoutMs = 25000
  ): Promise<Response> {
    if (!navigator.onLine) {
      throw new Error('You appear to be offline. Check your internet connection and try again.');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        throw new Error('Server took too long to respond (Render may be waking up). Please retry in a few seconds.');
      }
      throw new Error('Network error: could not reach CipherLock backend.');
    } finally {
      clearTimeout(timer);
    }
  }

  private async readErrorText(res: Response, fallback: string): Promise<string> {
    try {
      const text = await res.text();
      if (!text) return `${fallback} (HTTP ${res.status})`;
      try {
        const parsed = JSON.parse(text);
        return parsed.error || parsed.message || text;
      } catch {
        return text.slice(0, 180);
      }
    } catch {
      return `${fallback} (HTTP ${res.status})`;
    }
  }

  private humanizeError(err: any): string {
    const msg = typeof err === 'string' ? err : err?.message || '';
    const code = err?.code || '';

    if (code === 'auth/invalid-verification-code') return 'Invalid 6-digit OTP code. Please check your SMS and try again.';
    if (code === 'auth/code-expired') return 'OTP expired. Request a new 6-digit OTP.';
    if (code === 'auth/too-many-requests') return 'Too many OTP attempts. Please wait a few minutes before retrying.';
    if (code === 'auth/invalid-phone-number') return 'Invalid mobile number format. Enter a valid 10-digit number.';
    if (code === 'auth/quota-exceeded') return 'SMS OTP quota reached for today. Try again later.';
    if (code === 'permission-denied') return 'Database permission denied. Check your Firestore security rules.';
    if (code === 'resource-exhausted') return 'Firestore quota limit reached. Try again later.';
    if (code === 'unavailable') return 'Cloud database is temporarily unavailable. Check your internet connection.';
    if (msg.includes('Failed to fetch')) return 'Could not connect to the backend server. Check your internet or retry.';
    if (msg.includes('Illegal constructor')) return 'Browser blocked an optional API (notifications). Core vault actions still work.';
    if (err?.name === 'OperationError') return 'Decryption failed: wrong key, tampered file, or mismatched Capsule ID.';
    if (err?.name === 'NotAllowedError') return 'Action cancelled or blocked by browser permissions.';

    return msg || 'Something went wrong. Please try again.';
  }

  private validateMobile(raw: string): boolean {
    const digits = raw.replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 15;
  }

  private registerPwaServiceWorker(): void {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/firebase-messaging-sw.js', {
          scope: '/firebase-cloud-messaging-push-scope',
        })
        .catch(() => {});
    }
  }

  // --- WEBAUTHN PASSKEY PRF ---
  async setupPasskeyPrf(): Promise<void> {
    try {
      const result = await this.advSecurity.derivePasskeyMasterKey(this.senderName || this.teamWorkspace);
      this.zkKeyHex = result.keyHex;
      this.passkeyStatus = 'Active (Hardware Passkey PRF)';
      this.zkEncryptMetadata = true;
      await this.refreshDecryptedLabels();
      this.showToast('Passkey PRF unlocked — Zero-Knowledge metadata encryption enabled.', 'success');
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
    }
  }

  private async refreshDecryptedLabels(): Promise<void> {
    this.decryptedLabels.clear();
    if (!this.zkKeyHex) return;
    for (const r of this.records) {
      if (r.zk_encrypted) {
        try {
          const doc_name = await this.advSecurity.decryptMetadataField(r.doc_name, this.zkKeyHex);
          const recipient_name = await this.advSecurity.decryptMetadataField(r.recipient_name, this.zkKeyHex);
          this.decryptedLabels.set(r.capsule_id, { doc_name, recipient_name });
        } catch {
          this.decryptedLabels.set(r.capsule_id, {
            doc_name: '[Encrypted — Unlock Passkey]',
            recipient_name: '[Encrypted]',
          });
        }
      }
    }
    this.cdr.detectChanges();
  }

  getDisplayDocName(rec: RecordEntry): string {
    return this.decryptedLabels.get(rec.capsule_id)?.doc_name || rec.doc_name;
  }

  getDisplayRecipient(rec: RecordEntry): string {
    return this.decryptedLabels.get(rec.capsule_id)?.recipient_name || rec.recipient_name;
  }

  get selectedFile(): File | null {
    return this.selectedFiles[this.senderPreviewIndex] || this.selectedFiles[0] || null;
  }

  private getOrCreateDeviceId(): string {
    try {
      let id = localStorage.getItem('cipherlock_device_id');
      if (!id) {
        id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
        localStorage.setItem('cipherlock_device_id', id);
      }
      return id;
    } catch {
      return `dev_ram_${Date.now().toString(36)}`;
    }
  }

  get deviceHint(): string {
    try {
      const ua = (globalThis.navigator as Navigator).userAgent;
      const os = /Android/i.test(ua)
        ? 'Android'
        : /iPhone|iPad/i.test(ua)
        ? 'iOS'
        : /Win/i.test(ua)
        ? 'Windows'
        : /Mac/i.test(ua)
        ? 'macOS'
        : 'Linux';
      const browser = /Edg/i.test(ua)
        ? 'Edge'
        : /Chrome/i.test(ua)
        ? 'Chrome'
        : /Firefox/i.test(ua)
        ? 'Firefox'
        : /Safari/i.test(ua)
        ? 'Safari'
        : 'Browser';
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      return `${os} ${browser}${tz ? ' • ' + tz : ''}`;
    } catch {
      return 'Web Browser';
    }
  }

  private async triggerLocalNotification(title: string, body: string): Promise<void> {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      if ('serviceWorker' in navigator) {
        const fcmReg = await navigator.serviceWorker.getRegistration(
          '/firebase-cloud-messaging-push-scope'
        );
        const reg = fcmReg || (await navigator.serviceWorker.ready);
        await reg.showNotification(title, { body, icon: '/favicon.ico' });
        return;
      }
      if (!/Android/i.test((globalThis.navigator as Navigator).userAgent)) {
        new Notification(title, { body });
      }
    } catch {
      // Never interrupt main vault flow
    }
  }

  enablePushAlerts(): void {
    if (!('Notification' in window)) {
      this.showToast('Push notifications are not supported by this browser.', 'info');
      return;
    }
    Notification.requestPermission()
      .then((perm) => {
        if (perm === 'granted') {
          this.showToast('Live browser alerts enabled!', 'success');
          this.triggerLocalNotification(
            'CipherLock Alerts Active',
            'You will be notified on opens & blocked attempts.'
          );
        } else {
          this.showToast('Notification permission denied.', 'error');
        }
      })
      .catch(() => {
        this.showToast('Could not request notification permission.', 'error');
      });
  }

  showToast(text: string, type: 'success' | 'error' | 'info' = 'info'): void {
    const id = ++this.toastCounter;
    this.toasts.push({ id, text, type });
    if (this.toasts.length > 5) {
      this.toasts.shift();
    }
    this.cdr.detectChanges();
    setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.cdr.detectChanges();
    }, 4500);
  }

  dismissToast(id: number): void {
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }

  getEffectiveStatus(rec: RecordEntry): 'Active' | 'Opened' | 'Revoked' | 'Expired' {
    if (rec.status === 'Revoked') return 'Revoked';
    if (rec.status === 'Expired') return 'Expired';
    const expMs = new Date(rec.expires_at).getTime();
    if (Number.isNaN(expMs) || expMs <= this.nowMs) return 'Expired';
    return rec.status;
  }

  getDeliveryStageLabel(rec: RecordEntry): string {
    if (rec.status === 'Revoked') return 'Burned';
    if (rec.status === 'Opened' || rec.delivery_stage === 'opened') return 'Opened / Burned';
    if (rec.delivery_stage === 'pulled') return 'Pulled into RAM';
    return 'Queued';
  }

  get activeCapsules(): RecordEntry[] {
    return this.records.filter(
      (r) => this.getEffectiveStatus(r) === 'Active' || this.getEffectiveStatus(r) === 'Opened'
    );
  }

  get expiredCapsules(): RecordEntry[] {
    return this.records.filter((r) => this.getEffectiveStatus(r) === 'Expired');
  }

  get revokedCapsules(): RecordEntry[] {
    return this.records.filter((r) => this.getEffectiveStatus(r) === 'Revoked');
  }

  get totalBlockedAttempts(): number {
    return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
  }

  get burnReceiptsCount(): number {
    return this.records.filter((r) => !!r.burn_receipt).length;
  }

  get blockedAlerts(): RecordEntry[] {
    return this.records.filter((r) => (r.blocked_attempts || 0) > 0);
  }

  get securityIncidents(): SecurityIncident[] {
    const incidents: SecurityIncident[] = [];
    for (const rec of this.records) {
      const blockedEvents = (rec.audit_trail || []).filter((e) =>
        (e.event || '').toLowerCase().includes('blocked')
      );
      if (blockedEvents.length > 0) {
        for (const ev of blockedEvents) {
          incidents.push({
            capsule_id: rec.capsule_id,
            doc_name: this.getDisplayDocName(rec),
            recipient_name: this.getDisplayRecipient(rec),
            masked_mobile: rec.masked_mobile,
            timestamp: ev.timestamp,
            detail: ev.detail || 'Access blocked',
            device_hint: ev.device_hint || '',
          });
        }
      } else if ((rec.blocked_attempts || 0) > 0) {
        incidents.push({
          capsule_id: rec.capsule_id,
          doc_name: this.getDisplayDocName(rec),
          recipient_name: this.getDisplayRecipient(rec),
          masked_mobile: rec.masked_mobile,
          timestamp: rec.created_at,
          detail: `${rec.blocked_attempts} unauthorized attempt(s) blocked`,
        });
      }
    }
    return incidents.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
  }

  get vaultHealthLabel(): string {
    if (this.totalBlockedAttempts === 0) return 'Optimal';
    if (this.totalBlockedAttempts <= 3) return 'Elevated';
    return 'High Alert';
  }

  get filteredRecords(): RecordEntry[] {
    const q = this.searchQuery.trim().toLowerCase();
    return this.records.filter((r) => {
      const eff = this.getEffectiveStatus(r).toLowerCase();
      const matchesFilter = this.recordFilter === 'all' || eff === this.recordFilter;
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        this.getDisplayDocName(r).toLowerCase().includes(q) ||
        this.getDisplayRecipient(r).toLowerCase().includes(q) ||
        r.capsule_id.toLowerCase().includes(q) ||
        (r.purpose_note || '').toLowerCase().includes(q) ||
        (r.team_workspace || '').toLowerCase().includes(q)
      );
    });
  }

  isRecordExpired(rec: RecordEntry): boolean {
    const s = this.getEffectiveStatus(rec);
    return s === 'Revoked' || s === 'Expired';
  }

  getInitials(name: string): string {
    if (!name || name.startsWith('[')) return 'ZK';
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  getTimeLeftLabel(rec: RecordEntry): string {
    const s = this.getEffectiveStatus(rec);
    if (s === 'Revoked') return 'Revoked';
    if (s === 'Expired') return 'Expired';
    const diffMs = new Date(rec.expires_at).getTime() - this.nowMs;
    if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired';
    const totalSecs = Math.floor(diffMs / 1000);
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m ${secs.toString().padStart(2, '0')}s`;
  }

  get viewerExpiresLabel(): string {
    if (!this.openedExpiresAt) return 'Active';
    const diffMs = new Date(this.openedExpiresAt).getTime() - this.nowMs;
    if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired';
    const mins = Math.floor(diffMs / 60000);
    return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`;
  }

  @HostListener('window:blur')
  onWindowBlur(): void {
    if (this.isDecrypted) this.isBlurred = true;
  }

  @HostListener('window:focus')
  onWindowFocus(): void {
    this.isBlurred = false;
  }

  @HostListener('document:visibilitychange')
  onVisibilityChange(): void {
    if (document.hidden && this.isDecrypted) this.isBlurred = true;
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.lastCplockFile) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (!this.isDecrypted) return;
    if (event.key === 'Escape') {
      this.closeViewer();
      this.showToast('Viewer closed & RAM wiped.', 'info');
      return;
    }
    if (event.key === 'ArrowLeft' && this.isPdf) {
      event.preventDefault();
      this.prevPdfPage();
      return;
    }
    if (event.key === 'ArrowRight' && this.isPdf) {
      event.preventDefault();
      this.nextPdfPage();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
      event.preventDefault();
      this.showToast('Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.', 'error');
    }
  }

  // --- MULTI-FILE PICKER & VALIDATION ---
  private ingestSelectedFiles(rawFiles: FileList | File[]): void {
    const incoming = Array.from(rawFiles);
    if (incoming.length === 0) return;

    const valid: File[] = [];
    for (const f of incoming) {
      if (f.size === 0) {
        this.showToast(`Skipped "${f.name}" — file is empty (0 bytes).`, 'error');
        continue;
      }
      if (f.size > this.MAX_FILE_BYTES) {
        this.showToast(`Skipped "${f.name}" — exceeds 50 MB limit.`, 'error');
        continue;
      }
      valid.push(f);
    }

    if (valid.length === 0) return;
    if (incoming.length > 5) {
      this.showToast('Maximum 5 files per bundle — kept the first 5.', 'info');
    }

    this.selectedFiles = valid.slice(0, 5);
    this.senderPreviewIndex = 0;
    this.buildSenderPreview(this.selectedFiles[0]);
  }

  triggerFileInput(): void {
    this.fileInput?.nativeElement?.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.ingestSelectedFiles(input.files);
      input.value = '';
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
    if (event.dataTransfer?.files) {
      this.ingestSelectedFiles(event.dataTransfer.files);
    }
  }

  selectSenderPreviewFile(index: number): void {
    this.senderPreviewIndex = index;
    const f = this.selectedFiles[index];
    if (f) this.buildSenderPreview(f);
  }

  removeSelectedFile(index: number): void {
    this.selectedFiles.splice(index, 1);
    if (this.selectedFiles.length === 0) {
      this.clearSenderPreview();
      return;
    }
    this.senderPreviewIndex = Math.min(this.senderPreviewIndex, this.selectedFiles.length - 1);
    this.buildSenderPreview(this.selectedFiles[this.senderPreviewIndex]);
  }

  private clearSenderPreview(): void {
    if (this.senderPreviewImageUrl) {
      try { URL.revokeObjectURL(this.senderPreviewImageUrl); } catch {}
      this.senderPreviewImageUrl = '';
    }
    this.senderPreviewKind = 'none';
    this.senderPreviewText = '';
    this.senderPreviewLoading = false;
  }

  async buildSenderPreview(file: File): Promise<void> {
    this.clearSenderPreview();
    this.senderPreviewLoading = true;
    const nameLower = file.name.toLowerCase();

    try {
      if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nameLower)) {
        this.senderPreviewImageUrl = URL.createObjectURL(file);
        this.senderPreviewKind = 'image';
        return;
      }

      if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
        this.senderPreviewKind = 'pdf';
        this.cdr.detectChanges();
        const buf = await file.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
        try {
          const doc = await loadingTask.promise;
          const page = await doc.getPage(1);
          const canvas = this.senderPreviewCanvas?.nativeElement;
          if (canvas) {
            const vp0 = page.getViewport({ scale: 1 });
            const scale = Math.min(280 / vp0.width, 1.0);
            const vp = page.getViewport({ scale });
            canvas.width = Math.floor(vp.width);
            canvas.height = Math.floor(vp.height);
            const ctx = canvas.getContext('2d');
            if (ctx) await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
          }
        } finally {
          loadingTask.destroy().catch(() => {});
        }
        return;
      }

      if (nameLower.endsWith('.docx') || file.type.includes('wordprocessingml')) {
        const buf = await file.arrayBuffer();
        const res = await mammoth.extractRawText({ arrayBuffer: buf });
        this.senderPreviewText = (res.value || '(Empty Word document)').slice(0, 700);
        this.senderPreviewKind = 'text';
        return;
      }

      if (/\.(xlsx|xls|csv)$/i.test(nameLower) || file.type.includes('spreadsheet')) {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array' });
        const first = wb.SheetNames[0];
        const rows = first ? XLSX.utils.sheet_to_json<string[]>(wb.Sheets[first], { header: 1 }) : [];
        this.senderPreviewText =
          rows
            .slice(0, 14)
            .map((r) => r.map((c) => String(c ?? '')).join(' | '))
            .join('\n') || '(Empty spreadsheet)';
        this.senderPreviewKind = 'text';
        return;
      }

      if (file.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
        const txt = await file.text();
        this.senderPreviewText = (txt || '(Empty file)').slice(0, 700);
        this.senderPreviewKind = 'text';
        return;
      }

      this.senderPreviewKind = 'none';
    } catch {
      this.senderPreviewKind = 'none';
    } finally {
      this.senderPreviewLoading = false;
      this.cdr.detectChanges();
    }
  }

  private async packFilesIntoSingleFile(files: File[]): Promise<File> {
    if (files.length === 1) return files[0];
    const items: { name: string; mimeType: string; base64: string }[] = [];
    for (const f of files) {
      const buf = new Uint8Array(await f.arrayBuffer());
      let bin = '';
      for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
      items.push({
        name: f.name,
        mimeType: f.type || 'application/octet-stream',
        base64: btoa(bin),
      });
    }
    const bundleJson = JSON.stringify({
      __cipherlock_bundle__: true,
      sender_name: this.senderName.trim() || 'CipherLock Sender',
      files: items,
    });
    return new File([bundleJson], `Bundle_${files.length}_files.cpbundle.json`, {
      type: 'application/json',
    });
  }

  async copyText(value: string, label = 'Capsule ID'): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      this.showToast(`${label} copied: ${value}`, 'success');
    } catch {
      this.showToast(`Could not copy ${label} automatically. Copy it manually.`, 'error');
    }
  }

  toggleAuditTrail(capsuleId: string): void {
    this.expandedAuditId = this.expandedAuditId === capsuleId ? null : capsuleId;
  }

  jumpToRecordAudit(capsuleId: string): void {
    this.activeTab = 'records';
    this.recordFilter = 'all';
    this.searchQuery = capsuleId;
    this.expandedAuditId = capsuleId;
  }

  // --- TAB 1: LOCK & SEND ---
  async lockAndSend(): Promise<void> {
    if (this.selectedFiles.length === 0) {
      this.showToast('Please select 1–5 files first.', 'error');
      return;
    }
    if (!this.recipientName.trim()) {
      this.showToast('Please enter the recipient name.', 'error');
      return;
    }
    if (!this.validateMobile(this.mobile)) {
      this.showToast('Please enter a valid 10-digit recipient mobile number.', 'error');
      return;
    }
    if (this.quorumRequired === 2) {
      if (!this.validateMobile(this.secondMobile)) {
        this.showToast('Please enter a valid 10-digit Second Approver mobile number for 2-of-N.', 'error');
        return;
      }
      if (this.secondMobile.replace(/\D/g, '') === this.mobile.replace(/\D/g, '')) {
        this.showToast('Second Approver mobile must be different from the first mobile number.', 'error');
        return;
      }
    }
    if (this.capsulePin.trim() && !/^\d{4}$/.test(this.capsulePin.trim())) {
      this.showToast('Optional Capsule PIN must be exactly 4 digits.', 'error');
      return;
    }
    if ((this.timeWindowStart && !this.timeWindowEnd) || (!this.timeWindowStart && this.timeWindowEnd)) {
      this.showToast('Set both Open From and Open Until times, or leave both blank.', 'error');
      return;
    }

    this.isLocking = true;
    this.shareHint = '';
    this.copiedShare = false;
    this.inboxDeliveryStatus = 'sending';
    this.showToast('Encrypting with AES-256-GCM split-key envelope in RAM...', 'info');

    try {
      const fileCount = this.selectedFiles.length;
      const packedFile = await this.packFilesIntoSingleFile(this.selectedFiles);
      const originalName =
        fileCount === 1
          ? this.selectedFiles[0].name
          : `Folder Bundle (${fileCount} files): ${this.selectedFiles[0].name}`;
      const senderDisplay = this.senderName.trim() || this.teamWorkspace || 'CipherLock Sender';
      const recipientName = this.recipientName.trim();
      const recipientMobile = this.mobile.trim();
      const secondApproverMobile = this.quorumRequired === 2 ? this.secondMobile.trim() : '';
      const purpose = this.purposeNote.trim() || 'Shared document';
      const isOneTime = this.oneTimeView;
      const pinValue = this.capsulePin.trim();
      const pinHash = pinValue ? await this.cryptoService.hashText(pinValue) : '';
      const shouldZk = this.zkEncryptMetadata && !!this.zkKeyHex;

      const split = await this.cryptoService.encryptAndSplit(
        packedFile,
        recipientName,
        recipientMobile,
        purpose,
        this.ttlMinutes
      );

      // Register capsule in Rust RAM FIRST so we have the real capsule_id before signing/tagging
      const res = await this.fetchWithTimeout(`${this.API_URL}/api/capsules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doc_name: originalName,
          recipient_name: recipientName,
          masked_mobile: split.maskedMobile,
          allowed_mobile_hash: split.mobileHash,
          purpose_note: purpose,
          half_b: split.halfBHex,
          ttl_minutes: Number(this.ttlMinutes) || 60,
          one_time_view: isOneTime,
          pin_hash: pinHash || undefined,
          time_window_start: this.timeWindowStart || undefined,
          time_window_end: this.timeWindowEnd || undefined,
          quorum_required: Number(this.quorumRequired) || 1,
        }),
      });

      if (!res.ok) {
        const msg = await this.readErrorText(res, 'Backend rejected capsule creation');
        throw new Error(msg);
      }

      const data = await res.json();
      if (!data?.capsule_id) {
        throw new Error('Backend returned an invalid response (missing Capsule ID).');
      }
      const capsuleId = data.capsule_id;

      // Compute honest SHA-256 capsule integrity tag bound to the REAL capsuleId
      const integrityTag = await this.advSecurity.buildCapsuleIntegrityTag(capsuleId, split.mobileHash);
      const halfBBackup = await this.advSecurity.wrapHalfB(split.halfBHex, split.mobileHash, capsuleId);

      const parsedEnvelope = JSON.parse(split.envelopeJson);
      parsedEnvelope.sender_name = senderDisplay;
      parsedEnvelope.capsule_id = capsuleId;
      parsedEnvelope.pq_hybrid_tag = integrityTag;
      parsedEnvelope.sender_sig = await this.cryptoService.hashText(
        `${capsuleId}|${senderDisplay}|${originalName}|${split.mobileHash}|${integrityTag}`
      );
      const signedEnvelopeJson = JSON.stringify(parsedEnvelope);

      const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 40);
      this.lastCapsuleId = capsuleId;
      this.lastPqTag = integrityTag;
      this.lastRecipientLabel =
        secondApproverMobile
          ? `${recipientName} (${split.maskedMobile} + ${this.cryptoService.maskMobile(secondApproverMobile)})`
          : `${recipientName} (${split.maskedMobile})`;
      this.lastCplockFile = new File([signedEnvelopeJson], `${safeName}_${capsuleId}.cplock`, {
        type: 'application/octet-stream',
      });

      if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
      this.shareAutoClearTimeout = setTimeout(() => {
        this.clearLastShare();
        this.showToast('In-memory .cplock cleared after 5 minutes for hygiene.', 'info');
      }, 5 * 60 * 1000);

      this.shareLink = `${this.APP_BASE_URL}/?id=${encodeURIComponent(capsuleId)}&auto=inbox`;
      this.shareMessageText =
        `Protected document shared via CipherLock by ${senderDisplay}.\n` +
        `Capsule ID: ${capsuleId}\n` +
        (this.quorumRequired === 2 ? `Requires 2-of-N Dual OTP approval (2 different mobile numbers).\n` : '') +
        (pinValue ? `Requires 4-digit PIN (shared separately).\n` : '') +
        `Open securely with your mobile OTP:\n${this.shareLink}`;

      const storedDocName = shouldZk
        ? await this.advSecurity.encryptMetadataField(originalName, this.zkKeyHex)
        : originalName;
      const storedRecipient = shouldZk
        ? await this.advSecurity.encryptMetadataField(recipientName, this.zkKeyHex)
        : recipientName;

      this.selectedFiles = [];
      this.clearSenderPreview();
      this.recipientName = '';
      this.mobile = '';
      this.secondMobile = '';
      this.purposeNote = '';
      this.capsulePin = '';
      this.showToast(`Locked! Capsule ID: ${capsuleId}`, 'success');

      this.ledgerService
        .saveRecord({
          capsule_id: capsuleId,
          owner_device_id: this.deviceId,
          doc_name: storedDocName,
          zk_encrypted: shouldZk,
          file_count: fileCount,
          sender_name: senderDisplay,
          team_workspace: this.teamWorkspace,
          recipient_name: storedRecipient,
          masked_mobile: split.maskedMobile,
          purpose_note: purpose,
          status: 'Active',
          delivery_stage: 'queued',
          open_count: 0,
          blocked_attempts: 0,
          one_time_view: isOneTime,
          pin_protected: !!pinHash,
          pin_hash: pinHash || undefined,
          pq_hybrid_tag: integrityTag,
          half_b_backup: halfBBackup,
          reading_timer_secs: Number(this.readingTimerSecs) || 0,
          time_window_start: this.timeWindowStart || undefined,
          time_window_end: this.timeWindowEnd || undefined,
          quorum_required: Number(this.quorumRequired) || 1,
          quorum_approvals: 0,
          expires_at: data.expires_at,
          created_at: new Date().toISOString(),
        })
        .then(async () => {
          // Deliver to Primary Approver Inbox
          await this.inboxRelay.sendToInbox(
            {
              capsule_id: capsuleId,
              doc_name: originalName,
              file_count: fileCount,
              sender_name: senderDisplay,
              recipient_name: recipientName,
              masked_mobile: split.maskedMobile,
              recipient_mobile_hash: split.mobileHash,
              purpose_note: purpose,
              pin_protected: !!pinHash,
              expires_at: data.expires_at,
            },
            signedEnvelopeJson
          );

          // Deliver to Second Approver Inbox when 2-of-N (Dual OTP) is active
          if (secondApproverMobile) {
            const secondHash = await this.cryptoService.hashText(secondApproverMobile);
            const secondMasked = this.cryptoService.maskMobile(secondApproverMobile);
            await this.inboxRelay.sendToInbox(
              {
                capsule_id: capsuleId,
                doc_name: originalName,
                file_count: fileCount,
                sender_name: senderDisplay,
                recipient_name: `${recipientName} (Approver #2)`,
                masked_mobile: secondMasked,
                recipient_mobile_hash: secondHash,
                purpose_note: purpose,
                pin_protected: !!pinHash,
                expires_at: data.expires_at,
              },
              signedEnvelopeJson
            );
          }
        })
        .then(() => {
          this.inboxDeliveryStatus = 'delivered';
          return this.ledgerService.appendAuditEvent(
            capsuleId,
            'Delivered to Inbox',
            secondApproverMobile
              ? `Queued for 2-of-N Dual OTP approvers (${integrityTag})`
              : `Encrypted chunks queued (${integrityTag})`,
            this.deviceHint
          );
        })
        .then(() => this.loadRecords())
        .catch((err) => {
          this.inboxDeliveryStatus = 'failed';
          this.showToast(`Inbox relay warning: ${this.humanizeError(err)}`, 'error');
          this.cdr.detectChanges();
        });
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
      this.inboxDeliveryStatus = 'idle';
    } finally {
      this.isLocking = false;
      this.cdr.detectChanges();
    }
  }

  async notifyCipherLockRecipient(): Promise<void> {
    if (!this.lastCapsuleId) return;
    if (this.inboxDeliveryStatus === 'sending') {
      this.showToast('Still delivering encrypted capsule to recipient Inbox...', 'info');
      return;
    }
    if (this.inboxDeliveryStatus === 'failed') {
      this.showToast('Inbox delivery failed earlier. Use Share via Device Apps or Download.', 'error');
      return;
    }
    await this.copyShareMessage();
    this.shareHint = `Delivered to ${this.lastRecipientLabel}'s CipherLock Inbox! Share the copied magic link.`;
    this.cdr.detectChanges();
  }

  async shareViaApp(): Promise<void> {
    if (!this.lastCplockFile) return;
    this.shareHint = '';

    const nav = globalThis.navigator as any;
    if (typeof nav.share !== 'function') {
      await this.copyShareMessage();
      this.shareHint = 'Your browser does not support native app sharing — magic link copied instead.';
      return;
    }

    const shareName = this.lastCplockFile.name.endsWith('.txt')
      ? this.lastCplockFile.name
      : `${this.lastCplockFile.name}.txt`;

    const shareableFile = new File([this.lastCplockFile], shareName, { type: 'text/plain' });
    const canShareFile =
      typeof nav.canShare === 'function' && nav.canShare({ files: [shareableFile] });

    const payload = canShareFile
      ? {
          title: `CipherLock Capsule (${this.lastCapsuleId})`,
          text: this.shareMessageText,
          files: [shareableFile],
        }
      : {
          title: `CipherLock Capsule (${this.lastCapsuleId})`,
          text: this.shareMessageText,
        };

    try {
      await nav.share(payload);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      this.showToast(`Share error: ${this.humanizeError(err)}`, 'error');
      this.shareHint = `Browser blocked share sheet (${err?.name || 'Error'}). Open in Android Chrome (not WhatsApp browser).`;
    }
  }

  downloadLastCplock(): void {
    if (!this.lastCplockFile) return;
    try {
      const url = URL.createObjectURL(this.lastCplockFile);
      const a = document.createElement('a');
      a.href = url;
      a.download = this.lastCplockFile.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
    }
  }

  async copyShareMessage(): Promise<void> {
    if (!this.shareMessageText) return;
    try {
      await navigator.clipboard.writeText(this.shareMessageText);
      this.copiedShare = true;
      this.showToast('Magic link & Capsule ID copied!', 'success');
      setTimeout(() => (this.copiedShare = false), 2500);
    } catch {
      this.showToast('Could not copy automatically. Long-press or select the ID manually.', 'error');
    }
  }

  clearLastShare(): void {
    if (this.shareAutoClearTimeout) clearTimeout(this.shareAutoClearTimeout);
    this.lastCplockFile = null;
    this.lastPqTag = '';
    this.lastRecipientLabel = '';
    this.shareMessageText = '';
    this.shareLink = '';
    this.shareHint = '';
    this.copiedShare = false;
    this.inboxDeliveryStatus = 'idle';
  }

  // --- TAB 2: MY RECORDS ---
  async loadRecords(): Promise<void> {
    this.isLoadingRecords = true;
    try {
      const firestoreList = await this.ledgerService.loadAllRecords(this.deviceId);
      this.inboxRelay.cleanupExpiredInbox().catch(() => {});
      try {
        const res = await this.fetchWithTimeout(`${this.API_URL}/api/records`, {}, 12000);
        if (res.ok) {
          const ramList: RecordEntry[] = await res.json();
          const ramMap = new Map(ramList.map((r) => [r.capsule_id, r]));
          for (const rec of firestoreList) {
            const live = ramMap.get(rec.capsule_id);
            if (live) {
              if (live.burn_receipt && !rec.burn_receipt) {
                await this.ledgerService.saveBurnReceipt(
                  rec.capsule_id,
                  live.status === 'Revoked' ? 'Revoked' : 'Expired',
                  live.burn_receipt
                );
                rec.burn_receipt = live.burn_receipt;
                rec.status = live.status;
              }
              rec.open_count = Math.max(rec.open_count || 0, live.open_count || 0);
              rec.blocked_attempts = Math.max(rec.blocked_attempts || 0, live.blocked_attempts || 0);
            }
          }
        }
      } catch {
        // Render may be sleeping — Firestore ledger still loads cleanly
      }
      this.records = firestoreList;
      await this.refreshDecryptedLabels();
    } catch (err: any) {
      this.showToast(`Could not load records: ${this.humanizeError(err)}`, 'error');
    } finally {
      this.isLoadingRecords = false;
      this.cdr.detectChanges();
    }
  }

  async extendCapsuleTimer(rec: RecordEntry, minutes = 30): Promise<void> {
    const baseMs = Math.max(Date.now(), new Date(rec.expires_at).getTime());
    const newExpires = new Date(baseMs + minutes * 60_000).toISOString();
    try {
      await this.ledgerService.extendExpiry(rec.capsule_id, newExpires, minutes);
      this.fetchWithTimeout(`${this.API_URL}/api/capsules/${rec.capsule_id}/extend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ add_minutes: minutes }),
      }, 10000).catch(() => {});
      rec.expires_at = newExpires;
      this.showToast(`Extended ${rec.capsule_id} by +${minutes} min.`, 'success');
      await this.loadRecords();
    } catch (err: any) {
      this.showToast(`Could not extend timer: ${this.humanizeError(err)}`, 'error');
    }
  }

  async revokeCapsule(capsuleId: string): Promise<void> {
    try {
      let receipt: BurnReceipt;
      try {
        const res = await this.fetchWithTimeout(
          `${this.API_URL}/api/capsules/${capsuleId}/revoke`,
          { method: 'POST' },
          15000
        );
        receipt = res.ok
          ? await res.json()
          : {
              capsule_id: capsuleId,
              destroyed_at: new Date().toISOString(),
              reason: 'Manually revoked (RAM already cleared)',
            };
      } catch {
        receipt = {
          capsule_id: capsuleId,
          destroyed_at: new Date().toISOString(),
          reason: 'Manually revoked (backend offline / RAM cleared)',
        };
      }

      this.inboxRelay.deleteFromInbox(capsuleId).catch(() => {});
      if (!receipt.signature) {
        receipt.signature = await this.advSecurity.computeReceiptDigest(JSON.stringify(receipt));
      }
      await this.ledgerService.saveBurnReceipt(capsuleId, 'Revoked', receipt);
      await this.loadRecords();
      this.showToast(`Capsule ${capsuleId} revoked & burn receipt signed.`, 'success');
    } catch (err: any) {
      this.showToast(`Failed to revoke capsule: ${this.humanizeError(err)}`, 'error');
    }
  }

  viewReceipt(rec: RecordEntry): void {
    if (!rec.burn_receipt) return;
    try {
      const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `burn-receipt-${rec.capsule_id}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
    }
  }

  // --- TAB 3: OPEN A FILE ---
  async checkMyInbox(): Promise<void> {
    if (!this.validateMobile(this.openMobile)) {
      this.showToast('Enter a valid 10-digit mobile number first to check your Inbox.', 'error');
      return;
    }
    this.isLoadingInbox = true;
    this.inboxStatus = '';
    try {
      const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
      this.inboxItems = await this.inboxRelay.getInboxForMobileHash(mobileHash);
      this.inboxStatus = this.inboxItems.length
        ? `Found ${this.inboxItems.length} locked capsule(s) sent to your number.`
        : 'No locked capsules found for this mobile number.';
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
    } finally {
      this.isLoadingInbox = false;
      this.cdr.detectChanges();
    }
  }

  async selectInboxItem(item: InboxItem): Promise<void> {
    if (this.isFetchingChunks) return;
    this.openCapsuleId = item.capsule_id;
    this.isFetchingChunks = true;
    this.chunkProgressText = `Loading chunk 1/${item.total_chunks}...`;
    this.inboxStatus = '';
    try {
      this.inboxEnvelopeJson = await this.inboxRelay.fetchEnvelopeFromInbox(
        item.capsule_id,
        item.total_chunks,
        (loaded, total) => {
          this.chunkProgressText = `Loading chunk ${loaded}/${total}...`;
          this.cdr.detectChanges();
        }
      );
      this.selectedCplockFile = new File(
        [this.inboxEnvelopeJson],
        `${item.doc_name}_${item.capsule_id}.cplock`,
        { type: 'application/octet-stream' }
      );
      await this.ledgerService.markPulledIntoRam(item.capsule_id, this.deviceHint);
      this.inboxStatus = `Loaded "${item.doc_name}" into RAM — verify OTP${item.pin_protected ? ' & PIN' : ''} below.`;
      this.showToast(`Capsule "${item.doc_name}" ready in RAM.`, 'success');
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
    } finally {
      this.isFetchingChunks = false;
      this.chunkProgressText = '';
      this.cdr.detectChanges();
    }
  }

  onCplockSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const f = input.files[0];
      if (f.size === 0) {
        this.showToast('Selected capsule file is empty.', 'error');
        return;
      }
      this.selectedCplockFile = f;
      const match = f.name.match(/(cp_[a-zA-Z0-9]+)/);
      if (match && !this.openCapsuleId.trim()) {
        this.openCapsuleId = match[1];
      }
    }
  }

  async requestOtp(): Promise<void> {
    if (!this.validateMobile(this.openMobile)) {
      this.showToast('Enter a valid 10-digit mobile number first.', 'error');
      return;
    }
    this.isSendingOtp = true;
    this.otpStatus = '';
    try {
      await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
      this.otpSent = true;
      this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
      this.showToast('OTP sent via SMS.', 'success');
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
      this.otpSent = false;
    } finally {
      this.isSendingOtp = false;
      this.cdr.detectChanges();
    }
  }

  private isWithinTimeWindow(start?: string, end?: string): boolean {
    if (!start || !end) return true;
    const now = new Date();
    const cur = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    return cur >= start && cur <= end;
  }

  private startDeadManTimer(seconds: number): void {
    if (this.deadManInterval) clearInterval(this.deadManInterval);
    this.deadManSecondsLeft = seconds;
    if (seconds <= 0) return;
    this.deadManInterval = setInterval(() => {
      this.deadManSecondsLeft -= 1;
      if (this.deadManSecondsLeft <= 0) {
        this.closeViewer();
        this.showToast('Dead-Man Reading Timer expired — RAM wiped automatically.', 'info');
      }
      this.cdr.detectChanges();
    }, 1000);
  }

  async unlockAndView(): Promise<void> {
    if (!this.openCapsuleId.trim()) {
      this.showToast('Please enter the Capsule ID.', 'error');
      return;
    }
    if (!this.validateMobile(this.openMobile)) {
      this.showToast('Please enter a valid 10-digit mobile number.', 'error');
      return;
    }
    if (!this.selectedCplockFile) {
      this.showToast('Load the capsule from your Inbox or select the .cplock / .txt file.', 'error');
      return;
    }
    if (!this.otpSent || !/^\d{6}$/.test(this.otpCode.trim())) {
      this.showToast('Request and enter the valid 6-digit SMS OTP first.', 'error');
      return;
    }

    const capsuleId = this.openCapsuleId.trim();
    this.isUnlocking = true;
    this.closeViewer();

    try {
      const matchedRec =
        this.records.find((r) => r.capsule_id === capsuleId) ||
        (await this.ledgerService.getRecordById(capsuleId));

      if (matchedRec && this.getEffectiveStatus(matchedRec) === 'Revoked') {
        throw new Error('This capsule was revoked by the sender and permanently burned.');
      }
      if (matchedRec && this.getEffectiveStatus(matchedRec) === 'Expired') {
        throw new Error('This capsule has expired and its unlock key was purged.');
      }

      if (matchedRec && !this.isWithinTimeWindow(matchedRec.time_window_start, matchedRec.time_window_end)) {
        await this.ledgerService.incrementBlocked(capsuleId, 'Outside allowed business-hours window', this.deviceHint).catch(() => {});
        this.showToast(`Blocked: allowed only between ${matchedRec.time_window_start} and ${matchedRec.time_window_end}.`, 'error');
        return;
      }

      if (matchedRec?.bound_device_id && matchedRec.bound_device_id !== this.deviceId) {
        await this.ledgerService.incrementBlocked(capsuleId, 'Second device blocked (device-bound session)', this.deviceHint).catch(() => {});
        this.triggerLocalNotification('Blocked Attempt', `Second device tried to open ${capsuleId}`);
        this.showToast('Access blocked: this capsule is bound to the first unlocked device.', 'error');
        return;
      }

      let enteredPinHash = '';
      if (matchedRec?.pin_protected && matchedRec.pin_hash) {
        if (!this.openPin.trim()) {
          this.showToast('This capsule requires a 4-digit PIN from the sender.', 'error');
          return;
        }
        enteredPinHash = await this.cryptoService.hashText(this.openPin.trim());
        if (enteredHashCheck(enteredPinHash, matchedRec.pin_hash)) {
          await this.ledgerService.incrementBlocked(capsuleId, 'Incorrect 4-digit Capsule PIN', this.deviceHint).catch(() => {});
          this.showToast('Incorrect 4-digit PIN. Access denied.', 'error');
          return;
        }
      }

      const envelopeJson = await this.selectedCplockFile.text();
      let envelopeMeta: any;
      try {
        envelopeMeta = JSON.parse(envelopeJson);
      } catch {
        throw new Error('The selected file is not a valid CipherLock (.cplock) capsule.');
      }

      const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode.trim());
      const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());
      let halfBHex = '';

      // Primary: Rust RAM relay (enforces PIN, IST time window, device lock & 2-of-N quorum)
      try {
        const res = await this.fetchWithTimeout(`${this.API_URL}/api/capsules/${capsuleId}/unlock`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mobile_hash: mobileHash,
            firebase_id_token: idToken,
            pin_hash: enteredPinHash || undefined,
            device_id: this.deviceId,
            client_time: new Date().toISOString(),
          }),
        });

        // Handle 2-of-N Quorum intermediate approval (HTTP 202 Accepted)
        if (res.status === 202) {
          const quorumData = await res.json().catch(() => ({}));
          const approvals = quorumData?.quorum_approvals ?? 1;
          const required = quorumData?.quorum_required ?? (matchedRec?.quorum_required || 2);
          await this.ledgerService.addQuorumApproval(capsuleId, this.deviceHint).catch(() => {});
          this.showToast(
            `Approval ${approvals}/${required} recorded! Waiting for Approver #2 (different mobile number + OTP) to unlock.`,
            'info'
          );
          await this.loadRecords();
          return;
        }

        if (res.ok) {
          const unlockData = await res.json();
          halfBHex = unlockData?.half_b || '';
        } else if (res.status === 404 && matchedRec?.half_b_backup) {
          halfBHex = await this.advSecurity.unwrapHalfB(matchedRec.half_b_backup, mobileHash, capsuleId);
          this.showToast('Recovered key from encrypted backup after relay restart.', 'info');
        } else {
          const msg = await this.readErrorText(res, 'Access denied');
          await this.ledgerService.incrementBlocked(capsuleId, msg, this.deviceHint).catch(() => {});
          this.triggerLocalNotification('Blocked Attempt', `Unauthorized access blocked on ${capsuleId}`);
          await this.loadRecords();
          throw new Error(msg);
        }
      } catch (netErr: any) {
        if (matchedRec?.half_b_backup && this.getEffectiveStatus(matchedRec) !== 'Revoked') {
          halfBHex = await this.advSecurity.unwrapHalfB(matchedRec.half_b_backup, mobileHash, capsuleId);
          this.showToast('Backend unreachable — recovered key from encrypted backup.', 'info');
        } else {
          throw netErr;
        }
      }

      if (!halfBHex) {
        throw new Error('Could not retrieve a valid unlock key (capsule may have expired or been revoked).');
      }

      const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, halfBHex);
      const masked = this.cryptoService.maskMobile(this.openMobile);
      await this.ledgerService.markOpened(capsuleId, masked, this.deviceHint, this.deviceId).catch(() => {});
      this.triggerLocalNotification('Capsule Opened', `${decrypted.docName} opened by ${masked}`);

      this.openedCapsuleId = capsuleId;
      this.openedSenderName = envelopeMeta.sender_name || matchedRec?.sender_name || 'Verified Sender';
      this.openedPqTag = envelopeMeta.pq_hybrid_tag || matchedRec?.pq_hybrid_tag || '';
      this.openedExpiresAt = matchedRec?.expires_at || '';
      this.openedViewCount = (matchedRec?.open_count || 0) + 1;
      this.openedOneTime = !!matchedRec?.one_time_view;
      this.currentRecipientLabel = `${decrypted.recipientName} • ${masked}`;
      this.openPin = '';

      if (decrypted.docName.endsWith('.cpbundle.json')) {
        try {
          const bundleText = await decrypted.blob.text();
          const parsed = JSON.parse(bundleText);
          if (!parsed.__cipherlock_bundle__ || !Array.isArray(parsed.files) || parsed.files.length === 0) {
            throw new Error('Empty or invalid bundle structure.');
          }
          this.openedBundle = parsed.files.map((f: any) => {
            const raw = atob(f.base64);
            const bytes = new Uint8Array(raw.length);
            for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
            return {
              name: f.name || 'document',
              mimeType: f.mimeType || 'application/octet-stream',
              blob: new Blob([bytes], { type: f.mimeType || 'application/octet-stream' }),
            };
          });
          this.openedBundleIndex = 0;
          this.openedDocName = this.openedBundle[0].name;
          this.openedMimeType = this.openedBundle[0].mimeType;
          this.currentOpenedBlob = this.openedBundle[0].blob;
        } catch {
          throw new Error('Failed to unpack the multi-file capsule bundle.');
        }
      } else {
        this.openedBundle = [];
        this.openedDocName = decrypted.docName;
        this.openedMimeType = decrypted.mimeType;
        this.currentOpenedBlob = decrypted.blob;
      }

      this.isDecrypted = true;
      this.cdr.detectChanges();
      if (this.currentOpenedBlob) await this.renderDecryptedBlob(this.currentOpenedBlob);
      this.startLiveWatermarkRefresh();
      this.startDeadManTimer(matchedRec?.reading_timer_secs || 0);
      await this.loadRecords();
      this.showToast('Document decrypted safely in RAM.', 'success');
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
    } finally {
      this.isUnlocking = false;
      this.cdr.detectChanges();
    }
  }

  async switchOpenedBundleFile(index: number): Promise<void> {
    const f = this.openedBundle[index];
    if (!f) return;
    this.openedBundleIndex = index;
    this.openedDocName = f.name;
    this.openedMimeType = f.mimeType;
    this.currentOpenedBlob = f.blob;
    if (this.pdfLoadingTask) {
      this.pdfLoadingTask.destroy().catch(() => {});
      this.pdfLoadingTask = null;
    }
    this.pdfDoc = null;
    await this.renderDecryptedBlob(f.blob);
  }

  replySecurely(): void {
    const targetName = this.openedSenderName || 'Original Sender';
    const refId = this.openedCapsuleId;
    this.closeViewer();
    this.activeTab = 'send';
    this.recipientName = targetName;
    this.purposeNote = `Secure reply to ${refId}`;
    this.showToast(`Ready to send an encrypted reply to ${targetName}.`, 'info');
  }

  private get liveWatermarkText(): string {
    return `${this.currentRecipientLabel} • ${this.deviceHint} • ${new Date().toLocaleTimeString()}`;
  }

  private startLiveWatermarkRefresh(): void {
    if (this.watermarkInterval) clearInterval(this.watermarkInterval);
    this.watermarkInterval = setInterval(() => {
      if (!this.isDecrypted || !this.dynamicWatermark) return;
      if (this.previewKind === 'pdf') this.renderPdfPage(this.pdfPage);
      else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
      else if (this.previewKind === 'image' && this.currentImageBlob) this.drawImageCanvas(this.currentImageBlob);
    }, 60_000);
  }

  private async renderDecryptedBlob(blob: Blob): Promise<void> {
    const nameLower = this.openedDocName.toLowerCase();
    try {
      if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
        this.previewKind = 'pdf';
        this.isPdf = true;
        const arrayBuffer = await blob.arrayBuffer();
        this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
        this.pdfDoc = await this.pdfLoadingTask.promise;
        this.pdfTotalPages = this.pdfDoc.numPages;
        this.pdfPage = 1;
        await this.renderPdfPage(this.pdfPage);
        return;
      }
      if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(nameLower)) {
        this.previewKind = 'image';
        this.isPdf = false;
        this.pdfTotalPages = 0;
        this.currentImageBlob = blob;
        this.drawImageCanvas(blob);
        return;
      }
      if (nameLower.endsWith('.docx') || blob.type.includes('wordprocessingml')) {
        const result = await mammoth.extractRawText({ arrayBuffer: await blob.arrayBuffer() });
        this.setupPaginatedText(result.value || '(Empty Word document)', `DOCX: ${this.openedDocName}`);
        return;
      }
      if (/\.(xlsx|xls|csv)$/i.test(nameLower) || blob.type.includes('spreadsheet')) {
        const wb = XLSX.read(await blob.arrayBuffer(), { type: 'array' });
        const lines: string[] = [];
        for (const s of wb.SheetNames) {
          lines.push(`=== Sheet: ${s} ===`);
          for (const r of XLSX.utils.sheet_to_json<string[]>(wb.Sheets[s], { header: 1 })) {
            lines.push(r.map((c) => String(c ?? '')).join('  |  '));
          }
        }
        this.setupPaginatedText(lines.join('\n') || '(Empty spreadsheet)', `Sheet: ${this.openedDocName}`);
        return;
      }
      if (blob.type.startsWith('text/') || /\.(txt|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)) {
        this.setupPaginatedText((await blob.text()) || '(Empty file)', `Text: ${this.openedDocName}`);
        return;
      }
    } catch (err: any) {
      this.showToast(`Preview fallback used: ${this.humanizeError(err)}`, 'info');
    }
    this.previewKind = 'fallback';
    this.isPdf = false;
    this.pdfTotalPages = 0;
    this.drawFallbackCanvas(blob);
  }

  private setupPaginatedText(rawText: string, headerTitle: string): void {
    const wrapped: string[] = [];
    for (const rawLine of rawText.split(/\r?\n/)) {
      if (rawLine.length <= 90) wrapped.push(rawLine);
      else for (let i = 0; i < rawLine.length; i += 90) wrapped.push(rawLine.slice(i, i + 90));
    }
    this.textPages = [];
    for (let i = 0; i < wrapped.length; i += 38) {
      this.textPages.push([headerTitle, '─'.repeat(70), ...wrapped.slice(i, i + 38)]);
    }
    this.previewKind = 'text-pages';
    this.isPdf = true;
    this.pdfTotalPages = this.textPages.length || 1;
    this.pdfPage = 1;
    this.renderTextPage(1);
  }

  private renderTextPage(pageNum: number): void {
    const canvas = this.viewerCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const lines = this.textPages[pageNum - 1] || [];
    canvas.width = 800;
    canvas.height = Math.max(420, lines.length * 22 + 50);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    lines.forEach((line, idx) => {
      ctx.fillStyle = idx === 0 ? '#0B2545' : idx === 1 ? '#cbd5e1' : '#1e293b';
      ctx.font = idx === 0 ? 'bold 14px Segoe UI' : '13px Consolas, monospace';
      ctx.fillText(line, 24, 34 + idx * 22);
    });
    if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
    if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
    this.cdr.detectChanges();
  }

  async renderPdfPage(pageNum: number): Promise<void> {
    if (!this.pdfDoc) return;
    const canvas = this.viewerCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    this.isRenderingPage = true;
    try {
      const page = await this.pdfDoc.getPage(pageNum);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = (Math.min(baseVp.width, 820) / baseVp.width) * 1.25;
      const vp = page.getViewport({ scale });
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      await page.render({ canvasContext: ctx, viewport: vp, canvas } as any).promise;
      if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
      if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
      this.cdr.detectChanges();
    } catch (err: any) {
      this.showToast(`Could not render page ${pageNum}: ${this.humanizeError(err)}`, 'error');
    } finally {
      this.isRenderingPage = false;
    }
  }

  async prevPdfPage(): Promise<void> {
    if (this.pdfPage <= 1 || this.isRenderingPage) return;
    this.pdfPage -= 1;
    if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
    else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
  }

  async nextPdfPage(): Promise<void> {
    if (this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
    this.pdfPage += 1;
    if (this.previewKind === 'pdf') await this.renderPdfPage(this.pdfPage);
    else if (this.previewKind === 'text-pages') this.renderTextPage(this.pdfPage);
  }

  private drawImageCanvas(blob: Blob): void {
    const canvas = this.viewerCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const w = Math.min(img.naturalWidth || 720, 760);
        const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);
        if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, w, h, this.liveWatermarkText);
        if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, w, h, this.liveWatermarkText);
      } finally {
        URL.revokeObjectURL(url);
        this.cdr.detectChanges();
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      this.showToast('Could not decode image bytes — showing safe fallback view.', 'error');
      this.drawFallbackCanvas(blob);
    };
    img.src = url;
  }

  private drawFallbackCanvas(blob: Blob): void {
    const canvas = this.viewerCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = 720;
    canvas.height = 360;
    ctx.fillStyle = '#0B2545';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Segoe UI';
    ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '14px Segoe UI';
    ctx.fillText(`Size: ${this.formatFileSize(blob.size)}`, 40, 168);
    if (this.dynamicWatermark) this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.liveWatermarkText);
    if (this.forensicWatermark) this.advSecurity.applyForensicWatermark(ctx, canvas.width, canvas.height, this.liveWatermarkText);
    this.cdr.detectChanges();
  }

  private applyWatermarkOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, text: string): void {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 15px Segoe UI, sans-serif';
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-Math.PI / 6);
    for (let y = -height; y < height; y += 84) {
      for (let x = -width; x < width; x += 390) {
        ctx.fillText(text, x, y);
      }
    }
    ctx.restore();
  }

  closeViewer(): void {
    const shouldAutoBurn = this.isDecrypted && this.openedOneTime && !!this.openedCapsuleId;
    const burnId = this.openedCapsuleId;
    if (this.watermarkInterval) clearInterval(this.watermarkInterval);
    if (this.deadManInterval) clearInterval(this.deadManInterval);
    this.deadManSecondsLeft = 0;
    if (this.pdfLoadingTask) {
      this.pdfLoadingTask.destroy().catch(() => {});
      this.pdfLoadingTask = null;
    }
    this.pdfDoc = null;
    this.textPages = [];
    this.currentImageBlob = null;
    this.currentOpenedBlob = null;
    this.openedBundle = [];
    this.isPdf = false;
    this.isDecrypted = false;
    this.isBlurred = false;
    const canvas = this.viewerCanvas?.nativeElement;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);

    if (shouldAutoBurn) {
      this.inboxRelay.deleteFromInbox(burnId).catch(() => {});
      this.ledgerService
        .appendAuditEvent(burnId, 'Auto-Burned After Reading', 'Inbox chunks purged on close', this.deviceHint)
        .catch(() => {});
    }
  }

  printViaPangoShield(): void {
    try {
      const printWin = window.open('https://print.bharatonlinesafetyservices.com/user', '_blank', 'noopener');
      if (!printWin) {
        this.showToast('Popup blocked — allow popups for CipherLock to open PangoShield.', 'error');
        return;
      }
      if (this.currentOpenedBlob) {
        const blobToSend = this.currentOpenedBlob;
        const docName = this.openedDocName;
        setTimeout(() => {
          try {
            printWin.postMessage(
              { type: 'CIPHERLOCK_RAM_HANDOFF', fileName: docName, mimeType: this.openedMimeType, blob: blobToSend },
              'https://print.bharatonlinesafetyservices.com'
            );
          } catch {}
        }, 1500);
        this.showToast('Sent in-RAM document to PangoShield print queue.', 'success');
      }
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
    }
  }

  async panicRevokeAll(): Promise<void> {
    if (!this.confirmPanic) {
      this.confirmPanic = true;
      setTimeout(() => (this.confirmPanic = false), 5000);
      return;
    }
    this.confirmPanic = false;
    this.isPanicRevoking = true;
    try {
      for (const rec of this.activeCapsules) await this.revokeCapsule(rec.capsule_id);
      this.closeViewer();
      this.clearLastShare();
      this.showToast('Panic Revoke complete: all active keys & inbox capsules wiped.', 'success');
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
    } finally {
      this.isPanicRevoking = false;
      this.cdr.detectChanges();
    }
  }

  exportSecurityReport(): void {
    try {
      const report = {
        exported_at: new Date().toISOString(),
        workspace: this.teamWorkspace,
        summary: {
          active: this.activeCapsules.length,
          expired: this.expiredCapsules.length,
          revoked: this.revokedCapsules.length,
          blocked_attempts: this.totalBlockedAttempts,
          burn_receipts: this.burnReceiptsCount,
          vault_health: this.vaultHealthLabel,
        },
        security_incidents: this.securityIncidents,
        records: this.records,
      };
      const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cipherlock-security-report-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
    }
  }

  exportLedger(): void {
    try {
      const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: any) {
      this.showToast(this.humanizeError(err), 'error');
    }
  }
}

function enteredHashCheck(entered: string, expected: string): boolean {
  return entered !== expected;
}