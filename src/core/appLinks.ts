/**
 * The app's Play Store package and link, in one place. Every share card, QR code and
 * Android file reads it from here (owner, 18 Dec 2026: package changed before launch
 * from the old in.kaliapanjika.pro, which carried another app's name).
 * Once the app is published this package can never change.
 */
export const APP_PACKAGE_ID = 'in.divyajyoti.panchang';
export const APP_PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${APP_PACKAGE_ID}`;

/**
 * Where "Write to us" sends feedback, and the contact line of public/privacy-policy.html (the
 * owner's address, given 18 Dec 2026). Change both together; with it empty the app shows only the
 * Play rating.
 */
export const FEEDBACK_EMAIL = 'abhijitparida859@gmail.com';

/** Shown in feedback mails; keep equal to versionName in setup_android.cjs (a test checks it). */
export const APP_VERSION_NAME = '3.1.0';
