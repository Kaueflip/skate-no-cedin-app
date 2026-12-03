import "server-only";

import { PDFDocument } from "pdf-lib";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { CertificateHistoryItem } from "@/types/certificate";

export const MAX_DOWNLOAD_BATCH = 10;

const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;

const HISTORY_PAGE_SIZE = 500;

export class CertificateHistoryError extends Error {
  constructor(
    message: string,
    public status: number = 400,
  ) {
    super(message);

    this.name = "CertificateHistoryError";
  }
}

export function isValidCertificateId(value: unknown) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

// ==========================================
// LISTAR HISTÓRICO
// ==========================================

export async function getCertificateHistory(
  supabase: SupabaseClient,
): Promise<CertificateHistoryItem[]> {
  const certificates: CertificateHistoryItem[] = [];

  let offset = 0;

  while (true) {
    const { data, error } = await supabase

      .from("certificates")

      .select(
        `
                id,
                student_id,
                template_id,
                lote_id,
                nome_aluno,
                turma_aluno,
                ano_projeto,
                data_emissao,
                codigo_autenticidade,
                possui_assinaturas,
                status,
                revoked_at,
                motivo_revogacao,
                created_at
            `,
      )

      .order("created_at", {
        ascending: false,
      })

      .order("id", {
        ascending: false,
      })

      .range(offset, offset + HISTORY_PAGE_SIZE - 1);

    if (error || !data) {
      throw new CertificateHistoryError(
        "Não foi possível consultar o histórico.",
        500,
      );
    }

    certificates.push(...(data as CertificateHistoryItem[]));

    if (data.length < HISTORY_PAGE_SIZE) {
      break;
    }

    offset += HISTORY_PAGE_SIZE;
  }

  return certificates;
}

// ==========================================
// DOWNLOAD DOS DOCUMENTOS
// ==========================================

export async function downloadCertificates(
  supabase: SupabaseClient,

  certificateIds: string[],
) {
  const ids = [...new Set(certificateIds)];

  if (
    ids.length === 0 ||
    ids.length > MAX_DOWNLOAD_BATCH ||
    !ids.every(isValidCertificateId)
  ) {
    throw new CertificateHistoryError(
      `Selecione entre 1 e ${MAX_DOWNLOAD_BATCH} certificados.`,
    );
  }

  // Consultar somente certificados emitidos

  const { data, error } = await supabase

    .from("certificates")

    .select(
      `
            id,
            nome_aluno,
            ano_projeto,
            storage_path,
            status
        `,
    )

    .in("id", ids)

    .eq("status", "emitido")

    .order("nome_aluno");

  if (error) {
    throw new CertificateHistoryError("Erro ao consultar certificados.", 500);
  }

  if (!data || data.length !== ids.length) {
    throw new CertificateHistoryError(
      "Um ou mais certificados estão indisponíveis ou foram revogados.",
      409,
    );
  }

  // Download individual

  if (data.length === 1) {
    const certificate = data[0];

    if (!certificate.storage_path) {
      throw new CertificateHistoryError("Documento não encontrado.", 404);
    }

    const { data: file, error: downloadError } = await supabase.storage

      .from("certificate-documents")

      .download(certificate.storage_path);

    if (downloadError || !file) {
      throw new CertificateHistoryError(
        "Não foi possível recuperar o documento.",
        500,
      );
    }

    if (file.size > MAX_RESPONSE_BYTES) {
      throw new CertificateHistoryError(
        "O documento excede o limite de download.",
        413,
      );
    }

    const safeName = certificate.nome_aluno

      .normalize("NFD")

      .replace(/[\u0300-\u036f]/g, "")

      .toLowerCase()

      .replace(/[^a-z0-9]+/g, "-")

      .replace(/^-+|-+$/g, "");

    return {
      bytes: new Uint8Array(await file.arrayBuffer()),

      filename: `certificado-${safeName}-${certificate.ano_projeto}.pdf`,
    };
  }

  // Download em lote

  const combined = await PDFDocument.create();

  for (const certificate of data) {
    if (!certificate.storage_path) {
      throw new CertificateHistoryError(
        "Um dos documentos não foi encontrado.",
        404,
      );
    }

    const { data: file, error: downloadError } = await supabase.storage

      .from("certificate-documents")

      .download(certificate.storage_path);

    if (downloadError || !file) {
      throw new CertificateHistoryError(
        "Não foi possível recuperar todos os documentos.",
        500,
      );
    }

    const source = await PDFDocument.load(await file.arrayBuffer());

    const pages = await combined.copyPages(
      source,

      source.getPageIndices(),
    );

    for (const page of pages) {
      combined.addPage(page);
    }
  }

  combined.setTitle("Certificados Skate no Cedin");

  combined.setAuthor("Skate no Cedin");

  const bytes = await combined.save();

  if (bytes.byteLength > MAX_RESPONSE_BYTES) {
    throw new CertificateHistoryError(
      "O PDF consolidado ficou muito grande. Selecione menos certificados.",
      413,
    );
  }

  return {
    bytes,

    filename: "certificados-selecionados.pdf",
  };
}

// ==========================================
// REVOGAR CERTIFICADO
// ==========================================

export async function revokeCertificate(
  supabase: SupabaseClient,

  certificateId: string,

  userId: string,

  reason: string,
) {
  if (!isValidCertificateId(certificateId)) {
    throw new CertificateHistoryError("Identificador inválido.");
  }

  const normalizedReason = reason.trim();

  if (normalizedReason.length < 10 || normalizedReason.length > 500) {
    throw new CertificateHistoryError(
      "Informe uma justificativa entre 10 e 500 caracteres.",
    );
  }

  const { data, error } = await supabase

    .from("certificates")

    .update({
      status: "revogado",

      revoked_at: new Date().toISOString(),

      revoked_by: userId,

      motivo_revogacao: normalizedReason,
    })

    .eq("id", certificateId)

    .eq("status", "emitido")

    .select("id, status, revoked_at")

    .maybeSingle();

  if (error) {
    throw new CertificateHistoryError(
      "Não foi possível revogar o certificado.",
      500,
    );
  }

  if (!data) {
    throw new CertificateHistoryError(
      "O certificado não existe ou não está disponível para revogação.",
      409,
    );
  }

  return data;
}
