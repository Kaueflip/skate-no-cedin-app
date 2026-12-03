import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  CertificateImage,
  CertificateSignatureRecord,
} from "@/types/certificate";

async function downloadSignature(
  supabase: SupabaseClient,
  path: string,
): Promise<CertificateImage> {
  const { data, error } = await supabase.storage
    .from("certificate-signatures")
    .download(path);

  if (error || !data) {
    throw new Error("Não foi possível carregar a assinatura institucional.");
  }

  if (data.size === 0 || data.size > 2 * 1024 * 1024) {
    throw new Error("Arquivo de assinatura inválido.");
  }

  const bytes = new Uint8Array(await data.arrayBuffer());

  const pngHeader = [137, 80, 78, 71, 13, 10, 26, 10];

  if (!pngHeader.every((value, index) => bytes[index] === value)) {
    throw new Error("A assinatura deve estar no formato PNG.");
  }

  return {
    data: bytes,
    format: "PNG",
  };
}

export async function getCertificateSignatures(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("certificate_signatures")
    .select(
      `
            id,
            nome,
            cargo,
            tipo,
            storage_path,
            versao
        `,
    )
    .eq("ativo", true)
    .eq("autorizado", true);

  if (error || !data) {
    throw new Error("Erro ao consultar assinaturas institucionais.");
  }

  const records = data as CertificateSignatureRecord[];

  const coordenacao = records.find((item) => item.tipo === "coordenacao");

  const direcao = records.find((item) => item.tipo === "direcao");

  if (!coordenacao || !direcao) {
    throw new Error(
      "As duas assinaturas institucionais precisam estar autorizadas e ativas.",
    );
  }

  const [coordenacaoImage, direcaoImage] = await Promise.all([
    downloadSignature(supabase, coordenacao.storage_path),

    downloadSignature(supabase, direcao.storage_path),
  ]);

  return {
    records: {
      coordenacao,
      direcao,
    },

    images: {
      coordenacao: coordenacaoImage,
      direcao: direcaoImage,
    },
  };
}
