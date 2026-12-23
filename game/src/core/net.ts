// Multijoueur. Trois façons de jouer :
//  - dans Claude : présence en direct (room) + île partagée et sauvegardes (db), comme avant ;
//  - à deux sur deux ordinateurs, sans serveur à gérer : connexion directe entre navigateurs (WebRTC, bibliothèque PeerJS).
//    Une personne « ouvre son île » (elle reçoit un code), l'autre « rejoint » avec ce code. L'île vit chez celle qui l'ouvre :
//    c'est son navigateur qui garde l'île et qui tranche quand les deux joueurs touchent la même chose en même temps ;
//  - seul : tout reste dans le navigateur (localStorage).
import { Peer as PeerJS } from 'peerjs';
declare global { interface Window { claude?: { use: (n: string) => Promise<any> } } }

export interface Peer { id: string; name: string; look: any; x: number; z: number; y: number; ry: number; speed: number; swim: boolean; action: string; mood: string; tool: string; sit?: boolean; lie?: boolean; chat?: string; chatT?: number; you?: boolean; where?: string }
export type NetMode = 'solo' | 'claude' | 'host' | 'guest';

const clone = (v: any) => (v == null || typeof v !== 'object' ? v : JSON.parse(JSON.stringify(v)));
const J = (v: any) => { try { return JSON.stringify(v ?? null); } catch { return ''; } };
/** préfixe des codes d'île sur le serveur de mise en relation PeerJS (le code affiché au joueur est la fin) */
const PREFIX = 'petite-ile-a-deux-';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans 0/O ni 1/I/L : facile à dicter
import { placeLiberee, signalerEchec } from './partie';
export const PROTO = 3; // version du protocole entre deux jeux : les deux joueurs doivent avoir la même version du fichier

/** listes modifiées par morceaux (meubles d'une maison, rampes) : on transmet ce qui a été ajouté et retiré, pas toute la liste,
 *  pour que deux joueurs qui bougent chacun un meuble en même temps ne s'effacent pas l'un l'autre */
function listMerge(cur: any[] | undefined, base: any[] | undefined, next: any[] | undefined): any[] {
  const out = [...(Array.isArray(cur) ? cur : [])]; const b = (Array.isArray(base) ? base : []).map(J); const n = (Array.isArray(next) ? next : []).map(J);
  const bLeft = [...b]; const added: string[] = [];
  for (const x of n) { const i = bLeft.indexOf(x); if (i >= 0) bLeft.splice(i, 1); else added.push(x); }
  for (const x of bLeft) { const i = out.findIndex((o) => J(o) === x); if (i >= 0) out.splice(i, 1); }   // retirés par le joueur
  for (const x of added) out.push(JSON.parse(x));                                                        // ajoutés par le joueur
  return out;
}
export function mergeEdit(k: string, cur: any, base: any, next: any) {
  if (k.startsWith('int:')) return next == null ? next : listMerge(cur, base, next);
  if (k === 'ramps') return { add: listMerge(cur?.add, base?.add, next?.add), off: [...new Set(listMerge(cur?.off, base?.off, next?.off))] };
  return next;
}

/** à deux, tout le monde suit l'horloge de l'hôte : heure du jeu, météo, saison, marchands et fêtes identiques des deux côtés,
 *  même si l'heure d'un des deux ordinateurs est fausse (on ne corrige qu'au-delà de 3 secondes d'écart) */
