// Test only: a small Google Drive that answers the calls of core/backup/googleDrive.ts.
export interface FakeFile {
  id: string;
  name: string;
  modifiedTime: string;
  text: string;
  appProperties: Record<string, string>;
}

const hex = async (bytes: ArrayBuffer) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (b) => b.toString(16).padStart(2, '0')).join('');

export class FakeDrive {
  files: FakeFile[] = [];
  /** Clock of the Drive. */
  now = () => Date.now();
  mode: 'ok' | 'offline' | 'full' | 'denied' | 'broken' = 'ok';
  calls: string[] = [];
  private n = 0;
  private open = new Map<string, { name: string; appProperties: Record<string, string> }>();

  private async add(meta: { name: string; appProperties: Record<string, string> }, bytes: ArrayBuffer) {
    const f: FakeFile = { id: `f${++this.n}`, name: meta.name, appProperties: meta.appProperties, modifiedTime: new Date(this.now()).toISOString(), text: new TextDecoder().decode(bytes) };
    if (this.mode === 'broken') f.text = f.text.slice(0, -5);
    this.files.push(f);
    return this.show(f);
  }
  private async show(f: FakeFile) {
    const bytes = new TextEncoder().encode(f.text);
    return { id: f.id, modifiedTime: f.modifiedTime, size: String(bytes.length), sha256Checksum: await hex(bytes.buffer as ArrayBuffer), appProperties: f.appProperties };
  }

  fetch = async (input: unknown, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(String(input));
    const method = init.method || 'GET';
    this.calls.push(`${method} ${url.pathname}`);
    const json = (v: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(v), { status, headers });
    if (this.mode === 'offline') throw new TypeError('Failed to fetch');
    if (this.mode === 'denied') return json({ error: {} }, 403);
    if (!String((init.headers as Record<string, string>)?.Authorization).startsWith('Bearer t')) return json({}, 401);
    if (url.pathname.startsWith('/upload/')) {
      if (this.mode === 'full') return json({ error: { errors: [{ reason: 'storageQuotaExceeded' }] } }, 403);
      const type = url.searchParams.get('uploadType');
      if (type === 'resumable' && method === 'POST') {
        const key = `u${++this.n}`;
        this.open.set(key, JSON.parse(String(init.body)));
        return json({}, 200, { Location: `https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=${key}` });
      }
      const body = new Uint8Array(await (init.body as Blob).arrayBuffer());
      if (type === 'resumable') return json(await this.add(this.open.get(url.searchParams.get('upload_id')!)!, body.buffer as ArrayBuffer));
      const text = new TextDecoder().decode(body);
      const boundary = /boundary=(\S+)/.exec((init.headers as Record<string, string>)['Content-Type'])![1];
      const parts = text.split(`--${boundary}`).slice(1, 3).map((p) => p.slice(p.indexOf('\r\n\r\n') + 4, -2));
      return json(await this.add(JSON.parse(parts[0]), new TextEncoder().encode(parts[1]).buffer as ArrayBuffer));
    }
    const id = decodeURIComponent(url.pathname.split('/files/')[1] || '');
    if (method === 'DELETE') {
      this.files = this.files.filter((f) => f.id !== id);
      return new Response(null, { status: 204 });
    }
    if (id) return new Response(this.files.find((f) => f.id === id)!.text);
    return json({ files: await Promise.all([...this.files].sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime)).map((f) => this.show(f))) });
  };
}
