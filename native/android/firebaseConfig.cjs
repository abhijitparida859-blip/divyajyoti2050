// Firebase (crash reports only). The owner drops the file that Firebase gives,
// google-services.json, into native/android/. setup_android.cjs then switches crash
// reports on; without the file (or with a file for another app) they stay off and the
// app has no Firebase code at all.
const fs = require('fs');

const APP_PACKAGE = 'in.divyajyoti.panchang';

/** { on: true } when the file exists, is JSON and has a client for this app's package. */
function readFirebaseConfig(file, pkg = APP_PACKAGE) {
  if (!fs.existsSync(file)) return { on: false, reason: 'missing' };
  let json;
  try {
    json = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return { on: false, reason: 'not-json' };
  }
  const clients = Array.isArray(json && json.client) ? json.client : [];
  const match = clients.some(
    (c) => c && c.client_info && c.client_info.android_client_info && c.client_info.android_client_info.package_name === pkg,
  );
  if (!match) return { on: false, reason: 'other-package' };
  return { on: true, reason: 'ok' };
}

module.exports = { readFirebaseConfig, APP_PACKAGE };
