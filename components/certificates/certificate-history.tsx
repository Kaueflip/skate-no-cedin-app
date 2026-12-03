"use client"

import {
    useEffect,
    useMemo,
    useState,

} from "react"

import {

    FileCheck,

    FileX,

    Clock,

    AlertCircle,

    Download,

    RefreshCw,

    Search,

    Ban,

    Copy,

    ChevronLeft,

    ChevronRight,

    ShieldCheck,

} from "lucide-react"

import { toast } from "sonner"

import { Input } from "@/components/ui/input"

import { AppButton } from "@/components/ui/app-button"

import { GlassCard } from "@/components/ui/glass-card"

import {

    CertificateRevokeDialog,

} from "./certificate-revoke-dialog"

import type {

    CertificateHistoryItem,

    CertificateStatus,

} from "@/types/certificate"


const PAGE_SIZE = 15

const MAX_BATCH = 10


const statusConfig: Record<

    CertificateStatus,

    {
        label: string
        className: string
    }

> = {

    emitido: {

        label: "Emitido",

        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",

    },

    revogado: {

        label: "Revogado",

        className:
            "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400",

    },

    processando: {

        label: "Processando",

        className:
            "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",

    },

    falha: {

        label: "Falha",

        className:
            "border-border bg-muted text-muted-foreground",

    },

}


function normalize(value: string) {

    return value

        .normalize("NFD")

        .replace(/[\u0300-\u036f]/g, "")

        .toLowerCase()

        .trim()

}


function formatDate(value: string) {

    const [year, month, day] =
        value.split("-")

    return `${day}/${month}/${year}`

}


async function fetchCertificateHistory(
    signal?: AbortSignal
): Promise<CertificateHistoryItem[]> {

    const response = await fetch(
        "/api/certificates/history",
        {
            cache: "no-store",
            signal,
        }
    )

    const result = await response.json()

    if (!response.ok) {

        throw new Error(
            result.error ||
            "Erro ao carregar o histórico."
        )

    }

    if (!Array.isArray(result.certificates)) {

        throw new Error(
            "Resposta inválida do histórico de certificados."
        )

    }

    return result.certificates as CertificateHistoryItem[]

}


