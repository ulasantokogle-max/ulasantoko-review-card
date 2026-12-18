"use client";
import { useEffect, useState } from "react";

type Card = { card_code: string; status: string; business_name: string | null };
const urlFor = (code: string) => "https://app.ulasantoko.space/r-v1/" + encodeURIComponent(code);

const tools = [
  { href: "/admin/cards", icon: "＋", title: "Buat kartu baru", desc: "Terbitkan kartu satuan", tone: "blue" },
  { href: "/admin/provider/bulk-create", icon: "▦", title: "Bulk Create Massal", desc: "Buat kartu dalam jumlah besar", tone: "violet" },
  { href: "/admin/provider/bulk-designer", icon: "◇", title: "Bulk Designer", desc: "Atur desain kartu massal", tone: "cyan" },
  { href: "/admin/provider/nfc-writer", icon: "⌁", title: "Tulis NFC", desc: "Tulis tujuan URL ke tag NFC", tone: "blue" },
  { href: "/admin/provider/reissue-pin", icon: "⌑", title: "PIN Aktivasi Baru", desc: "Terbitkan ulang PIN kartu", tone: "violet" },
  { href: "/admin/provider/reset-card", icon: "↻", title: "Reset Aktivasi Kartu", desc: "Lepas aktivasi owner lama", tone: "red" },
  { href: "/admin/provider/diagnostics", icon: "⌘", title: "Status Sistem V1", desc: "Periksa kesiapan sistem", tone: "slate" },
];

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
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/v1/provider/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ admin_key: adminKey }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.message || "Login gagal.");
      setAdminKey(""); setAuthenticated(true);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Login gagal."); }
    finally { setBusy(false); }
  }

  async function logout() {
    await fetch("/api/v1/provider/session", { method: "DELETE" });
    setAuthenticated(false); setCard(null); setAdminKey(""); setMessage("");
  }

  async function findCard(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setCard(null); setMessage("");
    try {
      const r = await fetch("/api/v1/provider/cards?card_code=" + encodeURIComponent(code.trim().toUpperCase()), { cache: "no-store" });
      const d = await r.json(); if (!r.ok) throw new Error(d.message || "Kartu gagal dicari.");
      setCard(d.card);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Pencarian gagal."); }
    finally { setBusy(false); }
  }

  async function downloadQr() {
    if (!card) return;
    try {
      const QRCode = await import("qrcode"); const canvas = document.createElement("canvas");
      await QRCode.toCanvas(canvas, urlFor(card.card_code), { errorCorrectionLevel: "H", width: 1200, margin: 4 });
      const a = document.createElement("a"); a.download = "QR-" + card.card_code + ".png"; a.href = canvas.toDataURL("image/png"); a.click();
      setMessage("QR berhasil diunduh. Scan ulang sebelum mencetak.");
    } catch { setMessage("Gagal membuat QR."); }
  }

  async function writeNfc() {
    if (!card || busy) return;
    const NFC = (window as Window & { NDEFReader?: new () => { write(data: { records: {recordType: string; data: string}[] }): Promise<void> } }).NDEFReader;
    if (!NFC) { setMessage("Web NFC memerlukan Chrome Android. Gunakan tombol Salin URL dengan NFC Tools."); return; }
    setBusy(true); setMessage("Dekatkan tag NFC yang dapat ditulis ke HP.");
    try { await new NFC().write({ records: [{ recordType: "url", data: urlFor(card.card_code) }] }); setMessage("NFC berhasil ditulis. Scan kembali untuk verifikasi."); }
    catch (e) { setMessage(e instanceof Error ? "NFC gagal: " + e.message : "NFC gagal."); }
    finally { setBusy(false); }
  }

  async function copyUrl() {
    if (!card) return;
    try { await navigator.clipboard.writeText(urlFor(card.card_code)); setMessage("URL NFC berhasil disalin."); }
    catch { setMessage("Salin URL yang tercantum secara manual."); }
  }

  return <main className="relative min-h-screen overflow-hidden bg-[#070b16] px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-70" style={{ backgroundImage: "radial-gradient(ellipse at 15% 0%, rgba(37,99,235,.22), transparent 38%), radial-gradient(ellipse at 90% 20%, rgba(124,58,237,.16), transparent 34%), linear-gradient(rgba(148,163,184,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.045) 1px, transparent 1px)", backgroundSize: "auto, auto, 36px 36px, 36px 36px" }} />
    <div className="relative mx-auto max-w-6xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-2xl border border-cyan-300/25 bg-cyan-300/10 text-xl text-cyan-200 shadow-[0_0_28px_rgba(34,211,238,.12)]">U</div><div><p className="text-xs font-bold tracking-[.28em] text-cyan-300">ULASANTOKO / V1</p><p className="text-sm text-slate-400">Provider Control Center</p></div></div>
        {authenticated && <button onClick={logout} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300 transition hover:border-rose-300/40 hover:text-rose-200">Keluar ↗</button>}
      </header>

      <section className="mb-7 overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-br from-[#111d35] via-[#10182b] to-[#17132d] p-6 shadow-2xl shadow-blue-950/30 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl"><div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-[11px] font-semibold tracking-[.18em] text-cyan-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" /> PROVIDER CONSOLE</div><h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Kelola kartu.<br/><span className="bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">Kendalikan pengalaman.</span></h1><p className="mt-4 max-w-xl text-sm leading-6 text-slate-400">Pusat operasional kartu Ulasantoko V1 untuk penerbitan, desain, aktivasi, QR, dan NFC. Operasi massal mengikuti verifikasi database V1.</p></div>
          <div className="rounded-2xl border border-white/10 bg-black/20 px-5 py-4"><p className="text-[10px] tracking-[.2em] text-slate-500">ENVIRONMENT</p><p className="mt-1 text-lg font-semibold text-emerald-300">V1 · ISOLATED</p><p className="mt-1 text-xs text-slate-500">Provider workspace</p></div>
        </div>
      </section>

      {checking ? <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-slate-400">Memeriksa sesi Provider…</div> : !authenticated ?
        <section className="mx-auto max-w-md rounded-3xl border border-white/10 bg-[#111827]/90 p-7 shadow-2xl backdrop-blur">
          <div className="mb-5"><p className="text-xs font-semibold tracking-[.2em] text-cyan-300">SECURE ACCESS</p><h2 className="mt-2 text-2xl font-bold text-white">Masuk Provider</h2><p className="mt-2 text-sm text-slate-400">Gunakan Admin Key Provider untuk membuka workspace.</p></div>
          <form onSubmit={login} className="space-y-4"><label className="block text-sm font-medium text-slate-300">Admin Key Provider</label><input required type="password" value={adminKey} onChange={e => setAdminKey(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#080e1b] p-3.5 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-300/10" autoComplete="off" placeholder="Masukkan access key"/><button disabled={busy} className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 p-3.5 font-semibold text-white shadow-lg shadow-blue-950/40 transition hover:brightness-110 disabled:opacity-50">{busy ? "Memverifikasi…" : "Masuk ke Workspace →"}</button></form>
        </section> :
        <div className="grid gap-6 lg:grid-cols-[1.4fr_.8fr]">
          <section><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-semibold tracking-[.2em] text-cyan-300">QUICK ACCESS</p><h2 className="mt-1 text-xl font-bold text-white">Modul operasional</h2></div><span className="text-xs text-slate-500">7 modul tersedia</span></div>
            <div className="grid gap-3 sm:grid-cols-2">{tools.map((tool, i) => <a key={tool.href} href={tool.href} className="group rounded-2xl border border-white/10 bg-white/[.045] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/35 hover:bg-white/[.075] hover:shadow-xl hover:shadow-cyan-950/20"><div className="mb-4 flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-gradient-to-br from-white/10 to-white/[.02] text-xl text-cyan-200">{tool.icon}</span><span className="text-xs text-slate-600">0{i+1} ↗</span></div><h3 className="font-semibold text-white group-hover:text-cyan-200">{tool.title}</h3><p className="mt-1 text-sm text-slate-400">{tool.desc}</p></a>)}</div>
          </section>
          <aside className="space-y-4">
            <section className="rounded-2xl border border-white/10 bg-[#111827]/80 p-5"><p className="text-xs font-semibold tracking-[.2em] text-cyan-300">CARD LOOKUP</p><h2 className="mt-1 text-lg font-bold text-white">Cari kartu cepat</h2><p className="mt-1 text-sm text-slate-400">Lihat status dan akses operasi QR/NFC.</p>
              <form onSubmit={findCard} className="mt-5 space-y-3"><input required value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="ULAS-00204" className="w-full rounded-xl border border-white/10 bg-[#080e1b] p-3 text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/60"/><button disabled={busy} className="w-full rounded-xl bg-white/10 p-3 font-semibold text-white transition hover:bg-white/15 disabled:opacity-50">{busy ? "Mencari…" : "Cari Kartu →"}</button></form>
              {card && <div className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-300/5 p-4"><div className="flex items-center justify-between"><strong className="text-white">{card.card_code}</strong><span className="rounded-full bg-white/10 px-2 py-1 text-xs text-cyan-200">{card.status}</span></div><p className="mt-1 text-sm text-slate-400">{card.business_name || "Belum diaktivasi"}</p><p className="mt-3 break-all text-xs text-slate-500">{urlFor(card.card_code)}</p><div className="mt-3 grid grid-cols-2 gap-2"><button onClick={downloadQr} className="rounded-lg bg-cyan-500/15 p-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25">Download QR</button><button onClick={writeNfc} disabled={busy} className="rounded-lg bg-blue-500/15 p-2 text-xs font-semibold text-blue-200 hover:bg-blue-500/25">Rewrite NFC</button><button onClick={copyUrl} className="col-span-2 rounded-lg border border-white/10 p-2 text-xs text-slate-300 hover:bg-white/5">Salin URL NFC</button></div></div>}
            </section>
            <div className="rounded-2xl border border-emerald-300/15 bg-emerald-300/[.045] p-4"><p className="text-xs font-semibold tracking-[.16em] text-emerald-300">SYSTEM NOTE</p><p className="mt-2 text-sm leading-6 text-slate-400">QR dan NFC mempertahankan identitas kartu. Pastikan kode kartu benar sebelum melakukan tindakan fisik atau reset aktivasi.</p></div>
          </aside>
        </div>}
      {message && <p role="status" className="mt-5 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">{message}</p>}
      <footer className="mt-10 border-t border-white/10 pt-5 text-xs text-slate-600">ULASANTOKO V1 · PROVIDER CONTROL CENTER</footer>
    </div>
  </main>;
}
