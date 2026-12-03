"use client"

import {
    useEffect,
    useRef,
    useState,
} from "react"

import {
    Eye,
    Download,
    Award,
    FileText,
    ExternalLink,
} from "lucide-react"

import { toast } from "sonner"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AppButton } from "@/components/ui/app-button"
import { GlassCard } from "@/components/ui/glass-card"

import {
    generateCertificate,
} from "@/services/certificates/certificate-pdf-service"

import type {
    CertificateData,
} from "@/types/certificate"

function getToday() {

    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date())
}

export function CertificateGenerator() {

    const [form, setForm] = useState<CertificateData>({
        studentName: "Nome Completo do Aluno",
        projectYear: Number(getToday().slice(0, 4)),
        issueDate: getToday(),
    })

    const [loading, setLoading] =
        useState<"preview" | "download" | null>(null)

    const [previewUrl, setPreviewUrl] =
        useState<string | null>(null)

    const previewRef = useRef<string | null>(null)

    const busyRef = useRef(false)

    useEffect(() => {

        return () => {

            if (previewRef.current) {
                URL.revokeObjectURL(previewRef.current)
            }
        }

    }, [])

    function clearPreview() {

        if (previewRef.current) {
            URL.revokeObjectURL(previewRef.current)
            previewRef.current = null
        }

        setPreviewUrl(null)
    }

    function updateField<K extends keyof CertificateData>(
        field: K,
        value: CertificateData[K]
    ) {

        clearPreview()

        setForm((previous) => ({
            ...previous,
            [field]: value,
        }))
    }

    async function handleGenerate(
        mode: "preview" | "download"
    ) {

        if (busyRef.current) return

        if (!form.studentName.trim()) {
            toast.error("Informe o nome do aluno.")
            return
        }

        busyRef.current = true
        setLoading(mode)

        try {

            const pdf = await generateCertificate(form)

            if (mode === "preview") {

                clearPreview()

                const url = URL.createObjectURL(
                    pdf.output("blob")
                )

                previewRef.current = url
                setPreviewUrl(url)

            } else {

                const safeName = form.studentName
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-+|-+$/g, "")

                pdf.save(
                    `certificado-${safeName}-${form.projectYear}.pdf`
                )

                toast.success(
                    "Certificado gerado com sucesso."
                )
            }

        } catch (error: unknown) {

            console.error(
                "CERTIFICATE_GENERATION_ERROR",
                error
            )

            toast.error(
                error instanceof Error
                    ? error.message
                    : "Erro ao gerar certificado."
            )

        } finally {

            busyRef.current = false
            setLoading(null)
        }
    }

    return (

        <div className="
            grid
            min-w-0
            items-start
            gap-3

            xl:grid-cols-[340px_minmax(0,1fr)]
            xl:gap-4
        ">

            {/* CONFIGURAÇÕES */}

            <GlassCard className="
                min-w-0
                space-y-4
                rounded-[10px]
                p-3
                sm:p-5
            ">

                <div className="flex items-center gap-3">

                    <div className="
                        flex
                        size-10
                        shrink-0
                        items-center
                        justify-center
                        rounded-lg
                        bg-primary/10
                    ">

                        <Award className="
                            size-5
                            text-primary
                        " />

                    </div>

                    <div className="min-w-0">

                        <h2 className="font-semibold">
                            Configurações
                        </h2>

                        <p className="
                            text-xs
                            text-muted-foreground
                        ">
                            Certificado de participação
                        </p>

                    </div>

                </div>

                <div className="space-y-1.5">

                    <Label htmlFor="student-name">
                        Nome completo
                    </Label>

                    <Input
                        id="student-name"
                        value={form.studentName}
                        disabled={loading !== null}
                        className="h-11 text-base md:text-sm"
                        placeholder="Nome do aluno"
                        onChange={(event) =>
                            updateField(
                                "studentName",
                                event.target.value
                            )
                        }
                    />

                </div>

                <div className="
                    grid
                    grid-cols-1
                    gap-3
                    min-[380px]:grid-cols-2
                    xl:grid-cols-1
                ">

                    <div className="min-w-0 space-y-1.5">

                        <Label htmlFor="project-year">
                            Ano do projeto
                        </Label>

                        <Input
                            id="project-year"
                            type="number"
                            min={2023}
                            max={2100}
                            value={form.projectYear || ""}
                            disabled={loading !== null}
                            className="h-11 text-base md:text-sm"
                            onChange={(event) =>
                                updateField(
                                    "projectYear",
                                    Number(event.target.value)
                                )
                            }
                        />

                    </div>

                    <div className="min-w-0 space-y-1.5">

                        <Label htmlFor="issue-date">
                            Data de emissão
                        </Label>

                        <Input
                            id="issue-date"
                            type="date"
                            value={form.issueDate}
                            disabled={loading !== null}
                            className="
                                h-11
                                min-w-0
                                text-base
                                md:text-sm
                            "
                            onChange={(event) =>
                                updateField(
                                    "issueDate",
                                    event.target.value
                                )
                            }
                        />

                    </div>

                </div>

                <div className="
                    space-y-1
                    rounded-lg
                    border
                    border-border
                    p-3
                ">

                    <p className="
                        text-xs
                        font-medium
                        text-muted-foreground
                    ">
                        Formato do documento
                    </p>

                    <p className="text-sm font-semibold">
                        A4 — Paisagem
                    </p>

                    <p className="
                        text-xs
                        text-muted-foreground
                    ">
                        297 × 210 mm
                    </p>

                </div>

                <div className="grid gap-2">

                    <AppButton
                        type="button"
                        variant="secondary"
                        loading={loading === "preview"}
                        disabled={loading !== null}
                        className="h-11 w-full"
                        onClick={() =>
                            handleGenerate("preview")
                        }
                    >

                        <Eye className="size-4" />

                        Pré-visualizar

                    </AppButton>

                    <AppButton
                        type="button"
                        loading={loading === "download"}
                        disabled={loading !== null}
                        className="h-11 w-full"
                        onClick={() =>
                            handleGenerate("download")
                        }
                    >

                        <Download className="size-4" />

                        Baixar PDF

                    </AppButton>

                </div>

                <p className="
                    text-xs
                    leading-relaxed
                    text-muted-foreground
                ">
                    Modelo de teste. As assinaturas
                    institucionais e os registros de emissão
                    serão integrados posteriormente.
                </p>

            </GlassCard>

            {/* PRÉ-VISUALIZAÇÃO */}

            <GlassCard className="
                min-w-0
                space-y-3
                rounded-[10px]
                p-3
                sm:p-5
            ">

                <div className="
                    flex
                    items-center
                    justify-between
                    gap-2
                ">

                    <div className="min-w-0">

                        <h2 className="font-semibold">
                            Pré-visualização
                        </h2>

                        <p className="
                            text-xs
                            text-muted-foreground
                        ">
                            Documento em tamanho A4
                        </p>

                    </div>

                    {previewUrl && (

                        <AppButton
                            asChild
                            variant="secondary"
                            className="h-11 shrink-0"
                        >

                            <a
                                href={previewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                            >

                                <ExternalLink className="size-4" />

                                <span className="hidden sm:inline">
                                    Abrir PDF
                                </span>

                                <span className="sr-only sm:hidden">
                                    Abrir PDF
                                </span>

                            </a>

                        </AppButton>

                    )}

                </div>

                {previewUrl ? (

                    <>

                        <iframe
                            src={previewUrl}
                            title="Pré-visualização do certificado"
                            className="
                                hidden
                                h-[600px]
                                w-full
                                rounded-lg
                                border
                                border-border

                                md:block
                            "
                        />

                        <div className="
                            flex
                            min-h-48
                            flex-col
                            items-center
                            justify-center
                            gap-3
                            rounded-lg
                            border
                            border-border
                            p-4
                            text-center

                            md:hidden
                        ">

                            <FileText className="
                                size-10
                                text-primary
                            " />

                            <p className="text-sm font-medium">
                                Pré-visualização disponível
                            </p>

                            <AppButton asChild>

                                <a
                                    href={previewUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Abrir certificado
                                </a>

                            </AppButton>

                        </div>

                    </>

                ) : (

                    <div className="
                        flex
                        aspect-[297/210]
                        flex-col
                        items-center
                        justify-center
                        gap-3
                        rounded-lg
                        border
                        border-dashed
                        border-border
                        p-4
                        text-center
                    ">

                        <FileText className="
                            size-10
                            text-muted-foreground
                        " />

                        <p className="text-sm font-medium">
                            Nenhum certificado gerado
                        </p>

                        <p className="
                            max-w-xs
                            text-xs
                            text-muted-foreground
                        ">
                            Preencha os campos e clique em
                            pré-visualizar para conferir o
                            documento.
                        </p>

                    </div>

                )}

            </GlassCard>

        </div>
    )
}