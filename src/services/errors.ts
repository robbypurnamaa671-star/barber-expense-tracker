/** Errors thrown by services carry an i18n message key, never a raw technical message for the UI. */
export class AppError extends Error {
  readonly messageKey: string;
  readonly fields?: Record<string, string>;
  constructor(messageKey: string, fields?: Record<string, string>) {
    super(messageKey);
    this.name = 'AppError';
    this.messageKey = messageKey;
    this.fields = fields;
  }
}