const RealDate = Date; let clockOff = 0;
export function setClock(off: number) {
  if (Math.abs(off - clockOff) < 3000 && Math.abs(off) < 3000) return;
  if (Math.abs(off) < 3000) off = 0; clockOff = off;
  if ((globalThis as any).Date === RealDate && off) {
    class DuoDate extends RealDate { constructor(...a: any[]) { if (a.length) super(...(a as [])); else super(RealDate.now() + clockOff); } static now() { return RealDate.now() + clockOff; } }
    (globalThis as any).Date = DuoDate;
  }
}
export const clockOffset = () => clockOff;
const dbg = (...a: any[]) => { if ((globalThis as any).__duoLog) console.log('[duo]', ...a); };
export class Net {
  room: any = null; db: any = null; user: any = null;
  /** identifiant du joueur : gardé d'une partie à l'autre (avant il changeait à chaque chargement hors de Claude) */
  me = Net.localId();
  mode: NetMode = 'solo';
  online = false; onPeers: (p: Peer[]) => void = () => {}; onEdit: (k: string, v: any) => void = () => {}; onEmote: (from: string, d: any) => void = () => {}; onReset: () => void = () => {};
  /** action à trancher par l'île (coffres) : appelée chez celle qui héberge, ou directement en solo */
  onOp: (op: string, a: any, from: string) => any = () => null;
  /** chez l'hôte : vérifie une modification venue d'une invitée (renvoie la raison d'un refus, ou null) */
  onCheck: (k: string, v: any, from: string) => string | null = () => null;
  /** chez l'invitée : une de ses modifications a été refusée par l'île de l'hôte */
  onRefused: (k: string, v: any, cur: any, why: string) => void = () => {};
  /** chez l'invitée : refus immédiat, sans attendre l'hôte (mode visite) */
  onLocalCheck: (k: string, v: any) => string | null = () => null;
  /** message à afficher au joueur (connexion, déconnexion…) */
  onStatus: (text: string, important?: boolean) => void = () => {};
  /** dernière valeur appliquée de chaque modification (texte JSON) : on ne réapplique pas ce qui n'a pas changé */
  private known = new Map<string, string>();
  private fresh(k: string, v: any) { const j = J(v); if (!j) return true; if (this.known.get(k) === j) return false; this.known.set(k, j); return true; }
  private lastSent = 0; private local: Record<string, any> = {}; seed = 0; private unsub: any = null;

  // ---------- connexion directe (deux ordinateurs) ----------
  /** code de l'île : celui qu'on montre (héberger) ou celui qu'on a tapé (rejoindre) */
  code = ''; hostName = ''; joinError = '';
  private peer: any = null; private hostConn: any = null; private conns = new Map<string, any>();
  private others = new Map<string, any>(); private myPres: any = null;
  private remoteShared: Record<string, any> = {}; private waitingWelcome: any[] = [];
  private gen = 0; private pingT: any = 0; private pingAt = 0; private heard = 0; private lostFn: (() => void) | null = null; private watchT: any = 0; private pending = new Map<string, (r: any) => void>(); private outbox: any[] = []; private reconnectT: any = 0; private closing = false;
  myName = '';

  static store(k: string) { try { return localStorage.getItem(k); } catch { return null; } }
  static put(k: string, v: string | null) {
    try { if (v == null) { localStorage.removeItem(k); localStorage.removeItem('TEST:' + k); } else localStorage.setItem(k, v); }
    catch { // navigateur plein : avant, la partie cessait d'être enregistrée sans rien dire. On libère les copies de secours et on réessaie.
      if (v == null) return;
      if (placeLiberee()) { try { localStorage.setItem(k, v); return; } catch { /* */ } }
      signalerEchec();
    }
  }
  static localId() { let id = Net.store('ile-moi'); if (!id) { id = 'j-' + Math.random().toString(36).slice(2, 10); Net.put('ile-moi', id); } return id; }
  /** en invitée, tout ce qui concerne l'île de l'amie est rangé à part : ta propre île n'est jamais touchée */
  private get pre() { return this.mode === 'guest' ? 'invite-' + this.code + ':' : ''; }
  private ls(k: string) { return Net.store(this.pre + k); }
  private lsSet(k: string, v: any) { Net.put(this.pre + k, JSON.stringify(v)); }
  private signal() {
    // serveur de mise en relation : celui, gratuit, de PeerJS ; « ?signal=hote:port » pour en utiliser un autre (tests)
    const m = /[?&]signal=([^&:]+):(\d+)/.exec(location.search);
    return m ? { host: m[1], port: +m[2], path: '/', secure: false, debug: 1 } : { debug: 1 };
  }

