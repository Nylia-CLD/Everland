// Multijoueur : présence en direct (room) + île partagée et sauvegardes (db). Sans plateforme : jeu solo (localStorage).
declare global { interface Window { claude?: { use: (n: string) => Promise<any> } } }

export interface Peer { id: string; name: string; look: any; x: number; z: number; y: number; ry: number; speed: number; swim: boolean; action: string; mood: string; tool: string; chat?: string; chatT?: number; you?: boolean; where?: string }

const clone = (v: any) => (v == null || typeof v !== 'object' ? v : JSON.parse(JSON.stringify(v)));
export class Net {
  room: any = null; db: any = null; user: any = null; me = 'solo-' + Math.random().toString(36).slice(2, 8);
  online = false; onPeers: (p: Peer[]) => void = () => {}; onEdit: (k: string, v: any) => void = () => {}; onEmote: (from: string, d: any) => void = () => {}; onReset: () => void = () => {};
  /** dernière valeur appliquée de chaque modification (texte JSON) : on ne réapplique pas ce qui n'a pas changé */
  private known = new Map<string, string>();
  private fresh(k: string, v: any) { let j: string; try { j = JSON.stringify(v ?? null); } catch { return true; } if (this.known.get(k) === j) return false; this.known.set(k, j); return true; }
  private lastSent = 0; private local: Record<string, any> = {}; seed = 0; private unsub: any = null;

  async init() {
    const c = window.claude; if (!c?.use) return;
    try {
      const [room, db, user] = await Promise.all([c.use('room'), c.use('db'), c.use('user')]);
      this.room = room; this.db = db; this.user = user;
      if (user) { try { this.me = await user.id(); } catch { /* garde l'id local */ } }
      if (room) {
        this.online = true;
        room.onPeers((ch: any) => this.onPeers((ch?.peers ?? []).map((p: any) => ({ ...clone(p.presence || {}), id: p.peer, you: p.isMe && p.sameTab })).filter((p: any) => p && typeof p.x === 'number')), () => {});
        room.on('emote', (m: any) => { if (!(m.isMe && m.sameTab)) this.onEmote(m.peer, m.data); }, () => {});
        room.on('reset', (m: any) => { if (!m?.isMe) this.onReset(); }, () => {});
        room.on('edit', (m: any) => { const d = m?.data; if (d && d.k && (d.s ?? 0) === this.seed && !(m.isMe && m.sameTab)) if (this.fresh(d.k, d.v)) this.onEdit(d.k, clone(d.v)); }, () => {});
      }
    } catch (e) { console.warn('multijoueur indisponible', e); }
  }
  /** chaque île (graine) a ses propres modifications */
  startIsland(seed: number) {
    this.seed = seed; const lk = 'ile-edits-' + seed;
    try { this.local = JSON.parse(localStorage.getItem(lk) || '{}'); } catch { this.local = {}; }
    this.known.clear(); for (const [k, v] of Object.entries(this.local)) { this.fresh(k, v); this.onEdit(k, v); }
    if (this.db) { try { this.unsub?.(); } catch { /* */ } this.unsub = this.db.collection('ile_' + seed).onSnapshot((snap: any) => { const docs = snap?.docs ?? snap ?? []; for (const d of docs) { const data = typeof d.data === 'function' ? d.data() : d.data ?? d; if (data && data.k && this.fresh(data.k, data.v)) this.onEdit(data.k, clone(data.v)); } }); }
  }
  sendPresence(p: Partial<Peer>) {
    const now = performance.now(); if (!this.room || now - this.lastSent < 90) return; this.lastSent = now;
    this.room.presence(p).catch(() => {});
  }
  emote(d: any) { this.room?.emit('emote', d).catch(() => {}); }
  wiped = false;
  edit(k: string, v: any) {
    if (this.wiped) return;
    this.fresh(k, v); this.onEdit(k, v);
    this.local[k] = v; try { localStorage.setItem('ile-edits-' + this.seed, JSON.stringify(this.local)); } catch { /* ignore */ }
    this.room?.emit('edit', { k, v, s: this.seed }).catch(() => {});
    try { this.db?.collection('ile_' + this.seed).doc(k.replace(/[^a-zA-Z0-9_-]/g, '_')).set({ k, v }); } catch { /* ignore */ }
  }
  async loadSave(): Promise<any> {
    try { if (this.db && this.user) { const id = await this.user.id(); const d = await this.db.collection('data/users/' + id).doc('save').get(); const v = d?.data ? (typeof d.data === 'function' ? d.data() : d.data) : d; if (v && v.money !== undefined) return clone(v); } } catch { /* ignore */ }
    try { return JSON.parse(localStorage.getItem('ile-save') || 'null'); } catch { return null; }
  }
  private saveT = 0;
  private saveLater = 0;
  save(s: any) {
    if (this.wiped) return;
    try { localStorage.setItem('ile-save', JSON.stringify(s)); } catch { /* ignore */ }
    // envoi en ligne au plus toutes les 4 s, mais la dernière sauvegarde part toujours (avant, elle était oubliée)
    const now = performance.now(); if (now - this.saveT < 4000) { if (!this.saveLater) this.saveLater = setTimeout(() => { this.saveLater = 0; this.save(s); }, 4000 - (now - this.saveT) + 50) as any; return; } this.saveT = now;
    let copy: any; try { copy = JSON.parse(JSON.stringify(s)); } catch { copy = s; }
    (async () => { try { if (this.db && this.user) { const id = await this.user.id(); await this.db.collection('data/users/' + id).doc('save').set(copy); } } catch { /* ignore */ } })();
  }
  async shared(key: string, def: any) { try { if (this.db) { const d = await this.db.doc('partage/' + key).get(); const v = d?.data ? (typeof d.data === 'function' ? d.data() : d.data) : null; if (v) return clone(v); } } catch { /* ignore */ } try { return JSON.parse(localStorage.getItem('ile-' + key) || 'null') ?? def; } catch { return def; } }
  setShared(key: string, v: any) { try { localStorage.setItem('ile-' + key, JSON.stringify(v)); } catch { /* ignore */ } try { this.db?.doc('partage/' + key).set(v); } catch { /* ignore */ } this.room?.emit('edit', { k: 'shared:' + key, v, s: this.seed }).catch(() => {}); }
  /** remet tout à zéro : sauvegarde du joueur, île partagée et ses modifications (garde les réglages) */
  async wipe() {
    this.wiped = true; const seed = this.seed;
    try { const raw: string[] = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) raw.push(k); }
      for (const k of raw) { const b = k.startsWith('TEST:') ? k.slice(5) : k; if (b.startsWith('ile-') && b !== 'ile-reglages') localStorage.removeItem(k); } } catch { /* */ }
    const del = async (ref: any, empty: any) => { try { if (ref?.delete) await ref.delete(); else await ref?.set(empty); } catch { try { await ref?.set(empty); } catch { /* */ } } };
    if (this.db) {
      try { if (this.user) { const id = await this.user.id(); await del(this.db.collection('data/users/' + id).doc('save'), {}); } } catch { /* */ }
      for (const k of ['island', 'shared_' + seed]) await del(this.db.doc('partage/' + k), {});
      try { const col = this.db.collection('ile_' + seed); const snap = await col.get?.(); const docs = snap?.docs ?? snap ?? []; await Promise.all((Array.isArray(docs) ? docs : []).map((d: any) => del(d.ref ?? col.doc(d.id), {}))); } catch { /* */ }
    }
    try { await this.room?.emit('reset', { s: seed }); } catch { /* */ }
  }
}
