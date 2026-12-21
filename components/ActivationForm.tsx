"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function ActivationForm() {
  const router = useRouter();
  const [cardCode, setCardCode] = useState("");
  useEffect(() => {
    const providedCode = new URLSearchParams(window.location.search).get("card_code");
    if (providedCode && /^ULAS-\d{4,}$/.test(providedCode.trim().toUpperCase())) {
      setCardCode(providedCode.trim().toUpperCase());
    }
  }, []);
  const [activationPin, setActivationPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [reviewUrl, setReviewUrl] = useState("");
  const [candidate, setCandidate] = useState<{ placeId: string; name: string; address: string } | null>(null);
  const [candidateConfirmed, setCandidateConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const clearCandidate = () => {
    setCandidate(null);
    setCandidateConfirmed(false);
    setMessage("");
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (candidate && !candidateConfirmed) {
      setMessage("Buka tautan ulasan, cocokkan profil Google, lalu centang konfirmasi sebelum mengaktifkan kartu.");
      return;
    }
    setLoading(true);
    setMessage("");
    const normalizedCardCode = cardCode.trim().toUpperCase();
    const normalizedPin = activationPin.trim();
    if (!/^ULAS-\d{4,}$/.test(normalizedCardCode)) { setMessage("Format kode kartu tidak valid."); setLoading(false); return; }
    if (!/^\d{6}$/.test(normalizedPin)) { setMessage("PIN aktivasi harus terdiri dari 6 digit."); setLoading(false); return; }
    if (!businessName.trim()) { setMessage("Nama bisnis wajib diisi."); setLoading(false); return; }
    if (!reviewUrl.trim()) { setMessage("Link Google Review wajib diisi."); setLoading(false); return; }

    try {
      const res = await fetch("/api/cards/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          card_code: normalizedCardCode,
          activation_pin: normalizedPin,
          business_name: businessName.trim(),
          google_review_url: reviewUrl.trim(),
          confirmed_place_id: candidate?.placeId,
        }),
      });
      const data = await res.json();
      if (data.code === "CONFIRM_GOOGLE_PLACE" && data.candidate) {
        setCandidate(data.candidate);
        setCandidateConfirmed(false);
        setMessage("Pastikan nama dan alamat bisnis di bawah benar. Buka pratinjau Google Review, lalu konfirmasi untuk melanjutkan.");
        return;
      }
      if (!res.ok) throw new Error(data.message || data.error || "Aktivasi gagal.");
      router.push("/r-v1/" + encodeURIComponent(normalizedCardCode));
    } catch (err: any) {
      setMessage(err?.message || "Terjadi kesalahan saat aktivasi.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "mt-2.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100";
  const helperClass = "mt-2 text-xs leading-5 text-slate-500 sm:text-sm";
  return (
    <form onSubmit={submit} className="space-y-6">
      <label className="block">
        <span className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-700">▣</span> Kode Kartu <span className="text-rose-500">*</span></span>
        <input required value={cardCode} onChange={e => { setCardCode(e.target.value.toUpperCase()); clearCandidate(); }} placeholder="Contoh: ULAS-00125" maxLength={24} autoComplete="off" className={inputClass}/>
        <p className={helperClass}>Masukkan kode yang tercetak pada kartu fisik. Jika kode sudah terisi otomatis, periksa kembali sebelum lanjut.</p>
      </label>

      <label className="block">
        <span className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-700">▰</span> PIN Aktivasi <span className="text-rose-500">*</span></span>
        <div className="relative mt-2.5">
          <input required type={showPin ? "text" : "password"} inputMode="numeric" pattern="[0-9]{6}" value={activationPin} onChange={e => setActivationPin(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="• • • • • •" maxLength={6} autoComplete="off" className={inputClass + " pr-28 tracking-[0.3em]"}/>
          <button type="button" onClick={() => setShowPin(!showPin)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl px-2 py-1 text-xs font-bold text-blue-700 hover:bg-blue-50">{showPin ? "Sembunyikan" : "Lihat PIN"}</button>
        </div>
        <p className={helperClass}>Masukkan 6 digit PIN dari Provider. Jangan bagikan PIN kepada orang lain. Jika PIN tidak cocok, minta Provider menerbitkan PIN pengganti.</p>
      </label>

      <label className="block">
        <span className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-700">⌂</span> Nama Bisnis <span className="text-rose-500">*</span></span>
        <input required value={businessName} onChange={e => { setBusinessName(e.target.value); clearCandidate(); }} placeholder="Contoh: Ichi Bread Premium" className={inputClass}/>
        <p className={helperClass}>Gunakan nama toko atau bisnis yang sama dengan profil bisnis di Google.</p>
      </label>

      <label className="block">
        <span className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-700">⌖</span> Link Google Review / Google Maps <span className="text-rose-500">*</span></span>
        <input required type="url" value={reviewUrl} onChange={e => { setReviewUrl(e.target.value); clearCandidate(); }} placeholder="https://maps.app.goo.gl/..." className={inputClass}/>
        <p className={helperClass}>Tempel link berbagi dari Google Maps (maps.app.goo.gl) atau link ulasan resmi bisnis Anda. Sistem akan membantu menyiapkan tujuan Tulis Ulasan.</p>
      </label>

      <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-cyan-50 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-lg text-blue-700 shadow-sm">ⓘ</span>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">Cara mendapatkan link Google Maps</h3>
            <ol className="mt-3 space-y-2 text-xs leading-5 text-slate-700 sm:text-sm">
              <li><span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">1</span>Buka aplikasi Google Maps.</li>
              <li><span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">2</span>Cari dan pilih profil bisnis Anda.</li>
              <li><span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">3</span>Tekan tombol <b>Bagikan</b>.</li>
              <li><span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">4</span>Salin link, lalu tempel di kolom di atas.</li>
            </ol>
          </div>
        </div>
      </div>

      {candidate && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950" role="status">
          <p className="font-bold">Periksa kecocokan bisnis</p>
          <p className="mt-2 font-semibold">{candidate.name}</p>
          <p className="mt-1">{candidate.address}</p>
          <p className="mt-2 text-xs leading-5 text-amber-800">Pastikan nama dan alamat ini benar-benar milik bisnis Anda sebelum melanjutkan.</p>
          <a href={"https://search.google.com/local/writereview?placeid=" + encodeURIComponent(candidate.placeId)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex rounded-xl bg-white px-3 py-2 font-bold text-blue-700 underline">Pratinjau Google Review ↗</a>
          <label className="mt-4 flex items-start gap-3 rounded-xl border border-blue-200 bg-white p-3">
            <input type="checkbox" checked={candidateConfirmed} onChange={e => setCandidateConfirmed(e.target.checked)} className="mt-1 h-4 w-4 accent-blue-600"/>
            <span>Saya sudah memeriksa profil Google dan memastikan nama serta alamat bisnis benar.</span>
          </label>
          <button type="button" onClick={() => { setCandidate(null); setCandidateConfirmed(false); setMessage(""); }} className="mt-3 text-xs font-bold text-blue-700 underline">Bukan bisnis saya — periksa link</button>
        </div>
      )}

      {message && <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-700">{message}</p>}

      <div className="border-t border-slate-100 pt-5">
        <button type="submit" disabled={loading || Boolean(candidate && !candidateConfirmed)} className="w-full rounded-2xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 px-5 py-4 text-base font-extrabold text-white shadow-lg shadow-blue-200 transition hover:brightness-105 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-50">
          {loading ? "Memproses aktivasi..." : candidate ? "Konfirmasi & Aktifkan Kartu →" : "Aktifkan Kartu →"}
        </button>
        <p className="mt-3 text-center text-xs text-slate-500">Pastikan seluruh data benar sebelum mengaktifkan kartu.</p>
      </div>
    </form>
  );
}
