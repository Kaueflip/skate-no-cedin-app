"use client";

import { useEffect, useMemo, useState } from "react";

import type {
  CertificateHistoryItem,
  StudentCertificateStatus,
} from "@/types/certificate";

import { buildCertificateStatusMap } from "@/lib/certificate-status";

async function fetchHistory(
  signal: AbortSignal,
): Promise<CertificateHistoryItem[]> {
  const response = await fetch(
    "/api/certificates/history",

    {
      cache: "no-store",

      signal,
    },
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Erro ao consultar certificados.");
  }

  if (!Array.isArray(result.certificates)) {
    throw new Error("Resposta inválida do servidor.");
  }

  return result.certificates as CertificateHistoryItem[];
}

export function useCertificateStatus(year: number | undefined) {
  const [certificates, setCertificates] = useState<CertificateHistoryItem[]>(
    [],
  );

  const [revision, setRevision] = useState(0);

  const [loadedRevision, setLoadedRevision] = useState(-1);

  const [error, setError] = useState<string | null>(null);

  const loading = loadedRevision !== revision;

  useEffect(() => {
    const controller = new AbortController();

    fetchHistory(controller.signal)
      .then((records) => {
        if (controller.signal.aborted) return;

        setCertificates(records);

        setError(null);
      })

      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Erro ao consultar certificados.",
        );
      })

      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadedRevision(revision);
        }
      });

    return () => {
      controller.abort();
    };
  }, [revision]);

  const statusMap = useMemo(() => {
    if (year === undefined) {
      return new Map<string, StudentCertificateStatus>();
    }

    return buildCertificateStatusMap(
      certificates,

      year,
    );
  }, [certificates, year]);

  function refresh() {
    setRevision((previous) => previous + 1);
  }

  return {
    statusMap,

    loading,

    error,

    refresh,
  };
}
