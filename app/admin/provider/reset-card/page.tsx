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
      .then(r => r.ok ? r.json() : null)
      .then(d => setAuthenticated(d?.authenticated === true))
      .catch(() => setAuthenticated(false))
      .finally(() => setChecking(false));
  }, []);

  async function findCard(e: React.FormEvent) {
    e.preventDefault();
    setCard(null); setConfirmCode(""); setNewPin(""); setMessage(""); setBusy(true);
    try {
      const r = await fetch("/api/v1/provider/cards?card_code=" + encodeURIComponent(code.trim().toUpperCase()), { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || "Kartu tidak ditemukan.");
      setCard(d.card);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Pencarian kartu gagal.");
    } finally { setBusy(false); }
  }

  async function resetCard(e: React.FormEvent) {
    e.preventDefault();
    if (!card || card.status !== "active" || confirmCode.trim().toUpperCase() !== card.card_code || busy) return;
    setBusy(true); setNewPin(""); setMessage("");
    try {
      const r = await fetch("/api/v1/provider/reset-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ card_code: card.card_code, confirm_card_code: confirmCode.trim().toUpperCase() }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || "Reset kartu gagal.");
      setNewPin(d.activation_pin);
      setCard({ card_code: d.card_code, status: d.status, business_name: null });
      setConfirmCode("");
      setMessage("Reset berhasil. Simpan PIN baru sekarang; PIN hanya ditampilkan satu kali.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Reset kartu gagal.");
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-slate-50 px-4 py-10">
    <section className="mx-auto max-w-xl rounded-3xl border bg-white p-6 shadow-sm">
      <p className="text-xs font-bold text-red-700">PROVIDER V1 · RESET MANUAL</p>
      <h1 className="mt-2 text-2xl font-bold">Reset Aktivasi Kartu</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">Gunakan saat kartu aktif akan dialihkan ke owner baru. Kode kartu dan QR/NFC fisik tetap sama. Nama bisnis, tautan Google Review, dan aktivasi owner lama akan dilepas. PIN baru dibuat otomatis.</p>
      <a className="mt-3 inline-block text-sm text-blue-700 underline" href="/admin/provider">Kembali ke menu Provider</a>

      {checking ? <p className="mt-6">Memeriksa sesi Provider...</p> : !authenticated ?
        <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm">Sesi Provider tidak aktif. Silakan login kembali.</p> :
        <>
          <form onSubmit={findCard} className="mt-6 space-y-3">
            <label className="block text-sm font-semibold">Kode kartu yang akan direset</label>
            <input required value={code} onChange={e => { setCode(e.target.value.toUpperCase()); setCard(null); setNewPin(""); setMessage(""); }}
              placeholder="ULAS-00206" autoComplete="off" className="w-full rounded-xl border p-3" />
            <button disabled={busy} className="w-full rounded-xl bg-slate-900 p-3 font-semibold text-white disabled:opacity-50">
              {busy ? "Memeriksa..." : "Periksa Kartu"}
            </button>
          </form>

          {card && <div className="mt-6 space-y-4 rounded-2xl border border-amber-300 bg-amber-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-900">Konfirmasi data kartu</p>
            <p><strong>{card.card_code}</strong> · {card.status}</p>
            <p className="text-sm">Bisnis saat ini: <strong>{card.business_name || "Belum ada nama bisnis"}</strong></p>
            {card.status !== "active" ?
              <p className="rounded-xl bg-white p-3 text-sm text-slate-700">Kartu ini tidak berstatus aktif. Menu reset hanya menerima kartu aktif; tidak ada perubahan yang dilakukan.</p> :
              <>
                <div className="rounded-xl border border-red-200 bg-white p-3 text-sm text-red-800">
                  <strong>Perhatian:</strong> setelah reset, QR/NFC yang sama akan membuka halaman aktivasi. Owner lama tidak lagi dapat menggunakan kartu ini untuk membuka Google Review bisnis sebelumnya.
                </div>
                <form onSubmit={resetCard} className="space-y-3">
                  <label className="block text-sm font-semibold">Ketik ulang kode kartu untuk menyetujui reset</label>
                  <input required value={confirmCode} onChange={e => setConfirmCode(e.target.value.toUpperCase())}
                    placeholder={card.card_code} autoComplete="off" className="w-full rounded-xl border p-3" />
                  <button disabled={busy || confirmCode.trim().toUpperCase() !== card.card_code}
                    className="w-full rounded-xl bg-red-700 p-3 font-semibold text-white disabled:opacity-40">
                    {busy ? "Memproses reset..." : "Reset Aktivasi Kartu Ini"}
                  </button>
                </form>
              </>
            }
          </div>}

          {newPin && <div className="mt-5 rounded-2xl border border-emerald-300 bg-emerald-50 p-5" role="status">
            <p className="text-sm font-bold text-emerald-900">RESET BERHASIL · PIN OWNER BARU</p>
            <p className="mt-2 select-all font-mono text-3xl font-bold tracking-widest">{newPin}</p>
            <p className="mt-2 text-xs text-emerald-900">Simpan dan serahkan PIN ini secara aman kepada owner baru. PIN hanya ditampilkan satu kali dan tidak dapat dilihat kembali.</p>
            <p className="mt-2 text-xs text-emerald-900">QR/NFC fisik tetap menggunakan kode kartu yang sama.</p>
          </div>}
        </>
      }
      {message && <p role="status" className="mt-5 rounded-xl bg-slate-100 p-4 text-sm">{message}</p>}
    </section>
  </main>;
}
