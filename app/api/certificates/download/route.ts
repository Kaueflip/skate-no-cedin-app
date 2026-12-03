import { NextResponse } from "next/server";

import {
  requireCertificateAdmin,
  CertificateAuthorizationError,
} from "@/services/certificates/certificate-authorization-service";

import {
  downloadCertificates,
  isValidCertificateId,
  CertificateHistoryError,
  MAX_DOWNLOAD_BATCH,
} from "@/services/certificates/certificate-history-service";

export const runtime = "nodejs";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");

    if (!origin || origin !== new URL(request.url).origin) {
      return NextResponse.json(
        { error: "Origem não autorizada." },

        { status: 403 },
      );
    }

    const { admin } = await requireCertificateAdmin();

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

    const { certificateIds } = body as Record<string, unknown>;

    if (
      !Array.isArray(certificateIds) ||
      certificateIds.length === 0 ||
      certificateIds.length > MAX_DOWNLOAD_BATCH ||
      !certificateIds.every(isValidCertificateId)
    ) {
      return NextResponse.json(
        { error: "Seleção de certificados inválida." },

        { status: 400 },
      );
    }

    const result = await downloadCertificates(
      admin,

      certificateIds,
    );

    return new Response(
      new Uint8Array(result.bytes).buffer,

      {
        status: 200,

        headers: {
          "Content-Type": "application/pdf",

          "Content-Disposition": `attachment; filename="${result.filename}"`,

          "Cache-Control": "private, no-store",

          "X-Content-Type-Options": "nosniff",
        },
      },
    );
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

    console.error("CERTIFICATE_DOWNLOAD_ERROR", error);

    return NextResponse.json(
      { error: "Erro ao baixar certificados." },

      { status: 500 },
    );
  }
}
