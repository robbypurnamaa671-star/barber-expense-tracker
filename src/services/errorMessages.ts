import { AppError } from './errors';
import { StorageError } from './storage';

/** Maps any thrown error to a human-readable i18n key. Raw technical errors are never shown. */
export function errorMessageKey(err: unknown): string {
  if (err instanceof AppError) return err.messageKey;
  if (err instanceof StorageError) {
    switch (err.code) {
      case 'quota':
        return 'error.storageQuota';
      case 'unavailable':
        return 'error.storageUnavailable';
      default:
        return 'error.storageFailed';
    }
  }
  return 'error.generic';
}
