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

  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-6xl">
      <header className="mb-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-700"><span className="h-2 w-2 rounded-full bg-emerald-500" /> ULASANTOKO V1</div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Provider Dashboard</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Pusat pengelolaan kartu, QR, dan NFC. Pilih alat yang ingin digunakan atau cari kartu berdasarkan kode.</p>
        </div>
        {authenticated && <button type="button" onClick={logout} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Keluar Provider</button>}
      </header>

      {checking ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600 shadow-sm">Memeriksa sesi Provider...</div> : !authenticated ?
        <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-xl font-bold text-blue-700">↗</div>
          <h2 className="text-xl font-bold text-slate-900">Masuk ke Provider</h2>
          <p className="mt-1 text-sm text-slate-500">Gunakan Admin Key untuk mengakses alat pengelolaan kartu V1.</p>
          <form onSubmit={login} className="mt-6 space-y-3">
            <label className="block text-sm font-semibold text-slate-700">Admin Key Provider</label>
            <input required type="password" value={adminKey} onChange={e => setAdminKey(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" autoComplete="off" />
            <button disabled={busy} className="w-full rounded-xl bg-slate-900 p-3.5 font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50">{busy ? "Memproses..." : "Masuk Provider"}</button>
          </form>
        </section> :
        <div className="space-y-7">
          <section>
            <div className="mb-3 flex items-end justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900">Alat Provider</h2><p className="mt-1 text-sm text-slate-500">Akses cepat ke seluruh fitur operasional.</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Sesi aktif</span></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {modules.map(item => <a key={item.href} href={item.href} className="group flex min-h-32 items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-blue-100">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl font-bold ring-1 ${tones[item.tone]}`}>{item.icon}</span>
                <span className="min-w-0"><span className="block font-semibold text-slate-900 group-hover:text-blue-700">{item.title}</span><span className="mt-1 block text-sm leading-5 text-slate-500">{item.description}</span><span className="mt-3 inline-block text-xs font-semibold text-blue-700">Buka fitur →</span></span>
              </a>)}
            </div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4"><h2 className="text-lg font-bold text-slate-900">Cari Kartu</h2><p className="mt-1 text-sm text-slate-500">Masukkan kode kartu untuk melihat status, mengunduh QR, atau menulis NFC.</p></div>
            <form onSubmit={findCard} className="flex flex-col gap-3 sm:flex-row">
              <input required value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="Contoh: ULAS-00204" className="min-w-0 flex-1 rounded-xl border border-slate-300 p-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
              <button disabled={busy} className="rounded-xl bg-blue-700 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50">{busy ? "Mencari..." : "Cari Kartu"}</button>
            </form>
            {card && <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50/70 p-4 sm:p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Hasil pencarian</p><p className="mt-1 text-lg font-bold text-slate-900">{card.card_code}</p><p className="text-sm text-slate-600">{card.business_name || "Belum diaktivasi"}</p></div><span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">{card.status}</span></div>
              <p className="mt-3 break-all rounded-lg bg-white/80 p-3 text-xs text-slate-600">{urlFor(card.card_code)}</p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button onClick={downloadQr} className="rounded-xl bg-slate-900 p-3 text-sm font-semibold text-white transition hover:bg-slate-700">Download Ulang QR</button>
                <button onClick={writeNfc} disabled={busy} className="rounded-xl bg-blue-700 p-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50">Rewrite NFC</button>
                <button onClick={copyUrl} className="rounded-xl border border-slate-300 bg-white p-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Salin URL NFC</button>
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-500">Rewrite NFC menimpa record tag writable, bukan mengubah tujuan kartu di database. Tag terkunci tidak bisa ditulis ulang.</p>
            </div>}
          </section>
        </div>}
      {message && <p role="status" className="mt-5 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-sm">{message}</p>}
      <footer className="mt-8 text-center text-xs text-slate-400">UlasanToko Provider · V1</footer>
    </div>
  </main>;
}
