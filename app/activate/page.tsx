import ActivationForm from "@/components/ActivationForm";

export default function ActivatePage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[440px] bg-gradient-to-br from-blue-800 via-blue-600 to-cyan-400" />
      <div aria-hidden="true" className="absolute -right-24 top-20 h-72 w-72 rounded-full bg-cyan-300/30 blur-3xl" />
      <div className="relative mx-auto max-w-3xl px-4 pb-10 pt-9 sm:px-6 sm:pt-12">
        <header className="mb-7 flex items-center justify-between text-white">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-emerald-300" /> AKTIVASI KARTU YUKREVIEW
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Aktivasi Kartu</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-50 sm:text-base">
              Lengkapi data bisnis Anda. Setelah aktif, kartu siap membantu pelanggan memberikan ulasan di Google.
            </p>
          </div>
          <div className="hidden rounded-2xl border border-white/20 bg-white/10 p-4 shadow-lg backdrop-blur sm:block">
            <div className="flex h-16 w-20 items-center justify-center rounded-xl bg-white text-blue-700">
              <svg viewBox="0 0 64 48" className="h-12 w-16" fill="none" aria-hidden="true">
                <rect x="4" y="4" width="34" height="34" rx="4" stroke="currentColor" strokeWidth="3"/>
                <path d="M11 11h8v8h-8zM23 11h8v8h-8zM11 23h8v8h-8zM23 23h3v3h-3zM31 23v8h-5" stroke="currentColor" strokeWidth="2.5"/>
                <path d="M45 12c6 5 6 19 0 24M50 7c10 8 10 26 0 34" stroke="#0891b2" strokeWidth="3" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
        </header>
        <section className="rounded-[28px] border border-white/70 bg-white/95 p-4 shadow-[0_24px_70px_-25px_rgba(15,65,150,0.4)] backdrop-blur sm:p-7">
          <div className="mb-6 grid grid-cols-3 items-center gap-2 rounded-2xl bg-slate-50 p-3 text-center">
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white shadow">1</span>
              <span className="text-xs font-bold text-blue-700 sm:text-sm">Isi Data</span>
            </div>
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-600">2</span>
              <span className="text-xs font-semibold text-slate-500 sm:text-sm">Verifikasi</span>
            </div>
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-600">3</span>
              <span className="text-xs font-semibold text-slate-500 sm:text-sm">Selesai</span>
            </div>
          </div>
          <ActivationForm />
        </section>
        <p className="mt-5 text-center text-xs text-blue-50/90">Data aktivasi digunakan untuk menghubungkan kartu dengan profil bisnis Anda.</p>
      </div>
    </main>
  );
}
