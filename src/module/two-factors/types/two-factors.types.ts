export interface SetupTwoFactorResult {
  userId: string;
  username: string;
  qrCodeDataUrl: string;
  manualEntryKey: string;
  backupCodes: string[];
}

export interface TwoFactorActionResult {
  userId: string;
  username: string;
  success: boolean;
  message: string;
}

export interface ValidateOtpResult {
  userId: string;
  username: string;
  valid: boolean;
}
