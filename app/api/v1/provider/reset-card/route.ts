import { NextRequest, NextResponse } from "next/server";
import { isProviderAuthenticated } from "@/lib/v1-provider-auth";
import { v1SupabaseServer, hasDedicatedV1Database, canIssueNewV1Cards } from "@/lib/v1-supabase";
import { getV1RateLimitStatus } from "@/lib/v1-rate-limit";
import { generateActivationPin, hashActivationPin } from "@/lib/pin";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store, private" };

/**
 * Provider-only manual reset.
 * Preserves card_code/id/created_at (therefore the physical QR/NFC URL),
 * but clears the previous owner's activation and rotates the PIN.
 */
export async function POST(req: NextRequest) {
  if (!isProviderAuthenticated(req)) {
    return NextResponse.json({ message: "Login Provider V1 diperlukan." }, { status: 401, headers });
  }
  const origin = req.headers.get("origin");
  if (!origin || origin !== new URL(req.url).origin) {
    return NextResponse.json({ message: "Permintaan tidak berasal dari halaman Provider ini." }, { status: 403, headers });
  }
  if (!hasDedicatedV1Database() || !(await canIssueNewV1Cards())) {
    return NextResponse.json({ message: "Reset membutuhkan database V1 khusus yang sudah diverifikasi." }, { status: 503, headers });
  }

  let code = "";
  let confirmation = "";
  try {
    const body = await req.json();
    code = typeof body.card_code === "string" ? body.card_code.trim().toUpperCase() : "";
    confirmation = typeof body.confirm_card_code === "string" ? body.confirm_card_code.trim().toUpperCase() : "";
    if (!/^ULAS-\\d{4,}$/.test(code) || confirmation !== code) {
      return NextResponse.json({ message: "Ketik ulang kode kartu yang sama untuk mengonfirmasi reset." }, { status: 400, headers });
    }
  } catch {
    return NextResponse.json({ message: "Data permintaan tidak valid." }, { status: 400, headers });
  }

  try {
    const db = v1SupabaseServer();
    const limit = await getV1RateLimitStatus(db, req, "create");
    if (limit !== "allowed") {
      return NextResponse.json(
        { message: limit === "limited" ? "Batas tindakan Provider tercapai. Coba lagi nanti." : "Pemeriksaan keamanan sementara tidak tersedia." },
        { status: limit === "limited" ? 429 : 503, headers }
      );
    }

    // Read only the fields needed for the confirmation/audit response.
    const { data: current, error: readError } = await db.from("cards")
      .select("card_code,status,business_name")
      .eq("card_code", code)
      .maybeSingle();
    if (readError) {
      console.error("V1_PROVIDER_CARD_RESET_LOOKUP_ERROR", readError.code);
      return NextResponse.json({ message: "Data kartu gagal diperiksa." }, { status: 503, headers });
    }
    if (!current) return NextResponse.json({ message: "Kartu tidak ditemukan." }, { status: 404, headers });
    if (current.status !== "active") {
      return NextResponse.json({ message: "Hanya kartu aktif yang dapat direset dari menu ini. Tidak ada perubahan." }, { status: 409, headers });
    }

    const pin = generateActivationPin();
    const pinHash = hashActivationPin(pin);
    const resetAt = new Date().toISOString();

    // Conditional update is the final guard against concurrent reset/status changes.
    const { data: resetCard, error: resetError } = await db.from("cards")
      .update({
        status: "inactive",
        business_name: null,
        google_review_url: null,
        activated_at: null,
        activation_pin_hash: pinHash,
        updated_at: resetAt,
      })
      .eq("card_code", code)
      .eq("status", "active")
      .select("card_code,status")
      .maybeSingle();

    if (resetError) {
      console.error("V1_PROVIDER_CARD_RESET_ERROR", resetError.code);
      return NextResponse.json({ message: "Reset gagal. Data aktivasi lama tidak boleh dianggap terhapus." }, { status: 503, headers });
    }
    if (!resetCard) {
      return NextResponse.json({ message: "Status kartu berubah saat diproses. Tidak ada reset yang dilakukan." }, { status: 409, headers });
    }

    return NextResponse.json({
      success: true,
      message: "Reset berhasil. Kartu siap diaktivasi owner baru.",
      card_code: resetCard.card_code,
      previous_business_name: current.business_name,
      status: resetCard.status,
      activation_pin: pin,
      reset_at: resetAt,
      physical_qr_nfc_unchanged: true,
    }, { headers });
  } catch {
    return NextResponse.json({ message: "Layanan reset V1 sementara tidak tersedia." }, { status: 503, headers });
  }
}
