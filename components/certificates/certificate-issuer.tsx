"use client"

import {
    useMemo,
    useRef,
    useState,
} from "react"

import {
    Award,
    Search,
    ShieldCheck,
    Users,
    RefreshCw,
    AlertCircle,
    CheckCircle2,
    Loader2,
} from "lucide-react"

import { toast } from "sonner"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AppButton } from "@/components/ui/app-button"
import { GlassCard } from "@/components/ui/glass-card"

import {
    CertificateConfirmDialog,
} from "./certificate-confirm-dialog"

import {
    CertificateStatusBadge,
} from "./certificate-status-badge"

import {
    CertificateIssuerStats,
} from "./certificate-issuer-stats"

import {
    useCertificateStatus,
} from "@/hooks/use-certificate-status"

import {
    canIssueCertificate,
} from "@/lib/certificate-status"

import type {
    CertificateStudent,
    CertificateTemplateOption,
    StudentCertificateStatus,
} from "@/types/certificate"


// ==========================================
// CONFIGURAÇÕES
// ==========================================

const BATCH_SIZE = 10


type Props = {

    students: CertificateStudent[]

    templates: CertificateTemplateOption[]

    signaturesReady: boolean

    today: string

}


type IssueProgress = {

    total: number

    processed: number

    issued: number

    pending: number

    currentBatch: number

    totalBatches: number

}


type IssueSummary = {

    total: number

    issued: number

    pending: number

    interrupted: boolean

}


// ==========================================
// NORMALIZAÇÃO
// ==========================================

function normalize(value: string) {

    return value

        .normalize("NFD")

        .replace(/[\u0300-\u036f]/g, "")

        .toLowerCase()

        .trim()

}


// ==========================================
// DIVIDIR EM LOTES
// ==========================================

function splitIntoBatches<T>(

    items: T[],

    size: number

): T[][] {

    const batches: T[][] = []

    for (

        let index = 0;

        index < items.length;

        index += size

    ) {

        batches.push(

            items.slice(index, index + size)

        )

    }

    return batches

}


// ==========================================
// BAIXAR DOCUMENTO
// ==========================================

function downloadBlob(

    blob: Blob,

    filename: string

) {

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

}


// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export function CertificateIssuer({

    students,

    templates,

    signaturesReady,

    today,

}: Props) {


    // ======================================
    // ESTADOS
    // ======================================

    const [search, setSearch] =
        useState("")

    const [shift, setShift] =
        useState("all")

    const [schoolClass, setSchoolClass] =
        useState("all")

    const [statusFilter, setStatusFilter] =
        useState("all")

    const [selected, setSelected] =
        useState<string[]>([])

    const [templateId, setTemplateId] =
        useState(templates[0]?.id ?? "")

    const [issueDate, setIssueDate] =
        useState(today)

    const [
        includeSignatures,
        setIncludeSignatures,
    ] = useState(signaturesReady)

    const [confirmed, setConfirmed] =
        useState(false)

    const [loading, setLoading] =
        useState(false)

    const [
        confirmDialogOpen,
        setConfirmDialogOpen,
    ] = useState(false)

    const [progress, setProgress] =
        useState<IssueProgress | null>(null)

    const [summary, setSummary] =
        useState<IssueSummary | null>(null)

    const busyRef = useRef(false)


    // ======================================
    // MODELO SELECIONADO
    // ======================================

    const selectedTemplate = templates.find(

        (template) =>
            template.id === templateId

    )


    // ======================================
    // SITUAÇÃO DOS CERTIFICADOS
    // ======================================

    const {

        statusMap,

        loading: statusLoading,

        error: statusError,

        refresh: refreshCertificateStatus,

    } = useCertificateStatus(

        selectedTemplate?.ano

    )


    const statusReady =

        !!selectedTemplate &&

        !statusLoading &&

        !statusError


    // ======================================
    // ALUNOS COM SITUAÇÃO
    // ======================================

    const studentsWithStatus = useMemo(() => {

        return students.map((student) => {

            const certificateStatus: StudentCertificateStatus =

                statusMap.get(student.id)

                ?? "disponivel"

            return {

                ...student,

                certificateStatus,

                canIssue:

                    student.ativo &&

                    canIssueCertificate(
                        certificateStatus
                    ),

            }

        })

    }, [students, statusMap])


    // ======================================
    // TURMAS
    // ======================================

    const classes = useMemo(() => {

        return [

            ...new Set(

                students.map(

                    (student) => student.turma

                )

            ),

        ].sort(

            (a, b) =>
                a.localeCompare(b, "pt-BR")

        )

    }, [students])


    // ======================================
    // FILTRAGEM DOS ALUNOS
    // ======================================

    const filteredStudents = useMemo(() => {

        const query = normalize(search)

        return studentsWithStatus.filter(

            (student) => {

                const matchesSearch =

                    normalize(student.nome)
                        .includes(query)

                const matchesClass =

                    schoolClass === "all" ||

                    student.turma === schoolClass

                const matchesShift =

                    shift === "all" ||

                    student.turno === shift ||

                    (

                        shift === "Tarde" &&

                        student.turno === "Integral"

                    )

                const matchesStatus =

                    statusFilter === "all" ||

                    (

                        statusFilter === "eligible" &&

                        student.canIssue

                    ) ||

                    student.certificateStatus === statusFilter

                return (

                    matchesSearch &&

                    matchesClass &&

                    matchesShift &&

                    matchesStatus

                )

            }

        )

    }, [

        studentsWithStatus,

        search,

        schoolClass,

        shift,

        statusFilter,

    ])


    // ======================================
    // ALUNOS ELEGÍVEIS SELECIONADOS
    // ======================================

    const selectedStudents = useMemo(() => {

        const selectedIds =
            new Set(selected)

        return studentsWithStatus.filter(

            (student) =>

                selectedIds.has(student.id) &&

                student.canIssue

        )

    }, [studentsWithStatus, selected])


    const selectedCount =
        selectedStudents.length


    const selectionIsValid =

        selected.length === selectedCount


    // ======================================
    // INDICADORES
    // ======================================

    const issuerMetrics = useMemo(() => {

        return {

            total:
                studentsWithStatus.length,

            issued:
                studentsWithStatus.filter(

                    (student) =>

                        student.certificateStatus === "emitido"

                ).length,

            available:
                studentsWithStatus.filter(

                    (student) => student.canIssue

                ).length,

        }

    }, [studentsWithStatus])


    const filteredAvailable =
        filteredStudents.filter(

            (student) => student.canIssue

        ).length


    // ======================================
    // SELEÇÃO INDIVIDUAL
    // ======================================

    function toggleStudent(id: string) {

        if (
            loading ||
            !statusReady
        ) return

        const student =
            studentsWithStatus.find(

                (item) => item.id === id

            )

        if (!student?.canIssue) {

            toast.warning(
                "Este aluno não está disponível para emissão."
            )

            return

        }

        setConfirmed(false)

        setSelected((previous) =>

            previous.includes(id)

                ? previous.filter(

                    (item) => item !== id

                )

                : [...previous, id]

        )

    }


    // ======================================
    // SELECIONAR ALUNOS FILTRADOS
    // ======================================

    function selectFiltered() {

        if (
            loading ||
            !statusReady
        ) return

        const availableIds =

            filteredStudents

                .filter(

                    (student) => student.canIssue

                )

                .map(

                    (student) => student.id

                )

        setConfirmed(false)

        setSelected((previous) => [

            ...new Set([

                ...previous,

                ...availableIds,

            ]),

        ])

    }


    // ======================================
    // SELECIONAR TODOS OS ELEGÍVEIS
    // ======================================

    function selectAllAvailable() {

        if (
            loading ||
            !statusReady
        ) return

        setConfirmed(false)

        setSelected(

            studentsWithStatus

                .filter(
                    (student) => student.canIssue
                )

                .map(
                    (student) => student.id
                )

        )

    }


    // ======================================
    // LIMPAR SELEÇÃO
    // ======================================

    function clearSelection() {

        setSelected([])

        setConfirmed(false)

    }


    // ======================================
    // ATUALIZAR SITUAÇÕES
    // ======================================

    function handleRefreshStatus() {

        if (
            loading ||
            statusLoading
        ) return

        clearSelection()

        refreshCertificateStatus()

    }


    // ======================================
    // VALIDAR EMISSÃO
    // ======================================

    const canReview =

        !loading &&

        statusReady &&

        !!templateId &&

        !!issueDate &&

        confirmed &&

        selectedCount > 0 &&

        selectionIsValid &&

        (

            !includeSignatures ||

            signaturesReady

        )


    // ======================================
    // REVISAR EMISSÃO
    // ======================================

    function handleReviewIssue() {

        if (!canReview) {

            toast.error(
                "Confira os dados antes de continuar."
            )

            return

        }

        setConfirmDialogOpen(true)

    }


    // ======================================
    // EMITIR CERTIFICADOS
    // ======================================

    async function handleIssue() {

        if (busyRef.current) return

        if (!canReview) {

            toast.error(

                "Confira os dados e confirme a emissão."

            )

            return

        }


        // Capturar a seleção e as configurações

        const studentIds =
            selectedStudents.map(

                (student) => student.id

            )

        const requestTemplateId =
            templateId

        const requestIssueDate =
            issueDate

        const requestIncludeSignatures =
            includeSignatures


        // Dividir em grupos menores

        const batches = splitIntoBatches(

            studentIds,

            BATCH_SIZE

        )


        let issuedTotal = 0

        let processedTotal = 0

        let interrupted = false


        const pdfFiles: Blob[] = []


        busyRef.current = true

        setLoading(true)

        setSummary(null)

        setConfirmDialogOpen(false)

        setConfirmed(false)


        setProgress({

            total: studentIds.length,

            processed: 0,

            issued: 0,

            pending: 0,

            currentBatch: 1,

            totalBatches: batches.length,

        })


        try {

            // Processar os lotes sequencialmente

            for (

                let index = 0;

                index < batches.length;

                index++

            ) {

                const batch = batches[index]


                setProgress({

                    total: studentIds.length,

                    processed: processedTotal,

                    issued: issuedTotal,

                    pending:
                        processedTotal - issuedTotal,

                    currentBatch: index + 1,

                    totalBatches: batches.length,

                })


                const response = await fetch(

                    "/api/certificates/generate",

                    {

                        method: "POST",

                        headers: {

                            "Content-Type":
                                "application/json",

                        },

                        body: JSON.stringify({

                            studentIds: batch,

                            templateId:
                                requestTemplateId,

                            issueDate:
                                requestIssueDate,

                            includeSignatures:
                                requestIncludeSignatures,

                        }),

                    }

                )


                // Interromper diante de erro na API

                if (!response.ok) {

                    const result = await response

                        .json()

                        .catch(() => null)

                    throw new Error(

                        result?.error ||

                        `Erro no lote ${index + 1}.`

                    )

                }


                // Conferir tipo de resposta

                const contentType =
                    response.headers.get(
                        "Content-Type"
                    )

                if (

                    !contentType?.includes(
                        "application/pdf"
                    )

                ) {

                    throw new Error(

                        "O servidor não retornou um PDF válido."

                    )

                }


                // Consultar resultado do lote

                const issuedHeader =
                    response.headers.get(
                        "X-Emitted-Count"
                    )

                const failedHeader =
                    response.headers.get(
                        "X-Failed-Count"
                    )

                const issued =
                    Number(issuedHeader)

                const failed =
                    Number(failedHeader)


                if (

                    issuedHeader === null ||

                    failedHeader === null ||

                    !Number.isInteger(issued) ||

                    !Number.isInteger(failed) ||

                    issued < 0 ||

                    failed < 0 ||

                    issued + failed !== batch.length

                ) {

                    throw new Error(

                        "Não foi possível confirmar o resultado do lote."

                    )

                }


                issuedTotal += issued

                processedTotal += batch.length


                // Armazenar o PDF retornado

                const blob =
                    await response.blob()

                pdfFiles.push(blob)


                // Atualizar progresso

                setProgress({

                    total: studentIds.length,

                    processed: processedTotal,

                    issued: issuedTotal,

                    pending:
                        processedTotal - issuedTotal,

                    currentBatch: index + 1,

                    totalBatches: batches.length,

                })

            }

        } catch (error: unknown) {

            interrupted = true

            toast.error(

                error instanceof Error

                    ? error.message

                    : "A emissão foi interrompida."

            )

        } finally {

            // ==================================
            // CONSOLIDAR PDFs RECEBIDOS
            // ==================================

            if (pdfFiles.length > 0) {

                try {

                    if (pdfFiles.length === 1) {

                        downloadBlob(

                            pdfFiles[0],

                            `certificados-${requestIssueDate}.pdf`

                        )

                    } else {

                        const { PDFDocument } =
                            await import("pdf-lib")

                        const combined =
                            await PDFDocument.create()

                        for (const file of pdfFiles) {

                            const source =
                                await PDFDocument.load(

                                    await file.arrayBuffer()

                                )

                            const pages =
                                await combined.copyPages(

                                    source,

                                    source.getPageIndices()

                                )

                            for (const page of pages) {

                                combined.addPage(page)

                            }

                        }


                        combined.setTitle(

                            "Certificados Skate no Cedin"

                        )

                        combined.setAuthor(

                            "Skate no Cedin"

                        )


                        const bytes =
                            await combined.save()

                        const blob = new Blob(

                            [
                                new Uint8Array(bytes).buffer,
                            ],

                            {

                                type: "application/pdf",

                            }

                        )


                        downloadBlob(

                            blob,

                            `certificados-${requestIssueDate}.pdf`

                        )

                    }

                } catch {

                    toast.warning(

                        "Não foi possível consolidar o PDF. Os certificados emitidos podem ser recuperados no histórico."

                    )

                }

            }


            // ==================================
            // RESULTADO FINAL
            // ==================================

            const pendingTotal =

                studentIds.length - issuedTotal


            setSummary({

                total: studentIds.length,

                issued: issuedTotal,

                pending: pendingTotal,

                interrupted,

            })


            if (
                !interrupted &&
                pendingTotal === 0
            ) {

                toast.success(

                    `${issuedTotal} certificados emitidos com sucesso.`

                )

            } else {

                toast.warning(

                    `${issuedTotal} emissões confirmadas. Consulte o histórico para verificar as demais.`

                )

            }


            clearSelection()

            refreshCertificateStatus()

            busyRef.current = false

            setLoading(false)

            setProgress(null)

        }

    }


    // ======================================
    // PORCENTAGEM
    // ======================================

    const progressPercentage =

        progress && progress.total > 0

            ? Math.round(

                progress.processed /

                progress.total *

                100

            )

            : 0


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

            <CertificateIssuerStats

                total={issuerMetrics.total}

                issued={issuerMetrics.issued}

                available={issuerMetrics.available}

                selected={selectedCount}

                loading={statusLoading}

                error={

                    !!statusError ||

                    !selectedTemplate

                }

            />


            {/* ERRO NA CONSULTA */}

            {statusError && (

                <div className="
                    flex
                    flex-wrap
                    items-center
                    gap-3
                    rounded-[10px]
                    border
                    border-destructive/30
                    p-4
                ">

                    <AlertCircle className="
                        size-5
                        shrink-0
                        text-destructive
                    " />

                    <div className="min-w-0 flex-1">

                        <p className="
                            text-sm
                            font-medium
                            text-destructive
                        ">

                            Não foi possível verificar
                            os certificados.

                        </p>

                        <p className="
                            text-xs
                            text-muted-foreground
                        ">

                            {statusError}

                        </p>

                    </div>

                    <AppButton

                        type="button"

                        variant="secondary"

                        disabled={
                            loading ||
                            statusLoading
                        }

                        onClick={handleRefreshStatus}

                    >

                        Tentar novamente

                    </AppButton>

                </div>

            )}


            {/* PROGRESSO DA EMISSÃO */}

            {loading && progress && (

                <GlassCard className="
                    space-y-4
                    rounded-[10px]
                    p-4
                    sm:p-5
                ">

                    <div className="
                        flex
                        items-center
                        gap-3
                    ">

                        <Loader2 className="
                            size-6
                            shrink-0
                            animate-spin
                            text-primary
                        " />

                        <div className="min-w-0 flex-1">

                            <h2 className="font-semibold">

                                Emitindo certificados

                            </h2>

                            <p className="
                                text-xs
                                text-muted-foreground
                            ">

                                Lote {progress.currentBatch}
                                {" de "}
                                {progress.totalBatches}

                            </p>

                        </div>

                        <span className="
                            text-xl
                            font-bold
                            tabular-nums
                        ">

                            {progressPercentage}%

                        </span>

                    </div>


                    <div

                        role="progressbar"

                        aria-label="Progresso da emissão"

                        aria-valuemin={0}

                        aria-valuemax={100}

                        aria-valuenow={progressPercentage}

                        className="
                            h-2.5
                            overflow-hidden
                            rounded-full
                            bg-muted
                        "

                    >

                        <div

                            className="
                                h-full
                                rounded-full
                                bg-primary
                                transition-all
                                duration-300
                            "

                            style={{

                                width:
                                    `${progressPercentage}%`,

                            }}

                        />

                    </div>


                    <div className="
                        grid
                        grid-cols-3
                        gap-3
                    ">

                        <div>

                            <p className="
                                text-xs
                                text-muted-foreground
                            ">

                                Processados

                            </p>

                            <p className="
                                text-xl
                                font-semibold
                                tabular-nums
                            ">

                                {progress.processed}
                                /
                                {progress.total}

                            </p>

                        </div>


                        <div>

                            <p className="
                                text-xs
                                text-muted-foreground
                            ">

                                Emitidos

                            </p>

                            <p className="
                                text-xl
                                font-semibold
                                text-emerald-500
                            ">

                                {progress.issued}

                            </p>

                        </div>


                        <div>

                            <p className="
                                text-xs
                                text-muted-foreground
                            ">

                                A verificar

                            </p>

                            <p className="
                                text-xl
                                font-semibold
                                text-amber-500
                            ">

                                {progress.pending}

                            </p>

                        </div>

                    </div>


                    <p className="
                        text-xs
                        text-muted-foreground
                    ">

                        Mantenha esta página aberta e não
                        alterne de aba durante a emissão.

                    </p>

                </GlassCard>

            )}


            {/* RESUMO DA EMISSÃO */}

            {!loading && summary && (

                <GlassCard className="
                    space-y-3
                    rounded-[10px]
                    p-4
                ">

                    <div className="
                        flex
                        items-center
                        gap-2
                    ">

                        {summary.pending === 0 &&
                            !summary.interrupted

                            ? (

                                <CheckCircle2 className="
                                    size-5
                                    text-emerald-500
                                " />

                            )

                            : (

                                <AlertCircle className="
                                    size-5
                                    text-amber-500
                                " />

                            )

                        }

                        <h2 className="font-semibold">

                            {summary.interrupted

                                ? "Emissão interrompida"

                                : "Processamento concluído"

                            }

                        </h2>

                    </div>


                    <div className="
                        grid
                        grid-cols-3
                        gap-3
                    ">

                        <div>

                            <p className="
                                text-xs
                                text-muted-foreground
                            ">

                                Selecionados

                            </p>

                            <p className="
                                text-2xl
                                font-bold
                            ">

                                {summary.total}

                            </p>

                        </div>

                        <div>

                            <p className="
                                text-xs
                                text-muted-foreground
                            ">

                                Confirmados

                            </p>

                            <p className="
                                text-2xl
                                font-bold
                                text-emerald-500
                            ">

                                {summary.issued}

                            </p>

                        </div>

                        <div>

                            <p className="
                                text-xs
                                text-muted-foreground
                            ">

                                A verificar

                            </p>

                            <p className="
                                text-2xl
                                font-bold
                                text-amber-500
                            ">

                                {summary.pending}

                            </p>

                        </div>

                    </div>


                    <p className="
                        text-xs
                        text-muted-foreground
                    ">

                        Consulte o histórico para conferir
                        os documentos e recuperar os PDFs
                        já emitidos.

                    </p>


                    <AppButton

                        type="button"

                        variant="secondary"

                        onClick={() => setSummary(null)}

                    >

                        Fechar resumo

                    </AppButton>

                </GlassCard>

            )}


            {/* ÁREA PRINCIPAL */}

            <div className="
                grid
                min-w-0
                items-start
                gap-3
                xl:grid-cols-[340px_minmax(0,1fr)]
            ">


                {/* CONFIGURAÇÕES */}

                <GlassCard className="
                    space-y-4
                    rounded-[10px]
                    p-3
                    sm:p-5
                ">

                    <div className="
                        flex
                        items-center
                        gap-2
                    ">

                        <Award className="
                            size-5
                            text-primary
                        " />

                        <h2 className="font-semibold">

                            Emissão oficial

                        </h2>

                    </div>


                    {/* MODELO */}

                    <div className="space-y-1.5">

                        <Label htmlFor="certificate-template">

                            Modelo

                        </Label>

                        <select

                            id="certificate-template"

                            value={templateId}

                            disabled={loading}

                            className={selectClassName}

                            onChange={(event) => {

                                setTemplateId(
                                    event.target.value
                                )

                                clearSelection()

                            }}

                        >

                            <option value="">

                                Selecione um modelo

                            </option>

                            {templates.map((template) => (

                                <option

                                    key={template.id}

                                    value={template.id}

                                >

                                    {template.nome}

                                </option>

                            ))}

                        </select>

                    </div>


                    {/* DATA */}

                    <div className="space-y-1.5">

                        <Label htmlFor="certificate-issue-date">

                            Data de emissão

                        </Label>

                        <Input

                            id="certificate-issue-date"

                            type="date"

                            value={issueDate}

                            disabled={loading}

                            className="
                                h-11
                                text-base
                                md:text-sm
                            "

                            onChange={(event) => {

                                setIssueDate(
                                    event.target.value
                                )

                                setConfirmed(false)

                            }}

                        />

                    </div>


                    {/* ASSINATURAS */}

                    <div className="
                        space-y-3
                        rounded-lg
                        border
                        p-3
                    ">

                        <div className="
                            flex
                            items-center
                            gap-2
                        ">

                            <ShieldCheck className="size-4" />

                            <p className="
                                text-sm
                                font-medium
                            ">

                                Assinaturas institucionais

                            </p>

                        </div>


                        <label className="
                            flex
                            items-start
                            gap-3
                            text-sm
                        ">

                            <input

                                type="checkbox"

                                checked={includeSignatures}

                                disabled={

                                    loading ||

                                    !signaturesReady

                                }

                                className="
                                    mt-0.5
                                    size-4
                                "

                                onChange={(event) => {

                                    setIncludeSignatures(

                                        event.target.checked

                                    )

                                    setConfirmed(false)

                                }}

                            />

                            Incluir assinaturas

                        </label>


                        <p className="
                            text-xs
                            text-muted-foreground
                        ">

                            {signaturesReady

                                ? "Assinaturas autorizadas e disponíveis."

                                : "Aguardando autorização institucional."

                            }

                        </p>

                    </div>


                    {/* TOTAL SELECIONADO */}

                    <div className="
                        space-y-1
                        rounded-lg
                        border
                        p-3
                    ">

                        <p className="
                            text-xs
                            text-muted-foreground
                        ">

                            Alunos selecionados

                        </p>

                        <p className="
                            text-3xl
                            font-bold
                            tabular-nums
                        ">

                            {selectedCount}

                        </p>

                        <p className="
                            text-xs
                            text-muted-foreground
                        ">

                            {Math.ceil(

                                selectedCount / BATCH_SIZE

                            )}

                            {" lotes de processamento"}

                        </p>

                    </div>


                    {/* SELEÇÃO DESATUALIZADA */}

                    {!selectionIsValid && (

                        <p className="
                            text-xs
                            text-amber-600
                            dark:text-amber-400
                        ">

                            A situação de alguns alunos
                            mudou. Limpe a seleção e
                            selecione novamente.

                        </p>

                    )}


                    {/* CONFIRMAÇÃO */}

                    <label className="
                        flex
                        items-start
                        gap-3
                        text-sm
                    ">

                        <input

                            type="checkbox"

                            className="
                                mt-1
                                size-4
                                shrink-0
                            "

                            checked={confirmed}

                            disabled={

                                loading ||

                                !statusReady ||

                                selectedCount === 0

                            }

                            onChange={(event) =>

                                setConfirmed(
                                    event.target.checked
                                )

                            }

                        />

                        Confirmo que os alunos selecionados
                        estão aptos a receber o certificado
                        de participação.

                    </label>


                    {/* REVISAR */}

                    <AppButton

                        type="button"

                        loading={loading}

                        disabled={!canReview}

                        className="h-11 w-full"

                        onClick={handleReviewIssue}

                    >

                        <ShieldCheck className="size-4" />

                        Revisar emissão

                    </AppButton>

                </GlassCard>


                {/* LISTAGEM DOS ALUNOS */}

                <GlassCard className="
                    min-w-0
                    space-y-4
                    rounded-[10px]
                    p-3
                    sm:p-5
                ">

                    <div className="
                        flex
                        items-center
                        justify-between
                        gap-3
                    ">

                        <div className="
                            flex
                            items-center
                            gap-2
                        ">

                            <Users className="size-5" />

                            <h2 className="font-semibold">

                                Selecionar alunos

                            </h2>

                        </div>


                        <AppButton

                            type="button"

                            variant="secondary"

                            disabled={

                                loading ||

                                statusLoading

                            }

                            aria-label="Atualizar situação dos certificados"

                            className="h-10"

                            onClick={handleRefreshStatus}

                        >

                            <RefreshCw className={`
                                size-4
                                ${statusLoading
                                    ? "animate-spin"
                                    : ""
                                }
                            `} />

                        </AppButton>

                    </div>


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

                            placeholder="Buscar aluno..."

                            aria-label="Buscar aluno"

                            value={search}

                            disabled={loading}

                            className="
                                h-11
                                pl-9
                                text-base
                                md:text-sm
                            "

                            onChange={(event) =>

                                setSearch(
                                    event.target.value
                                )

                            }

                        />

                    </div>


                    {/* FILTROS */}

                    <div className="
                        grid
                        gap-2
                        sm:grid-cols-2
                        xl:grid-cols-3
                    ">


                        {/* TURMA */}

                        <select

                            aria-label="Filtrar por turma"

                            value={schoolClass}

                            disabled={loading}

                            className={selectClassName}

                            onChange={(event) =>

                                setSchoolClass(

                                    event.target.value

                                )

                            }

                        >

                            <option value="all">

                                Todas as turmas

                            </option>

                            {classes.map((item) => (

                                <option

                                    key={item}

                                    value={item}

                                >

                                    {item}

                                </option>

                            ))}

                        </select>


                        {/* TURNO */}

                        <select

                            aria-label="Filtrar por turno"

                            value={shift}

                            disabled={loading}

                            className={selectClassName}

                            onChange={(event) =>

                                setShift(
                                    event.target.value
                                )

                            }

                        >

                            <option value="all">

                                Todos os turnos

                            </option>

                            <option value="Manhã">

                                Manhã

                            </option>

                            <option value="Tarde">

                                Tarde (inclui Integral)

                            </option>

                            <option value="Integral">

                                Integral

                            </option>

                        </select>


                        {/* SITUAÇÃO */}

                        <select

                            aria-label="Filtrar por certificado"

                            value={statusFilter}

                            disabled={

                                loading ||

                                !statusReady

                            }

                            className={selectClassName}

                            onChange={(event) =>

                                setStatusFilter(

                                    event.target.value

                                )

                            }

                        >

                            <option value="all">

                                Todas as situações

                            </option>

                            <option value="eligible">

                                Elegíveis para emissão

                            </option>

                            <option value="disponivel">

                                Nunca certificados

                            </option>

                            <option value="emitido">

                                Já certificados

                            </option>

                            <option value="processando">

                                Em processamento

                            </option>

                            <option value="revogado">

                                Revogados

                            </option>

                            <option value="falha">

                                Falhas

                            </option>

                        </select>

                    </div>


                    {/* AÇÕES DE SELEÇÃO */}

                    <div className="
                        flex
                        flex-wrap
                        items-center
                        gap-2
                    ">

                        <AppButton

                            type="button"

                            variant="secondary"

                            disabled={

                                loading ||

                                !statusReady ||

                                filteredAvailable === 0

                            }

                            className="h-11"

                            onClick={selectFiltered}

                        >

                            Selecionar filtrados

                        </AppButton>


                        <AppButton

                            type="button"

                            variant="secondary"

                            disabled={

                                loading ||

                                !statusReady ||

                                issuerMetrics.available === 0

                            }

                            className="h-11"

                            onClick={selectAllAvailable}

                        >

                            Selecionar todos os elegíveis

                        </AppButton>


                        <AppButton

                            type="button"

                            variant="secondary"

                            disabled={

                                loading ||

                                selected.length === 0

                            }

                            className="h-11"

                            onClick={clearSelection}

                        >

                            Limpar seleção

                        </AppButton>

                    </div>


                    {/* CONTADORES */}

                    <p className="
                        text-xs
                        text-muted-foreground
                    ">

                        {filteredStudents.length}
                        {" alunos encontrados."}

                        {" "}

                        {statusReady

                            ? `${filteredAvailable} elegíveis.`

                            : "Situação não verificada."

                        }

                        {" "}

                        {selectedCount}
                        {" selecionados no total."}

                    </p>


                    {/* LISTAGEM */}

                    <div className="
                        max-h-[540px]
                        overflow-y-auto
                        rounded-lg
                        border
                    ">


                        {statusLoading && (

                            <div className="
                                flex
                                items-center
                                justify-center
                                gap-2
                                border-b
                                p-4
                                text-sm
                                text-muted-foreground
                            ">

                                <RefreshCw className="
                                    size-4
                                    animate-spin
                                " />

                                Verificando certificados...

                            </div>

                        )}


                        {filteredStudents.length === 0 && (

                            <p className="
                                p-5
                                text-center
                                text-sm
                                text-muted-foreground
                            ">

                                Nenhum aluno encontrado.

                            </p>

                        )}


                        {filteredStudents.map((student) => {

                            const disabled =

                                loading ||

                                !statusReady ||

                                !student.canIssue


                            return (

                                <label

                                    key={student.id}

                                    className={`
                                        flex
                                        min-h-16
                                        items-center
                                        gap-3
                                        border-b
                                        p-3
                                        last:border-b-0

                                        ${disabled

                                            ? "cursor-not-allowed bg-muted/10"

                                            : "cursor-pointer hover:bg-muted/40"

                                        }
                                    `}

                                >

                                    <input

                                        type="checkbox"

                                        aria-label={

                                            `Selecionar ${student.nome}`

                                        }

                                        checked={

                                            student.canIssue &&

                                            selected.includes(

                                                student.id

                                            )

                                        }

                                        disabled={disabled}

                                        className="
                                            size-4
                                            shrink-0
                                        "

                                        onChange={() =>

                                            toggleStudent(
                                                student.id
                                            )

                                        }

                                    />


                                    <div className="
                                        min-w-0
                                        flex-1
                                        space-y-1.5
                                    ">

                                        <p className="
                                            break-words
                                            text-sm
                                            font-medium
                                        ">

                                            {student.nome}

                                        </p>


                                        <p className="
                                            text-xs
                                            text-muted-foreground
                                        ">

                                            {student.turma}

                                            {" · "}

                                            {student.turno}

                                        </p>


                                        {statusReady

                                            ? (

                                                <CertificateStatusBadge

                                                    status={

                                                        student.certificateStatus

                                                    }

                                                />

                                            )

                                            : (

                                                <p className="
                                                    text-xs
                                                    text-muted-foreground
                                                ">

                                                    Situação não verificada

                                                </p>

                                            )

                                        }

                                    </div>

                                </label>

                            )

                        })}

                    </div>

                </GlassCard>

            </div>


            {/* DIÁLOGO DE CONFIRMAÇÃO */}

            <CertificateConfirmDialog

                open={confirmDialogOpen}

                onOpenChange={
                    setConfirmDialogOpen
                }

                students={selectedStudents}

                templateName={

                    selectedTemplate?.nome

                    ?? "Certificado de participação"

                }

                issueDate={issueDate}

                includeSignatures={includeSignatures}

                loading={loading}

                onConfirm={() =>

                    void handleIssue()

                }

            />

        </div>

    )

}