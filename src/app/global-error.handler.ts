import { ErrorHandler, Injectable } from '@angular/core';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  handleError(error: any): void {
    const raw = error?.rejection || error;
    const message =
      raw?.message || (typeof raw === 'string' ? raw : 'An unexpected error occurred.');

    // Keep full details in console for debugging without crashing the Angular tree
    console.error('[CipherLock GlobalErrorHandler]', raw);

    // Dispatch a custom DOM event so App can display a clean toast
    window.dispatchEvent(
      new CustomEvent('cipherlock:global-error', {
        detail: { message },
      })
    );
  }
}