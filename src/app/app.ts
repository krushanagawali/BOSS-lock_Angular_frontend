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


// import { Component, OnInit, HostListener, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import * as pdfjsLib from 'pdfjs-dist';
// import { CryptoService } from './crypto.service';
// import { AuthService } from './auth.service';

// // Load worker locally from /public (zero external CDN needed)
// pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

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

//   // Tab 3: Open a File (Protected Viewer + OTP + PDF.js)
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

//   // PDF.js state (lives only in volatile browser RAM)
//   private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
//   private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
//   private currentWatermarkText = '';
//   isPdf = false;
//   pdfPage = 1;
//   pdfTotalPages = 0;
//   isRenderingPage = false;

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

//   // --- TAB 3: OPEN A FILE + REAL OTP + PDF.JS ---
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
//     this.closeViewer();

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
//     if (blob.type === 'application/pdf' || this.openedDocName.toLowerCase().endsWith('.pdf')) {
//       this.isPdf = true;
//       const arrayBuffer = await blob.arrayBuffer();
//       this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
//       this.pdfDoc = await this.pdfLoadingTask.promise;
//       this.pdfTotalPages = this.pdfDoc.numPages;
//       this.pdfPage = 1;
//       await this.renderPdfPage(this.pdfPage);
//       return;
//     }

//     this.isPdf = false;
//     this.pdfTotalPages = 0;
//     this.drawImageOrFallbackCanvas(blob);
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
//     if (!this.pdfDoc || this.pdfPage <= 1 || this.isRenderingPage) return;
//     this.pdfPage -= 1;
//     await this.renderPdfPage(this.pdfPage);
//   }

//   async nextPdfPage(): Promise<void> {
//     if (!this.pdfDoc || this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
//     this.pdfPage += 1;
//     await this.renderPdfPage(this.pdfPage);
//   }

//   private drawImageOrFallbackCanvas(blob: Blob): void {
//     const canvas = this.viewerCanvas?.nativeElement;
//     if (!canvas) {
//       this.openError = 'Canvas not ready — click Unlock & View Safely again.';
//       return;
//     }
//     const ctx = canvas.getContext('2d');
//     if (!ctx) return;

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
//           this.applyWatermarkOverlay(ctx, w, h, this.currentWatermarkText);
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
//       ctx.fillText(`MIME Type: ${this.openedMimeType} • Ready for PangoShield`, 40, 175);
//       if (this.dynamicWatermark) {
//         this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.currentWatermarkText);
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