  async init() {
    const c = window.claude;
    if (c?.use) {
      try {
        const [room, db, user] = await Promise.all([c.use('room'), c.use('db'), c.use('user')]);
        this.room = room; this.db = db; this.user = user; this.mode = 'claude';
        if (user) { try { this.me = await user.id(); } catch { /* garde l'id local */ } }
        if (room) {
          this.online = true;
          room.onPeers((ch: any) => this.onPeers((ch?.peers ?? []).map((p: any) => ({ ...clone(p.presence || {}), id: p.peer, you: p.isMe && p.sameTab })).filter((p: any) => p && typeof p.x === 'number')), () => {});
          room.on('emote', (m: any) => { if (!(m.isMe && m.sameTab)) this.onEmote(m.peer, m.data); }, () => {});
          room.on('reset', (m: any) => { if (!m?.isMe) this.onReset(); }, () => {});
          room.on('edit', (m: any) => { const d = m?.data; if (d && d.k && (d.s ?? 0) === this.seed && !(m.isMe && m.sameTab)) if (this.fresh(d.k, d.v)) this.onEdit(d.k, clone(d.v)); }, () => {});
        }
        return;
      } catch (e) { console.warn('multijoueur indisponible', e); }
    }
    this.myName = String(this.ownSave()?.name ?? '');
    // hors de Claude : rejoindre ou ouvrir son île si on l'avait demandé (on s'en souvient d'une fois sur l'autre)
    const q = /[?&]ami=([A-Za-z0-9]+)/.exec(location.search);
    const join = q ? q[1].toUpperCase() : Net.store('ile-rejoindre');
    if (join) { await this.joinIsland(join); return; }
    if (Net.store('ile-heberge') === '1' || /[?&]heberger=1/.test(location.search)) this.openIsland();
  }

