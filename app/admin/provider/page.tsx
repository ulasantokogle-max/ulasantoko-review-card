"use client";
import { useEffect, useState } from "react";

type Card = { card_code: string; status: string; business_name: string | null };
const urlFor = (code: string) => "https://app.ulasantoko.space/r-v1/" + encodeURIComponent(code);

export default function ProviderToolsPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [adminKey, setAdminKey] = useState("");
  const [code, setCode] = useState("");
  const [card, setCard] = useState<Card | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/v1/provider/session", { cache: "no-store" })
      .then(r => r.json()).then(d => setAuthenticated(d.authenticated === true))
      .catch(() => setAuthenticated(false)).finally(() => setChecking(false));
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/v1/provider/session", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin_key: adminKey }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || "Login gagal.");
      setAdminKey(""); setAuthenticated(true);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Login gagal."); }
    finally { setBusy(false); }
  }

  async function logout() {
    await fetch("/api/v1/provider/session", { method: "DELETE" });
    setAuthenticated(false); setCard(null); setAdminKey(""); setMessage("");
  }

  async function findCard(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setCard(null); setMessage("");
    try {
      const r = await fetch("/api/v1/provider/cards?card_code=" + encodeURIComponent(code.trim().toUpperCase()), { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || "Kartu gagal dicari.");
      setCard(d.card);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Pencarian gagal."); }
    finally { setBusy(false); }
  }

  async function downloadQr() {
    if (!card) return;
    try {
      const QRCode = await import("qrcode");
      const canvas = document.createElement("canvas");
      await QRCode.toCanvas(canvas, urlFor(card.card_code), { errorCorrectionLevel: "H", width: 1200, margin: 4 });
      const a = document.createElement("a");
      a.download = "QR-" + card.card_code + ".png";
      a.href = canvas.toDataURL("image/png"); a.click();
      setMessage("QR berhasil diunduh. Scan ulang sebelum mencetak.");
    } catch { setMessage("Gagal membuat QR."); }
  }

  async function writeNfc() {
    if (!card || busy) return;
    const NFC = (window as Window & { NDEFReader?: new () => {
      write(data: { records: {recordType: string; data: string}[] }): Promise<void>;
    } }).NDEFReader;
    if (!NFC) { setMessage("Web NFC memerlukan Chrome Android. Gunakan tombol Salin URL dengan NFC Tools."); return; }
    setBusy(true); setMessage("Dekatkan tag NFC yang dapat ditulis ke HP.");
    try {
      await new NFC().write({ records: [{ recordType: "url", data: urlFor(card.card_code) }] });
      setMessage("NFC berhasil ditulis. Scan kembali untuk verifikasi.");
    } catch (e) {
      setMessage(e instanceof Error ? "NFC gagal: " + e.message : "NFC gagal.");
    } finally { setBusy(false); }
  }

  async function copyUrl() {
    if (!card) return;
    try { await navigator.clipboard.writeText(urlFor(card.card_code)); setMessage("URL NFC berhasil disalin."); }
    catch { setMessage("Salin URL yang tercantum secara manual."); }
  }

  const modules = [
    { title: "Buat Kartu Baru", description: "Terbitkan kartu satu per satu.", href: "/admin/cards", icon: "＋", tone: "blue" },
    { title: "Bulk Create Massal", description: "Buat banyak kartu sekaligus.", href: "/admin/provider/bulk-create", icon: "▦", tone: "violet" },
    { title: "Bulk Designer", description: "Atur tampilan kartu dan QR.", href: "/admin/provider/bulk-designer", icon: "✧", tone: "violet" },
    { title: "Tulis NFC", description: "Tulis URL kartu ke tag NFC.", href: "/admin/provider/nfc-writer", icon: "⌁", tone: "cyan" },
    { title: "PIN Aktivasi Baru", description: "Terbitkan ulang PIN aktivasi.", href: "/admin/provider/reissue-pin", icon: "⟲", tone: "amber" },
    { title: "Reset Aktivasi Kartu", description: "Siapkan kartu untuk owner baru.", href: "/admin/provider/reset-card", icon: "↺", tone: "rose" },
    { title: "Status Sistem V1", description: "Periksa kesiapan layanan Provider.", href: "/admin/provider/diagnostics", icon: "◎", tone: "slate" },
  ];
  const tones: Record<string, string> = {
    blue: "bg-blue-50 text-blue-700 ring-blue-100", violet: "bg-violet-50 text-violet-700 ring-violet-100",
    cyan: "bg-cyan-50 text-cyan-700 ring-cyan-100", amber: "bg-amber-50 text-amber-700 ring-amber-100",
    rose: "bg-rose-50 text-rose-700 ring-rose-100", slate: "bg-slate-100 text-slate-700 ring-slate-200",
  };

  return <main className="relative min-h-screen overflow-hidden bg-[#07111f] px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
    <div className="pointer-events-none absolute inset-0 opacity-30" style={{backgroundImage:"linear-gradient(rgba(56,189,248,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(56,189,248,.08) 1px,transparent 1px)",backgroundSize:"36px 36px"}} />
    <div className="pointer-events-none absolute -top-40 left-1/3 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
    <div className="relative mx-auto max-w-6xl">
      <header className="mb-8 flex flex-col gap-5 rounded-3xl border border-cyan-300/15 bg-slate-900/80 p-6 shadow-[0_20px_80px_rgba(0,0,0,.3)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.24em] text-cyan-300"><span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_12px_#67e8f9]" /> ULASANTOKO V1 · CONTROL CENTER</div>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">Provider <span className="text-cyan-300">Console</span></h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Pusat kendali kartu, QR, dan NFC. Semua alat operasional Provider lama tetap tersedia dalam satu dashboard.</p>
        </div>
        {authenticated && <div className="flex items-center gap-3"><span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-300">● Sesi aktif</span><button type="button" onClick={logout} className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-rose-400/50 hover:text-rose-200">Keluar</button></div>}
      </header>

      {checking ? <div className="rounded-2xl border border-slate-700 bg-slate-900 p-8 text-sm text-slate-300">Memeriksa sesi Provider...</div> : !authenticated ?
        <section className="mx-auto max-w-md rounded-3xl border border-cyan-300/20 bg-slate-900/90 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-2xl text-cyan-200">⌁</div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">Secure Provider Access</p>
          <h2 className="mt-2 text-2xl font-bold text-white">Masuk ke Provider</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">Gunakan Admin Key untuk mengakses alat pengelolaan kartu V1.</p>
          <form onSubmit={login} className="mt-6 space-y-3">
            <label className="block text-sm font-semibold text-slate-300">Admin Key Provider</label>
            <input required type="password" value={adminKey} onChange={e => setAdminKey(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3.5 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/10" autoComplete="off" />
            <button disabled={busy} className="w-full rounded-xl bg-cyan-400 p-3.5 font-bold text-slate-950 shadow-lg shadow-cyan-950/40 transition hover:bg-cyan-300 disabled:opacity-50">{busy ? "Memproses..." : "Masuk Provider →"}</button>
          </form>
        </section> :
        <div className="space-y-7">
          <section>
            <div className="mb-4"><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">Workspace</p><h2 className="mt-1 text-xl font-bold text-white">Alat Operasional</h2><p className="mt-1 text-sm text-slate-400">Pilih modul untuk melanjutkan pekerjaan.</p></div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {modules.map((item,i) => <a key={item.href} href={item.href} className="group relative overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/85 p-5 shadow-lg shadow-black/10 transition duration-200 hover:-translate-y-1 hover:border-cyan-300/50 hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-cyan-400/15">
                <div className="absolute right-0 top-0 h-24 w-24 rounded-full bg-cyan-400/5 blur-2xl transition group-hover:bg-cyan-300/15" />
                <div className="relative flex items-start justify-between"><span className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-2xl font-bold text-cyan-200">{item.icon}</span><span className="text-xs font-mono text-slate-600">0{i+1}</span></div>
                <h3 className="relative mt-5 font-bold text-white transition group-hover:text-cyan-200">{item.title}</h3>
                <p className="relative mt-1 min-h-10 text-sm leading-5 text-slate-400">{item.description}</p>
                <div className="relative mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-xs font-semibold text-cyan-300"><span>Buka modul</span><span className="transition group-hover:translate-x-1">↗</span></div>
              </a>)}
            </div>
          </section>
          <section className="rounded-3xl border border-cyan-300/15 bg-slate-900/90 p-5 shadow-xl sm:p-7">
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">Card lookup</p><h2 className="mt-1 text-xl font-bold text-white">Cari Kartu</h2><p className="mt-1 text-sm text-slate-400">Masukkan kode kartu untuk melihat status dan mengelola QR/NFC.</p></div><span className="w-fit rounded-full border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-400">V1 · Card tools</span></div>
            <form onSubmit={findCard} className="flex flex-col gap-3 sm:flex-row">
              <input required value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="Contoh: ULAS-00204" className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/10" />
              <button disabled={busy} className="rounded-xl bg-cyan-400 px-7 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50">{busy ? "Mencari..." : "Cari Kartu →"}</button>
            </form>
            {card && <div className="mt-5 rounded-2xl border border-cyan-300/20 bg-slate-950/80 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-cyan-300">Hasil pencarian</p><p className="mt-1 text-xl font-bold text-white">{card.card_code}</p><p className="text-sm text-slate-400">{card.business_name || "Belum diaktivasi"}</p></div><span className="w-fit rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-xs font-semibold text-cyan-200">{card.status}</span></div>
              <p className="mt-4 break-all rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs text-slate-300">{urlFor(card.card_code)}</p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button onClick={downloadQr} className="rounded-xl border border-slate-700 bg-slate-800 p-3 text-sm font-semibold text-white transition hover:border-cyan-300/40 hover:bg-slate-700">Download Ulang QR</button>
                <button onClick={writeNfc} disabled={busy} className="rounded-xl bg-cyan-400 p-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50">Rewrite NFC</button>
                <button onClick={copyUrl} className="rounded-xl border border-slate-700 bg-slate-800 p-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-300/40 hover:bg-slate-700">Salin URL NFC</button>
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-500">Rewrite NFC menimpa record tag writable, bukan mengubah tujuan kartu di database. Tag terkunci tidak bisa ditulis ulang.</p>
            </div>}
          </section>
        </div>}
      {message && <p role="status" className="mt-5 rounded-xl border border-cyan-300/15 bg-slate-900 p-4 text-sm text-slate-200">{message}</p>}
      <footer className="mt-8 text-center text-xs tracking-wide text-slate-600">ULASANTOKO PROVIDER · LEGACY V1 CONTROL CENTER</footer>
    </div>
  </main>;
}
