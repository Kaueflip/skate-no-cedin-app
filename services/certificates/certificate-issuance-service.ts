import "server-only";

import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { PDFDocument } from "pdf-lib";

import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  CertificateGenerateRequest,
  CertificateStudent,
  CertificateImage,
} from "@/types/certificate";

import { generateCertificate } from "./certificate-pdf-service";

import { getCertificateSignatures } from "./certificate-signature-service";

export async function issueCertificates(
  supabase: SupabaseClient,
  userId: string,
  input: CertificateGenerateRequest,
) {
  const studentIds = [...new Set(input.studentIds)];

  // Modelo

  const { data: template, error: templateError } = await supabase
    .from("certificate_templates")
    .select("id, nome, ano, template_key, versao")
    .eq("id", input.templateId)
    .eq("ativo", true)
    .single();

  if (
    templateError ||
    !template ||
    template.template_key !== "participation" ||
    template.versao !== 2
  ) {
    throw new Error("Modelo de certificado inválido ou não suportado.");
  }

  // Alunos

  const { data: studentData, error: studentsError } = await supabase
    .from("students")
    .select(
      `
            id,
            nome,
            turma,
            turno,
            ativo
        `,
    )
    .in("id", studentIds)
    .eq("ativo", true)
    .order("nome");

  if (
    studentsError ||
    !studentData ||
    studentData.length !== studentIds.length
  ) {
    throw new Error(
      "Um ou mais alunos não foram encontrados ou estão inativos.",
    );
  }

  const students = studentData as CertificateStudent[];

  // CARREGAR RECURSOS GRÁFICOS

  const [logoBytes, titleBytes] = await Promise.all([
    readFile(
      path.join(
        process.cwd(),
        "public",
        "certificates",
        "logo-skate-cedin.png",
      ),
    ),

    readFile(
      path.join(
        process.cwd(),
        "public",
        "certificates",
        "certificado-titulo.png",
      ),
    ),
  ]);

  const logo: CertificateImage = {
    data: logoBytes,

    format: "PNG",
  };

  const title: CertificateImage = {
    data: titleBytes,

    format: "PNG",
  };

  // Assinaturas

  const signatures = input.includeSignatures
    ? await getCertificateSignatures(supabase)
    : null;

  // Lote de emissão

  const batchId = randomUUID();

  const combinedPdf = await PDFDocument.create();

  const failures: {
    studentId: string;
    reason: string;
  }[] = [];

  let issuedCount = 0;

  for (const student of students) {
    const certificateId = randomUUID();

    const authenticityCode = randomUUID();

    const storagePath = `${template.ano}/${certificateId}.pdf`;

    // Reservar o registro no banco

    const { error: insertError } = await supabase.from("certificates").insert({
      id: certificateId,

      student_id: student.id,

      template_id: template.id,

      lote_id: batchId,

      nome_aluno: student.nome,

      turma_aluno: student.turma,

      ano_projeto: template.ano,

      data_emissao: input.issueDate,

      codigo_autenticidade: authenticityCode,

      assinatura_coordenacao_id: signatures?.records.coordenacao.id ?? null,

      assinatura_direcao_id: signatures?.records.direcao.id ?? null,

      emitido_por: userId,

      status: "processando",
    });

    if (insertError) {
      failures.push({
        studentId: student.id,

        reason:
          insertError.code === "23505"
            ? "Já existe certificado ativo para este aluno."
            : "Não foi possível iniciar a emissão.",
      });

      continue;
    }

    let uploaded = false;
    let finalizing = false;

    let individualPdf: PDFDocument;

    try {
      const pdf = await generateCertificate(
        {
          studentName: student.nome,

          projectYear: template.ano,

          issueDate: input.issueDate,

          authenticityCode,
        },

        {
          logo,

          title,

          signatures: signatures?.images,

          official: true,
        },
      );

      const bytes = new Uint8Array(pdf.output("arraybuffer"));

      // Validar o PDF antes do upload

      individualPdf = await PDFDocument.load(bytes);

      const { error: uploadError } = await supabase.storage
        .from("certificate-documents")
        .upload(storagePath, bytes, {
          contentType: "application/pdf",
          upsert: false,
          cacheControl: "0",
        });

      if (uploadError) {
        throw new Error("Erro ao armazenar o certificado.");
      }

      uploaded = true;

      // Confirmar emissão

      finalizing = true;

      const { data: confirmed, error: updateError } = await supabase
        .from("certificates")
        .update({
          storage_path: storagePath,
          status: "emitido",
        })
        .eq("id", certificateId)
        .eq("status", "processando")
        .select("id")
        .single();

      if (updateError || !confirmed) {
        throw new Error("Erro ao confirmar a emissão.");
      }
    } catch (error: unknown) {
      console.error("CERTIFICATE_ISSUANCE_ERROR", certificateId, error);

      // Uma falha na confirmação pode ser
      // ambígua. Não apagar o PDF nesse caso.

      if (!finalizing) {
        const { error: failureError } = await supabase
          .from("certificates")
          .update({
            status: "falha",
            erro: "Falha na geração ou armazenamento.",
            storage_path: uploaded ? storagePath : null,
          })
          .eq("id", certificateId)
          .eq("status", "processando");

        if (failureError) {
          console.error(
            "CERTIFICATE_FAILURE_UPDATE",
            certificateId,
            failureError,
          );
        }
      }

      failures.push({
        studentId: student.id,
        reason: finalizing
          ? "Emissão requer conferência administrativa."
          : "Erro durante a emissão.",
      });

      continue;
    }

    issuedCount += 1;

    // Adicionar ao PDF consolidado

    const pages = await combinedPdf.copyPages(
      individualPdf,
      individualPdf.getPageIndices(),
    );

    for (const page of pages) {
      combinedPdf.addPage(page);
    }
  }

  if (issuedCount === 0) {
    return {
      bytes: null,
      batchId,
      issuedCount,
      failures,
    };
  }

  combinedPdf.setTitle(`Certificados Skate no Cedin ${template.ano}`);

  combinedPdf.setAuthor("Skate no Cedin");

  const bytes = await combinedPdf.save();

  return {
    bytes,

    batchId,

    issuedCount,

    failures,
  };
}