export function CertificateHistory() {

    const [certificates, setCertificates] =
        useState<CertificateHistoryItem[]>([])

    const [loading, setLoading] =
        useState(true)

    const [error, setError] =
        useState<string | null>(null)

    const [downloading, setDownloading] =
        useState(false)

    const [search, setSearch] =
        useState("")

    const [year, setYear] =
        useState("all")

    const [schoolClass, setSchoolClass] =
        useState("all")

    const [status, setStatus] =
        useState("all")

    const [selected, setSelected] =
        useState<string[]>([])

    const [page, setPage] =
        useState(1)

    const [revokeTarget, setRevokeTarget] =
        useState<CertificateHistoryItem | null>(null)


    // ======================================
    // CARREGAR HISTÓRICO
    // ======================================

    useEffect(() => {

        const controller = new AbortController()

        fetchCertificateHistory(controller.signal)

            .then((records) => {

                if (controller.signal.aborted) return

                setCertificates(records)

                setError(null)

                const availableIds = new Set(

                    records

                        .filter(
                            (item) => item.status === "emitido"
                        )

                        .map(
                            (item) => item.id
                        )

                )

                setSelected((previous) =>

                    previous.filter(
                        (id) => availableIds.has(id)
                    )

                )

            })

            .catch((error: unknown) => {

                if (controller.signal.aborted) return

                setError(

                    error instanceof Error

                        ? error.message

                        : "Erro ao consultar certificados."

                )

            })

            .finally(() => {

                if (!controller.signal.aborted) {

                    setLoading(false)

                }

            })

        return () => {

            controller.abort()

        }

    }, [])


    // ======================================
    // ATUALIZAR HISTÓRICO MANUALMENTE
    // ======================================

    async function handleRefreshHistory() {

        setLoading(true)

        setError(null)

        try {

            const records =
                await fetchCertificateHistory()

            setCertificates(records)

            const availableIds = new Set(

                records

                    .filter(
                        (item) => item.status === "emitido"
                    )

                    .map(
                        (item) => item.id
                    )

            )

            setSelected((previous) =>

                previous.filter(
                    (id) => availableIds.has(id)
                )

            )

        } catch (error: unknown) {

            setError(

                error instanceof Error

                    ? error.message

                    : "Erro ao consultar certificados."

            )

        } finally {

            setLoading(false)

        }

    }
    // ======================================
    // INDICADORES
    // ======================================

    const metrics = useMemo(() => {

        const counts = {

            emitido: 0,

            revogado: 0,

            processando: 0,

            falha: 0,

        }

        for (const item of certificates) {

            counts[item.status] += 1

        }

        return counts

    }, [certificates])


    const cards = [

        {
            label: "Emitidos",
            value: metrics.emitido,
            icon: FileCheck,
        },

        {
            label: "Revogados",
            value: metrics.revogado,
            icon: FileX,
        },

        {
            label: "Processando",
            value: metrics.processando,
            icon: Clock,
        },

        {
            label: "Falhas",
            value: metrics.falha,
            icon: AlertCircle,
        },

    ]


    // ======================================
    // OPÇÕES DOS FILTROS
    // ======================================

    const years = useMemo(() => {

        return [...new Set(

            certificates.map(
                (item) => item.ano_projeto
            )

        )].sort((a, b) => b - a)

    }, [certificates])


    const classes = useMemo(() => {

        return [...new Set(

            certificates

                .map(
                    (item) => item.turma_aluno
                )

                .filter(
                    (item): item is string =>
                        Boolean(item)
                )

        )].sort(
            (a, b) => a.localeCompare(b, "pt-BR")
        )

    }, [certificates])


    // ======================================
    // FILTRAGEM
    // ======================================

    const filtered = useMemo(() => {

        const query = normalize(search)

        return certificates.filter((item) => {

            const matchesSearch =

                normalize(item.nome_aluno).includes(query) ||

                normalize(item.codigo_autenticidade).includes(query)

            const matchesYear =

                year === "all" ||

                String(item.ano_projeto) === year

            const matchesClass =

                schoolClass === "all" ||

                item.turma_aluno === schoolClass

            const matchesStatus =

                status === "all" ||

                item.status === status

            return (

                matchesSearch &&

                matchesYear &&

                matchesClass &&

                matchesStatus

            )

        })

    }, [

        certificates,

        search,

        year,

        schoolClass,

        status,

    ])


    // ======================================
    // PAGINAÇÃO
    // ======================================

    const totalPages = Math.max(

        1,

        Math.ceil(filtered.length / PAGE_SIZE)

    )

    const currentPage =
        Math.min(page, totalPages)

    const visibleCertificates = filtered.slice(

        (currentPage - 1) * PAGE_SIZE,

        currentPage * PAGE_SIZE

    )


    // ======================================
    // SELEÇÃO
    // ======================================

    function toggleCertificate(id: string) {

        if (selected.includes(id)) {

            setSelected((previous) =>

                previous.filter(
                    (item) => item !== id
                )

            )

            return

        }

        if (selected.length >= MAX_BATCH) {

            toast.warning(

                `Selecione até ${MAX_BATCH} documentos por download.`

            )

            return

        }

        setSelected((previous) => [

            ...previous,

            id,

        ])

    }


    function selectVisible() {

        const available = visibleCertificates

            .filter(
                (item) => item.status === "emitido"
            )

            .map(
                (item) => item.id
            )

        const nextSelection = [

            ...new Set([

                ...selected,

                ...available,

            ]),

        ]

        if (nextSelection.length > MAX_BATCH) {

            toast.info(

                `A seleção foi limitada a ${MAX_BATCH} documentos.`

            )

        }

        setSelected(
            nextSelection.slice(0, MAX_BATCH)
        )

    }


    function clearFilters() {

        setSearch("")

        setYear("all")

        setSchoolClass("all")

        setStatus("all")

        setSelected([])

        setPage(1)

    }


    // ======================================
    // DOWNLOAD
    // ======================================

    async function handleDownload(ids: string[]) {

        if (
            loading ||
            error ||
            downloading ||
            ids.length === 0 ||
            ids.length > MAX_BATCH
        ) return

        setDownloading(true)

        try {

            const response = await fetch(

                "/api/certificates/download",

                {

                    method: "POST",

                    headers: {

                        "Content-Type": "application/json",

                    },

                    body: JSON.stringify({

                        certificateIds: ids,

                    }),

                }

            )

            if (!response.ok) {

                const result =
                    await response.json()

                throw new Error(

                    result.error ||

                    "Erro ao baixar certificado."

                )

            }


            const blob = await response.blob()

            const disposition =
                response.headers.get(
                    "Content-Disposition"
                )

            const filename =

                disposition?.match(
                    /filename="([^"]+)"/
                )?.[1]

                ?? "certificados.pdf"


            const url =
                URL.createObjectURL(blob)

            const link =
                document.createElement("a")

            link.href = url

            link.download = filename

            document.body.appendChild(link)

            link.click()

            link.remove()

            window.setTimeout(

                () => URL.revokeObjectURL(url),

                10000

            )

            toast.success(
                "Download iniciado."
            )

        } catch (error: unknown) {

            toast.error(

                error instanceof Error

                    ? error.message

                    : "Erro ao baixar certificados."

            )

        } finally {

            setDownloading(false)

        }

    }


    // ======================================
    // COPIAR CÓDIGO DE AUTENTICIDADE
    // ======================================

    async function copyCode(code: string) {

        try {

            await navigator.clipboard.writeText(code)

            toast.success(
                "Código de autenticidade copiado."
            )

        } catch {

            toast.error(
                "Não foi possível copiar o código."
            )

        }

    }


    const selectClassName = `
        h-11
        w-full
        min-w-0
        rounded-lg
        border
        border-input
        bg-background
        px-3
        text-base
        outline-none
        md:text-sm
    `


    // ======================================
    // INTERFACE
    // ======================================

    return (

        <div className="min-w-0 space-y-4">


            {/* INDICADORES */}

            <div className="
                grid
                grid-cols-2
                gap-3
                xl:grid-cols-4
            ">

                {cards.map((card) => {

                    const Icon = card.icon

                    return (

                        <GlassCard

                            key={card.label}

                            className="
                                space-y-2
                                rounded-[10px]
                                p-3
                                sm:p-4
                            "

                        >

                            <div className="
                                flex
                                items-center
                                justify-between
                                gap-2
                            ">

                                <p className="
                                    text-xs
                                    text-muted-foreground
                                    sm:text-sm
                                ">

                                    {card.label}

                                </p>

                                <Icon className="
                                    size-4
                                    shrink-0
                                    text-muted-foreground
                                " />

                            </div>

                            <p className="
                                text-2xl
                                font-bold
                                tabular-nums
                                sm:text-3xl
                            ">

                                {loading ? "—" : card.value}

                            </p>

                        </GlassCard>

                    )

                })}

            </div>


            {/* HISTÓRICO */}

            <GlassCard className="
                min-w-0
                space-y-4
                rounded-[10px]
                p-3
                sm:p-5
            ">


                {/* CABEÇALHO */}

                <div className="
                    flex
                    items-center
                    justify-between
                    gap-3
                ">

                    <div className="min-w-0">

                        <h2 className="font-semibold">

                            Histórico de emissões

                        </h2>

                        <p className="
                            text-xs
                            text-muted-foreground
                        ">

                            {certificates.length}
                            {" registros no total"}

                        </p>

                    </div>

                    <AppButton

                        type="button"

                        variant="secondary"

                        disabled={loading || downloading}

                        className="h-11 shrink-0"

                        onClick={() =>
                            void handleRefreshHistory()
                        }

                    >

                        <RefreshCw className={`
                            size-4

                            ${loading ? "animate-spin" : ""}
                        `} />

                        <span className="hidden sm:inline">

                            Atualizar

                        </span>

                        <span className="sr-only sm:hidden">

                            Atualizar histórico

                        </span>

                    </AppButton>

                </div>


                {/* ERRO */}

                {error && (

                    <div className="
                        rounded-lg
                        border
                        border-destructive/30
                        p-4
                        text-sm
                        text-destructive
                    ">

                        {error}

                    </div>

                )}


                {/* BUSCA */}

                <div className="relative">

                    <Search className="
                        absolute
                        left-3
                        top-3.5
                        size-4
                        text-muted-foreground
                    " />

                    <Input

                        value={search}

                        aria-label="Buscar certificado"

                        placeholder="Buscar aluno ou código..."

                        className="
                            h-11
                            pl-9
                            text-base
                            md:text-sm
                        "

                        onChange={(event) => {

                            setSearch(event.target.value)

                            setPage(1)

                        }}

                    />

                </div>


                {/* FILTROS */}

                <div className="
                    grid
                    grid-cols-1
                    gap-2
                    sm:grid-cols-3
                ">

                    <select

                        aria-label="Filtrar por ano"

                        value={year}

                        className={selectClassName}

                        onChange={(event) => {

                            setYear(event.target.value)

                            setPage(1)

                        }}

                    >

                        <option value="all">

                            Todos os anos

                        </option>

                        {years.map((item) => (

                            <option

                                key={item}

                                value={item}

                            >

                                {item}

                            </option>

                        ))}

                    </select>


                    <select

                        aria-label="Filtrar por turma"

                        value={schoolClass}

                        className={selectClassName}

                        onChange={(event) => {

                            setSchoolClass(event.target.value)

                            setPage(1)

                        }}

                    >

                        <option value="all">

                            Todas as turmas

                        </option>

                        {classes.map((item) => (

                            <option key={item} value={item}>

                                {item}

                            </option>

                        ))}

                    </select>


                    <select

                        aria-label="Filtrar por situação"

                        value={status}

                        className={selectClassName}

                        onChange={(event) => {

                            setStatus(event.target.value)

                            setPage(1)

                        }}

                    >

                        <option value="all">

                            Todas as situações

                        </option>

                        <option value="emitido">

                            Emitidos

                        </option>

                        <option value="revogado">

                            Revogados

                        </option>

                        <option value="processando">

                            Processando

                        </option>

                        <option value="falha">

                            Falhas

                        </option>

                    </select>

                </div>


                {/* AÇÕES EM LOTE */}

                <div className="
                    flex
                    flex-wrap
                    items-center
                    gap-2
                ">

                    <AppButton

                        type="button"

                        variant="secondary"

                        disabled={loading || downloading || !!error}
                        className="h-11"

                        onClick={selectVisible}

                    >

                        Selecionar página

                    </AppButton>


                    <AppButton

                        type="button"

                        variant="secondary"

                        disabled={downloading}

                        className="h-11"

                        onClick={() => setSelected([])}

                    >

                        Limpar seleção

                    </AppButton>


                    <AppButton

                        type="button"

                        variant="secondary"

                        className="h-11"

                        onClick={clearFilters}

                    >

                        Limpar filtros

                    </AppButton>


                    <AppButton
                        type="button"
                        loading={downloading}
                        disabled={
                            downloading ||
                            loading ||
                            !!error ||
                            selected.length === 0
                        }
                        className="h-11"
                        onClick={() =>
                            void handleDownload(selected)
                        }
                    >
                        <Download className="size-4" />

                        Baixar ({selected.length})

                    </AppButton>
                </div>


                <p className="
                    text-xs
                    text-muted-foreground
                ">

                    {filtered.length} registros encontrados.
                    {" "}
                    {selected.length} selecionados no total.
                    {" "}
                    Limite de {MAX_BATCH} por download.

                </p>


                {/* LISTAGEM */}

                <div className="
                    divide-y
                    overflow-hidden
                    rounded-lg
                    border
                ">

                    {loading && certificates.length === 0 && (

                        <div className="
                            flex
                            items-center
                            justify-center
                            gap-2
                            p-8
                            text-sm
                            text-muted-foreground
                        ">

                            <RefreshCw className="
                                size-4
                                animate-spin
                            " />

                            Carregando certificados...

                        </div>

                    )}


                    {!loading && !error && filtered.length === 0 && (

                        <div className="
                            space-y-2
                            p-8
                            text-center
                        ">

                            <FileCheck className="
                                mx-auto
                                size-8
                                text-muted-foreground
                            " />

                            <p className="text-sm font-medium">

                                Nenhum certificado encontrado

                            </p>

                            <p className="
                                text-xs
                                text-muted-foreground
                            ">

                                Altere os filtros ou realize
                                uma nova emissão.

                            </p>

                        </div>

                    )}


                    {visibleCertificates.map((certificate) => {

                        const config =
                            statusConfig[certificate.status]

                        const canDownload =
                            certificate.status === "emitido" &&
                            !loading &&
                            !error

                        return (

                            <div

                                key={certificate.id}

                                className="
                                    space-y-3
                                    p-3
                                    sm:p-4
                                "

                            >

                                <div className="
                                    flex
                                    items-start
                                    gap-3
                                ">


                                    {/* SELEÇÃO */}

                                    <input

                                        type="checkbox"

                                        aria-label={
                                            `Selecionar certificado de ${certificate.nome_aluno}`
                                        }

                                        checked={
                                            selected.includes(
                                                certificate.id
                                            )
                                        }

                                        disabled={
                                            !canDownload ||
                                            downloading
                                        }

                                        className="
                                            mt-1
                                            size-4
                                            shrink-0
                                        "

                                        onChange={() =>

                                            toggleCertificate(
                                                certificate.id
                                            )

                                        }

                                    />


                                    {/* INFORMAÇÕES */}

                                    <div className="
                                        min-w-0
                                        flex-1
                                        space-y-1
                                    ">

                                        <p className="
                                            break-words
                                            text-sm
                                            font-semibold
                                        ">

                                            {certificate.nome_aluno}

                                        </p>

                                        <p className="
                                            text-xs
                                            text-muted-foreground
                                        ">

                                            {certificate.turma_aluno
                                                ?? "Turma não informada"}

                                        </p>

                                        <p className="
                                            text-xs
                                            text-muted-foreground
                                        ">

                                            {formatDate(
                                                certificate.data_emissao
                                            )}

                                            {" · "}

                                            Projeto {certificate.ano_projeto}

                                        </p>

                                    </div>


                                    {/* STATUS */}

                                    <span className={`
                                        shrink-0
                                        rounded-md
                                        border
                                        px-2
                                        py-1
                                        text-xs
                                        font-medium

                                        ${config.className}
                                    `}>

                                        {config.label}

                                    </span>

                                </div>


                                {/* ASSINATURAS */}

                                <div className="
                                    ml-7
                                    flex
                                    items-center
                                    gap-1.5
                                    text-xs
                                    text-muted-foreground
                                ">

                                    {certificate.possui_assinaturas && (

                                        <ShieldCheck className="
                                            size-3.5
                                            text-emerald-500
                                        " />

                                    )}

                                    {certificate.possui_assinaturas

                                        ? "Com assinaturas institucionais"

                                        : "Sem assinaturas"

                                    }

                                </div>


                                {/* REVOGAÇÃO */}

                                {certificate.status === "revogado" && (

                                    <div className="
                                        ml-7
                                        space-y-1
                                        rounded-lg
                                        border
                                        p-3
                                        text-xs
                                    ">

                                        <p className="font-medium">

                                            Motivo da revogação

                                        </p>

                                        <p className="
                                            break-words
                                            text-muted-foreground
                                        ">

                                            {certificate.motivo_revogacao}

                                        </p>

                                    </div>

                                )}


                                {/* AÇÕES */}

                                <div className="
                                    ml-7
                                    flex
                                    flex-wrap
                                    gap-2
                                ">

                                    <AppButton

                                        type="button"

                                        variant="secondary"

                                        className="h-10"

                                        onClick={() =>

                                            void copyCode(
                                                certificate.codigo_autenticidade
                                            )

                                        }

                                    >

                                        <Copy className="size-3.5" />

                                        <span className="text-xs">

                                            Registro

                                        </span>

                                    </AppButton>


                                    {canDownload && (

                                        <>

                                            <AppButton

                                                type="button"

                                                variant="secondary"

                                                disabled={downloading}

                                                className="h-10"

                                                onClick={() =>

                                                    void handleDownload([
                                                        certificate.id,
                                                    ])

                                                }

                                            >

                                                <Download className="size-3.5" />

                                                <span className="text-xs">

                                                    Baixar

                                                </span>

                                            </AppButton>


                                            <AppButton

                                                type="button"

                                                variant="secondary"

                                                disabled={downloading}

                                                className="
                                                    h-10
                                                    text-destructive
                                                "

                                                onClick={() =>

                                                    setRevokeTarget(
                                                        certificate
                                                    )

                                                }

                                            >

                                                <Ban className="size-3.5" />

                                                <span className="text-xs">

                                                    Revogar

                                                </span>

                                            </AppButton>

                                        </>

                                    )}

                                </div>

                            </div>

                        )

                    })}

                </div>


                {/* PAGINAÇÃO */}

                {totalPages > 1 && (

                    <div className="
                        flex
                        items-center
                        justify-between
                        gap-2
                    ">

                        <AppButton

                            type="button"

                            variant="secondary"

                            aria-label="Página anterior"

                            disabled={currentPage <= 1}

                            className="h-11"

                            onClick={() =>

                                setPage(currentPage - 1)

                            }

                        >

                            <ChevronLeft className="size-4" />

                        </AppButton>


                        <p className="
                            text-xs
                            tabular-nums
                            text-muted-foreground
                        ">

                            Página {currentPage} de {totalPages}

                        </p>


                        <AppButton

                            type="button"

                            variant="secondary"

                            aria-label="Próxima página"

                            disabled={currentPage >= totalPages}

                            className="h-11"

                            onClick={() =>

                                setPage(currentPage + 1)

                            }

                        >

                            <ChevronRight className="size-4" />

                        </AppButton>

                    </div>

                )}

            </GlassCard>


            {/* DIÁLOGO DE REVOGAÇÃO */}

            {revokeTarget && (

                <CertificateRevokeDialog

                    key={revokeTarget.id}

                    certificate={revokeTarget}

                    open={true}

                    onOpenChange={(open) => {

                        if (!open) {

                            setRevokeTarget(null)

                        }

                    }}

                    onRevoked={() => {

                        setRevokeTarget(null)

                        void handleRefreshHistory()

                    }}

                />

            )}

        </div>

    )

}