import { Component, OnInit, HostListener, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as pdfjsLib from 'pdfjs-dist';
import { CryptoService } from './crypto.service';
import { AuthService } from './auth.service';

// Load worker locally from /public (zero external CDN needed)
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

interface BurnReceipt {
  capsule_id: string;
  destroyed_at: string;
  reason: string;
  server_sig: string;
}

interface RecordEntry {
  capsule_id: string;
  doc_name: string;
  recipient_name: string;
  masked_mobile: string;
  purpose_note: string;
  status: string;
  open_count: number;
  blocked_attempts: number;
  expires_at: string;
  burn_receipt?: BurnReceipt;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly API_URL = 'https://boss-lock-rust-backend.onrender.com';

  @ViewChild('viewerCanvas') viewerCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  activeTab: 'send' | 'records' | 'open' | 'vault' = 'send';
  searchQuery = '';
  isDragOver = false;

  // Tab 1: Send & Lock
  selectedFile: File | null = null;
  recipientName = '';
  mobile = '';
  purposeNote = '';
  ttlMinutes = 60;
  dynamicWatermark = true;
  oneTimeView = false;
  isLocking = false;
  statusMessage = '';
  errorMessage = '';
  lastCapsuleId = '';

  // Tab 2: My Records
  records: RecordEntry[] = [];
  isLoadingRecords = false;

  // Tab 3: Open a File (Protected Viewer + OTP + Universal Preview)
  openCapsuleId = '';
  openMobile = '';
  selectedCplockFile: File | null = null;
  otpCode = '';
  otpSent = false;
  isSendingOtp = false;
  otpStatus = '';
  isUnlocking = false;
  openError = '';
  isDecrypted = false;
  isBlurred = false;
  openedDocName = '';
  openedMimeType = '';

  // PDF.js state (lives only in volatile browser RAM)
  private pdfLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
  private pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
  private currentWatermarkText = '';
  isPdf = false;
  pdfPage = 1;
  pdfTotalPages = 0;
  isRenderingPage = false;

  constructor(
    private cryptoService: CryptoService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadRecords();
  }

  // --- LIVE DASHBOARD KPI GETTERS ---
  get activeCapsules(): RecordEntry[] {
    return this.records.filter((r) => r.status === 'Active' || r.status === 'Opened');
  }

  get totalBlockedAttempts(): number {
    return this.records.reduce((sum, r) => sum + (r.blocked_attempts || 0), 0);
  }

  get burnReceiptsCount(): number {
    return this.records.filter((r) => !!r.burn_receipt).length;
  }

  get blockedAlerts(): RecordEntry[] {
    return this.records.filter((r) => r.blocked_attempts > 0);
  }

  get filteredRecords(): RecordEntry[] {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return this.records;
    return this.records.filter(
      (r) =>
        r.doc_name.toLowerCase().includes(q) ||
        r.recipient_name.toLowerCase().includes(q) ||
        r.capsule_id.toLowerCase().includes(q) ||
        r.purpose_note.toLowerCase().includes(q)
    );
  }

  get recentRecords(): RecordEntry[] {
    return this.filteredRecords.slice(0, 5);
  }

  getInitials(name: string): string {
    if (!name) return 'CL';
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
    if (rec.status === 'Revoked') return 'Revoked';
    if (rec.status === 'Expired') return 'Expired';
    const diffMs = new Date(rec.expires_at).getTime() - Date.now();
    if (diffMs <= 0) return 'Expired';
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `${mins}m left`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h left`;
    return `${Math.floor(hrs / 24)}d left`;
  }

  // --- ANTI-LEAK LISTENERS ---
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

  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (!this.isDecrypted) return;
    if ((event.ctrlKey || event.metaKey) && ['p', 's', 'c'].includes(event.key.toLowerCase())) {
      event.preventDefault();
      this.openError = 'Copy, Save, and Print shortcuts are disabled in CipherLock Viewer.';
    }
  }

  // --- DRAG & DROP / FILE PICKER ---
  triggerFileInput(): void {
    this.fileInput?.nativeElement?.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
      this.errorMessage = '';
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
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      this.selectedFile = event.dataTransfer.files[0];
      this.errorMessage = '';
    }
  }

  // --- TAB 1: LOCK & SEND ---
  async lockAndSend(): Promise<void> {
    if (!this.selectedFile || !this.recipientName.trim() || !this.mobile.trim()) {
      this.errorMessage = 'Please select a file and enter both recipient name and mobile number.';
      return;
    }

    this.isLocking = true;
    this.errorMessage = '';
    this.statusMessage = 'Encrypting inside browser RAM...';

    try {
      const split = await this.cryptoService.encryptAndSplit(
        this.selectedFile,
        this.recipientName.trim(),
        this.mobile.trim(),
        this.purposeNote.trim() || 'Shared document',
        this.ttlMinutes
      );

      this.statusMessage = 'Sending Half B to Rust volatile RAM...';

      const res = await fetch(`${this.API_URL}/api/capsules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doc_name: this.selectedFile.name,
          recipient_name: this.recipientName.trim(),
          masked_mobile: split.maskedMobile,
          allowed_mobile_hash: split.mobileHash,
          purpose_note: this.purposeNote.trim() || 'Shared document',
          half_b: split.halfBHex,
          ttl_minutes: Number(this.ttlMinutes),
        }),
      });

      if (!res.ok) throw new Error('Could not reach Rust backend on Render.');

      const data = await res.json();
      this.lastCapsuleId = data.capsule_id;
      this.openCapsuleId = data.capsule_id;

      this.downloadCplock(split.envelopeJson, `${this.selectedFile.name}.cplock`);

      this.statusMessage = `Locked! Capsule ID: ${data.capsule_id}. Your .cplock file has been downloaded.`;
      this.selectedFile = null;
      this.recipientName = '';
      this.mobile = '';
      this.purposeNote = '';

      await this.loadRecords();
    } catch (err: any) {
      this.errorMessage = err.message || 'Something went wrong while locking the file.';
      this.statusMessage = '';
    } finally {
      this.isLocking = false;
    }
  }

  private downloadCplock(jsonContent: string, filename: string): void {
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // --- TAB 2: MY RECORDS ---
  async loadRecords(): Promise<void> {
    this.isLoadingRecords = true;
    try {
      const res = await fetch(`${this.API_URL}/api/records`);
      if (res.ok) {
        const list: RecordEntry[] = await res.json();
        this.records = list.reverse();
      }
    } catch {
      // Backend might be waking up from sleep
    } finally {
      this.isLoadingRecords = false;
    }
  }

  async revokeCapsule(capsuleId: string): Promise<void> {
    try {
      const res = await fetch(`${this.API_URL}/api/capsules/${capsuleId}/revoke`, {
        method: 'POST',
      });
      if (res.ok) await this.loadRecords();
    } catch {
      this.errorMessage = 'Failed to revoke capsule.';
    }
  }

  viewReceipt(rec: RecordEntry): void {
    if (!rec.burn_receipt) return;
    const blob = new Blob([JSON.stringify(rec.burn_receipt, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `burn-receipt-${rec.capsule_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // --- TAB 3: OPEN A FILE + REAL OTP + UNIVERSAL PREVIEW ---
  onCplockSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedCplockFile = input.files[0];
      this.openError = '';
    }
  }

  async requestOtp(): Promise<void> {
    if (!this.openMobile.trim()) {
      this.openError = 'Enter your mobile number first.';
      return;
    }
    this.isSendingOtp = true;
    this.openError = '';
    this.otpStatus = '';
    try {
      await this.authService.sendOtp(this.openMobile.trim(), 'recaptcha-container');
      this.otpSent = true;
      this.otpStatus = '6-digit OTP sent! Check your SMS messages.';
    } catch (err: any) {
      this.openError = err.message || 'Failed to send OTP.';
    } finally {
      this.isSendingOtp = false;
    }
  }

  async unlockAndView(): Promise<void> {
    if (!this.openCapsuleId.trim() || !this.openMobile.trim() || !this.selectedCplockFile) {
      this.openError = 'Enter Capsule ID, Mobile Number, and select the .cplock file.';
      return;
    }
    if (!this.otpSent || !this.otpCode.trim()) {
      this.openError = 'Please request and enter the 6-digit OTP first.';
      return;
    }

    this.isUnlocking = true;
    this.openError = '';
    this.closeViewer();

    try {
      // 1. Verify real OTP with Firebase and get signed proof token
      const idToken = await this.authService.verifyOtpAndGetToken(this.otpCode);
      const mobileHash = await this.cryptoService.hashText(this.openMobile.trim());

      // 2. Request Half B from Rust Blind Relay with OTP proof
      const res = await fetch(`${this.API_URL}/api/capsules/${this.openCapsuleId.trim()}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobile_hash: mobileHash,
          firebase_id_token: idToken,
        }),
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || 'Access denied.');
      }

      const { half_b } = await res.json();
      const envelopeJson = await this.selectedCplockFile.text();
      const decrypted = await this.cryptoService.decryptWithHalfB(envelopeJson, half_b);

      this.openedDocName = decrypted.docName;
      this.openedMimeType = decrypted.mimeType;
      this.currentWatermarkText = `${decrypted.recipientName} • ${this.cryptoService.maskMobile(this.openMobile)} • ${new Date().toLocaleString()}`;
      this.isDecrypted = true;

      this.cdr.detectChanges();
      await this.renderDecryptedBlob(decrypted.blob);
      await this.loadRecords();
    } catch (err: any) {
      this.openError = err.message || 'Failed to verify OTP or unlock document.';
    } finally {
      this.isUnlocking = false;
    }
  }

  private async renderDecryptedBlob(blob: Blob): Promise<void> {
    const nameLower = this.openedDocName.toLowerCase();

    // 1. PDF -> PDF.js page-by-page watermarked canvas
    if (blob.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
      this.isPdf = true;
      const arrayBuffer = await blob.arrayBuffer();
      this.pdfLoadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
      this.pdfDoc = await this.pdfLoadingTask.promise;
      this.pdfTotalPages = this.pdfDoc.numPages;
      this.pdfPage = 1;
      await this.renderPdfPage(this.pdfPage);
      return;
    }

    this.isPdf = false;
    this.pdfTotalPages = 0;

    // 2. Images -> Watermarked canvas
    if (blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nameLower)) {
      this.drawImageCanvas(blob);
      return;
    }

    // 3. Text / CSV / JSON / Code / Markdown / Log -> Watermarked text canvas
    if (
      blob.type.startsWith('text/') ||
      blob.type === 'application/json' ||
      /\.(txt|csv|json|md|log|xml|html|css|js|ts|py|rs|sql)$/i.test(nameLower)
    ) {
      const text = await blob.text();
      this.drawTextCanvas(text);
      return;
    }

    // 4. Any other binary/Office file (.docx, .xlsx, .pptx, .zip, etc.) -> Watermarked metadata card
    this.drawFallbackCanvas(blob);
  }

  async renderPdfPage(pageNum: number): Promise<void> {
    if (!this.pdfDoc) return;
    const canvas = this.viewerCanvas?.nativeElement;
    if (!canvas) {
      this.openError = 'Canvas not ready — click Unlock & View Safely again.';
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    this.isRenderingPage = true;
    try {
      const page = await this.pdfDoc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const targetWidth = Math.min(baseViewport.width, 820);
      const scale = (targetWidth / baseViewport.width) * 1.25;
      const viewport = page.getViewport({ scale });

      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);

      await page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      } as any).promise;

      if (this.dynamicWatermark) {
        this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.currentWatermarkText);
      }
      this.cdr.detectChanges();
    } catch (err: any) {
      this.openError = err?.message || 'Could not render PDF page.';
    } finally {
      this.isRenderingPage = false;
    }
  }

  async prevPdfPage(): Promise<void> {
    if (!this.pdfDoc || this.pdfPage <= 1 || this.isRenderingPage) return;
    this.pdfPage -= 1;
    await this.renderPdfPage(this.pdfPage);
  }

  async nextPdfPage(): Promise<void> {
    if (!this.pdfDoc || this.pdfPage >= this.pdfTotalPages || this.isRenderingPage) return;
    this.pdfPage += 1;
    await this.renderPdfPage(this.pdfPage);
  }

  private drawImageCanvas(blob: Blob): void {
    const canvas = this.viewerCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const w = Math.min(img.naturalWidth || 720, 760);
      const h = ((img.naturalHeight || 480) / (img.naturalWidth || 720)) * w;
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);
      if (this.dynamicWatermark) {
        this.applyWatermarkOverlay(ctx, w, h, this.currentWatermarkText);
      }
      URL.revokeObjectURL(url);
      this.cdr.detectChanges();
    };
    img.onerror = () => {
      this.openError = 'Could not decode image bytes.';
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  private drawTextCanvas(content: string): void {
    const canvas = this.viewerCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const lines = content.split(/\r?\n/).slice(0, 60);
    const width = 760;
    const lineHeight = 22;
    const height = Math.max(260, lines.length * lineHeight + 70);

    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px Segoe UI, sans-serif';
    ctx.fillText(`RAM Text Preview: ${this.openedDocName}`, 24, 30);

    ctx.fillStyle = '#334155';
    ctx.font = '13px Consolas, monospace';
    lines.forEach((line, idx) => {
      ctx.fillText(line.slice(0, 95), 24, 60 + idx * lineHeight);
    });

    if (this.dynamicWatermark) {
      this.applyWatermarkOverlay(ctx, width, height, this.currentWatermarkText);
    }
    this.cdr.detectChanges();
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

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Segoe UI, sans-serif';
    ctx.fillText(`Decrypted in RAM: ${this.openedDocName}`, 40, 130);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '14px Segoe UI, sans-serif';
    ctx.fillText(`Size: ${this.formatFileSize(blob.size)}  •  Type: ${this.openedMimeType || 'binary/octet-stream'}`, 40, 168);
    ctx.fillText('Tip: Export Office files (.docx/.pptx/.xlsx) as PDF for page-by-page preview.', 40, 206);

    if (this.dynamicWatermark) {
      this.applyWatermarkOverlay(ctx, canvas.width, canvas.height, this.currentWatermarkText);
    }
    this.cdr.detectChanges();
  }

  private applyWatermarkOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    text: string
  ): void {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 16px Segoe UI, sans-serif';
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-Math.PI / 6);
    for (let y = -height; y < height; y += 80) {
      for (let x = -width; x < width; x += 360) {
        ctx.fillText(text, x, y);
      }
    }
    ctx.restore();
  }

  closeViewer(): void {
    if (this.pdfLoadingTask) {
      this.pdfLoadingTask.destroy().catch(() => {});
      this.pdfLoadingTask = null;
    }
    this.pdfDoc = null;
    this.isPdf = false;
    this.pdfPage = 1;
    this.pdfTotalPages = 0;
    this.isDecrypted = false;
    this.isBlurred = false;
    this.currentWatermarkText = '';
    const canvas = this.viewerCanvas?.nativeElement;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  // --- TAB 4: ALERTS & VAULT ---
  async panicRevokeAll(): Promise<void> {
    for (const rec of this.activeCapsules) {
      await fetch(`${this.API_URL}/api/capsules/${rec.capsule_id}/revoke`, {
        method: 'POST',
      });
    }
    this.closeViewer();
    await this.loadRecords();
    this.statusMessage = 'Panic Revoke complete: all active Half B keys wiped from RAM.';
  }

  exportLedger(): void {
    const blob = new Blob([JSON.stringify(this.records, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cipherlock-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  printViaPangoShield(): void {
    window.open('https://print.bharatonlinesafetyservices.com', '_blank', 'noopener,noreferrer');
  }
}