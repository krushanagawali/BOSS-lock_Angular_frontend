import { Injectable } from '@angular/core';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.firebasestorage.app',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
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