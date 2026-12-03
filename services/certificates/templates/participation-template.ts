import type { CertificateTemplate } from "@/types/certificate";

export const participationTemplate: CertificateTemplate = {
  id: "participation-v2",

  name: "Certificado de participação",

  width: 297,

  height: 210,

  margin: 10,

  colors: {
    primary: "#FFCC00",
    secondary: "#111111",
    text: "#171717",
    muted: "#525252",
    background: "#FFFFFF",
  },

  // LOGOTIPO OFICIAL

  logo: {
    path: "/certificates/logo-skate-cedin.png",
    x: 16,
    y: 15,
    width: 30,
    height: 30,
  },

  // TÍTULO GRÁFICO

  title: {
    path: "/certificates/certificado-titulo.png",
    x: 56,
    y: 14,
    width: 185,
    height: 61.67,
  },
};
