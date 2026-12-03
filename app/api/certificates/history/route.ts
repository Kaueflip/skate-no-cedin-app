import { NextResponse } from "next/server";

import {
  requireCertificateAdmin,
  CertificateAuthorizationError,
} from "@/services/certificates/certificate-authorization-service";

import {
  getCertificateHistory,
  CertificateHistoryError,
} from "@/services/certificates/certificate-history-service";

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { admin } = await requireCertificateAdmin();

    const certificates = await getCertificateHistory(admin);

    return NextResponse.json(
      { certificates },

      {
        headers: {
          "Cache-Control": "private, no-store",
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

    console.error("CERTIFICATE_HISTORY_ERROR", error);

    return NextResponse.json(
      {
        error: "Erro ao consultar o histórico.",
      },

      { status: 500 },
    );
  }
}
