import { NextResponse } from "next/server";

import {
  requireCertificateAdmin,
  CertificateAuthorizationError,
} from "@/services/certificates/certificate-authorization-service";

import { issueCertificates } from "@/services/certificates/certificate-issuance-service";

import type { CertificateGenerateRequest } from "@/types/certificate";

export const runtime = "nodejs";

export const maxDuration = 60;

const MAX_BATCH_SIZE = 10;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateRequest(value: unknown): value is CertificateGenerateRequest {
  if (!value || typeof value !== "object") {
    return false;
  }

  const data = value as Record<string, unknown>;

  if (
    !Array.isArray(data.studentIds) ||
    data.studentIds.length === 0 ||
    data.studentIds.length > MAX_BATCH_SIZE ||
    !data.studentIds.every(
      (id) => typeof id === "string" && uuidPattern.test(id),
    )
  ) {
    return false;
  }

  if (
    typeof data.templateId !== "string" ||
    !uuidPattern.test(data.templateId)
  ) {
    return false;
  }

  if (typeof data.includeSignatures !== "boolean") {
    return false;
  }

  if (
    typeof data.issueDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.issueDate)
  ) {
    return false;
  }

  const date = new Date(`${data.issueDate}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === data.issueDate
  );
}

export async function POST(request: Request) {
  try {
    // Impedir requisições de outras origens

    const origin = request.headers.get("origin");

    if (!origin || origin !== new URL(request.url).origin) {
      return NextResponse.json(
        {
          error: "Origem não autorizada.",
        },
        { status: 403 },
      );
    }

    // Autorização administrativa

    const { user, admin } = await requireCertificateAdmin();

    if (!request.headers.get("content-type")?.includes("application/json")) {
      return NextResponse.json(
        {
          error: "Formato de requisição inválido.",
        },
        { status: 415 },
      );
    }

    const raw = await request.text();

    if (raw.length > 8192) {
      return NextResponse.json(
        {
          error: "Requisição muito grande.",
        },
        { status: 413 },
      );
    }

    let body: unknown;

    try {
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        {
          error: "JSON inválido.",
        },
        { status: 400 },
      );
    }

    if (!validateRequest(body)) {
      return NextResponse.json(
        {
          error: `Selecione entre 1 e ${MAX_BATCH_SIZE} alunos e informe os demais campos corretamente.`,
        },

        { status: 400 },
      );
    }

    const result = await issueCertificates(
      admin,

      user.id,

      body,
    );

    if (!result.bytes) {
      return NextResponse.json(
        {
          error: "Nenhum certificado foi emitido.",
          failures: result.failures,
        },

        { status: 409 },
      );
    }

    return new Response(
      new Uint8Array(result.bytes).buffer,

      {
        status: 200,

        headers: {
          "Content-Type": "application/pdf",

          "Content-Disposition": `attachment; filename="certificados-${result.batchId}.pdf"`,

          "Cache-Control": "private, no-store",

          "X-Emitted-Count": String(result.issuedCount),

          "X-Failed-Count": String(result.failures.length),

          "X-Batch-Id": result.batchId,
        },
      },
    );
  } catch (error: unknown) {
    if (error instanceof CertificateAuthorizationError) {
      return NextResponse.json(
        {
          error: error.message,
        },

        {
          status: error.status,
        },
      );
    }

    console.error("CERTIFICATE_API_ERROR", error);

    return NextResponse.json(
      {
        error:
          "Não foi possível concluir a emissão. Verifique as configurações e o histórico antes de tentar novamente.",
      },

      { status: 500 },
    );
  }
}
