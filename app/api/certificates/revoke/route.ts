import { NextResponse } from "next/server";

import {
  requireCertificateAdmin,
  CertificateAuthorizationError,
} from "@/services/certificates/certificate-authorization-service";

import {
  revokeCertificate,
  isValidCertificateId,
  CertificateHistoryError,
} from "@/services/certificates/certificate-history-service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");

    if (!origin || origin !== new URL(request.url).origin) {
      return NextResponse.json(
        { error: "Origem não autorizada." },

        { status: 403 },
      );
    }

    const { user, admin } = await requireCertificateAdmin();

    if (!request.headers.get("content-type")?.includes("application/json")) {
      return NextResponse.json(
        { error: "Formato inválido." },

        { status: 415 },
      );
    }

    const raw = await request.text();

    if (raw.length > 8192) {
      return NextResponse.json(
        { error: "Requisição muito grande." },

        { status: 413 },
      );
    }

    let body: unknown;

    try {
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        { error: "JSON inválido." },

        { status: 400 },
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Dados inválidos." },

        { status: 400 },
      );
    }

    const { certificateId, reason } = body as Record<string, unknown>;

    if (
      typeof certificateId !== "string" ||
      !isValidCertificateId(certificateId) ||
      typeof reason !== "string" ||
      reason.trim().length < 10 ||
      reason.trim().length > 500
    ) {
      return NextResponse.json(
        { error: "Dados de revogação inválidos." },

        { status: 400 },
      );
    }

    const certificate = await revokeCertificate(
      admin,

      certificateId,

      user.id,

      reason,
    );

    return NextResponse.json({
      success: true,

      certificate,
    });
  } catch (error: unknown) {
    if (
      error instanceof CertificateAuthorizationError ||
      error instanceof CertificateHistoryError
    ) {
      return NextResponse.json(
        { error: error.message },

        { status: error.status },
      );
    }

    console.error("CERTIFICATE_REVOKE_ERROR", error);

    return NextResponse.json(
      { error: "Erro ao revogar certificado." },

      { status: 500 },
    );
  }
}
