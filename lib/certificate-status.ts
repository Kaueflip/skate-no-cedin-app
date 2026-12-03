import type {
  CertificateHistoryItem,
  StudentCertificateStatus,
} from "@/types/certificate";

const statusPriority: Record<StudentCertificateStatus, number> = {
  emitido: 4,

  processando: 3,

  revogado: 2,

  falha: 1,

  disponivel: 0,
};

export function buildCertificateStatusMap(
  certificates: CertificateHistoryItem[],

  year: number,
): Map<string, StudentCertificateStatus> {
  const statusMap = new Map<string, StudentCertificateStatus>();

  for (const certificate of certificates) {
    if (certificate.ano_projeto !== year) {
      continue;
    }

    const currentStatus = statusMap.get(certificate.student_id);

    if (
      !currentStatus ||
      statusPriority[certificate.status] > statusPriority[currentStatus]
    ) {
      statusMap.set(
        certificate.student_id,

        certificate.status,
      );
    }
  }

  return statusMap;
}

export function canIssueCertificate(status: StudentCertificateStatus): boolean {
  return status === "disponivel" || status === "revogado" || status === "falha";
}

export function getCertificateStatusLabel(
  status: StudentCertificateStatus,
): string {
  switch (status) {
    case "emitido":
      return "Já certificado";

    case "processando":
      return "Em processamento";

    case "revogado":
      return "Revogado — permite reemissão";

    case "falha":
      return "Falha — permite nova tentativa";

    default:
      return "Disponível";
  }
}
