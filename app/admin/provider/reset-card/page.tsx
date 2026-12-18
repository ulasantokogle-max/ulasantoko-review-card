"use client";
import { useEffect, useState } from "react";

type Card = { card_code: string; status: string; business_name: string | null };

export default function ProviderCardResetPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [code, setCode] = useState("");
  const [card, setCard] = useState<Card | null>(null);
  const [confirmCode, setConfirmCode] = useState("");
  const [newPin, setNewPin] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/v1/provider/session", { cache: "no-store" })
      .then(r => r.ok ? r.json() : null).then(d => setAuthenticated(d?.authenticated === true))
      .catch(() => setAuthenticated(false)).finally(() => setChecking(false));
  }, []);

  async function findCard(e: React.FormEvent) {
    e.preventDefault(); setCard(null); setConfirmCode(""); setNewPin(""); setMessage(""); setBusy(true);
    try {
      const r = await fetch("/api/v1/provider/cards?card_code=" + encodeURIComponent(code.trim().toUpperCase()), { cache: "no-store" });
      const d = await r.json(); if (!r.ok) throw new Error(d.message || "Kartu tidak ditemukan.");
      setCard(d.card);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Pencarian kartu gagal."); }
    finally { setBusy(false); }
  }

  async function resetCard(e: React.FormEvent) {
    e.preventDefault();
    if (!card || card.status !== "active" || confirmCode.trim().toUpperCase() !== card.card_code || busy) return;
    setBusy(true); setNewPin(""); setMessage("");
    try {
      const r = await fetch("/api/v1/provider/reset-card", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ card_code: card.card_code, confirm_card_code: confirmCode.trim().toUpperCase() }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.message || "Reset kartu gagal.");
      setNewPin(d.activation_pin); setCard({ card_code: d.card_code, status: d.status, business_name: null }); setConfirmCode("");
      setMessage("Reset berhasil. Simpan PIN baru sekarang; PIN hanya ditampilkan satu kali.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Reset kartu gagal."); }
    finally { setBusy(false); }
  }

  return <main className="relative min-h-screen overflow-hidden bg-[#070b16] px-4 py-8 text-slate-100 sm:px-6">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-70" style={{ backgroundImage: "radial-gradient(ellipse at 15% 0%, rgba(37,99,235,.22), transparent 38%), radial-gradient(ellipse at 90% 20%, rgba(124,58,237,.16), transparent 34%), linear-gradient(rgba(148,163,184,.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.04) 1px, transparent 1px)", backgroundSize: "auto, auto, 36px 36px, 36px 36px" }}/>
    <div className="relative mx-auto max-w-3xl">
      <header className="mb-8 flex items-center justify-between gap-4"><a href="/admin/provider" className="flex items-center gap-3 text-sm text-slate-300 transition hover:text-cyan-200"><span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/5 text-lg">←</span><span>Kembali ke Provider</span></a><span className="rounded-full border border-rose-300/20 bg-rose-300/10 px-3 py-1.5 text-[10px] font-bold tracking-[.18em] text-rose-200">MANUAL RESET · V1</span></header>
      <section className="overflow-hidden rounded-[28px] border border-white/10 bg-[#111827]/90 shadow-2xl shadow-blue-950/30 backdrop-blur">
        <div className="border-b border-white/10 bg-gradient-to-r from-[#182844] to-[#211a39] p-6 sm:p-8"><p className="text-xs font-semibold tracking-[.22em] text-cyan-300">CARD LIFECYCLE CONTROL</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">Reset Aktivasi Kartu</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">Alihkan kartu aktif ke owner baru tanpa mengganti identitas kartu maupun QR/NFC fisiknya.</p></div>
        <div className="grid gap-3 border-b border-white/10 p-5 sm:grid-cols-3 sm:p-6"><div className="rounded-xl border border-white/10 bg-white/[.035] p-3"><p className="text-[10px] tracking-widest text-slate-500">01 · LOOKUP</p><p className="mt-1 text-sm font-semibold text-white">Periksa kartu</p></div><div className="rounded-xl border border-white/10 bg-white/[.035] p-3"><p className="text-[10px] tracking-widest text-slate-500">02 · VERIFY</p><p className="mt-1 text-sm font-semibold text-white">Konfirmasi kode</p></div><div className="rounded-xl border border-white/10 bg-white/[.035] p-3"><p className="text-[10px] tracking-widest text-slate-500">03 · COMPLETE</p><p className="mt-1 text-sm font-semibold text-white">Terima PIN baru</p></div></div>
        <div className="p-5 sm:p-8">
          {checking ? <div className="rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-slate-400">Memeriksa sesi Provider…</div> : !authenticated ?
            <div className="rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-5"><p className="font-semibold text-amber-200">Sesi Provider tidak aktif</p><p className="mt-1 text-sm text-slate-400">Silakan login kembali sebelum melanjutkan.</p><a href="/admin/provider" className="mt-4 inline-flex rounded-lg bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/15">Ke halaman login →</a></div> :
            <>
              <form onSubmit={findCard} className="space-y-3"><label className="block text-sm font-semibold text-slate-200">Kode kartu yang akan direset</label><div className="flex flex-col gap-2 sm:flex-row"><input required value={code} onChange={e => { setCode(e.target.value.toUpperCase()); setCard(null); setNewPin(""); setMessage(""); }} placeholder="ULAS-00206" autoComplete="off" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#080e1b] px-4 py-3.5 font-mono text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-300/10"/><button disabled={busy} className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3.5 font-semibold text-white transition hover:brightness-110 disabled:opacity-50">{busy ? "Memeriksa…" : "Periksa kartu →"}</button></div></form>
              {card && <div className="mt-7 rounded-2xl border border-white/10 bg-white/[.035] p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs tracking-[.18em] text-slate-500">CARD IDENTIFIER</p><h2 className="mt-1 font-mono text-2xl font-bold text-white">{card.card_code}</h2></div><span className={"rounded-full px-3 py-1.5 text-xs font-semibold " + (card.status === "active" ? "border border-emerald-300/20 bg-emerald-300/10 text-emerald-200" : "border border-slate-400/20 bg-slate-400/10 text-slate-300")}>{card.status.toUpperCase()}</span></div><div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4"><p className="text-xs text-slate-500">BISNIS TERDAFTAR</p><p className="mt-1 font-semibold text-slate-200">{card.business_name || "Belum ada nama bisnis"}</p></div>
                {card.status !== "active" ? <div className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/[.06] p-4 text-sm text-amber-100">Kartu ini tidak berstatus aktif. Reset hanya tersedia untuk kartu aktif. Tidak ada perubahan yang dilakukan.</div> :
                  <><div className="mt-4 rounded-xl border border-rose-300/20 bg-rose-300/[.06] p-4"><p className="font-semibold text-rose-200">Dampak reset</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-300"><li>Aktivasi owner lama dilepas.</li><li>Nama bisnis dan tautan Google Review lama dihapus dari kartu.</li><li>QR/NFC fisik dan kode kartu tetap sama.</li><li>PIN aktivasi baru dibuat dan hanya ditampilkan satu kali.</li></ul></div><form onSubmit={resetCard} className="mt-5 space-y-3"><label className="block text-sm font-semibold text-slate-200">Ketik ulang <span className="font-mono text-cyan-200">{card.card_code}</span> untuk mengonfirmasi</label><input required value={confirmCode} onChange={e => setConfirmCode(e.target.value.toUpperCase())} placeholder={card.card_code} autoComplete="off" className="w-full rounded-xl border border-white/10 bg-[#080e1b] px-4 py-3.5 font-mono text-white outline-none placeholder:text-slate-600 focus:border-rose-300/50"/><button disabled={busy || confirmCode.trim().toUpperCase() !== card.card_code} className="w-full rounded-xl border border-rose-300/20 bg-gradient-to-r from-rose-600 to-red-600 p-3.5 font-semibold text-white shadow-lg shadow-rose-950/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35">{busy ? "Memproses reset…" : "Konfirmasi & Reset Aktivasi"}</button></form></>}
              </div>}
              {newPin && <div className="mt-6 rounded-2xl border border-emerald-300/25 bg-emerald-300/[.07] p-5 sm:p-6" role="status"><div className="flex items-center gap-2 text-xs font-bold tracking-[.16em] text-emerald-200"><span>✓</span> RESET BERHASIL</div><p className="mt-2 text-sm text-slate-300">PIN aktivasi baru untuk owner berikutnya</p><p className="mt-3 select-all font-mono text-4xl font-bold tracking-[.24em] text-white">{newPin}</p><p className="mt-3 text-sm leading-6 text-emerald-100/80">Simpan dan serahkan PIN ini secara aman. PIN hanya ditampilkan satu kali dan tidak dapat dilihat kembali. QR/NFC fisik tetap menggunakan kode kartu yang sama.</p><button type="button" onClick={() => navigator.clipboard.writeText(newPin).then(() => setMessage("PIN berhasil disalin." )).catch(() => setMessage("Salin PIN secara manual."))} className="mt-4 rounded-lg border border-emerald-200/20 bg-emerald-200/10 px-4 py-2 text-sm font-semibold text-emerald-100 hover:bg-emerald-200/15">Salin PIN</button></div>}
            </>}
          {message && <p role="status" className="mt-5 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">{message}</p>}
        </div>
      </section>
      <p className="mt-6 text-center text-xs text-slate-600">ULASANTOKO V1 · PROVIDER SECURITY WORKFLOW</p>
    </div>
  </main>;
}
