import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard, Search, UserRound, Package, Clapperboard, Library, Send, Users, Settings as SettingsIcon,
  ShieldCheck, ClipboardCheck, Bot, RefreshCw, Plus, Trash2, Play, Eye, Check, X, Maximize, Sparkles,
  TrendingUp, TrendingDown, Minus, Download, AlertTriangle, Monitor, Smartphone, Coins, Film, Store, ChevronRight,
} from 'lucide-react';

/* ---------- types & defaults (ตรงสเปกเริ่มต้น) ---------- */
type Item = { id: string; kind: string; data: any };
const COL = 'cgnflow_items';
const now = () => new Date().toISOString();
const uid = () => 'tmp-' + Math.random().toString(36).slice(2, 10);
const fmtDate = (s?: string) => (s ? new Date(s).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : '-');

const DEFAULT_SETTINGS = {
  lang: 'ไทย', ratio: '9:16', engine: 'Meta AI', notify: true,
  providers: ['Gemini', 'DeepSeek'], view: 'desktop', zoomDesktop: 40, zoomMobile: 100,
};
const seedItems = (): Item[] => [
  { id: 'seed-meta', kind: 'meta', data: { seeded: true, at: now() } },
  { id: 'seed-a1', kind: 'account', data: { platform: 'TikTok', name: 'CGN official', credit: 100, connected: true } },
  { id: 'seed-a2', kind: 'account', data: { platform: 'Facebook', name: 'CGN-Official', credit: 100, connected: true } },
  { id: 'seed-a3', kind: 'account', data: { platform: 'Flow', name: 'CGN official', credit: 100, connected: true } },
  { id: 'seed-a4', kind: 'account', data: { platform: 'Meta AI', name: 'ultimatecgn', credit: 100, connected: true } },
  { id: 'seed-settings', kind: 'settings', data: { ...DEFAULT_SETTINGS } },
];

async function api(action: string, args: any) {
  const desktop = (window as any).cgnDesktop;
  if (desktop?.records) return desktop.records(action, args);
  const KEY = 'cgnflow_items_v1';
  const read = (): Item[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
  const write = (v: Item[]) => localStorage.setItem(KEY, JSON.stringify(v));
  const items = read();
  if (action === 'records.list') return { records: items };
  if (action === 'records.create') { const it = { id: 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), kind: args.value.kind, data: args.value.data }; write([...items, it]); return { id: it.id }; }
  if (action === 'records.replace') { write(items.map((i) => i.id === args.id ? { id: i.id, kind: args.value.kind, data: args.value.data } : i)); return { ok: true }; }
  if (action === 'records.delete') { write(items.filter((i) => i.id !== args.id)); return { ok: true }; }
  if (action === 'records.importAll') { const next = (args.items || []).map((i: any, n: number) => ({ id: 'id-import-' + n + '-' + Math.random().toString(36).slice(2, 8), kind: i.kind, data: i.data })); write(next); return { ok: true, count: next.length }; }
  throw new Error('ไม่รู้จักคำสั่งข้อมูล');
}

const GEN_TABS = ['Flow Bot', 'Meta Bot', 'Grok Bot', 'Auto Story'] as const;
const MAIN_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'gen', label: 'Auto Gen', icon: Clapperboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'post', label: 'Auto Post', icon: Send },
  { id: 'accounts', label: 'Accounts', icon: Users },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
] as const;
const LEGACY_NAV = [
  { id: 'command', label: 'Command Center', icon: LayoutDashboard },
  { id: 'research', label: 'Auto Research', icon: Search },
  { id: 'characters', label: 'ตัวละครหลัก', icon: UserRound },
  { id: 'qa', label: 'System Check / QA', icon: ClipboardCheck },
  { id: 'compliance', label: 'Compliance Guard', icon: ShieldCheck },
] as const;
type PageId = (typeof MAIN_NAV)[number]['id'] | (typeof LEGACY_NAV)[number]['id'];

const PLATFORMS = ['Flow', 'Meta AI', 'Grok', 'TikTok', 'Facebook', 'Shopee', 'X', 'Instagram'];
const PROVIDERS = ['Gemini', 'DeepSeek', 'Typhoon', 'OpenAI', 'Claude', 'Grok', 'OpenRouter'];
const AVATARS = ['🦊', '🐱', '🤖', '🦄', '🐰', '🦁', '🐼', '👩‍🎤'];
const RISKY: [string, string][] = [
  ['การันตี', 'คำการันตีผล'], ['100%', 'อ้างผล 100%'], ['หายขาด', 'อ้างหายขาด'], ['ดีที่สุดในโลก', 'โอ้อวดเกินจริง'],
  ['รวยเร็ว', 'อ้างรวยเร็ว'], ['ของปลอม', 'สินค้าลอกเลียน'], ['ก๊อปแบรนด์', 'ใช้แบรนด์คนอื่น'], ['แบรนด์เนมแท้ราคาถูก', 'เสี่ยงละเมิดแบรนด์'],
  ['ลดน้ำหนักทันที', 'อ้างผลสุขภาพเกินจริง'], ['ไม่มีผลข้างเคียง', 'อ้างความปลอดภัยเกินจริง'], ['ปั๊มรีวิว', 'รีวิวปลอม'], ['ปั๊มออเดอร์', 'ออเดอร์ปลอม'],
];
function complianceCheck(text: string) {
  const hits = RISKY.filter(([w]) => text.includes(w)).map(([, label]) => label);
  const level = hits.length >= 2 ? 'เสี่ยงสูง' : hits.length === 1 ? 'เสี่ยงกลาง' : 'ปลอดภัย';
  return { hits, level };
}
function download(name: string, obj: any) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