  // ---------- héberger ----------
  /** ouvre son île : renvoie le code à donner à l'ami */
  openIsland(): string {
    if (this.mode === 'claude' || this.mode === 'guest') return this.code;
    let code = Net.store('ile-code'); if (!code) { code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''); Net.put('ile-code', code); }
    Net.put('ile-heberge', '1'); this.code = code; this.mode = 'host'; this.closing = false;
    let tries = 0;
    const start = () => {
      try { this.peer?.destroy(); } catch { /* */ }
      const p = new PeerJS(PREFIX + code, this.signal() as any); this.peer = p;
      p.on('open', () => { tries = 0; this.online = true; this.onStatus(`Ton île est ouverte. Code à donner : ${code}`); });
      p.on('connection', (conn: any) => this.hostAccept(conn));
      p.on('disconnected', () => { if (!this.closing && !p.destroyed) setTimeout(() => { try { p.reconnect(); } catch { /* */ } }, 2000); });
      p.on('error', (e: any) => {
        const t = e?.type ?? '';
        // juste après un rechargement, le serveur garde parfois l'ancien code quelques secondes : on réessaie
        if ((t === 'unavailable-id' || t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') && !this.closing && tries++ < 40) { this.online = false; setTimeout(start, t === 'unavailable-id' ? 4000 : 5000); if (tries === 3) this.onStatus('Ouverture de ton île… (le serveur de mise en relation ne répond pas encore, on réessaie)'); }
        else if (t === 'browser-incompatible') this.onStatus('Ce navigateur ne permet pas le jeu à deux. Essaie Chrome, Edge ou Firefox.', true);
      });
    };
    start();
    // une amie dont on n'a plus aucune nouvelle depuis 2 minutes (coupure brutale) quitte l'île
    if (!this.watchT) this.watchT = setInterval(() => { const t = RealDate.now(); for (const c of [...this.conns.values()]) if (t - (c.__seen ?? t) > 120000) { try { c.close(); } catch { /* */ } const id = c.__pid; if (this.conns.get(id) === c) { this.conns.delete(id); this.others.delete(id); this.broadcast({ t: 'bye', id }); this.emitPeers(); } } }, 10000);
    return code;
  }
  closeIsland() {
    this.closing = true; Net.put('ile-heberge', null);
    for (const c of this.conns.values()) { try { c.send({ t: 'closed' }); } catch { /* */ } }
    setTimeout(() => { try { this.peer?.destroy(); } catch { /* */ } this.peer = null; this.conns.clear(); this.others.clear(); this.emitPeers(); this.online = false; this.mode = 'solo'; }, 300);
  }
  private hostAccept(conn: any) {
    dbg('hôte : connexion entrante', conn.peer); conn.on('iceStateChanged', (st: any) => dbg('hôte : ice', st)); conn.on('open', () => dbg('hôte : conn ouverte'));
    conn.__seen = RealDate.now();
    conn.on('data', (m: any) => { conn.__seen = RealDate.now(); try { this.hostData(conn, m); } catch (e) { console.warn(e); } });
    const bye = () => { const id = conn.__pid; if (id && this.conns.get(id) === conn) { this.conns.delete(id); this.others.delete(id); this.broadcast({ t: 'bye', id }); this.emitPeers(); this.onStatus(`${conn.__name || 'Ton amie'} a quitté l'île.`); } };
    conn.on('close', bye); conn.on('error', bye);
  }
  private snapshot() { return { t: 'welcome', now: Date.now(), proto: PROTO, seed: this.seed, cfg: this.readShared('island'), shared: this.readShared('shared_' + this.seed), edits: this.local, host: this.myName, peers: this.peerList(true) }; }
  private hostData(conn: any, m: any) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      const id = String(m.id ?? '').slice(0, 40); if (!id) return;
      const old = this.conns.get(id); if (old && old !== conn) { try { old.close(); } catch { /* */ } }
      conn.__pid = id; conn.__name = String(m.name ?? '').slice(0, 20); this.conns.set(id, conn);
      if (m.proto !== PROTO) conn.send({ t: 'warn', text: 'Vos deux fichiers du jeu ne sont pas de la même version : prenez le même fichier pour éviter les surprises.' });
      if (this.seed) conn.send(this.snapshot()); else this.waitingWelcome.push(conn);
      this.onStatus(`${conn.__name || 'Ton amie'} arrive sur ton île !`, true);
      return;
    }
    const id = conn.__pid; if (!id) return;
    if (m.t === 'pres') { this.others.set(id, { ...(m.p ?? {}), id }); this.broadcast({ t: 'pres', id, p: m.p }, conn); this.emitPeers(); return; }
    if (m.t === 'emote') { this.broadcast({ t: 'emote', from: id, d: m.d }, conn); this.onEmote(id, m.d); return; }
    if (m.t === 'edit' && typeof m.k === 'string') {
      if ((m.s ?? this.seed) !== this.seed) return;
      // deux objets posés sur la même case au même moment : l'île de l'hôte refuse le second, qui récupère son objet
      let why: string | null = null; try { why = this.onCheck(m.k, m.v, id); } catch { /* */ }
      if (why) { conn.send({ t: 'refused', k: m.k, v: m.v, cur: this.local[m.k] ?? null, why }); return; }
      const v = mergeEdit(m.k, this.local[m.k], m.base, m.v);
      this.store1(m.k, v); if (this.fresh(m.k, v)) this.onEdit(m.k, clone(v));
      this.broadcast({ t: 'edit', k: m.k, v });   // à tout le monde, l'auteur compris : il reçoit la version fusionnée
      return;
    }
    if (m.t === 'shared' && typeof m.key === 'string') { this.onEdit('shared:' + m.key, clone(m.v)); return; }   // le jeu fusionne puis renvoie l'état à tous
    if (m.t === 'ping') { conn.send({ t: 'pong', c: m.c, now: Date.now() }); return; }
    if (m.t === 'op') { let r: any = null; try { r = this.onOp(String(m.op), m.a, id); } catch (e) { console.warn(e); } conn.send({ t: 'opres', rid: m.rid, r }); return; }
  }
  private broadcast(m: any, except?: any) { for (const c of this.conns.values()) if (c !== except && c.open) { try { c.send(m); } catch { /* */ } } }

  // ---------- rejoindre ----------
  /** rejoint l'île d'un ami (au lancement du jeu) ; en cas d'échec on revient sur sa propre île */
  async joinIsland(code: string) {
    code = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    this.mode = 'guest'; this.code = code; Net.put('ile-rejoindre', code); Net.put('ile-dernier-code', code);
    const ok = await this.connectGuest(true);
    if (!ok) {
      this.joinError = `Impossible de rejoindre l'île ${code}. Vérifie que ton amie a bien ouvert son île (téléphone, appli Joueurs) et que le code est juste. Tu es sur ta propre île.`;
      try { this.peer?.destroy(); } catch { /* */ } this.peer = null; this.hostConn = null;
      Net.put('ile-rejoindre', null); this.mode = 'solo'; this.code = ''; this.online = false;
    }
  }
  /** quitte l'île de l'ami : au prochain lancement on retrouve sa propre île */
  leaveIsland() { this.closing = true; Net.put('ile-rejoindre', null); try { this.peer?.destroy(); } catch { /* */ } }
  private connectGuest(first: boolean): Promise<boolean> {
    return new Promise((resolve) => {
      // chaque tentative a son numéro : une ancienne tentative qui se ferme ne doit pas couper la nouvelle
      const gen = ++this.gen; const live = () => gen === this.gen;
      let done = false, won = false; const end = (v: boolean) => { if (done) return; done = true; won = v; clearTimeout(to); if (!v && live()) { try { p.destroy(); } catch { /* */ } } resolve(v); };
      const to = setTimeout(() => end(false), first ? 25000 : 30000);   // un ordinateur chargé (jeu en cours) met parfois longtemps à rétablir la liaison
      try { this.peer?.destroy(); } catch { /* */ }
      const p = new PeerJS(this.signal() as any); this.peer = p;
      p.on('error', (e: any) => { dbg('invitée : erreur peer', e?.type, String(e)); if (live() && e?.type === 'peer-unavailable') end(false); });
      p.on('open', () => {
        if (!live()) return;
        const conn = p.connect(PREFIX + this.code, { reliable: true, serialization: 'json' }); this.hostConn = conn;
        dbg('invitée : connexion demandée', gen); conn.on('iceStateChanged', (st: any) => dbg('invitée : ice', st)); conn.on('error', (e: any) => dbg('invitée : erreur conn', String(e))); conn.on('close', () => dbg('invitée : conn fermée', gen));
        conn.on('open', () => conn.send({ t: 'hello', id: this.me, name: this.myName, proto: PROTO }));
        conn.on('data', (m: any) => { if (!live()) return; this.heard = RealDate.now(); try { if (m?.t === 'welcome') { this.welcome(m, first); end(true); } else this.guestData(m); } catch (e) { console.warn(e); } });
        const lost = () => { if (!live() || this.hostConn !== conn) return; this.online = false; this.others.clear(); this.emitPeers(); const wasOn = won; end(false); if (!this.closing && wasOn) this.guestLost(); };
        conn.on('close', lost); conn.on('error', lost); this.lostFn = () => { try { conn.close(); } catch { /* */ } lost(); };
      });
    });
  }
  private guestLost() {
    if (this.reconnectT) return;
    this.onStatus('Connexion avec ton amie perdue… on essaie de se reconnecter.', true);
    const again = async () => { this.reconnectT = 0; if (this.closing) return; if (await this.connectGuest(false)) this.onStatus('Reconnecté·e à l\'île de ton amie !', true); else this.reconnectT = setTimeout(again, 5000); };
    this.reconnectT = setTimeout(again, 2000);
  }
  private welcome(m: any, first: boolean) {
    this.online = true; this.hostName = String(m.host ?? '');
    if (typeof m.now === 'number') setClock(m.now - RealDate.now());
    // battement de cœur : une coupure d'internet ne prévient pas toujours ; sans réponse à un ping depuis 12 s, on se reconnecte
    this.pingAt = 0; this.heard = RealDate.now();
    if (!this.pingT) this.pingT = setInterval(() => {
      if (this.mode !== 'guest' || this.closing) return; const t = RealDate.now();
      if (this.online && this.pingAt && this.heard < this.pingAt && t - this.pingAt > 12000) { this.pingAt = 0; this.lostFn?.(); return; }
      if (this.online && (!this.pingAt || this.heard >= this.pingAt)) { this.pingAt = t; this.toHost({ t: 'ping', c: t }); }
    }, 4000);
    this.toHost({ t: 'ping', c: RealDate.now() });   // mesure précise juste après (le message d'arrivée peut être lu en retard pendant le chargement)
    if (m.cfg) this.remoteShared['island'] = m.cfg;
    if (m.seed && m.shared) this.remoteShared['shared_' + m.seed] = m.shared;
    for (const p of m.peers ?? []) if (p?.id && p.id !== this.me) this.others.set(p.id, p);
    if (m.proto !== PROTO) this.onStatus('Vos deux fichiers du jeu ne sont pas de la même version : prenez le même des deux côtés.', true);
    const edits = m.edits && typeof m.edits === 'object' ? m.edits : {};
    if (first) { this.local = edits; }
    else {
      // reconnexion : on applique ce qui a changé pendant la coupure, puis on renvoie ce qu'on a fait hors ligne
      for (const k of Object.keys(this.local)) if (!(k in edits) && this.fresh(k, null)) this.onEdit(k, null);
      this.local = edits; for (const [k, v] of Object.entries(edits)) if (this.fresh(k, v)) this.onEdit(k, clone(v));
      if (m.shared) this.onEdit('shared:shared_' + m.seed, clone(m.shared));
      const out = this.outbox; this.outbox = []; for (const x of out) this.toHost(x);
    }
    this.emitPeers();
  }
  private guestData(m: any) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'pres') { if (m.id !== this.me) this.others.set(m.id, { ...(m.p ?? {}), id: m.id }); this.emitPeers(); }
    else if (m.t === 'bye') { this.others.delete(m.id); this.emitPeers(); }
    else if (m.t === 'edit') { this.local[m.k] = m.v; if (this.fresh(m.k, m.v)) this.onEdit(m.k, clone(m.v)); }
    else if (m.t === 'shared') { this.remoteShared[m.key] = m.v; this.onEdit('shared:' + m.key, clone(m.v)); }
    else if (m.t === 'emote') this.onEmote(m.from, m.d);
    else if (m.t === 'opres') { const f = this.pending.get(m.rid); if (f) { this.pending.delete(m.rid); f(m.r); } }
    else if (m.t === 'pong' && typeof m.now === 'number') { const t = RealDate.now(); if (t - m.c < 5000) setClock(m.now + (t - m.c) / 2 - t); }
    else if (m.t === 'refused') { this.local[m.k] = m.cur; if (this.fresh(m.k, m.cur)) this.onEdit(m.k, clone(m.cur)); this.onRefused(m.k, m.v, m.cur, String(m.why ?? '')); }
    else if (m.t === 'warn') this.onStatus(String(m.text ?? ''), true);
    else if (m.t === 'closed') { this.onStatus('Ton amie a fermé son île. Pour revenir sur la tienne : téléphone, appli Joueurs.', true); }
    else if (m.t === 'reset') this.onReset();
  }
  private toHost(m: any) { const c = this.hostConn; if (c?.open) { try { c.send(m); return; } catch { /* */ } } if (m.t === 'edit' || m.t === 'shared') this.outbox.push(m); }

  // ---------- commun ----------
  private peerList(withMe: boolean) { const l = [...this.others.values()]; if (withMe && this.myPres) l.push({ ...this.myPres, id: this.me }); return l; }
  private emitPeers() { this.onPeers(this.peerList(false).filter((p) => p && typeof p.x === 'number') as Peer[]); }
  private readShared(key: string) { if (this.mode === 'guest') return this.remoteShared[key] ?? null; try { return JSON.parse(this.ls('ile-' + key) || 'null'); } catch { return null; } }
  private store1(k: string, v: any) { this.local[k] = v; if (this.mode !== 'guest') this.lsSet('ile-edits-' + this.seed, this.local); }

  /** chaque île (graine) a ses propres modifications */
  startIsland(seed: number) {
    this.seed = seed;
    if (this.mode !== 'guest') { try { this.local = JSON.parse(this.ls('ile-edits-' + seed) || '{}'); } catch { this.local = {}; } }
    this.known.clear(); for (const [k, v] of Object.entries(this.local)) { this.fresh(k, v); this.onEdit(k, clone(v)); }
    if (this.db) { try { this.unsub?.(); } catch { /* */ } this.unsub = this.db.collection('ile_' + seed).onSnapshot((snap: any) => { const docs = snap?.docs ?? snap ?? []; for (const d of docs) { const data = typeof d.data === 'function' ? d.data() : d.data ?? d; if (data && data.k && this.fresh(data.k, data.v)) this.onEdit(data.k, clone(data.v)); } }); }
    if (this.mode === 'host') { const w = this.waitingWelcome; this.waitingWelcome = []; for (const c of w) if (c.open) c.send(this.snapshot()); }
  }
  sendPresence(p: Partial<Peer>) {
    const now = performance.now(); if (now - this.lastSent < 90) return;
    if (this.room) { this.lastSent = now; this.room.presence(p).catch(() => {}); return; }
    if (this.mode === 'host') { this.lastSent = now; this.myPres = p; if (this.conns.size) this.broadcast({ t: 'pres', id: this.me, p }); }
    else if (this.mode === 'guest') { this.lastSent = now; this.myPres = p; this.toHost({ t: 'pres', p }); }
  }
  emote(d: any) {
    if (this.room) { this.room.emit('emote', d).catch(() => {}); return; }
    if (this.mode === 'host') this.broadcast({ t: 'emote', from: this.me, d }); else if (this.mode === 'guest') this.toHost({ t: 'emote', d });
  }
  wiped = false;
  edit(k: string, v: any) {
    if (this.wiped) return;
    if (this.mode === 'guest') { let why: string | null = null; try { why = this.onLocalCheck(k, v); } catch { /* */ } if (why) { this.onRefused(k, v, this.local[k] ?? null, why); return; } }
    const base = clone(this.local[k]);
    this.fresh(k, v); this.onEdit(k, v);
    this.store1(k, clone(v));
    if (this.mode === 'guest') { this.toHost({ t: 'edit', k, v, base, s: this.seed }); return; }
    if (this.mode === 'host') { this.broadcast({ t: 'edit', k, v }); return; }
    this.room?.emit('edit', { k, v, s: this.seed }).catch(() => {});
    try { this.db?.collection('ile_' + this.seed).doc(k.replace(/[^a-zA-Z0-9_-]/g, '_')).set({ k, v }); } catch { /* ignore */ }
  }
  /** action tranchée par l'île (coffres…) : en invitée, c'est le jeu de l'amie qui décide, pour qu'un objet ne soit jamais perdu ni dupliqué */
  op(name: string, a: any): Promise<any> {
    if (this.mode !== 'guest') return Promise.resolve(this.onOp(name, a, this.me));
    const c = this.hostConn; if (!c?.open) return Promise.resolve(null);
    const rid = Math.random().toString(36).slice(2, 10);
    return new Promise((res) => { const t = setTimeout(() => { this.pending.delete(rid); res(null); }, 8000); this.pending.set(rid, (r) => { clearTimeout(t); res(r); }); try { c.send({ t: 'op', rid, op: name, a }); } catch { clearTimeout(t); this.pending.delete(rid); res(null); } });
  }
  /** sauvegarde du joueur gardée dans le navigateur (sur l'île d'une amie : rangée à part) */
  localSave() { try { return JSON.parse(this.ls('ile-save') || 'null'); } catch { return null; } }
  /** personnage de sa propre île (pour arriver chez une amie avec le même nom et la même apparence) */
  ownSave() { try { return JSON.parse(Net.store('ile-save') || 'null'); } catch { return null; } }
  async loadSave(): Promise<any> {
    try { if (this.db && this.user) { const id = await this.user.id(); const d = await this.db.collection('data/users/' + id).doc('save').get(); const v = d?.data ? (typeof d.data === 'function' ? d.data() : d.data) : d; if (v && v.money !== undefined) return clone(v); } } catch { /* ignore */ }
    return this.localSave();
  }
  private saveT = 0;
  private saveLater = 0;
  save(s: any) {
    if (this.wiped) return;
    this.lsSet('ile-save', s);
    if (!this.db) return;
    // envoi en ligne au plus toutes les 4 s, mais la dernière sauvegarde part toujours (avant, elle était oubliée)
    const now = performance.now(); if (now - this.saveT < 4000) { if (!this.saveLater) this.saveLater = setTimeout(() => { this.saveLater = 0; this.save(s); }, 4000 - (now - this.saveT) + 50) as any; return; } this.saveT = now;
    let copy: any; try { copy = JSON.parse(JSON.stringify(s)); } catch { copy = s; }
    (async () => { try { if (this.db && this.user) { const id = await this.user.id(); await this.db.collection('data/users/' + id).doc('save').set(copy); } } catch { /* ignore */ } })();
  }
  async shared(key: string, def: any) {
    if (this.mode === 'guest') return clone(this.remoteShared[key] ?? def);
    try { if (this.db) { const d = await this.db.doc('partage/' + key).get(); const v = d?.data ? (typeof d.data === 'function' ? d.data() : d.data) : null; if (v) return clone(v); } } catch { /* ignore */ }
    return this.readShared(key) ?? def;
  }
  setShared(key: string, v: any) {
    if (this.mode === 'guest') { this.remoteShared[key] = clone(v); this.toHost({ t: 'shared', key, v }); return; }
    this.lsSet('ile-' + key, v);
    if (this.mode === 'host') { this.broadcast({ t: 'shared', key, v }); return; }
    try { this.db?.doc('partage/' + key).set(v); } catch { /* ignore */ } this.room?.emit('edit', { k: 'shared:' + key, v, s: this.seed }).catch(() => {});
  }
  /** remet tout à zéro : sauvegarde du joueur, île partagée et ses modifications (garde les réglages).
   *  En invitée : on efface seulement ce qu'on gardait de l'île de l'amie, et on rentre chez soi. */
  async wipe() {
    this.wiped = true; const seed = this.seed;
    if (this.mode === 'guest') { const p = this.pre; try { const ks: string[] = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && (k.startsWith(p) || k.startsWith('TEST:' + p))) ks.push(k); } ks.forEach((k) => localStorage.removeItem(k)); } catch { /* */ } this.leaveIsland(); return; }
    try { const raw: string[] = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) raw.push(k); }
      for (const k of raw) { const b = k.startsWith('TEST:') ? k.slice(5) : k; if (b.startsWith('ile-') && !['ile-reglages', 'ile-moi', 'ile-code', 'ile-heberge'].includes(b)) localStorage.removeItem(k); } } catch { /* */ }
    if (this.mode === 'host') { this.broadcast({ t: 'reset', s: seed }); return; }
    const del = async (ref: any, empty: any) => { try { if (ref?.delete) await ref.delete(); else await ref?.set(empty); } catch { try { await ref?.set(empty); } catch { /* */ } } };
    if (this.db) {
      try { if (this.user) { const id = await this.user.id(); await del(this.db.collection('data/users/' + id).doc('save'), {}); } } catch { /* */ }
      for (const k of ['island', 'shared_' + seed]) await del(this.db.doc('partage/' + k), {});
      try { const col = this.db.collection('ile_' + seed); const snap = await col.get?.(); const docs = snap?.docs ?? snap ?? []; await Promise.all((Array.isArray(docs) ? docs : []).map((d: any) => del(d.ref ?? col.doc(d.id), {}))); } catch { /* */ }
    }
    try { await this.room?.emit('reset', { s: seed }); } catch { /* */ }
  }
}
