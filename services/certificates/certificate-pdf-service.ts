import type { jsPDF } from "jspdf";

import type {
  CertificateData,
  CertificateImage,
  CertificateImagePosition,
  CertificatePdfOptions,
} from "@/types/certificate";

import { participationTemplate } from "./templates/participation-template";

// ==========================================
// MESES
// ==========================================

const months = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

// ==========================================
// FORMATAR DATA
// ==========================================

function formatDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);

  return `Itajaí, ${day} de ${months[month - 1]} de ${year}.`;
}

// ==========================================
// VALIDAR DADOS
// ==========================================

function validateData(data: CertificateData) {
  if (!data.studentName.trim() || data.studentName.length > 200) {
    throw new Error("Nome do aluno inválido.");
  }

  if (
    !Number.isInteger(data.projectYear) ||
    data.projectYear < 2023 ||
    data.projectYear > 2100
  ) {
    throw new Error("Ano do projeto inválido.");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.issueDate)) {
    throw new Error("Data de emissão inválida.");
  }

  const date = new Date(`${data.issueDate}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== data.issueDate
  ) {
    throw new Error("Data de emissão inválida.");
  }
}

// ==========================================
// AJUSTAR TAMANHO DO NOME
// ==========================================

function fitName(pdf: jsPDF, name: string, maxWidth: number) {
  let fontSize = 34;

  pdf.setFont("helvetica", "bold");

  pdf.setFontSize(fontSize);

  while (pdf.getTextWidth(name) > maxWidth && fontSize > 16) {
    fontSize -= 1;

    pdf.setFontSize(fontSize);
  }

  return pdf.splitTextToSize(name, maxWidth) as string[];
}

// ==========================================
// CARREGAR IMAGEM
// ==========================================

async function loadImage(
  imagePath: string,
  suppliedImage?: CertificateImage,
): Promise<CertificateImage> {
  // Imagem fornecida pelo servidor

  if (suppliedImage) {
    return suppliedImage;
  }

  // No navegador, carregar da pasta public

  if (typeof window === "undefined") {
    throw new Error(
      `Imagem não fornecida ao gerador no servidor: ${imagePath}`,
    );
  }

  const response = await fetch(imagePath);

  if (!response.ok) {
    throw new Error(`Não foi possível carregar a imagem: ${imagePath}`);
  }

  const data = new Uint8Array(await response.arrayBuffer());

  return {
    data,

    format: "PNG",
  };
}

// ==========================================
// INSERIR IMAGEM PROPORCIONAL
// ==========================================

function drawContainedImage(
  pdf: jsPDF,
  image: CertificateImage,
  position: CertificateImagePosition,
) {
  const properties = pdf.getImageProperties(image.data);

  if (properties.width <= 0 || properties.height <= 0) {
    throw new Error("Dimensões da imagem inválidas.");
  }

  const scale = Math.min(
    position.width / properties.width,

    position.height / properties.height,
  );

  const width = properties.width * scale;

  const height = properties.height * scale;

  const x = position.x + (position.width - width) / 2;

  const y = position.y + (position.height - height) / 2;

  pdf.addImage(
    image.data,

    image.format,

    x,

    y,

    width,

    height,
  );
}

// ==========================================
// ADICIONAR LOGOTIPO
// ==========================================

async function addLogo(pdf: jsPDF, suppliedLogo?: CertificateImage) {
  const { logo } = participationTemplate;

  const image = await loadImage(
    logo.path,

    suppliedLogo,
  );

  drawContainedImage(
    pdf,

    image,

    logo,
  );
}

// ==========================================
// ADICIONAR TÍTULO GRÁFICO
// ==========================================

async function addTitle(pdf: jsPDF, suppliedTitle?: CertificateImage) {
  const { title } = participationTemplate;

  const image = await loadImage(
    title.path,

    suppliedTitle,
  );

  drawContainedImage(
    pdf,

    image,

    title,
  );
}

// ==========================================
// ELEMENTOS DECORATIVOS
// ==========================================

function drawDecoration(pdf: jsPDF) {
  const { colors, width, height } = participationTemplate;

  // FUNDO BRANCO

  pdf.setFillColor(colors.background);

  pdf.rect(0, 0, width, height, "F");

  // MOLDURA EXTERNA

  pdf.setDrawColor(colors.secondary);

  pdf.setLineWidth(0.7);

  pdf.rect(
    8,

    8,

    width - 16,

    height - 16,
  );

  // MOLDURA INTERNA

  pdf.setDrawColor(colors.primary);

  pdf.setLineWidth(0.3);

  pdf.rect(
    11,

    11,

    width - 22,

    height - 22,
  );

  // ELEMENTO AMARELO SUPERIOR

  pdf.setFillColor(colors.primary);

  pdf.triangle(
    248,
    8,

    289,
    8,

    289,
    40,

    "F",
  );

  // ELEMENTO AMARELO INFERIOR

  pdf.triangle(
    8,
    170,

    8,
    202,

    52,
    202,

    "F",
  );

  // PADRÃO QUADRICULADO

  pdf.setFillColor(colors.secondary);

  const size = 3;

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 !== 0) {
        continue;
      }

      // Canto superior direito

      pdf.rect(
        265 + col * size,

        8 + row * size,

        size,

        size,

        "F",
      );

      // Canto inferior esquerdo

      pdf.rect(
        8 + col * size,

        190 + row * size,

        size,

        size,

        "F",
      );
    }
  }
}

// ==========================================
// DESENHAR ANO DO PROJETO
// ==========================================

function drawProjectYear(pdf: jsPDF, year: number) {
  const { colors } = participationTemplate;

  pdf.setFont("helvetica", "bold");

  pdf.setFontSize(24);

  pdf.setTextColor(colors.secondary);

  pdf.text(
    String(year),

    265,

    44,

    {
      align: "center",
    },
  );
}

// ==========================================
// DESENHAR NOME DO ALUNO
// ==========================================

function drawStudentName(pdf: jsPDF, studentName: string) {
  const { colors, width } = participationTemplate;

  const center = width / 2;

  // Normalizar espaços

  const normalizedName = studentName

    .trim()

    .replace(/\s+/g, " ");

  // Ajustar fonte

  pdf.setTextColor(colors.text);

  const nameLines = fitName(
    pdf,

    normalizedName,

    235,
  );

  const fontSize = pdf.getFontSize();

  const lineHeight = fontSize * 0.3528 * 1.15;

  if (nameLines.length > 2) {
    throw new Error("O nome excede o espaço disponível no certificado.");
  }

  const nameY = 103 - ((nameLines.length - 1) * lineHeight) / 2;

  // Nome centralizado

  pdf.text(
    nameLines,

    center,

    nameY,

    {
      align: "center",
      lineHeightFactor: 1.15,
    },
  );

  // Linha amarela inferior

  pdf.setDrawColor(colors.primary);

  pdf.setLineWidth(0.6);

  pdf.line(
    38,

    114,

    width - 38,

    114,
  );
}

// ==========================================
// DESENHAR TEXTO DE PARTICIPAÇÃO
// ==========================================

function drawDescription(pdf: jsPDF, projectYear: number) {
  const { colors, width } = participationTemplate;

  const center = width / 2;

  pdf.setFont("helvetica", "normal");

  pdf.setFontSize(13);

  pdf.setTextColor(colors.text);

  const description =
    `participou do Projeto Skate no CEDIN ${projectYear}, ` +
    "vivenciando o skate e a cultura urbana como instrumentos " +
    "de aprendizagem, inclusão, convivência, autonomia e " +
    "desenvolvimento humano na Educação Integral.";

  const descriptionLines = pdf.splitTextToSize(
    description,

    238,
  );

  pdf.text(
    descriptionLines,

    center,

    126,

    {
      align: "center",
      lineHeightFactor: 1.5,
    },
  );
}

// ==========================================
// DESENHAR DATA DE EMISSÃO
// ==========================================

function drawIssueDate(pdf: jsPDF, issueDate: string) {
  const { colors, width } = participationTemplate;

  pdf.setFont("helvetica", "normal");

  pdf.setFontSize(12);

  pdf.setTextColor(colors.text);

  pdf.text(
    formatDate(issueDate),

    width / 2,

    151,

    {
      align: "center",
    },
  );
}

// ==========================================
// DESENHAR IMAGEM DA ASSINATURA
// ==========================================

function drawSignatureImage(
  pdf: jsPDF,
  image: CertificateImage,
  centerX: number,
) {
  const maxWidth = 65;

  const maxHeight = 20;

  const bottomY = 174;

  const properties = pdf.getImageProperties(image.data);

  if (properties.width <= 0 || properties.height <= 0) {
    throw new Error("Dimensões da assinatura inválidas.");
  }

  const scale = Math.min(
    maxWidth / properties.width,

    maxHeight / properties.height,
  );

  const width = properties.width * scale;

  const height = properties.height * scale;

  const x = centerX - width / 2;

  const y = bottomY - height;

  pdf.addImage(
    image.data,

    image.format,

    x,

    y,

    width,

    height,
  );
}

// ==========================================
// DESENHAR CAMPO DE ASSINATURA
// ==========================================

function drawSignatureLine(
  pdf: jsPDF,
  x: number,
  title: string,
  subtitle: string,
  image?: CertificateImage,
) {
  const lineWidth = 88;

  const center = x + lineWidth / 2;

  // Imagem da assinatura

  if (image) {
    drawSignatureImage(
      pdf,

      image,

      center,
    );
  }

  // Linha

  pdf.setDrawColor("#171717");

  pdf.setLineWidth(0.3);

  pdf.line(
    x,

    177,

    x + lineWidth,

    177,
  );

  // Cargo

  pdf.setFont("helvetica", "bold");

  pdf.setFontSize(10);

  pdf.setTextColor("#171717");

  pdf.text(
    title,

    center,

    183,

    {
      align: "center",
    },
  );

  // Instituição

  pdf.setFont("helvetica", "normal");

  pdf.setFontSize(9);

  pdf.text(
    subtitle,

    center,

    188,

    {
      align: "center",
    },
  );
}

// ==========================================
// DESENHAR RODAPÉ
// ==========================================

function drawFooter(pdf: jsPDF, data: CertificateData, official: boolean) {
  const { colors, width } = participationTemplate;

  pdf.setFont("helvetica", "normal");

  pdf.setFontSize(8);

  pdf.setTextColor(colors.muted);

  const footer = official
    ? `REGISTRO: ${data.authenticityCode}`
    : "MODELO DE TESTE — SEM VALIDADE INSTITUCIONAL";

  pdf.text(
    footer,

    width / 2,

    198,

    {
      align: "center",
    },
  );
}

// ==========================================
// GERADOR PRINCIPAL
// ==========================================

export async function generateCertificate(
  data: CertificateData,

  options: CertificatePdfOptions = {},
): Promise<jsPDF> {
  // VALIDAR DADOS

  validateData(data);

  if (options.official && !data.authenticityCode) {
    throw new Error("Código de autenticidade obrigatório.");
  }

  // CARREGAR BIBLIOTECA

  const { jsPDF } = await import("jspdf");

  // CONFIGURAÇÕES

  const { colors, width } = participationTemplate;

  const center = width / 2;

  // CRIAR DOCUMENTO A4

  const pdf = new jsPDF({
    orientation: "landscape",

    unit: "mm",

    format: "a4",

    compress: true,
  });

  // METADADOS

  pdf.setProperties({
    title: "Certificado de participação",

    subject: `Skate no Cedin ${data.projectYear}`,

    author: "Skate no Cedin",

    creator: "Plataforma Skate no Cedin",
  });

  // 01. ELEMENTOS DECORATIVOS

  drawDecoration(pdf);

  // 02. LOGOTIPO OFICIAL

  await addLogo(
    pdf,

    options.logo,
  );

  // 03. TÍTULO GRÁFICO

  await addTitle(
    pdf,

    options.title,
  );

  // 04. ANO DO PROJETO

  drawProjectYear(
    pdf,

    data.projectYear,
  );

  // 05. INTRODUÇÃO

  pdf.setFont("helvetica", "normal");

  pdf.setFontSize(13);

  pdf.setTextColor(colors.muted);

  pdf.text(
    "Certificamos que",

    center,

    87,

    {
      align: "center",
    },
  );

  // 06. NOME DO ALUNO

  drawStudentName(
    pdf,

    data.studentName,
  );

  // 07. TEXTO DE PARTICIPAÇÃO

  drawDescription(
    pdf,

    data.projectYear,
  );

  // 08. DATA DE EMISSÃO

  drawIssueDate(
    pdf,

    data.issueDate,
  );

  // 09. ASSINATURA DA COORDENAÇÃO

  drawSignatureLine(
    pdf,

    32,

    "Coordenação do Projeto",

    "Skate no CEDIN",

    options.signatures?.coordenacao,
  );

  // 10. ASSINATURA DA DIREÇÃO

  drawSignatureLine(
    pdf,

    177,

    "Direção do CEDIN",

    "Ângela Dalçóquio de Souza",

    options.signatures?.direcao,
  );

  // 11. RODAPÉ

  drawFooter(
    pdf,

    data,

    options.official === true,
  );

  return pdf;
}
