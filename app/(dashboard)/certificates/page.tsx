import {
    redirect,
} from "next/navigation"

import {
    PageShell,
} from "@/components/layout/page-shell"

import {
    PageHeader,
} from "@/components/layout/page-header"

import {
    CertificateTabs,
} from "@/components/certificates/certificate-tabs"

import {
    requireCertificateAdmin,
    CertificateAuthorizationError,
} from "@/services/certificates/certificate-authorization-service"


export const dynamic = "force-dynamic"


export default async function CertificatesPage() {

    let context: Awaited<
        ReturnType<typeof requireCertificateAdmin>
    >


    // AUTORIZAÇÃO

    try {

        context =
            await requireCertificateAdmin()

    } catch (error: unknown) {

        if (
            error instanceof CertificateAuthorizationError
        ) {

            if (error.status === 401) {

                redirect("/login")

            }

            redirect("/dashboard")

        }

        throw error

    }


    const { admin } = context


    // CARREGAR DADOS

    const [

        studentsResult,

        templatesResult,

        signaturesResult,

    ] = await Promise.all([

        admin
            .from("students")
            .select("id, nome, turma, turno, ativo")
            .eq("ativo", true)
            .order("nome"),

        admin
            .from("certificate_templates")
            .select("id, nome, ano")
            .eq("ativo", true)
            .eq("template_key", "participation")
            .eq("versao", 2)
            .order("ano", {
                ascending: false,
            }),

        admin
            .from("certificate_signatures")
            .select("tipo")
            .eq("ativo", true)
            .eq("autorizado", true),

    ])


    // VALIDAR CONSULTAS

    if (
        studentsResult.error ||
        templatesResult.error ||
        signaturesResult.error
    ) {

        throw new Error(
            "Erro ao carregar o módulo de certificados."
        )

    }


    // VERIFICAR ASSINATURAS

    const signaturesReady =

        signaturesResult.data.some(
            (item) => item.tipo === "coordenacao"
        )

        &&

        signaturesResult.data.some(
            (item) => item.tipo === "direcao"
        )


    // DATA ATUAL — FUSO DE BRASÍLIA

    const dateParts = new Intl.DateTimeFormat(
        "en-US",
        {
            timeZone: "America/Sao_Paulo",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }
    ).formatToParts(new Date())


    const year = dateParts.find(
        (part) => part.type === "year"
    )?.value

    const month = dateParts.find(
        (part) => part.type === "month"
    )?.value

    const day = dateParts.find(
        (part) => part.type === "day"
    )?.value


    const today = `${year}-${month}-${day}`


    // INTERFACE

    return (

        <PageShell>

            <PageHeader
                title="Certificados"
                description="Emissão e gerenciamento de certificados de participação do projeto."
            />

            <CertificateTabs
                students={studentsResult.data}
                templates={templatesResult.data}
                signaturesReady={signaturesReady}
                today={today}
            />

        </PageShell>

    )

}