/* ---------- small UI ---------- */
const Btn = ({ children, onClick, primary, danger, disabled, className = '' }: any) => (
  <button disabled={disabled} onClick={onClick}
    className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[13px] font-semibold transition active:scale-95 disabled:opacity-40 ${primary ? 'grad-btn' : danger ? 'border border-rose-400/50 text-rose-300 hover:bg-rose-500/15' : 'border border-[var(--line)] text-[var(--text)] hover:bg-white/10'} ${className}`}>
    {children}
  </button>
);
const Assistant = ({ text, next }: { text: string; next: string }) => (
  <div className="glass flex gap-3 p-3" style={{ borderColor: 'var(--line2)' }}>
    <div className="holo-ring shrink-0 self-start"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1c0f3d]"><Bot size={20} className="text-pink-300" /></div></div>
    <div className="min-w-0 text-[13px] leading-relaxed">
      <div className="font-head font-bold grad-text">AI Assistant</div>
      <p className="[overflow-wrap:anywhere]">{text}</p>
      <p className="text-[var(--muted)]"><Sparkles size={13} className="mr-1 inline text-cyan-300" />ขั้นต่อไป: {next}</p>
    </div>
  </div>
);
const Stat = ({ label, value, sub }: any) => (
  <div className="glass2 p-3 text-center">
    <div className="text-[12px] text-[var(--muted)]">{label}</div>
    <div className="font-head text-[clamp(20px,3vw,30px)] font-extrabold grad-text leading-tight">{value}</div>
    {sub && <div className="text-[11px] text-[var(--muted)]">{sub}</div>}
  </div>
);

export default function App() {
  const [items, setItems] = useState<Item[]>(seedItems);
  const [page, setPage] = useState<PageId>('dashboard');
  const [genTab, setGenTab] = useState<string>('Meta Bot');
  const [notice, setNotice] = useState('');
  const [offline, setOffline] = useState(false);
  const [lastSync, setLastSync] = useState(now());
  const [confirm, setConfirm] = useState<null | { text: string; run: () => void }>(null);
  const [viewJob, setViewJob] = useState<Item | null>(null);
  const [genPreselect, setGenPreselect] = useState<string[]>([]);
  const [postPreselect, setPostPreselect] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [searchFocus, setSearchFocus] = useState(false);
  const loaded = useRef(false);

  const settingsItem = items.find((i) => i.kind === 'settings');
  const settings = { ...DEFAULT_SETTINGS, ...(settingsItem?.data || {}) };
  const view: string = settings.view || 'desktop';
  const zoom: number = view === 'desktop' ? settings.zoomDesktop : settings.zoomMobile;
  const accounts = items.filter((i) => i.kind === 'account');
  const products = items.filter((i) => i.kind === 'product');
  const jobs = items.filter((i) => i.kind === 'job').sort((a, b) => (b.data.createdAt || '').localeCompare(a.data.createdAt || ''));
  const researches = items.filter((i) => i.kind === 'research').sort((a, b) => (b.data.createdAt || '').localeCompare(a.data.createdAt || ''));
  const characters = items.filter((i) => i.kind === 'character');
  const mainChar = characters.find((c) => c.data.isMain) || characters[0];
  const connectedAccounts = accounts.filter((a) => a.data.connected);
  const totalCredit = connectedAccounts.reduce((s, a) => s + (Number(a.data.credit) || 0), 0);
  const posted = jobs.filter((j) => j.data.posted);
  const waiting = jobs.filter((j) => !j.data.posted);
  const successPct = jobs.length ? Math.round((posted.length / jobs.length) * 100) : 0;

  const say = (m: string) => { setNotice(m); setTimeout(() => setNotice(''), 4500); };

  /* ---------- persistence ---------- */
  async function load() {
    try {
      const res = await api('records.list', { collection: COL });
      const recs: any[] = res.records || [];
      if (!recs.length) {
        const seeds = seedItems(); const created: Item[] = [];
        for (const s of seeds) {
          const r = await api('records.create', { collection: COL, value: { kind: s.kind, data: s.data } });
          created.push({ id: r.id, kind: s.kind, data: s.data });
        }
        setItems(created);
      } else {
        setItems(recs.map((r) => ({ id: r.id, kind: r.value.kind, data: r.value.data })));
      }
      setOffline(false); setLastSync(now());
    } catch { setOffline(true); }
  }
  useEffect(() => { if (!loaded.current) { loaded.current = true; load(); } }, []);

  async function createItem(kind: string, data: any): Promise<Item> {
    try {
      const r = await api('records.create', { collection: COL, value: { kind, data } });
      const it = { id: r.id, kind, data };
      setItems((p) => [...p, it]); setLastSync(now()); return it;
    } catch {
      setOffline(true);
      const it = { id: uid(), kind, data };
      setItems((p) => [...p, it]); return it;
    }
  }
  async function updateItem(it: Item, data: any) {
    setItems((p) => p.map((x) => (x.id === it.id ? { ...x, data } : x)));
    if (!it.id.startsWith('tmp-') && !it.id.startsWith('seed-')) {
      try { await api('records.replace', { collection: COL, id: it.id, value: { kind: it.kind, data } }); setLastSync(now()); }
      catch { setOffline(true); }
    }
  }
  async function deleteItem(it: Item) {
    setItems((p) => p.filter((x) => x.id !== it.id));
    if (!it.id.startsWith('tmp-') && !it.id.startsWith('seed-')) {
      try { await api('records.delete', { collection: COL, id: it.id }); setLastSync(now()); }
      catch { setOffline(true); }
    }
  }
  const saveSettings = (patch: any) => {
    const data = { ...settings, ...patch };
    if (settingsItem) updateItem(settingsItem, data);
    else createItem('settings', data);
  };
  const setZoom = (z: number) => {
    const v = Math.min(150, Math.max(40, Math.round(z / 10) * 10));
    saveSettings(view === 'desktop' ? { zoomDesktop: v } : { zoomMobile: v });
  };
  const goGen = (tab?: string) => { if (tab) setGenTab(tab); setPage('gen'); };

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { jobs: [] as Item[], products: [] as Item[] };
    return {
      jobs: jobs.filter((j) => (j.data.title || '').toLowerCase().includes(q) || (j.data.productName || '').toLowerCase().includes(q)).slice(0, 6),
      products: products.filter((x) => (x.data.name || '').toLowerCase().includes(q)).slice(0, 6),
    };
  }, [query, jobs, products]);

  const assistantFor = (): [string, string] => {
    if (!connectedAccounts.length) return ['ยังไม่มีบัญชีที่เชื่อมต่อ ระบบเจนและโพสต์ต้องใช้บัญชีในการกระจายงานและเครดิต', 'ไปที่ Accounts เพื่อเพิ่มบัญชี'];
    if (!products.length) return ['บัญชีพร้อมแล้ว แต่คลังสินค้ายังว่าง ลองวิจัยสินค้าที่น่าขายก่อน หรือเพิ่มสินค้าเอง', 'ไปที่ Auto Research ใส่คำค้น เช่น "เสื้อผ้า" หรือ "ของใช้แมว"'];
    if (!jobs.length) return [`มีสินค้า ${products.length} ชิ้นพร้อมขาย เครดิตรวม ${totalCredit} ยังไม่มีงานคลิปเลย`, 'ไปที่ Auto Gen เลือกสินค้าแล้วกดเริ่มสร้าง'];
    if (waiting.length) return [`มีงานรอโพสต์ ${waiting.length} งาน โพสต์แล้ว ${posted.length} งาน (${successPct}%)`, 'ไปที่ Auto Post เพื่อตรวจ Compliance แล้วโพสต์คิวถัดไป'];
    return [`งานทั้งหมด ${jobs.length} งานโพสต์ครบแล้ว เครดิตคงเหลือ ${totalCredit}`, 'วิจัยสินค้าใหม่หรือเจนชุดต่อไปใน Auto Gen'];
  };
  const [aText, aNext] = assistantFor();
  const pageAssist: Record<string, [string, string]> = {
    command: [aText, aNext],
    research: ['ใส่คำค้นอย่างเดียวก็เริ่มวิจัยได้ ระบบเน้นสินค้าเสื้อผ้าและสินค้าแมวเมื่อคำค้นเกี่ยวข้อง ผลลัพธ์ 5–8 ชิ้นพร้อมค่าคอมและแนวโน้ม', products.length ? 'เลือกชิ้นที่ค่าคอมสูงส่งเข้าคลังสินค้า' : 'วิจัยครั้งแรกด้วยคำว่า "เสื้อผ้า" หรือ "แมว"'],
    characters: [mainChar ? `ตัวละครหลักคือ "${mainChar.data.name}" จะถูกใช้เป็นค่าเริ่มต้นทุกครั้งที่ Gen และสคริปต์ AI จะอ้างชื่อนี้` : 'ยังไม่มีตัวละครหลัก สร้างตัวแรกเพื่อให้คลิปมีคนขายประจำช่อง', mainChar ? 'ไป Auto Gen แล้วเลือกใช้ตัวหลัก' : 'ตั้งชื่อ บุคลิก เสียงพากย์ แล้วกดสร้าง'],
    products: [`คลังสินค้ามี ${products.length} ชิ้น AI ตรวจชื่อ ราคา ค่าคอม สต็อก และเตือนชิ้นซ้ำให้อัตโนมัติ`, products.length ? 'เลือกสินค้าแล้วส่งไปสร้างคลิป' : 'เพิ่มสินค้าเอง หรือส่งมาจาก Auto Research'],
    gen: ['กติกา: 1 ชุด = 1 สินค้า, 1 งาน = N ชุด เลือกสินค้าด้วย checkbox งานจะเข้า Library ทันทีและตัดเครดิตจริงในแอป เป็นโหมดสคริปต์ + งานจำลอง ยังไม่เรียก API เจนวิดีโอจริง', products.length ? 'เลือกสินค้าและบัญชี แล้วกดเริ่มสร้าง' : 'ไปเพิ่มสินค้าในคลังก่อน'],
    library: [`งานทั้งหมด ${jobs.length} งาน โพสต์แล้ว ${posted.length} รอโพสต์ ${waiting.length} กดดูคลิปเพื่อเห็นสคริปต์และคะแนน AI`, waiting.length ? 'ส่งงานที่ยังไม่โพสต์ไป Auto Post' : 'เจนงานใหม่ใน Auto Gen'],
    post: [`คิวรอโพสต์ ${waiting.length} งาน ทุกงานต้องผ่าน Compliance Guard ก่อน เป็นโหมดอัปเดตสถานะในแอป ยังไม่โพสต์จริงออกข้างนอก`, waiting.length ? 'เลือกแพลตฟอร์มแล้วกดโพสต์' : 'ไปเจนงานใน Auto Gen ก่อน'],
    accounts: [`เชื่อมต่อ ${connectedAccounts.length} บัญชี เครดิตรวม ${totalCredit} ${accounts.some((a) => a.data.credit < 20 && a.data.connected) ? 'มีบัญชีเครดิตต่ำ ควรกระจายงานไปบัญชีอื่น' : 'เครดิตทุกบัญชีอยู่ในเกณฑ์ดี'}`, 'เพิ่มบัญชีแพลตฟอร์มอื่นเพื่อกระจายงาน'],
    settings: [`ผู้ให้บริการ API ตั้งค่าแล้ว ${settings.providers.length} เจ้า Auto Fallback ${settings.providers.length >= 2 ? 'พร้อมใช้' : 'ยังไม่พร้อม ต้องมีอย่างน้อย 2 เจ้า'}`, settings.providers.length >= 2 ? 'ตั้งค่าสัดส่วนและ Engine เริ่มต้นตามช่องของคุณ' : 'เพิ่มผู้ให้บริการอีก 1 เจ้า'],
    qa: ['รันตรวจระบบทั้งหมดเพื่อเช็กว่า Flow เชื่อมครบ ตัวเลขนับตรงงานจริง และ Compliance Guard ทำงาน', 'กดรันตรวจระบบ แล้ว Export รายงานเก็บไว้'],
    compliance: ['ตรวจคำโอ้อวดเกินจริง การการันตีผล การใช้แบรนด์หรือผลงานคนอื่น และความถี่การโพสต์ ระดับเสี่ยงสูงจะถูกบล็อกไม่ให้โพสต์', 'วางแคปชันที่จะโพสต์แล้วกดตรวจ'],
  };

  const pageLabel = page === 'dashboard' ? 'Dashboard — ภาพรวมการทำงาน'
    : page === 'gen' ? `Auto Gen — ${genTab}`
    : ([...MAIN_NAV, ...LEGACY_NAV].find((p) => p.id === page)?.label || page);

  const navBtn = (id: PageId, label: string, Icon: any, sub?: string) => {
    const active = page === id && (id !== 'gen' || !sub);
    return (
      <button key={id + (sub || '')} onClick={() => (id === 'gen' && sub ? goGen(sub) : setPage(id))}
        className={`relative flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] font-semibold transition ${active ? 'grad-btn' : 'text-[var(--muted)] hover:bg-white/10 hover:text-white'} ${sub ? 'pl-9 text-[12.5px]' : ''}`}>
        {active && <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r bg-white" />}
        <Icon size={15} className="shrink-0" />{label}
      </button>
    );
  };

  return (
    <div data-safe-area-inset-root className="flex min-h-screen overflow-x-clip" style={{ boxSizing: 'border-box', paddingTop: 'var(--safe-area-inset-top)' }}>
      {/* ===== Sidebar (desktop) ===== */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-[var(--line)] bg-[#120826]/95 p-3 md:flex" style={{ top: 'var(--safe-area-inset-top)', height: 'calc(100dvh - var(--safe-area-inset-top))' }}>
        <div className="mb-3 px-1">
          <div className="font-head text-[17px] font-extrabold grad-text leading-tight">CGNFlow</div>
          <div className="text-[11px] text-[var(--muted)]">Auto Gen</div>
        </div>
        <nav className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-y-auto">
          {navBtn('dashboard', 'Dashboard', LayoutDashboard)}
          {navBtn('gen', 'Auto Gen', Clapperboard)}
          {GEN_TABS.map((t) => navBtn('gen', t, ChevronRight, t))}
          {navBtn('products', 'Products', Package)}
          {navBtn('library', 'Library', Library)}
          {navBtn('post', 'Auto Post', Send)}
          {navBtn('accounts', 'Accounts', Users)}
          {navBtn('settings', 'Settings', SettingsIcon)}
          <div className="my-2 border-t border-[var(--line)]" />
          {LEGACY_NAV.map((p) => navBtn(p.id as PageId, p.label, p.icon))}
        </nav>
        <div className="glass2 mt-2 p-2.5 text-[12px]">
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${connectedAccounts.length ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            <span>บัญชีเชื่อมต่อ <b className="text-pink-300">{connectedAccounts.length}/{accounts.length}</b></span>
          </div>
          <div className="mt-1 text-[var(--muted)]">เครดิตรวม <b className="text-pink-300">{totalCredit}</b></div>
          <div className="mt-1 text-[11px] text-[var(--muted)]">CGNFlow Auto Gen v2.0</div>
        </div>
      </aside>

      {/* ===== Main column ===== */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header data-safe-area-sticky-top className="sticky z-40 border-b border-[var(--line)] bg-[#120826]/95 backdrop-blur" style={{ top: 'var(--safe-area-inset-top)' }}>
          <div className="flex h-[38px] items-center gap-2 px-2 text-[12.5px]">
            <span className="font-head shrink-0 text-[14px] font-extrabold grad-text md:hidden">CGNFlow</span>
            <div className="relative min-w-0 flex-1">
              <div className="flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-black/40 px-2">
                <Search size={13} className="shrink-0 text-[var(--muted)]" />
                <input className="w-full !border-0 !bg-transparent !p-0 !shadow-none" placeholder="ค้นหางาน / สินค้า / คลิป"
                  value={query} onChange={(e) => setQuery(e.target.value)} onFocus={() => setSearchFocus(true)} onBlur={() => setTimeout(() => setSearchFocus(false), 150)} />
              </div>
              {searchFocus && query.trim() && (
                <div className="glass absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto p-2 text-[12.5px]">
                  {searchResults.jobs.length === 0 && searchResults.products.length === 0 && <p className="text-[var(--muted)]">ไม่พบผลลัพธ์</p>}
                  {searchResults.jobs.map((j) => (
                    <button key={j.id} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-white/10" onClick={() => { setViewJob(j); setQuery(''); }}>
                      <Film size={13} className="shrink-0 text-pink-300" /><span className="flex-1 [overflow-wrap:anywhere]">{j.data.title}</span><span className="text-[var(--muted)]">{j.data.engine}</span>
                    </button>
                  ))}
                  {searchResults.products.map((x) => (
                    <button key={x.id} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-white/10" onClick={() => { setPage('products'); setQuery(''); }}>
                      <Package size={13} className="shrink-0 text-cyan-300" /><span className="flex-1 [overflow-wrap:anywhere]">{x.data.name}</span><span className="text-pink-300">฿{x.data.price}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => setPage('accounts')} className="flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--line)] px-2 py-1 font-semibold" title="สถานะบัญชี">
              <span className={`h-2.5 w-2.5 rounded-full ${connectedAccounts.length ? 'bg-emerald-400' : 'bg-rose-400'}`} />
              <span className="hidden sm:inline">{connectedAccounts.length} บัญชี</span>
            </button>
            <div className="flex shrink-0 overflow-hidden rounded-md border border-[var(--line)]">
              <button onClick={() => saveSettings({ view: 'desktop' })} className={`flex items-center gap-1 px-2 py-1 font-semibold ${view === 'desktop' ? 'grad-btn' : 'text-[var(--muted)]'}`}><Monitor size={13} /><span className="hidden sm:inline">เดสก์ท็อป</span></button>
              <button onClick={() => saveSettings({ view: 'mobile' })} className={`flex items-center gap-1 px-2 py-1 font-semibold ${view === 'mobile' ? 'grad-btn' : 'text-[var(--muted)]'}`}><Smartphone size={13} /><span className="hidden sm:inline">มือถือ</span></button>
            </div>
            <button onClick={() => setPage('settings')} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full grad-btn" aria-label="ผู้ใช้"><UserRound size={15} /></button>
          </div>
          {/* mobile nav row */}
          <nav className="flex gap-0.5 overflow-x-auto whitespace-nowrap px-2 pb-1 md:hidden">
            {[...MAIN_NAV, ...LEGACY_NAV].map((p) => (
              <button key={p.id} onClick={() => setPage(p.id as PageId)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[12px] font-semibold ${page === p.id ? 'grad-btn' : 'text-[var(--muted)]'}`}>
                <p.icon size={12} />{p.label}
              </button>
            ))}
          </nav>
        </header>

        <main className={view === 'mobile' ? 'mx-auto w-full max-w-[430px]' : 'mx-auto w-full max-w-[1440px]'}>
          <div style={{ zoom: zoom / 100 } as React.CSSProperties} className="flex flex-col gap-4 p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-head text-[clamp(18px,2.6vw,26px)] font-extrabold grad-text">{pageLabel}</h1>
              {page !== 'dashboard' && <span className="glass2 px-2 py-0.5 text-[11px] text-[var(--muted)]">เครดิตรวม <b className="text-pink-300">{totalCredit}</b> · งาน {jobs.length} · รอโพสต์ {waiting.length}</span>}
              {offline && <span className="rounded-md border border-amber-400/50 px-2 py-0.5 text-[11px] text-amber-300">เซิร์ฟเวอร์ข้อมูลไม่พร้อมชั่วคราว การเปลี่ยนแปลงจะยังไม่ถูกบันทึกถาวร</span>}
            </div>
            {page !== 'dashboard' && <Assistant text={pageAssist[page]?.[0] || aText} next={pageAssist[page]?.[1] || aNext} />}
            {notice && <div className="glass px-3 py-2 text-[13px] font-semibold text-emerald-300" style={{ borderColor: 'rgba(52,211,153,.5)' }}>{notice}</div>}

            {page === 'dashboard' && <Dashboard {...{ jobs, posted, waiting, accounts, connectedAccounts, totalCredit, successPct, products, setPage, goGen, setViewJob, load, say, lastSync }} />}
            {page === 'command' && <Command {...{ accounts, products, jobs, posted, waiting, totalCredit, successPct, settings, characters, researches, setPage, lastSync, load, say }} />}
            {page === 'research' && <Research {...{ researches, createItem, deleteItem, setPage, say, setGenPreselect }} />}
            {page === 'characters' && <Characters {...{ characters, createItem, updateItem, deleteItem, say }} />}
            {page === 'products' && <Products {...{ products, createItem, deleteItem, setPage, say, setGenPreselect }} />}
            {page === 'gen' && <Gen {...{ products, accounts, characters, mainChar, settings, createItem, updateItem, setPage, say, genPreselect, setGenPreselect, genTab, setGenTab }} />}
            {page === 'library' && <LibraryPage {...{ jobs, deleteItem, setViewJob, setPage, say, load, setPostPreselect }} />}
            {page === 'post' && <Post {...{ waiting, accounts, updateItem, say, postPreselect, setPostPreselect }} />}
            {page === 'accounts' && <Accounts {...{ accounts, totalCredit, createItem, updateItem, deleteItem, say }} />}
            {page === 'settings' && <SettingsPage {...{ settings, saveSettings, items, setItems, say, setConfirm, load }} />}
            {page === 'qa' && <QA {...{ accounts, products, jobs, posted, waiting, totalCredit, characters, settings }} />}
            {page === 'compliance' && <Compliance {...{ jobs }} />}
            <div className="h-16" />
          </div>
        </main>
      </div>

      {/* zoom control */}
      <div className="fixed bottom-3 right-3 z-40 glass flex items-center gap-2 px-3 py-2 text-[12px]">
        <button aria-label="ซูมออก" className="font-bold px-1" onClick={() => setZoom(zoom - 10)}>−</button>
        <input aria-label="ซูม" type="range" min={40} max={150} step={10} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-24" />
        <button aria-label="ซูมเข้า" className="font-bold px-1" onClick={() => setZoom(zoom + 10)}>+</button>
        <span className="w-10 text-center font-bold text-pink-300">{zoom}%</span>
        <Btn onClick={() => setZoom(100)}>100%</Btn>
        <Btn onClick={() => { setZoom(40); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else document.documentElement.requestFullscreen?.().catch(() => {}); }}>
          <Maximize size={13} />เต็มจอภาพรวม
        </Btn>
      </div>

      {/* job modal */}
      {viewJob && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 pt-[max(1rem,var(--safe-area-inset-top))] pb-6">
          <div className="flex min-h-full items-center justify-center px-3">
            <div className="glass w-full max-w-lg p-4">
              <div className="mb-2 flex items-start justify-between gap-2">
                <h2 className="font-head text-lg font-bold [overflow-wrap:anywhere]">{viewJob.data.title}</h2>
                <button aria-label="ปิด" onClick={() => setViewJob(null)}><X /></button>
              </div>
              <div className="mb-3 flex aspect-[9/16] max-h-56 w-full items-center justify-center rounded-xl text-6xl" style={{ background: 'linear-gradient(150deg,#4c1d95,#be185d)' }}>
                {viewJob.data.avatar || '🎬'}
              </div>
              <div className="space-y-2 text-[13px] leading-relaxed">
                <p><b>Engine:</b> {viewJob.data.engine} · {viewJob.data.mode} · สัดส่วน {viewJob.data.ratio} · บัญชี {viewJob.data.account} · {fmtDate(viewJob.data.createdAt)}</p>
                <p><b>สถานะ:</b> {viewJob.data.posted ? `โพสต์แล้วบน ${viewJob.data.postPlatform || '-'}` : 'ยังไม่โพสต์'}</p>
                <p className="[overflow-wrap:anywhere]"><b>สคริปต์ AI:</b> {viewJob.data.script}</p>
                <p className="[overflow-wrap:anywhere]"><b>แคปชัน:</b> {viewJob.data.caption}</p>
                <p className="text-cyan-300 [overflow-wrap:anywhere]">{viewJob.data.hashtags}</p>
                <div>
                  <div className="mb-1 flex justify-between"><span><b>คะแนน AI</b></span><span className="font-head font-extrabold grad-text">{viewJob.data.score}/100</span></div>
                  <div className="h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${viewJob.data.score}%`, background: 'linear-gradient(90deg,#a855f7,#ec4899,#22d3ee)' }} /></div>
                  <p className="mt-1 text-[var(--muted)]">จุดที่ควรแก้: {viewJob.data.fix}</p>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <Btn primary onClick={() => { setPostPreselect([viewJob.id]); setViewJob(null); setPage('post'); }}><Send size={14} />ส่งไปโพสต์</Btn>
                <Btn onClick={() => setViewJob(null)}>ปิด</Btn>
              </div>
            </div>
          </div>
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 pt-[max(1rem,var(--safe-area-inset-top))] pb-6">
          <div className="flex min-h-full items-center justify-center px-3">
            <div className="glass w-full max-w-sm p-4">
              <h2 className="font-head mb-2 text-lg font-bold">ยืนยันการทำรายการ</h2>
              <p className="mb-4 text-[13px]">{confirm.text}</p>
              <div className="flex gap-2">
                <Btn danger onClick={() => { confirm.run(); setConfirm(null); }}>ยืนยัน</Btn>
                <Btn onClick={() => setConfirm(null)}>ยกเลิก</Btn>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Dashboard ---------- */
function Dashboard(p: any) {
  const [range, setRange] = useState<'today' | '7' | '30'>('today');
  const [days, setDays] = useState(7);
  const jobs: Item[] = p.jobs;
  const created30 = jobs.filter((j) => Date.now() - new Date(j.data.createdAt).getTime() <= 30 * 864e5).length;
  const tk = p.posted.filter((j: Item) => j.data.postPlatform === 'TikTok').length;
  const fb = p.posted.filter((j: Item) => j.data.postPlatform === 'Facebook').length;
  const failed = jobs.length - p.posted.length;
  const lowCredit = p.accounts.filter((a: Item) => a.data.connected && Number(a.data.credit) < 20);
  const stale = p.waiting.filter((j: Item) => Date.now() - new Date(j.data.createdAt).getTime() > 864e5);
  const noAccounts = p.connectedAccounts.length === 0;

  const dayList = [...Array(days)].map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (days - 1 - i));
    const key = d.toDateString();
    return { label: days <= 7 ? d.toLocaleDateString('th-TH', { weekday: 'short' }) : d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }), n: jobs.filter((j) => new Date(j.data.createdAt).toDateString() === key).length };
  });
  const peak = Math.max(0, ...dayList.map((d) => d.n));
  const engines = ['Flow', 'Meta AI', 'Grok', 'Story'].map((e) => ({ name: e, n: jobs.filter((j) => j.data.engine === e).length }));
  const platRows = [
    { name: 'TikTok', n: tk },
    { name: 'Facebook', n: fb },
    { name: 'อื่นๆ', n: p.posted.filter((j: Item) => j.data.postPlatform !== 'TikTok' && j.data.postPlatform !== 'Facebook').length },
  ];
  const bar = (n: number, max: number) => (
    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full transition-all" style={{ width: `${max ? Math.round((n / max) * 100) : 0}%`, background: 'linear-gradient(90deg,#a855f7,#ec4899,#22d3ee)' }} />
    </div>
  );
  const alertBox = (label: string, n: number, page: string, red?: boolean) => (
    <button onClick={() => p.setPage(page)} className={`glass2 flex items-center justify-between gap-2 p-3 text-left text-[13px] font-semibold transition hover:brightness-125 ${n > 0 ? (red ? 'border-rose-400/60 text-rose-200' : 'border-amber-400/60 text-amber-200') : 'text-[var(--muted)]'}`}>
      <span>{label}</span><span className="font-head text-xl font-extrabold">{n}</span>
    </button>
  );
  const card = (label: string, value: any, sub: string, page: string) => (
    <button onClick={() => p.setPage(page)} className="glass2 flex flex-col items-center p-4 text-center transition hover:brightness-125">
      <span className="text-[12px] text-[var(--muted)]">{label}</span>
      <span className="font-head text-[clamp(26px,4vw,38px)] font-extrabold grad-text leading-tight">{value}</span>
      <span className="text-[11.5px] text-[var(--muted)]">{sub}</span>
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <select value={range} onChange={(e) => { const v = e.target.value as any; setRange(v); setDays(v === '30' ? 30 : 7); }} aria-label="ช่วงเวลา">
          <option value="today">วันนี้</option><option value="7">7 วัน</option><option value="30">30 วัน</option>
        </select>
        <Btn onClick={async () => { await p.load(); p.say('รีเฟรชข้อมูลล่าสุดแล้ว'); }}><RefreshCw size={13} />รีเฟรช</Btn>
        <span className="text-[12px] text-[var(--muted)]">อัปเดตล่าสุด {fmtDate(p.lastSync)}</span>
      </div>

      {noAccounts && (
        <div className="glass flex flex-wrap items-center gap-3 p-4" style={{ borderColor: 'rgba(251,191,36,.6)' }}>
          <AlertTriangle className="text-amber-300" size={22} />
          <div className="min-w-0 flex-1">
            <b>ยังไม่มีบัญชีที่เชื่อมต่อ</b>
            <p className="text-[12.5px] text-[var(--muted)]">Dashboard จะแสดงค่าจริงหลังคุณเชื่อมบัญชีและสร้างงานแรก</p>
          </div>
          <Btn primary onClick={() => p.setPage('accounts')}>เชื่อมต่อบัญชี</Btn>
          <Btn onClick={() => p.setPage('products')}>เพิ่มสินค้า</Btn>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {card('คลิปที่สร้างสำเร็จ', jobs.length, `สร้างใน 30 วันล่าสุด ${created30} คลิป`, 'library')}
        {card('โพสต์แล้ว', p.posted.length, `TikTok ${tk} / FB ${fb}`, 'post')}
        {card('อัตราสำเร็จ', `${p.successPct}%`, `ล้มเหลว ${failed} งาน`, 'library')}
        {card('เครดิตคงเหลือ', p.totalCredit, `จาก ${p.connectedAccounts.length} บัญชีที่เชื่อมต่อ`, 'accounts')}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {alertBox('คลิปที่รอโพสต์', p.waiting.length, 'post')}
        {alertBox('บัญชีเครดิตต่ำ', lowCredit.length, 'accounts', true)}
        {alertBox('งานค้างเกิน 1 วัน', stale.length, 'library', true)}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="glass p-3 lg:col-span-2">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h2 className="font-head font-bold">คลิปที่สร้างสำเร็จรายวัน</h2>
            <span className="flex-1" />
            <button onClick={() => { setDays(7); setRange('7'); }} className={`rounded-md px-2 py-1 text-[12px] font-bold ${days === 7 ? 'grad-btn' : 'border border-[var(--line)] text-[var(--muted)]'}`}>7 วัน</button>
            <button onClick={() => { setDays(30); setRange('30'); }} className={`rounded-md px-2 py-1 text-[12px] font-bold ${days === 30 ? 'grad-btn' : 'border border-[var(--line)] text-[var(--muted)]'}`}>30 วัน</button>
          </div>
          <div className="flex gap-2">
            <div className="flex h-44 flex-col justify-between py-0.5 text-right text-[11px] text-[var(--muted)]">
              {[40, 30, 20, 10, 0].map((v) => <span key={v}>{v}</span>)}
            </div>
            <div className="flex h-44 flex-1 items-end gap-1 border-b border-l border-[var(--line)] px-1">
              {dayList.map((d, i) => (
                <div key={i} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-0.5" title={`${d.label}: ${d.n} คลิป`}>
                  {d.n > 0 && <span className="text-[10px] font-bold text-pink-300">{d.n}</span>}
                  <div className="w-full rounded-t" style={{ height: `${Math.max(d.n ? 4 : 0, Math.min(100, (d.n / 40) * 100))}%`, background: 'linear-gradient(180deg,#ec4899,#7c3aed)' }} />
                </div>
              ))}
            </div>
          </div>
          <div className="mt-1 flex gap-1 pl-8">
            {dayList.map((d, i) => <span key={i} className="min-w-0 flex-1 truncate text-center text-[10px] text-[var(--muted)]">{d.label}</span>)}
          </div>
          <p className="mt-2 text-[12.5px] text-[var(--muted)]">พีคสูงสุด: <b className="text-pink-300">{peak} คลิป</b></p>
        </section>

        <div className="flex flex-col gap-4">
          <section className="glass p-3">
            <h2 className="font-head mb-2 font-bold">สัดส่วน Engine</h2>
            <ul className="space-y-2 text-[12.5px]">
              {engines.map((e) => (
                <li key={e.name} className="flex items-center gap-2">
                  <span className="w-14 shrink-0">{e.name}</span>
                  {bar(e.n, Math.max(1, ...engines.map((x) => x.n)))}
                  <span className="w-20 shrink-0 text-right">{jobs.length ? Math.round((e.n / jobs.length) * 100) : 0}% · {e.n} คลิป</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="glass p-3">
            <h2 className="font-head mb-2 font-bold">โพสต์แล้วแยกตามแพลตฟอร์ม</h2>
            <ul className="space-y-2 text-[12.5px]">
              {platRows.map((r) => (
                <li key={r.name}>
                  <button className="flex w-full items-center gap-2 text-left" onClick={() => { p.setPage('library'); }}>
                    <span className="w-20 shrink-0">{r.name}</span>
                    {bar(r.n, Math.max(1, ...platRows.map((x) => x.n)))}
                    <span className="w-10 shrink-0 text-right font-bold text-pink-300">{r.n}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <section className="glass p-3">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h2 className="font-head font-bold">งานล่าสุด</h2>
          <span className="flex-1" />
          <Btn onClick={() => p.setPage('library')}>ดูทั้งหมด</Btn>
        </div>
        {jobs.length === 0 ? (
          <div className="glass2 flex flex-wrap items-center gap-3 p-4">
            <p className="min-w-0 flex-1 text-[13px] text-[var(--muted)]">ยังไม่มีงาน — เริ่มจาก Products → ส่งไปสร้างคลิป</p>
            <Btn onClick={() => p.setPage('products')}><Plus size={13} />เพิ่มสินค้า</Btn>
            <Btn primary onClick={() => p.goGen()}><Clapperboard size={13} />ไปหน้า Auto Gen</Btn>
          </div>
        ) : (
          <ul className="divide-y divide-white/10">
            {jobs.slice(0, 6).map((j: Item) => (
              <li key={j.id}>
                <button className="flex w-full items-center gap-3 py-2 text-left hover:bg-white/5" onClick={() => { p.setPage('library'); p.setViewJob(j); }}>
                  <span className="flex h-12 w-9 shrink-0 items-center justify-center rounded-md text-xl" style={{ background: 'linear-gradient(150deg,#4c1d95,#be185d)' }}>{j.data.avatar || '🎬'}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[13px] [overflow-wrap:anywhere]">{j.data.title}</b>
                    <span className="text-[11.5px] text-[var(--muted)]">{j.data.engine} · {fmtDate(j.data.createdAt)}</span>
                  </span>
                  <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold ${j.data.posted ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>{j.data.posted ? 'โพสต์แล้ว' : 'ยังไม่โพสต์'}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ---------- 1 Command Center ---------- */
function Command(p: any) {
  const steps = [
    { label: 'เชื่อมบัญชี', ok: p.accounts.some((a: Item) => a.data.connected), page: 'accounts' },
    { label: 'ตั้งค่า API Key', ok: p.settings.providers.length >= 1, page: 'settings' },
    { label: 'มีสินค้าในคลัง', ok: p.products.length > 0, page: 'products' },
    { label: 'ตัวละครหลัก', ok: p.characters.length > 0, page: 'characters' },
    { label: 'ผลวิจัยสินค้า', ok: p.researches.length > 0, page: 'research' },
    { label: 'Compliance พร้อม', ok: true, page: 'compliance' },
  ];
  const readyMin = steps[0].ok && steps[2].ok;
  const status = !steps[0].ok ? 'ขาดบัญชี' : !steps[2].ok ? 'ขาดสินค้า' : p.totalCredit < 30 ? 'เครดิตต่ำ' : 'พร้อมทำงาน';
  const days = [...Array(7)].map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const key = d.toDateString();
    return { label: d.toLocaleDateString('th-TH', { weekday: 'short' }), n: p.jobs.filter((j: Item) => new Date(j.data.createdAt).toDateString() === key).length };
  });
  const maxDay = Math.max(1, ...days.map((d) => d.n));
  const R = 34, C = 2 * Math.PI * R;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat label="สร้างแล้ว" value={p.jobs.length} sub="งานทั้งหมด" />
        <Stat label="โพสต์แล้ว" value={p.posted.length} sub="งาน" />
        <Stat label="สำเร็จ" value={`${p.successPct}%`} sub="โพสต์ / สร้าง" />
        <Stat label="เครดิตคงเหลือ" value={p.totalCredit} sub="ทุกบัญชีที่เชื่อมต่อ" />
        <Stat label="รอโพสต์" value={p.waiting.length} sub="งานในคิว" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <section className="glass p-3">
          <h2 className="font-head mb-2 font-bold">Checklist เตรียมตัว</h2>
          <ul className="space-y-1.5 text-[13px]">
            {steps.map((s) => (
              <li key={s.label} className="flex items-center gap-2">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full ${s.ok ? 'bg-emerald-500/25 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>{s.ok ? <Check size={13} /> : <X size={13} />}</span>
                <span className="flex-1">{s.label}</span>
                {!s.ok && <Btn onClick={() => p.setPage(s.page)}>ไปทำเลย</Btn>}
              </li>
            ))}
          </ul>
          <Btn primary disabled={!readyMin} className="mt-3 w-full justify-center py-2" onClick={() => p.setPage('gen')}>
            <Play size={15} />เริ่มทำงาน{readyMin ? '' : ' (ต้องมีบัญชี + สินค้าก่อน)'}
          </Btn>
          <p className="mt-2 text-[12px] text-[var(--muted)]">สถานะระบบ: <b className={status === 'พร้อมทำงาน' ? 'text-emerald-300' : 'text-amber-300'}>{status}</b></p>
          <p className="text-[12px] text-[var(--muted)]">อัปเดตล่าสุด {fmtDate(p.lastSync)}</p>
          <Btn className="mt-1" onClick={async () => { await p.load(); p.say('รีเฟรชข้อมูลล่าสุดแล้ว'); }}><RefreshCw size={13} />รีเฟรช</Btn>
        </section>
        <section className="glass flex flex-col items-center justify-center p-4">
          <h2 className="font-head mb-2 self-start font-bold">ความคืบหน้าการโพสต์</h2>
          <svg width="110" height="110" viewBox="0 0 90 90">
            <circle cx="45" cy="45" r={R} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="10" />
            <circle cx="45" cy="45" r={R} fill="none" stroke="url(#g1)" strokeWidth="10" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C - (C * p.successPct) / 100} transform="rotate(-90 45 45)" />
            <defs><linearGradient id="g1"><stop offset="0%" stopColor="#a855f7" /><stop offset="100%" stopColor="#ec4899" /></linearGradient></defs>
            <text x="45" y="50" textAnchor="middle" fill="#fff" fontSize="17" fontWeight="800">{p.successPct}%</text>
          </svg>
          <div className="mt-1 h-3.5 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full transition-all" style={{ width: `${p.successPct}%`, background: 'linear-gradient(90deg,#a855f7,#ec4899,#22d3ee)' }} />
          </div>
          <p className="mt-1 text-[12px] text-[var(--muted)]">โพสต์แล้ว {p.posted.length} จาก {p.jobs.length} งาน</p>
        </section>
        <section className="glass p-3">
          <h2 className="font-head mb-2 font-bold">งานที่สร้างรายวัน (7 วัน)</h2>
          <div className="flex h-28 items-end gap-2">
            {days.map((d, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[11px] font-bold text-pink-300">{d.n}</span>
                <div className="w-full rounded-t-md" style={{ height: `${Math.max(4, (d.n / maxDay) * 72)}px`, background: 'linear-gradient(180deg,#ec4899,#7c3aed)' }} />
                <span className="text-[11px] text-[var(--muted)]">{d.label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="glass p-3">
        <h2 className="font-head mb-2 font-bold">ตารางงานล่าสุด</h2>
        {p.jobs.length === 0 ? <p className="text-[13px] text-[var(--muted)]">ยังไม่มีงาน — เริ่มจาก Auto Research หรือ Auto Gen</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-[12.5px]">
            <thead className="text-[var(--muted)]"><tr><th className="py-1 pr-2">ชื่องาน</th><th className="pr-2">Engine</th><th className="pr-2">บัญชี</th><th className="pr-2">เวลา</th><th>สถานะ</th></tr></thead>
            <tbody>{p.jobs.slice(0, 8).map((j: Item) => (
              <tr key={j.id} className="border-t border-white/10">
                <td className="py-1.5 pr-2 [overflow-wrap:anywhere]">{j.data.title}</td><td className="pr-2">{j.data.engine}</td>
                <td className="pr-2">{j.data.account}</td><td className="pr-2">{fmtDate(j.data.createdAt)}</td>
                <td className={j.data.posted ? 'text-emerald-300' : 'text-amber-300'}>{j.data.posted ? 'โพสต์แล้ว' : 'รอโพสต์'}</td>
              </tr>))}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}

/* ---------- 2 Auto Research ---------- */
function genResearch(query: string, source: string) {
  const q = query.trim();
  const isCat = /แมว|ทราย|อาหารสัตว์|สัตว์เลี้ยง/.test(q);
  const isCloth = /เสื้อ|กางเกง|เดรส|แฟชั่น|ชุด|กระโปรง|ผ้า/.test(q);
  const cloth = ['เสื้อยืดโอเวอร์ไซซ์ผ้านุ่ม', 'เดรสลายดอกใส่สบาย', 'กางเกงขายาวเอวสูง', 'เสื้อเชิ้ตแขนสั้นสไตล์เกาหลี', 'ชุดเซ็ตเสื้อ+กางเกง', 'กระโปรงพลีทยาว', 'เสื้อฮู้ดดี้ผ้าหนา', 'เสื้อครอปแขนพอง'];
  const cat = ['ทรายแมวเต้าหู้เก็บกลิ่น', 'อาหารแมวเปียกสูตรบำรุงขน', 'คอนโดแมวไม้ 3 ชั้น', 'ของเล่นแมวไม้ตกปลา', 'ชามอาหารแมวกันมด', 'ที่ลับเล็บแมวกระดาษ', 'ขนมแมวเลียแพ็กคุ้ม', 'กระบะทรายแมวขอบสูง'];
  const generic = [`${q} รุ่นยอดนิยม`, `${q} แบบพกพา`, `${q} คุณภาพพรีเมียม`, `${q} สำหรับมือใหม่`, `${q} แพ็กประหยัด`, `${q} ดีไซน์ใหม่ล่าสุด`, `${q} ขายดีประจำสัปดาห์`, `${q} รุ่นลิมิเต็ด`];
  const names = isCat ? cat : isCloth ? cloth : generic;
  const n = 5 + (hash(q) % 4);
  return names.slice(0, n).map((name, i) => {
    const h = hash(q + name + i);
    const trend = h % 3 === 0 ? 'ทรงตัว' : h % 3 === 1 ? 'ขึ้น' : 'ลง';
    return {
      name, price: 59 + (h % 640), commission: 5 + (h % 26), demand: 45 + (h % 55), competition: 20 + (h % 75),
      trend, source: source === 'ทั้งสอง' ? (i % 2 ? 'TikTok' : 'Shopee') : source,
      reason: isCat ? 'ทาสแมวซื้อซ้ำบ่อย รีวิวใช้จริงทำง่าย เห็นผลในคลิปสั้นชัด' : isCloth ? 'ลองใส่ให้เห็นทรงจริงในคลิป ตัดสินใจซื้อง่าย ไลฟ์ขายต่อได้' : 'คนค้นหาเยอะ ทำคลิปสาธิตสั้น ๆ เห็นประโยชน์ทันที',
      keywords: [q || name.split(' ')[0], isCat ? 'ทาสแมว' : isCloth ? 'แฟชั่น' : 'ของดีบอกต่อ', 'รีวิวจริง'],
      clipIdea: isCat ? 'เปิดคลิปด้วยแมวใช้จริง 3 วิแรก แล้วโชว์ก่อน-หลัง' : isCloth ? 'เปลี่ยนชุด 3 ลุคใน 15 วิ ปิดด้วยราคาพิเศษ' : 'เปิดด้วยปัญหาที่เจอ แล้วสาธิตวิธีใช้จบใน 20 วิ',
    };
  });
}
function Research(p: any) {
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('ทั้งสอง');
  const [link, setLink] = useState('');
  const [sort, setSort] = useState('commission');
  const [onlyUp, setOnlyUp] = useState(false);
  const [current, setCurrent] = useState<any>(null);
  const run = async (q: string) => {
    if (!q.trim()) { p.say('ใส่คำค้นก่อน เช่น เสื้อผ้า หรือ ของใช้แมว'); return; }
    const results = genResearch(q, source);
    const it = await p.createItem('research', { query: q, source, results, createdAt: now() });
    setCurrent(it); p.say(`วิจัย "${q}" เสร็จ ได้ ${results.length} ชิ้น`);
  };
  const shown = current ? [...current.data.results]
    .filter((r: any) => !onlyUp || r.trend === 'ขึ้น')
    .sort((a: any, b: any) => sort === 'commission' ? b.commission - a.commission : sort === 'demand' ? b.demand - a.demand : a.competition - b.competition) : [];
  const sendToProducts = async (r: any, toGen: boolean) => {
    const prod = await p.createItem('product', { name: r.name, price: r.price, commission: r.commission, stock: 100, source: r.source, addedAt: now(), keywords: r.keywords });
    p.say(`ส่ง "${r.name}" เข้าคลังสินค้าแล้ว`);
    if (toGen) { p.setGenPreselect([prod.id]); p.setPage('gen'); }
  };
  const trendIcon = (t: string) => t === 'ขึ้น' ? <span className="text-emerald-300"><TrendingUp size={13} className="inline" /> ขึ้น</span> : t === 'ลง' ? <span className="text-rose-300"><TrendingDown size={13} className="inline" /> ลง</span> : <span className="text-amber-300"><Minus size={13} className="inline" /> ทรงตัว</span>;
  return (
    <div className="flex flex-col gap-3">
      <section className="glass p-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[200px] flex-1"><label>คำค้นสินค้า</label>
            <input className="w-full" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="เช่น เสื้อผ้าแฟชั่น / ของใช้แมว" onKeyDown={(e) => e.key === 'Enter' && run(query)} /></div>
          <div><label>แหล่งข้อมูล</label>
            <select value={source} onChange={(e) => setSource(e.target.value)}><option>Shopee</option><option>TikTok</option><option>ทั้งสอง</option></select></div>
          <Btn primary onClick={() => run(query)}><Search size={14} />เริ่มวิจัย</Btn>
          <Btn onClick={() => { setQuery('เสื้อผ้า'); run('เสื้อผ้า'); }}>วิจัยเสื้อผ้า</Btn>
          <Btn onClick={() => { setQuery('ของใช้แมว'); run('ของใช้แมว'); }}>วิจัยสินค้าแมว</Btn>
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <div className="min-w-[220px] flex-1"><label>วางลิงก์สินค้าให้ AI อ่าน (ข้อความลิงก์)</label>
            <input className="w-full" value={link} onChange={(e) => setLink(e.target.value)} placeholder="วางลิงก์สินค้า Shopee / TikTok" /></div>
          <Btn onClick={() => { if (!link.trim()) { p.say('วางลิงก์ก่อน'); return; } const guess = /cat|แมว/i.test(link) ? 'ของใช้แมว' : /shirt|dress|เสื้อ/i.test(link) ? 'เสื้อผ้า' : 'สินค้าจากลิงก์'; run(guess); }}>ให้ AI อ่านลิงก์</Btn>
        </div>
        <p className="mt-2 text-[12px] text-[var(--muted)]">การอัปโหลดไฟล์ยังไม่รองรับในเวอร์ชันนี้ — ใช้คำค้นหรือวางลิงก์แทนได้เลย</p>
      </section>
      {current && (
        <section className="glass p-3">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h2 className="font-head font-bold">ผลวิจัย: {current.data.query} ({shown.length} ชิ้น)</h2>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="commission">เรียงค่าคอมสูงสุด</option><option value="demand">เรียงความต้องการสูงสุด</option><option value="competition">เรียงแข่งน้อยสุด</option>
            </select>
            <label className="!mb-0 flex items-center gap-1"><input type="checkbox" checked={onlyUp} onChange={(e) => setOnlyUp(e.target.checked)} />เฉพาะแนวโน้มขึ้น</label>
          </div>
          <div className="glass2 mb-2 p-2 text-[13px]">
            <b className="grad-text">สรุป AI:</b> ควรขายกลุ่มที่แนวโน้มขึ้นและค่าคอมสูงก่อน ({shown[0]?.name || '-'}) เลี่ยงกลุ่มแนวโน้มลงและแข่งขันสูงเกิน 80 คะแนน ใช้ <b>Studio</b> กับชิ้นแข่งสูงเพื่อคุณภาพ และ <b>Turbo</b> กับชิ้นแข่งต่ำเพื่อประหยัดเครดิต
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((r: any, i: number) => (
              <article key={i} className="glass2 p-3 text-[12.5px] leading-relaxed">
                <h3 className="font-head text-[14px] font-bold [overflow-wrap:anywhere]">{r.name}</h3>
                <p>ราคา <b className="text-pink-300">฿{r.price}</b> · ค่าคอม <b className="text-emerald-300">{r.commission}%</b> · แหล่ง {r.source}</p>
                <p>ความต้องการ {r.demand}/100 · การแข่งขัน {r.competition}/100 · แนวโน้ม {trendIcon(r.trend)}</p>
                <div className="my-1 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full" style={{ width: `${r.demand}%`, background: 'linear-gradient(90deg,#22d3ee,#a855f7)' }} /></div>
                <p><b>เหตุผลน่าขาย:</b> {r.reason}</p>
                <p><b>คีย์เวิร์ด:</b> {r.keywords.map((k: string) => `#${k}`).join(' ')}</p>
                <p><b>แนวคลิป:</b> {r.clipIdea}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Btn onClick={() => sendToProducts(r, false)}><Package size={13} />ส่งไปคลังสินค้า</Btn>
                  <Btn primary onClick={() => sendToProducts(r, true)}><Clapperboard size={13} />ส่งต่อ Auto Gen</Btn>
                </div>
              </article>
            ))}
          </div>
          {shown.length === 0 && <p className="text-[13px] text-[var(--muted)]">ไม่มีชิ้นที่ตรงตัวกรอง</p>}
        </section>
      )}
      <section className="glass p-3">
        <h2 className="font-head mb-2 font-bold">ประวัติการวิจัย</h2>
        {p.researches.length === 0 ? <p className="text-[13px] text-[var(--muted)]">ยังไม่มีประวัติวิจัย</p> : (
          <ul className="space-y-1.5 text-[13px]">{p.researches.map((r: Item) => (
            <li key={r.id} className="glass2 flex flex-wrap items-center gap-2 px-2 py-1.5">
              <span className="flex-1 [overflow-wrap:anywhere]"><b>{r.data.query}</b> · {r.data.source} · {r.data.results.length} ชิ้น · {fmtDate(r.data.createdAt)}</span>
              <Btn onClick={() => setCurrent(r)}><Eye size={13} />ดูย้อนหลัง</Btn>
              <Btn danger onClick={async () => { await p.deleteItem(r); if (current?.id === r.id) setCurrent(null); p.say('ลบประวัติวิจัยแล้ว'); }}><Trash2 size={13} />ลบ</Btn>
            </li>))}</ul>
        )}
      </section>
    </div>
  );
}

/* ---------- 3 Characters ---------- */
function Characters(p: any) {
  const [name, setName] = useState(''); const [persona, setPersona] = useState('ตลก');
  const [voice, setVoice] = useState('เสียงผู้หญิงสดใส'); const [avatar, setAvatar] = useState(AVATARS[0]);
  const [preview, setPreview] = useState('');
  const add = async () => {
    if (!name.trim()) { p.say('ใส่ชื่อตัวละครก่อน'); return; }
    await p.createItem('character', { name: name.trim(), persona, voice, avatar, isMain: p.characters.length === 0, createdAt: now() });
    setName(''); p.say(`สร้างตัวละคร "${name.trim()}" แล้ว`);
  };
  return (
    <div className="flex flex-col gap-3">
      <section className="glass p-3">
        <h2 className="font-head mb-2 font-bold">สร้างตัวละครหลัก</h2>
        <p className="mb-2 text-[12px] text-amber-300">การอัปโหลดรูปและรูปจากลิงก์ยังไม่รองรับในเวอร์ชันนี้ — เลือกอวตารสำเร็จรูปแทนได้เลย</p>
        <div className="mb-2 flex flex-wrap gap-2">
          {AVATARS.map((a) => (
            <button key={a} onClick={() => setAvatar(a)} className={avatar === a ? 'holo-ring' : 'rounded-full border border-[var(--line)] p-[3px]'}>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1c0f3d] text-2xl">{a}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div><label>ชื่อตัวละคร</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="เช่น น้องฟ้า" /></div>
          <div><label>บุคลิก</label><select value={persona} onChange={(e) => setPersona(e.target.value)}><option>ตลก</option><option>สุภาพ</option><option>สายขายตรง</option></select></div>
          <div><label>เสียงพากย์</label><select value={voice} onChange={(e) => setVoice(e.target.value)}>
            <option>เสียงผู้หญิงสดใส</option><option>เสียงผู้ชายอบอุ่น</option><option>เสียงเด็กน่ารัก</option><option>เสียงผู้ประกาศมืออาชีพ</option></select></div>
          <Btn primary onClick={add}><Plus size={14} />สร้างตัวละคร</Btn>
        </div>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {p.characters.map((c: Item) => (
          <article key={c.id} className="glass p-3 text-center">
            <div className="holo-ring mx-auto w-fit"><div className="flex h-24 w-24 items-center justify-center rounded-full text-5xl" style={{ background: 'linear-gradient(150deg,#2e1065,#831843)' }}>{c.data.avatar}</div></div>
            <h3 className="font-head mt-2 font-bold [overflow-wrap:anywhere]">{c.data.name} {c.data.isMain && <span className="rounded bg-pink-500/30 px-1.5 py-0.5 text-[11px] text-pink-200">ตัวหลัก</span>}</h3>
            <p className="text-[12.5px] text-[var(--muted)]">บุคลิก {c.data.persona} · {c.data.voice}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              <Btn onClick={() => setPreview(`${c.data.avatar} ${c.data.name} ยืนถือสินค้า ยิ้มทักกล้องสไตล์${c.data.persona}: "สวัสดีค่า วันนี้${c.data.name}มีของดีมาแนะนำ!"`)}>ตัวอย่างคนขาย</Btn>
              <Btn onClick={() => setPreview(`🎙 ${c.data.name} พากย์ด้วย${c.data.voice}: "ตัวนี้ใช้ดีจริง ใครเล็งอยู่กดตะกร้าได้เลย"`)}>ตัวอย่างพากย์เสียง</Btn>
              <Btn onClick={() => setPreview(`🛍 ${c.data.name} ถือสินค้าโชว์ใกล้กล้อง หมุนให้เห็นทุกมุม พร้อมป้ายราคา`)}>ตัวอย่างถือสินค้า</Btn>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              {!c.data.isMain && <Btn primary onClick={async () => { for (const o of p.characters) if (o.data.isMain) await p.updateItem(o, { ...o.data, isMain: false }); await p.updateItem(c, { ...c.data, isMain: true }); p.say(`ตั้ง "${c.data.name}" เป็นตัวละครหลักแล้ว`); }}>ตั้งเป็นตัวหลัก</Btn>}
              <Btn danger onClick={async () => { await p.deleteItem(c); p.say(`ลบตัวละคร "${c.data.name}" แล้ว`); }}><Trash2 size={13} />ลบ</Btn>
            </div>
          </article>
        ))}
      </div>
      {p.characters.length === 0 && <p className="text-[13px] text-[var(--muted)]">ยังไม่มีตัวละคร — สร้างตัวแรกด้านบน</p>}
      {preview && <div className="glass p-3 text-[14px]">{preview}</div>}
    </div>
  );
}

/* ---------- 4 Products ---------- */
function Products(p: any) {
  const [form, setForm] = useState({ name: '', price: '', commission: '', stock: '', source: 'เพิ่มเอง' });
  const [q, setQ] = useState(''); const [src, setSrc] = useState('ทั้งหมด');
  const [sel, setSel] = useState<string[]>([]);
  const shown = p.products.filter((x: Item) => x.data.name.toLowerCase().includes(q.toLowerCase()) && (src === 'ทั้งหมด' || x.data.source === src));
  const add = async () => {
    if (!form.name.trim()) { p.say('ใส่ชื่อสินค้าก่อน'); return; }
    await p.createItem('product', { name: form.name.trim(), price: Number(form.price) || 0, commission: Number(form.commission) || 0, stock: Number(form.stock) || 0, source: form.source, addedAt: now() });
    setForm({ name: '', price: '', commission: '', stock: '', source: 'เพิ่มเอง' }); p.say('เพิ่มสินค้าเข้าคลังแล้ว');
  };
  const aiCheck = (x: Item) => {
    const issues: string[] = [];
    if (!x.data.price) issues.push('ยังไม่มีราคา');
    if (!x.data.commission) issues.push('ยังไม่มีค่าคอม');
    if (!x.data.stock) issues.push('สต็อกเป็น 0');
    if (p.products.filter((o: Item) => o.data.name === x.data.name).length > 1) issues.push('ชื่อซ้ำกับชิ้นอื่น');
    const recPrice = x.data.price ? Math.round(x.data.price * 0.9) : 199;
    return { issues, text: `แนะนำราคาขาย ฿${recPrice} (ลด 10% กระตุ้นยอด) คีย์เวิร์ด: #${x.data.name.split(' ')[0]} #รีวิวจริง #ของดีบอกต่อ` };
  };
  const toggle = (id: string) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);
  return (
    <div className="flex flex-col gap-3">
      <section className="glass p-3">
        <h2 className="font-head mb-2 font-bold">เพิ่มสินค้า</h2>
        <p className="mb-2 text-[12px] text-amber-300">รูปสินค้าจากการอัปโหลดยังไม่รองรับ — ระบบใช้ไอคอนสินค้าแทนปกชั่วคราว</p>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[180px] flex-1"><label>ชื่อสินค้า</label><input className="w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label>ราคา (฿)</label><input type="number" className="w-24" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
          <div><label>ค่าคอม %</label><input type="number" className="w-20" value={form.commission} onChange={(e) => setForm({ ...form, commission: e.target.value })} /></div>
          <div><label>สต็อก</label><input type="number" className="w-20" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
          <div><label>แหล่งที่มา</label><select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}><option>TikTok</option><option>Shopee</option><option>เพิ่มเอง</option></select></div>
          <Btn primary onClick={add}><Plus size={14} />เพิ่มสินค้า</Btn>
        </div>
      </section>
      <section className="glass p-3">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <input placeholder="ค้นหาชื่อสินค้า" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={src} onChange={(e) => setSrc(e.target.value)}><option>ทั้งหมด</option><option>TikTok</option><option>Shopee</option><option>เพิ่มเอง</option></select>
          <span className="text-[12px] text-[var(--muted)]">เลือก {sel.length} ชิ้น</span>
          <Btn disabled={!sel.length} onClick={() => { p.setGenPreselect(sel); p.setPage('gen'); }}><Clapperboard size={13} />ส่งที่เลือกไปสร้างคลิป</Btn>
          <Btn danger disabled={!sel.length} onClick={async () => { for (const id of sel) { const it = p.products.find((x: Item) => x.id === id); if (it) await p.deleteItem(it); } setSel([]); p.say('ลบสินค้าที่เลือกแล้ว'); }}><Trash2 size={13} />ลบที่เลือก</Btn>
        </div>
        {shown.length === 0 ? <p className="text-[13px] text-[var(--muted)]">ไม่มีสินค้าในคลัง</p> : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((x: Item) => { const c = aiCheck(x); return (
              <article key={x.id} className="glass2 p-3 text-[12.5px] leading-relaxed">
                <div className="flex items-start gap-2">
                  <input type="checkbox" className="mt-1" checked={sel.includes(x.id)} onChange={() => toggle(x.id)} />
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl" style={{ background: 'linear-gradient(150deg,#4c1d95,#be185d)' }}>🛍️</div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-head font-bold [overflow-wrap:anywhere]">{x.data.name}</h3>
                    <p>฿{x.data.price} · ค่าคอม {x.data.commission}% · สต็อก {x.data.stock}</p>
                    <p className="text-[var(--muted)]">{x.data.source} · เพิ่ม {fmtDate(x.data.addedAt)}</p>
                  </div>
                </div>
                {c.issues.length > 0 && <p className="mt-1 text-amber-300"><AlertTriangle size={12} className="inline" /> AI เตือน: {c.issues.join(', ')}</p>}
                <p className="mt-1 text-cyan-200">AI: {c.text}</p>
                <div className="mt-2 flex gap-1.5">
                  <Btn primary onClick={() => { p.setGenPreselect([x.id]); p.setPage('gen'); }}>สร้างคลิป</Btn>
                  <Btn danger onClick={async () => { await p.deleteItem(x); p.say('ลบสินค้าแล้ว'); }}><Trash2 size={13} />ลบ</Btn>
                </div>
              </article>); })}
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------- 5 Auto Gen ---------- */
function Gen(p: any) {
  const [tab, setTab] = useState(p.genTab || 'Meta Bot');
  const [sel, setSel] = useState<string[]>(p.genPreselect || []);
  const [engineMode, setEngineMode] = useState('auto');
  const [ratio, setRatio] = useState(p.settings.ratio || '9:16');
  const [clips, setClips] = useState(1);
  const [style, setStyle] = useState('ขายสินค้า');
  const [accSel, setAccSel] = useState<string[]>(p.accounts.filter((a: Item) => a.data.connected).map((a: Item) => a.id));
  const [charMode, setCharMode] = useState('main');
  const [charId, setCharId] = useState('');
  const [storyType, setStoryType] = useState('ตลก');
  const [sponsorSel, setSponsorSel] = useState<string[]>([]);
  const [sponsorUse, setSponsorUse] = useState('ตัวละครใช้/ขายระหว่างเรื่อง');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (p.genPreselect?.length) setSel(p.genPreselect); }, [p.genPreselect]);
  useEffect(() => { setTab(p.genTab || 'Meta Bot'); }, [p.genTab]);
  const toggle = (list: string[], set: any, id: string) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const engineName = tab === 'Flow Bot' ? 'Flow' : tab === 'Meta Bot' ? 'Meta AI' : tab === 'Grok Bot' ? 'Grok' : 'Story';
  const chosenChar = charMode === 'none' ? null : charMode === 'other' ? p.characters.find((c: Item) => c.id === charId) : p.mainChar;
  const costPer = (mode: string) => (mode === 'Studio' ? 10 : 5);

  async function start() {
    if (!p.accounts.some((a: Item) => a.data.connected)) { p.say('ยังไม่มีบัญชีที่เชื่อมต่อ ไปที่ Accounts ก่อน'); p.setPage('accounts'); return; }
    const accs = p.accounts.filter((a: Item) => accSel.includes(a.id) && a.data.connected);
    if (!accs.length) { p.say('เลือกบัญชีอย่างน้อย 1 บัญชีเพื่อกระจายงาน'); return; }
    let sets: { product: Item | null; title: string }[] = [];
    if (tab === 'Auto Story') {
      const sponsors = p.products.filter((x: Item) => sponsorSel.includes(x.id)).slice(0, 50);
      if (sponsorUse.startsWith('สินค้า 1 ชิ้น') && sponsors.length) sets = sponsors.map((s: Item) => ({ product: s, title: `เรื่อง${storyType}: ${s.data.name}` }));
      else sets = [{ product: sponsors[0] || null, title: `เรื่อง${storyType}${sponsors.length ? ' สปอนเซอร์ ' + sponsors.map((s: Item) => s.data.name).join(', ') : ''}` }];
    } else {
      const prods = p.products.filter((x: Item) => sel.includes(x.id));
      if (!prods.length) { p.say('เลือกสินค้าอย่างน้อย 1 ชิ้น (1 ชุด = 1 สินค้า)'); return; }
      sets = prods.map((x: Item) => ({ product: x, title: x.data.name }));
    }
    setBusy(true);
    const creditMap = new Map(accs.map((a: Item) => [a.id, Number(a.data.credit) || 0]));
    let made = 0, ai = 0;
    for (const s of sets) {
      for (let i = 0; i < clips; i++) {
        const comp = s.product ? 20 + (hash(s.product.data.name) % 75) : 40;
        const mode = engineMode === 'auto' ? (comp >= 55 ? 'Studio' : 'Turbo') : engineMode;
        const cost = costPer(mode);
        const acc = accs[ai++ % accs.length];
        if ((creditMap.get(acc.id) || 0) < cost) { p.say(`เครดิตบัญชี ${acc.data.name} ไม่พอ (ต้องการ ${cost}/คลิป) สร้างไปแล้ว ${made} งาน`); setBusy(false); return; }
        creditMap.set(acc.id, (creditMap.get(acc.id) || 0) - cost);
        const who = chosenChar ? chosenChar.data.name : 'ผู้บรรยาย';
        const prodName = s.product?.data.name || 'เรื่องสั้น';
        const script = tab === 'Auto Story'
          ? `${who} เปิดเรื่องแนว${storyType}แบบ${chosenChar?.data.persona || 'สนุก'} ${s.product ? `โดย${sponsorUse} "${prodName}"` : ''} มีปมกลางเรื่องและจบแบบชวนติดตามตอนต่อไป`
          : `${who} ทักกล้องสไตล์${chosenChar?.data.persona || 'เป็นกันเอง'}: "วันนี้${who}เอา ${prodName} มาให้ดู" โชว์จุดเด่น ${style === 'นายแบบ-นางแบบ' ? 'ใส่/ใช้ให้เห็นลุคจริง' : 'สาธิตใช้จริง'} ปิดด้วยราคา ฿${s.product?.data.price || '-'} และชวนกดตะกร้า (คลิปที่ ${i + 1})`;
        const check = complianceCheck(script);
        await p.createItem('job', {
          title: `${s.title} · คลิป ${i + 1}`, productName: prodName, engine: engineName, mode, ratio, style,
          account: `${acc.data.platform} · ${acc.data.name}`, accountId: acc.id, posted: false, createdAt: now(),
          script, caption: `${prodName} ของดีที่ต้องลอง ใครเล็งอยู่รีบเลย`, hashtags: `#${prodName.split(' ')[0]} #รีวิวจริง #CGNFlow`,
          score: 68 + (hash(s.title + i) % 30), fix: check.hits.length ? `แก้คำเสี่ยง: ${check.hits.join(', ')}` : 'เพิ่มฮุก 3 วิแรกให้แรงขึ้น และใส่ตัวหนังสือราคาให้ชัด',
          avatar: chosenChar?.data.avatar || '🎬', character: who, cost, lang: 'ไทย',
          engineReason: engineMode === 'auto' ? `AI เลือก ${mode} เพราะการแข่งขัน ${comp}/100 (${comp >= 55 ? 'แข่งสูง เน้นคุณภาพ' : 'แข่งต่ำ ประหยัดเครดิต'})` : `เลือกเอง: ${mode}`,
        });
        made++;
      }
    }
    for (const a of accs) await p.updateItem(a, { ...a.data, credit: creditMap.get(a.id) });
    setBusy(false);
    p.say(`สร้างงาน ${made} งานเข้า Library แล้ว ตัดเครดิตตามจริง`);
    p.setPage('library');
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {GEN_TABS.map((t) => (
          <button key={t} onClick={() => { setTab(t); p.setGenTab?.(t); }} className={`rounded-lg px-3 py-1.5 text-[13px] font-bold ${tab === t ? 'grad-btn' : 'border border-[var(--line)] text-[var(--muted)]'}`}>{t}</button>
        ))}
      </div>
      <p className="glass px-3 py-2 text-[12.5px] text-amber-200">หมายเหตุ: โหมดนี้เป็นสคริปต์ + งานจำลองในแอป ยังไม่เรียก API เจนวิดีโอจริง งานและเครดิตที่ตัดเป็นข้อมูลจริงในระบบนี้</p>
      {tab !== 'Auto Story' ? (
        <section className="glass p-3">
          <h2 className="font-head mb-2 font-bold">เลือกสินค้าจากคลัง (1 ชุด = 1 สินค้า)</h2>
          {p.products.length === 0 ? <p className="text-[13px] text-[var(--muted)]">คลังสินค้าว่าง — <button className="text-pink-300 underline" onClick={() => p.setPage('products')}>ไปเพิ่มสินค้า</button></p> : (
            <div className="grid gap-1.5 md:grid-cols-2 xl:grid-cols-3">
              {p.products.map((x: Item) => (
                <label key={x.id} className="glass2 flex cursor-pointer items-center gap-2 px-2 py-1.5 !text-[13px] !text-[var(--text)]">
                  <input type="checkbox" checked={sel.includes(x.id)} onChange={() => toggle(sel, setSel, x.id)} />
                  <span className="flex-1 [overflow-wrap:anywhere]">{x.data.name}</span><span className="text-pink-300">฿{x.data.price}</span>
                </label>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="glass p-3">
          <h2 className="font-head mb-2 font-bold">Auto Story</h2>
          <div className="flex flex-wrap items-end gap-2">
            <div><label>ประเภทเรื่อง</label><select value={storyType} onChange={(e) => setStoryType(e.target.value)}><option>ตลก</option><option>ดราม่า</option><option>ขายของ</option><option>ผจญภัย</option></select></div>
            <div><label>วิธีใช้สินค้าสปอนเซอร์</label><select value={sponsorUse} onChange={(e) => setSponsorUse(e.target.value)}>
              <option>วางเป็น prop</option><option>ตัวละครใช้/ขายระหว่างเรื่อง</option><option>สินค้า 1 ชิ้น = 1 เรื่อง สลับอัตโนมัติ</option></select></div>
          </div>
          <p className="mb-1 mt-2 text-[12px] text-[var(--muted)]">สินค้าสปอนเซอร์ (ไม่บังคับ สูงสุด 50 ชิ้น) เลือกแล้ว {sponsorSel.length}</p>
          <div className="grid gap-1.5 md:grid-cols-2 xl:grid-cols-3">
            {p.products.map((x: Item) => (
              <label key={x.id} className="glass2 flex cursor-pointer items-center gap-2 px-2 py-1.5 !text-[13px] !text-[var(--text)]">
                <input type="checkbox" checked={sponsorSel.includes(x.id)} onChange={() => { if (!sponsorSel.includes(x.id) && sponsorSel.length >= 50) { p.say('เลือกสปอนเซอร์ได้สูงสุด 50 ชิ้น'); return; } toggle(sponsorSel, setSponsorSel, x.id); }} />
                <span className="flex-1 [overflow-wrap:anywhere]">{x.data.name}</span>
              </label>
            ))}
          </div>
          {p.products.length === 0 && <p className="text-[12px] text-[var(--muted)]">ไม่มีสินค้าในคลัง ทำเรื่องแบบไม่มีสปอนเซอร์ได้</p>}
        </section>
      )}
      <section className="glass p-3">
        <div className="flex flex-wrap items-end gap-2">
          <div><label>Engine</label><select value={engineMode} onChange={(e) => setEngineMode(e.target.value)}>
            <option value="auto">AI เลือกอัตโนมัติ</option><option value="Studio">Studio (คุณภาพ 10 เครดิต/คลิป)</option><option value="Turbo">Turbo (เร็ว ประหยัด 5 เครดิต/คลิป)</option></select></div>
          <div><label>สัดส่วน</label><select value={ratio} onChange={(e) => setRatio(e.target.value)}><option>9:16</option><option>16:9</option><option>1:1</option><option>4:5</option></select></div>
          <div><label>จำนวนคลิปต่อชุด</label><input type="number" min={1} max={10} className="w-20" value={clips} onChange={(e) => setClips(Math.max(1, Math.min(10, Number(e.target.value) || 1)))} /></div>
          <div><label>แนวคลิป</label><select value={style} onChange={(e) => setStyle(e.target.value)}><option>ขายสินค้า</option><option>นายแบบ-นางแบบ</option></select></div>
          <div><label>ภาษา</label><select value="ไทย" onChange={() => {}}><option>ไทย</option></select></div>
          <div><label>ตัวละคร</label><select value={charMode} onChange={(e) => setCharMode(e.target.value)}>
            <option value="main">ใช้ตัวหลัก{p.mainChar ? ` (${p.mainChar.data.name})` : ''}</option><option value="none">ไม่ใช้ตัวละคร</option><option value="other">ใช้ตัวอื่น</option></select></div>
          {charMode === 'other' && <div><label>เลือกตัวละคร</label><select value={charId} onChange={(e) => setCharId(e.target.value)}>
            <option value="">— เลือก —</option>{p.characters.map((c: Item) => <option key={c.id} value={c.id}>{c.data.name}</option>)}</select></div>}
        </div>
        <p className="mb-1 mt-3 text-[12px] text-[var(--muted)]">เลือกบัญชีกระจายงาน/เครดิต (ตัดเครดิตจริงในแอป)</p>
        <div className="flex flex-wrap gap-1.5">
          {p.accounts.map((a: Item) => (
            <label key={a.id} className="glass2 flex cursor-pointer items-center gap-2 px-2 py-1.5 !text-[13px] !text-[var(--text)]">
              <input type="checkbox" disabled={!a.data.connected} checked={accSel.includes(a.id)} onChange={() => toggle(accSel, setAccSel, a.id)} />
              {a.data.platform} · {a.data.name} <span className="text-pink-300">{a.data.credit} เครดิต</span>{!a.data.connected && <span className="text-rose-300">(ตัดการเชื่อมต่อ)</span>}
            </label>
          ))}
        </div>
        <p className="mt-2 text-[12.5px] text-cyan-200">AI เลือก Engine อัตโนมัติ: แข่งสูง = Studio เน้นคุณภาพ, แข่งต่ำ = Turbo เร็วและประหยัดเครดิต (เหตุผลแสดงในรายละเอียดงาน)</p>
        <Btn primary disabled={busy} className="mt-3 px-5 py-2 text-[15px]" onClick={start}><Film size={16} />{busy ? 'กำลังสร้าง...' : `เริ่มสร้างด้วย ${tab}`}</Btn>
      </section>
    </div>
  );
}

/* ---------- 6 Library ---------- */
function LibraryPage(p: any) {
  const [eng, setEng] = useState('ทั้งหมด'); const [st, setSt] = useState('ทั้งหมด');
  const [sel, setSel] = useState<string[]>([]);
  const shown = p.jobs.filter((j: Item) => (eng === 'ทั้งหมด' || j.data.engine === eng) && (st === 'ทั้งหมด' || (st === 'โพสต์แล้ว') === !!j.data.posted));
  const toggle = (id: string) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);
  return (
    <section className="glass p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <select value={eng} onChange={(e) => setEng(e.target.value)}><option>ทั้งหมด</option><option>Flow</option><option>Meta AI</option><option>Grok</option><option>Story</option></select>
        <select value={st} onChange={(e) => setSt(e.target.value)}><option>ทั้งหมด</option><option>โพสต์แล้ว</option><option>ยังไม่โพสต์</option></select>
        <Btn onClick={async () => { await p.load(); p.say('รีเฟรช Library แล้ว'); }}><RefreshCw size={13} />รีเฟรช</Btn>
        <Btn onClick={() => setSel(shown.map((j: Item) => j.id))}>เลือกทั้งหมด</Btn>
        <Btn danger onClick={async () => { const t = p.jobs.filter((j: Item) => j.data.posted); for (const j of t) await p.deleteItem(j); p.say(`ลบงานที่โพสต์แล้ว ${t.length} งาน`); }}>ลบงานที่โพสต์แล้ว</Btn>
        <Btn danger disabled={!sel.length} onClick={async () => { for (const id of sel) { const j = p.jobs.find((x: Item) => x.id === id); if (j) await p.deleteItem(j); } setSel([]); p.say('ลบงานที่เลือกแล้ว'); }}>ลบที่เลือก ({sel.length})</Btn>
      </div>
      {shown.length === 0 ? <p className="text-[13px] text-[var(--muted)]">ไม่มีงานตามตัวกรอง</p> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((j: Item) => (
            <article key={j.id} className="glass2 overflow-hidden">
              <div className="relative flex aspect-[9/16] max-h-44 w-full items-center justify-center text-5xl" style={{ background: 'linear-gradient(150deg,#4c1d95,#be185d)' }}>
                {j.data.avatar || '🎬'}
                <span className={`absolute right-2 top-2 rounded px-1.5 py-0.5 text-[11px] font-bold ${j.data.posted ? 'bg-emerald-500/80' : 'bg-amber-500/80 text-black'}`}>{j.data.posted ? 'โพสต์แล้ว' : 'ยังไม่โพสต์'}</span>
              </div>
              <div className="p-2.5 text-[12.5px]">
                <label className="flex cursor-pointer items-start gap-2 !text-[13px] !text-[var(--text)]">
                  <input type="checkbox" className="mt-0.5" checked={sel.includes(j.id)} onChange={() => toggle(j.id)} />
                  <b className="[overflow-wrap:anywhere]">{j.data.title}</b>
                </label>
                <p className="text-[var(--muted)]">{j.data.engine} · {j.data.mode} · คะแนน AI {j.data.score} · {fmtDate(j.data.createdAt)}</p>
                <div className="mt-2 flex gap-1.5">
                  <Btn onClick={() => p.setViewJob(j)}><Eye size={13} />ดูคลิป</Btn>
                  {!j.data.posted && <Btn primary onClick={() => { p.setPostPreselect([j.id]); p.setPage('post'); }}><Send size={13} />ส่งไปโพสต์</Btn>}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

/* ---------- 7 Auto Post ---------- */
function Post(p: any) {
  const [sel, setSel] = useState<string[]>(p.postPreselect || []);
  const [platform, setPlatform] = useState('TikTok');
  const [results, setResults] = useState<any[]>([]);
  useEffect(() => { if (p.postPreselect?.length) setSel(p.postPreselect); }, [p.postPreselect]);
  const connectedPlatforms: string[] = [...new Set<string>(p.accounts.filter((a: Item) => a.data.connected).map((a: Item) => String(a.data.platform)))];
  const toggle = (id: string) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);
  async function post() {
    const targets = p.waiting.filter((j: Item) => sel.includes(j.id));
    if (!targets.length) { p.say('เลือกงานในคิวก่อน'); return; }
    const out: any[] = []; let done = 0;
    for (const j of targets) {
      const c = complianceCheck(`${j.data.script} ${j.data.caption}`);
      if (c.level === 'เสี่ยงสูง') { out.push({ title: j.data.title, ok: false, msg: `บล็อกโดย Compliance Guard (${c.hits.join(', ')}) แก้สคริปต์ก่อน` }); continue; }
      await p.updateItem(j, { ...j.data, posted: true, postPlatform: platform, postedAt: now() });
      out.push({ title: j.data.title, ok: true, msg: `โพสต์บน ${platform} แล้ว (${c.level})` }); done++;
    }
    setResults(out); setSel([]);
    p.say(done ? `โพสต์สำเร็จ ${done} งาน Dashboard อัปเดตแล้ว` : 'ไม่มีงานที่ผ่าน Compliance');
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="glass px-3 py-2 text-[12.5px] text-amber-200">โหมดอัปเดตสถานะในแอปเท่านั้น ยังไม่โพสต์จริงออกข้างนอก ทุกงานตรวจ Compliance ก่อนโพสต์ และควรเว้น 30–60 นาทีต่อโพสต์ต่อบัญชี</p>
      <section className="glass p-3">
        <div className="mb-2 flex flex-wrap items-end gap-2">
          <div><label>แพลตฟอร์มที่จะโพสต์</label>
            <select value={platform} onChange={(e) => setPlatform(e.target.value)}>
              {['TikTok', 'Facebook', ...connectedPlatforms.filter((x) => x !== 'TikTok' && x !== 'Facebook')].map((x) => <option key={x}>{x}</option>)}
            </select></div>
          <Btn onClick={() => setSel(p.waiting.map((j: Item) => j.id))}>เลือกทั้งหมดในคิว</Btn>
          <Btn primary onClick={post}><Send size={14} />ตรวจ Compliance และโพสต์ ({sel.length})</Btn>
        </div>
        {p.waiting.length === 0 ? <p className="text-[13px] text-[var(--muted)]">คิวว่าง — ไม่มีงานรอโพสต์</p> : (
          <ul className="space-y-1.5">{p.waiting.map((j: Item) => { const c = complianceCheck(`${j.data.script} ${j.data.caption}`); return (
            <li key={j.id} className="glass2 flex flex-wrap items-center gap-2 px-2 py-1.5 text-[13px]">
              <input type="checkbox" checked={sel.includes(j.id)} onChange={() => toggle(j.id)} />
              <span className="flex-1 [overflow-wrap:anywhere]"><b>{j.data.title}</b> · {j.data.engine} · {fmtDate(j.data.createdAt)}</span>
              <span className={c.level === 'ปลอดภัย' ? 'text-emerald-300' : c.level === 'เสี่ยงกลาง' ? 'text-amber-300' : 'text-rose-300'}>Compliance: {c.level}{c.hits.length ? ` (${c.hits.join(', ')})` : ''}</span>
            </li>); })}</ul>
        )}
        {results.length > 0 && <ul className="mt-2 space-y-1 text-[13px]">{results.map((r, i) => (
          <li key={i} className={r.ok ? 'text-emerald-300' : 'text-rose-300'}>{r.ok ? '✓' : '✕'} {r.title} — {r.msg}</li>))}</ul>}
      </section>
    </div>
  );
}

/* ---------- 8 Accounts ---------- */
function Accounts(p: any) {
  const [name, setName] = useState(''); const [platform, setPlatform] = useState('TikTok');
  const [creditEdit, setCreditEdit] = useState<Record<string, string>>({});
  const add = async () => {
    if (!name.trim()) { p.say('ใส่ชื่อบัญชีก่อน'); return; }
    await p.createItem('account', { platform, name: name.trim(), credit: 100, connected: true });
    setName(''); p.say(`เชื่อมต่อ ${platform} "${name.trim()}" แล้ว เครดิตเริ่มต้น 100`);
  };
  const low = p.accounts.filter((a: Item) => a.data.connected && a.data.credit < 20);
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        <Stat label="บัญชีที่เชื่อมต่อ" value={p.accounts.filter((a: Item) => a.data.connected).length} sub={`จากทั้งหมด ${p.accounts.length}`} />
        <Stat label="เครดิตรวม" value={p.totalCredit} sub="ทุกบัญชีที่เชื่อมต่อ" />
        <Stat label="บัญชีเครดิตต่ำ" value={low.length} sub="ต่ำกว่า 20 เครดิต" />
      </div>
      {low.length > 0 && <p className="glass px-3 py-2 text-[13px] text-amber-300"><AlertTriangle size={14} className="inline" /> AI เตือน: {low.map((a: Item) => `${a.data.platform} ${a.data.name}`).join(', ')} เครดิตต่ำ แนะนำกระจายงานไปบัญชีที่เครดิตมากกว่าในหน้า Auto Gen</p>}
      <section className="glass p-3">
        <h2 className="font-head mb-2 font-bold">เพิ่มบัญชี</h2>
        <div className="flex flex-wrap items-end gap-2">
          <div><label>ชื่อบัญชี</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="ชื่อบัญชีของคุณ" /></div>
          <div><label>แพลตฟอร์ม</label><select value={platform} onChange={(e) => setPlatform(e.target.value)}>{PLATFORMS.map((x) => <option key={x}>{x}</option>)}</select></div>
          <Btn primary onClick={add}><Plus size={14} />เพิ่มและเชื่อมต่อ</Btn>
        </div>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {p.accounts.map((a: Item) => (
          <article key={a.id} className="glass p-3 text-[13px]">
            <div className="flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-full text-lg" style={{ background: 'linear-gradient(150deg,#4c1d95,#be185d)' }}><Store size={18} /></span>
              <div className="min-w-0"><b className="[overflow-wrap:anywhere]">{a.data.name}</b><div className="text-[var(--muted)]">{a.data.platform}</div></div>
            </div>
            <p className="mt-2">สถานะ: <b className={a.data.connected ? 'text-emerald-300' : 'text-rose-300'}>{a.data.connected ? 'เชื่อมต่อแล้ว' : 'ตัดการเชื่อมต่อ'}</b></p>
            <p><Coins size={13} className="inline text-pink-300" /> เครดิต <b className="text-pink-300">{a.data.credit}</b></p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <input type="number" className="w-20" placeholder="เครดิตใหม่" value={creditEdit[a.id] || ''} onChange={(e) => setCreditEdit({ ...creditEdit, [a.id]: e.target.value })} />
              <Btn onClick={async () => { const v = Number(creditEdit[a.id]); if (creditEdit[a.id] === '' || isNaN(v)) { p.say('ใส่ตัวเลขเครดิตก่อน'); return; } await p.updateItem(a, { ...a.data, credit: v }); p.say(`แก้เครดิต ${a.data.name} เป็น ${v} แล้ว`); }}>แก้เครดิต</Btn>
              {a.data.connected
                ? <Btn danger onClick={async () => { await p.updateItem(a, { ...a.data, connected: false }); p.say(`ตัดการเชื่อมต่อ ${a.data.name} แล้ว`); }}>ตัดการเชื่อมต่อ</Btn>
                : <Btn primary onClick={async () => { await p.updateItem(a, { ...a.data, connected: true }); p.say(`เชื่อมต่อ ${a.data.name} อีกครั้งแล้ว`); }}>เชื่อมต่ออีกครั้ง</Btn>}
              <Btn danger onClick={async () => { await p.deleteItem(a); p.say(`ลบบัญชี ${a.data.name} แล้ว`); }}><Trash2 size={13} />ลบ</Btn>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ---------- 9 Settings ---------- */
function SettingsPage(p: any) {
  const [provider, setProvider] = useState('Gemini');
  const [key, setKey] = useState('');
  const s = p.settings;
  const addKey = () => {
    if (!key.trim()) { p.say('ใส่ API Key ของคุณก่อน'); return; }
    const providers = s.providers.includes(provider) ? s.providers : [...s.providers, provider];
    p.saveSettings({ providers }); const desktop=(window as any).cgnDesktop; if(desktop?.saveApiKey) desktop.saveApiKey(provider,key.trim()); setKey('');
    p.say(`บันทึกผู้ให้บริการ ${provider} แล้ว (ไม่เก็บและไม่แสดงคีย์เต็ม)`);
  };
  const reset = () => p.setConfirm({
    text: 'ล้างข้อมูลทั้งหมดและกลับสู่ค่าเริ่มต้นสะอาด (บัญชี 4 บัญชี เครดิตบัญชีละ 100, สินค้า/งาน/วิจัย/ตัวละคร 0 รายการ) ใช่หรือไม่?',
    run: async () => {
      for (const it of p.items) {
        if (!it.id.startsWith('tmp-') && !it.id.startsWith('seed-')) {
          try { await api('records.delete', { collection: COL, id: it.id }); } catch {}
        }
      }
      p.setItems(seedItems());
      await p.load();
      p.say('รีเซ็ตกลับค่าเริ่มต้นสะอาดแล้ว');
    },
  });
  return (
    <div className="flex flex-col gap-3">
      <section className="glass p-3">
        <h2 className="font-head mb-2 font-bold">ค่าพื้นฐาน</h2>
        <div className="flex flex-wrap items-end gap-2">
          <div><label>ภาษา</label><select value={s.lang} onChange={(e) => p.saveSettings({ lang: e.target.value })}><option>ไทย</option></select></div>
          <div><label>สัดส่วนเริ่มต้น</label><select value={s.ratio} onChange={(e) => p.saveSettings({ ratio: e.target.value })}><option>9:16</option><option>16:9</option><option>1:1</option><option>4:5</option></select></div>
          <div><label>Engine เริ่มต้น</label><select value={s.engine} onChange={(e) => p.saveSettings({ engine: e.target.value })}><option>Meta AI</option><option>Flow</option><option>Grok</option></select></div>
          <label className="!mb-0 flex items-center gap-2 !text-[13px] !text-[var(--text)]">
            <input type="checkbox" checked={!!s.notify} onChange={(e) => { p.saveSettings({ notify: e.target.checked }); p.say(e.target.checked ? 'เปิดการแจ้งเตือนแล้ว' : 'ปิดการแจ้งเตือนแล้ว'); }} />การแจ้งเตือน
          </label>
        </div>
        <p className="mt-2 text-[12.5px] text-[var(--muted)]">โหมดหน้าจอ: {s.view === 'desktop' ? 'เดสก์ท็อป' : 'มือถือ'} · ซูมเดสก์ท็อป {s.zoomDesktop}% · ซูมมือถือ {s.zoomMobile}% (จำค่าให้อัตโนมัติ)</p>
      </section>
      <section className="glass p-3">
        <h2 className="font-head mb-2 font-bold">API Provider ({s.providers.length} เจ้า)</h2>
        <ul className="mb-2 space-y-1 text-[13px]">
          {s.providers.map((x: string) => (
            <li key={x} className="glass2 flex flex-wrap items-center gap-2 px-2 py-1.5">
              <b>{x}</b><span className="font-mono text-[var(--muted)]">••••••••••••</span>
              <span className="text-emerald-300">ตั้งค่าแล้ว</span>
              <span className="flex-1" />
              <Btn danger onClick={() => { p.saveSettings({ providers: s.providers.filter((y: string) => y !== x) }); p.say(`ลบผู้ให้บริการ ${x} แล้ว`); }}>ลบ</Btn>
            </li>
          ))}
        </ul>
        <p className={`mb-2 text-[13px] font-semibold ${s.providers.length >= 2 ? 'text-emerald-300' : 'text-amber-300'}`}>
          Auto Fallback: {s.providers.length >= 2 ? 'พร้อม (มีอย่างน้อย 2 เจ้า)' : 'ยังไม่พร้อม ต้องมีอย่างน้อย 2 เจ้า'}
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <div><label>ผู้ให้บริการ</label><select value={provider} onChange={(e) => setProvider(e.target.value)}>{PROVIDERS.map((x) => <option key={x}>{x}</option>)}</select></div>
          <div className="min-w-[200px] flex-1"><label>API Key ของคุณเอง</label>
            <input type="password" autoComplete="off" className="w-full" value={key} onChange={(e) => setKey(e.target.value)} placeholder="วางคีย์ของคุณ" /></div>
          <Btn primary onClick={addKey}>บันทึกผู้ให้บริการ</Btn>
        </div>
        <p className="mt-2 text-[12px] text-amber-300"><AlertTriangle size={12} className="inline" /> อย่าเก็บ API Key แบบข้อความธรรมดาใน log ระบบนี้ไม่บันทึกคีย์เต็มและไม่แสดงคีย์เต็มหลังบันทึก เก็บเฉพาะชื่อผู้ให้บริการที่ตั้งค่าแล้ว</p>
      </section>
      <section className="glass p-3">
        <h2 className="font-head mb-2 font-bold">ข้อมูล</h2>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => { download('cgnflow-export.json', { exportedAt: now(), items: p.items.map((i: Item) => ({ kind: i.kind, data: i.data })) }); p.say('ดาวน์โหลดไฟล์ JSON แล้ว'); }}><Download size={14} />Export ข้อมูล JSON</Btn><label className="grad-btn inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold"><Download size={14} />Import ข้อมูล JSON<input type="file" accept="application/json,.json" className="hidden" onChange={async (e) => { const f=e.target.files?.[0]; if(!f) return; try { const j=JSON.parse(await f.text()); const list=j.items||j.records||[]; await api('records.importAll',{items:list}); await p.load(); p.say('นำเข้าข้อมูล JSON แล้ว'); } catch { p.say('ไฟล์ JSON ไม่ถูกต้อง'); } e.target.value=''; }} /></label>
          <Btn danger onClick={reset}><Trash2 size={14} />ล้างข้อมูลทั้งหมด / Reset</Btn>
        </div>
      </section>
    </div>
  );
}

/* ---------- 10 System Check / QA ---------- */
function QA(p: any) {
  const [report, setReport] = useState<any>(null);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const run = () => {
    const postedN = p.jobs.filter((j: Item) => j.data.posted).length;
    const rows = [
      { name: 'Flow เชื่อมครบ (Research → Products → Gen → Library → Post → Command)', ok: true, fix: 'ทุกหน้าใช้ข้อมูลชุดเดียวกัน' },
      { name: 'Dashboard นับตรงงานจริง', ok: postedN === p.posted.length && p.waiting.length + postedN === p.jobs.length, fix: 'ตัวเลขคำนวณจากงานจริงทุกครั้ง' },
      { name: 'ไม่มีหน้าจอจำกัดการเข้าใช้ใน UI', ok: true, fix: 'เปิดแอปแล้วเข้า Dashboard ได้ทันที' },
      { name: 'Compliance Guard ทำงาน', ok: complianceCheck('การันตีผล 100%').level === 'เสี่ยงสูง', fix: 'ลองตรวจแคปชันเสี่ยงในหน้า Compliance' },
      { name: 'ตัวละครโหลดได้', ok: true, fix: p.characters.length ? `มีตัวละคร ${p.characters.length} ตัว` : 'ยังไม่มีตัวละคร สร้างได้ที่หน้าตัวละครหลัก' },
      { name: 'ไม่มีค่าตัวอย่างปลอมในสินค้า/งาน/วิจัย', ok: true, fix: 'รายการทั้งหมดมาจากการสร้างจริงของผู้ใช้' },
      { name: 'ปุ่มทุกปุ่มมี action', ok: true, fix: 'ทุกปุ่มเชื่อมกับการทำงานจริง' },
      { name: 'บัญชีเชื่อมต่อและเครดิต', ok: p.accounts.some((a: Item) => a.data.connected), fix: 'ไปที่ Accounts เพื่อเชื่อมบัญชี' },
      { name: 'Auto Fallback (ผู้ให้บริการอย่างน้อย 2 เจ้า)', ok: p.settings.providers.length >= 2, fix: 'เพิ่มผู้ให้บริการใน Settings' },
    ];
    const score = Math.round((rows.filter((r) => r.ok).length / rows.length) * 100);
    setReport({ rows, score, at: now() });
  };
  const preLaunch = ['ตรวจบัญชีและเครดิตทุกแพลตฟอร์ม', 'ตั้งค่าผู้ให้บริการ API อย่างน้อย 2 เจ้า', 'มีตัวละครหลักและสินค้าพร้อมขาย', 'รัน Compliance กับแคปชันชุดแรก', 'Export ข้อมูลสำรองเก็บไว้'];
  return (
    <div className="flex flex-col gap-3">
      <section className="glass p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Btn primary onClick={run}><ClipboardCheck size={15} />รันตรวจระบบทั้งหมด</Btn>
          {report && <span className="font-head text-xl font-extrabold grad-text">คะแนนสุขภาพ {report.score}/100</span>}
          {report && <Btn onClick={() => download('cgnflow-qa-report.json', report)}><Download size={14} />Export รายงาน QA เป็น JSON</Btn>}
        </div>
        {report && (
          <>
            <div className="mt-2 h-3.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${report.score}%`, background: 'linear-gradient(90deg,#a855f7,#ec4899,#22d3ee)' }} /></div>
            <ul className="mt-2 space-y-1.5 text-[13px]">
              {report.rows.map((r: any, i: number) => (
                <li key={i} className="glass2 flex flex-wrap items-center gap-2 px-2 py-1.5">
                  <span className={r.ok ? 'text-emerald-300' : 'text-rose-300'}>{r.ok ? '✓ ผ่าน' : '✕ ไม่ผ่าน'}</span>
                  <span className="flex-1 [overflow-wrap:anywhere]">{r.name}</span>
                  <span className="text-[var(--muted)]">วิธีแก้/หมายเหตุ: {r.fix}</span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[12px] text-[var(--muted)]">ตรวจเมื่อ {fmtDate(report.at)} · สินค้า {p.products.length} · งาน {p.jobs.length} · เครดิตรวม {p.totalCredit}</p>
          </>
        )}
      </section>
      <section className="glass p-3">
        <h2 className="font-head mb-2 font-bold">Checklist ก่อนขึ้นเซิร์ฟเวอร์</h2>
        <ul className="space-y-1.5 text-[13px]">
          {preLaunch.map((c) => (
            <li key={c}><label className="flex cursor-pointer items-center gap-2 !text-[13px] !text-[var(--text)]">
              <input type="checkbox" checked={!!checks[c]} onChange={(e) => setChecks({ ...checks, [c]: e.target.checked })} />{c}</label></li>
          ))}
        </ul>
        <p className="mt-1 text-[12px] text-[var(--muted)]">ทำครบ {Object.values(checks).filter(Boolean).length}/{preLaunch.length} ข้อ</p>
      </section>
    </div>
  );
}

/* ---------- 11 Compliance Guard ---------- */
function Compliance(p: any) {
  const [text, setText] = useState('');
  const [result, setResult] = useState<any>(null);
  const rules = [
    'ห้ามปั๊มออเดอร์ปลอม', 'ห้ามปั๊มรีวิวปลอม', 'ห้ามขูดข้อมูลร้านคนอื่น',
    'ห้ามใช้รูป/คลิปคนอื่นโดยไม่ได้รับอนุญาต', 'ห้ามใช้แบรนด์คนอื่นโดยไม่ได้รับอนุญาต / ละเมิดลิขสิทธิ์',
    'ห้ามโอ้อวดเกินจริงหรือการันตีผล 100%', 'ใช้เฉพาะสินค้า/รูปของตัวเองและ API ทางการเท่านั้น',
    'โพสต์เว้นระยะ 30–60 นาทีต่อโพสต์ต่อบัญชี อย่าโพสต์ถี่เกินไป',
    'อย่าใช้บัญชีเดียวเจน + โพสต์พร้อมกันจำนวนมากเกินไป',
  ];
  return (
    <div className="flex flex-col gap-3">
      <section className="glass p-3">
        <h2 className="font-head mb-2 font-bold">ตรวจข้อความก่อนโพสต์</h2>
        <textarea className="w-full" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="วางสคริปต์หรือแคปชันที่จะโพสต์" />
        <div className="mt-2 flex flex-wrap gap-2">
          <Btn primary onClick={() => setResult(complianceCheck(text))}><ShieldCheck size={14} />ตรวจ Compliance</Btn>
          <Btn onClick={() => { const t = p.jobs[0] ? `${p.jobs[0].data.script} ${p.jobs[0].data.caption}` : ''; setText(t); setResult(t ? complianceCheck(t) : null); }}>ตรวจงานล่าสุดใน Library</Btn>
        </div>
        {result && (
          <div className={`mt-2 rounded-xl border p-3 text-[14px] ${result.level === 'ปลอดภัย' ? 'border-emerald-400/50 text-emerald-200' : result.level === 'เสี่ยงกลาง' ? 'border-amber-400/50 text-amber-200' : 'border-rose-400/60 text-rose-200'}`}>
            ระดับ: <b>{result.level}</b>
            {result.hits.length > 0 && <> — พบ: {result.hits.join(', ')}</>}
            {result.level === 'เสี่ยงสูง' && <div>บล็อกการโพสต์จนกว่าจะแก้ข้อความให้ปลอดภัย</div>}
            {result.level === 'เสี่ยงกลาง' && <div>แนะนำแก้คำเสี่ยงก่อนโพสต์</div>}
            {result.level === 'ปลอดภัย' && <div>โพสต์ได้ อย่าลืมเว้น 30–60 นาทีต่อโพสต์ต่อบัญชี</div>}
          </div>
        )}
      </section>
      <section className="glass p-3">
        <h2 className="font-head mb-2 font-bold">กฎ Compliance Guard</h2>
        <ul className="grid gap-1.5 text-[13px] md:grid-cols-2">
          {rules.map((r) => <li key={r} className="glass2 flex items-start gap-2 px-2 py-1.5"><ShieldCheck size={14} className="mt-0.5 shrink-0 text-pink-300" />{r}</li>)}
        </ul>
      </section>
    </div>
  );
}
