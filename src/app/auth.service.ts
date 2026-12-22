import { Injectable } from '@angular/core';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyABHm2A7wEN5kObRoDqeH6w9lIO4-k86oE',
  authDomain: 'cipherlock-1d1e6.firebaseapp.com',
  projectId: 'cipherlock-1d1e6',
  storageBucket: 'cipherlock-1d1e6.firebasestorage.app',
  messagingSenderId: '300738173691',
  appId: '1:300738173691:web:21861b5c83320002c6ae5e',
  measurementId: 'G-GZGNG9HS3R',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private app = initializeApp(firebaseConfig);
  private auth = getAuth(this.app);
  private confirmationResult: ConfirmationResult | null = null;
  private recaptchaVerifier: RecaptchaVerifier | null = null;

  async sendOtp(phoneNumber: string, containerId: string): Promise<void> {
    if (!this.recaptchaVerifier) {
      this.recaptchaVerifier = new RecaptchaVerifier(this.auth, containerId, {
        size: 'invisible',
      });
    }
    const formatted = phoneNumber.startsWith('+')
      ? phoneNumber
      : `+91${phoneNumber.replace(/\D/g, '')}`;
    this.confirmationResult = await signInWithPhoneNumber(
      this.auth,
      formatted,
      this.recaptchaVerifier
    );
  }

  async verifyOtpAndGetToken(otpCode: string): Promise<string> {
    if (!this.confirmationResult) {
      throw new Error('Request an OTP first.');
    }
    const userCred = await this.confirmationResult.confirm(otpCode.trim());
    return await userCred.user.getIdToken();
  }

  async verifyLocalBiometric(): Promise<boolean> {
    if (!window.PublicKeyCredential) return false;
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      await navigator.credentials.get({
        publicKey: { challenge, userVerification: 'required', timeout: 60000 },
      });
      return true;
    } catch {
      return false;
    }
  }
}