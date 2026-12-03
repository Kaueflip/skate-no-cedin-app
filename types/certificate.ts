export type CertificateData = {
  studentName: string;
  projectYear: number;
  issueDate: string;
  authenticityCode?: string;
};

export type CertificateImage = {
  data: Uint8Array;
  format: "PNG";
};

export type CertificateImagePosition = {
  path: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type CertificateTemplate = {
  id: string;
  name: string;
  width: number;
  height: number;
  margin: number;

  colors: {
    primary: string;
    secondary: string;
    text: string;
    muted: string;
    background: string;
  };

  logo: CertificateImagePosition;

  title: CertificateImagePosition;
};

export type CertificatePdfOptions = {
  logo?: CertificateImage;

  title?: CertificateImage;

  signatures?: {
    coordenacao: CertificateImage;
    direcao: CertificateImage;
  };

  official?: boolean;
};

export type CertificateStudent = {
  id: string;
  nome: string;
  turma: string;
  turno: string;
  ativo: boolean;
};

export type CertificateTemplateOption = {
  id: string;
  nome: string;
  ano: number;
};

export type CertificateGenerateRequest = {
  studentIds: string[];
  templateId: string;
  issueDate: string;
  includeSignatures: boolean;
};

export type CertificateSignatureRecord = {
  id: string;
  nome: string;
  cargo: string;
  tipo: "coordenacao" | "direcao";
  storage_path: string;
  versao: number;
};

export type CertificateStatus =
  | "processando"
  | "emitido"
  | "revogado"
  | "falha";

export type CertificateHistoryItem = {
  id: string;

  student_id: string;

  template_id: string;

  lote_id: string;

  nome_aluno: string;

  turma_aluno: string | null;

  ano_projeto: number;

  data_emissao: string;

  codigo_autenticidade: string;

  possui_assinaturas: boolean;

  status: CertificateStatus;

  revoked_at: string | null;

  motivo_revogacao: string | null;

  created_at: string;
};

export type StudentCertificateStatus =
  | "disponivel"
  | "emitido"
  | "processando"
  | "revogado"
  | "falha";

export type StudentCertificateState = {
  studentId: string;
  year: number;
  status: StudentCertificateStatus;
};
