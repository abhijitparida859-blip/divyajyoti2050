// "Send" never saves a file by itself (20 Dec 2026): the phone's list of apps opens, or the share
// sheet waits for one more tap.
import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { askShareSheet, messageLink, onShareRequest, type ShareRequest } from '../core/share/shareSheet';
import { sharePdfBlob } from '../core/share/mobilePosterShare';

type Req = (ShareRequest & { answer: (how: 'web_share' | 'downloaded' | 'cancelled') => void }) | null;
const root = path.resolve(__dirname, '../..');
const pdf = { blob: new Blob(['x'], { type: 'application/pdf' }), fileName: 'a.pdf', title: 'T', caption: 'Message' };
const refuse = () => Promise.reject(Object.assign(new Error('no tap'), { name: 'NotAllowedError' }));

let off = () => {};
afterEach(() => {
  off();
  off = () => {};
  vi.unstubAllGlobals();
});

describe('Send without saving', () => {
  it('waits in the sheet when the browser wants a fresh tap, and saves nothing', async () => {
    const createElement = vi.fn();
    vi.stubGlobal('document', { createElement });
    vi.stubGlobal('navigator', { share: vi.fn(refuse), canShare: () => true });
    let req: Req = null;
    off = onShareRequest((r) => (req = r));
    const result = sharePdfBlob(pdf);
    await vi.waitFor(() => expect(req).not.toBeNull());
    expect(req!.canSend).toBe(true);
    expect(req!.caption).toBe('Message');
    expect(req!.file.name).toBe('a.pdf');
    req!.answer('web_share');
    expect(await result).toBe('web_share');
    expect(req).toBeNull();
    expect(createElement).not.toHaveBeenCalled();
  });

  it('opens the list of apps at once when it may, and respects a closed list', async () => {
    const seen = vi.fn();
    off = onShareRequest((r) => r && seen());
    vi.stubGlobal('navigator', { share: () => Promise.resolve(), canShare: () => true });
    expect(await sharePdfBlob(pdf)).toBe('web_share');
    vi.stubGlobal('navigator', { share: () => Promise.reject(Object.assign(new Error(), { name: 'AbortError' })), canShare: () => true });
    expect(await sharePdfBlob(pdf)).toBe('cancelled');
    expect(seen).not.toHaveBeenCalled();
  });

  it('says so when the browser cannot hand a file over, and closes an older request', async () => {
    let req: Req = null;
    off = onShareRequest((r) => (req = r));
    vi.stubGlobal('navigator', {});
    const first = sharePdfBlob(pdf);
    await vi.waitFor(() => expect(req).not.toBeNull());
    expect(req!.canSend).toBe(false);
    const second = askShareSheet({ file: new File(['y'], 'b.pdf'), title: '', caption: '', canSend: false })!;
    expect(await first).toBe('cancelled');
    expect(req!.file.name).toBe('b.pdf');
    req!.answer('downloaded');
    expect(await second).toBe('downloaded');
  });

  it('writes the whole message into WhatsApp, Telegram and Gmail', () => {
    for (const app of ['whatsapp', 'telegram', 'gmail'] as const) {
      const url = messageLink(app, 'Title', 'राम ♡ सीता\nगुण: 28 / 36');
      expect(decodeURIComponent(url)).toContain('गुण: 28 / 36');
    }
  });

  it('is mounted once, and the Android app sends from its own cache', () => {
    const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
    expect(read('src/App.tsx').split('<ShareSheet />')).toHaveLength(2);
    const java = read('setup_android.cjs');
    for (const fn of ['sharePngImage', 'sharePdfFile', 'shareVideoFile']) {
      const body = java.slice(java.indexOf(`public boolean ${fn}(`)).split('\n        }\n')[0];
      expect(body).toContain('return sendFile(');
      expect(body).not.toContain('insert');
    }
    expect(java).toContain('androidx.core.content.FileProvider');
    expect(read('native/android/res/xml/dj_share_paths.xml')).toContain('path="shared/"');
  });
});
