"use client"

import {
    useState,
} from "react"

import {
    ShieldAlert,
    AlertTriangle,
    Award,
} from "lucide-react"

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"

import {
    AppButton,
} from "@/components/ui/app-button"


type Props = {

    open: boolean

    onOpenChange: (open: boolean) => void

    onConfirm: () => void

    students: {
        id: string
        nome: string
    }[]

    templateName: string

    issueDate: string

    includeSignatures: boolean

    loading: boolean

}


function formatDate(value: string) {

    const [year, month, day] =
        value.split("-")

    return `${day}/${month}/${year}`

}


export function CertificateConfirmDialog({

    open,

    onOpenChange,

    onConfirm,

    students,

    templateName,

    issueDate,

    includeSignatures,

    loading,

}: Props) {

    const [confirmed, setConfirmed] =
        useState(false)


    function handleOpenChange(value: boolean) {

        if (loading) return

        setConfirmed(false)

        onOpenChange(value)

    }


    function handleConfirm() {

        if (
            !confirmed ||
            loading ||
            students.length === 0
        ) {
            return
        }

        setConfirmed(false)

        onConfirm()

    }


    return (

        <Dialog
            open={open}
            onOpenChange={handleOpenChange}
        >

            <DialogContent
                className="
                    flex
                    max-h-[90dvh]
                    w-[calc(100%-24px)]
                    max-w-lg
                    flex-col
                    gap-0
                    overflow-hidden
                    rounded-[10px]
                    p-0
                "
                onEscapeKeyDown={(event) => {

                    if (loading) {
                        event.preventDefault()
                    }

                }}
                onInteractOutside={(event) => {

                    if (loading) {
                        event.preventDefault()
                    }

                }}
            >

                {/* CABEÇALHO */}

                <DialogHeader className="
                    shrink-0
                    border-b
                    p-4
                    text-left
                ">

                    <div className="
                        flex
                        items-center
                        gap-3
                        pr-6
                    ">

                        <div className="
                            flex
                            size-10
                            shrink-0
                            items-center
                            justify-center
                            rounded-lg
                            bg-amber-500/10
                        ">

                            <ShieldAlert className="
                                size-5
                                text-amber-500
                            " />

                        </div>

                        <div>

                            <DialogTitle>

                                Confirmar emissão oficial

                            </DialogTitle>

                            <DialogDescription className="
                                mt-1
                                text-xs
                            ">

                                Confira os dados antes
                                de continuar.

                            </DialogDescription>

                        </div>

                    </div>

                </DialogHeader>


                {/* CONTEÚDO */}

                <div className="
                    min-h-0
                    flex-1
                    space-y-4
                    overflow-y-auto
                    p-4
                ">

                    {/* RESUMO */}

                    <div className="
                        space-y-3
                        rounded-lg
                        border
                        p-3
                        text-sm
                    ">

                        <div className="
                            flex
                            justify-between
                            gap-3
                        ">

                            <span className="text-muted-foreground">

                                Modelo

                            </span>

                            <span className="
                                text-right
                                font-medium
                            ">

                                {templateName}

                            </span>

                        </div>

                        <div className="flex justify-between">

                            <span className="text-muted-foreground">

                                Data de emissão

                            </span>

                            <span className="font-medium">

                                {formatDate(issueDate)}

                            </span>

                        </div>

                        <div className="flex justify-between">

                            <span className="text-muted-foreground">

                                Certificados

                            </span>

                            <span className="font-medium">

                                {students.length}

                            </span>

                        </div>

                        <div className="flex justify-between">

                            <span className="text-muted-foreground">

                                Assinaturas

                            </span>

                            <span className="font-medium">

                                {includeSignatures
                                    ? "Incluídas"
                                    : "Não incluídas"
                                }

                            </span>

                        </div>

                    </div>


                    {/* ALUNOS */}

                    <div className="space-y-2">

                        <p className="text-sm font-medium">

                            Alunos selecionados

                        </p>

                        <div className="
                            max-h-40
                            overflow-y-auto
                            rounded-lg
                            border
                        ">

                            {students.map((student) => (

                                <div
                                    key={student.id}
                                    className="
                                        break-words
                                        border-b
                                        px-3
                                        py-2.5
                                        text-sm
                                        last:border-b-0
                                    "
                                >

                                    {student.nome}

                                </div>

                            ))}

                        </div>

                    </div>


                    {/* AVISO */}

                    <div className="
                        flex
                        items-start
                        gap-3
                        rounded-lg
                        border
                        border-amber-500/20
                        bg-amber-500/5
                        p-3
                    ">

                        <AlertTriangle className="
                            mt-0.5
                            size-5
                            shrink-0
                            text-amber-500
                        " />

                        <p className="
                            text-xs
                            leading-relaxed
                        ">

                            Esta operação criará registros
                            oficiais no sistema. Para
                            realizar testes, utilize a
                            aba Pré-visualizar.

                        </p>

                    </div>


                    {/* CONFIRMAÇÃO */}

                    <label className="
                        flex
                        cursor-pointer
                        items-start
                        gap-3
                        text-sm
                    ">

                        <input
                            type="checkbox"
                            checked={confirmed}
                            disabled={loading}
                            className="mt-1 size-4 shrink-0"
                            onChange={(event) =>

                                setConfirmed(
                                    event.target.checked
                                )

                            }
                        />

                        Confirmo a emissão oficial dos
                        certificados para os alunos
                        selecionados.

                    </label>

                </div>


                {/* RODAPÉ */}

                <DialogFooter className="
                    grid
                    shrink-0
                    grid-cols-2
                    gap-2
                    border-t
                    p-4
                    sm:grid
                    sm:space-x-0
                ">

                    <AppButton
                        type="button"
                        variant="secondary"
                        disabled={loading}
                        className="h-11 w-full"
                        onClick={() =>
                            handleOpenChange(false)
                        }
                    >

                        Cancelar

                    </AppButton>

                    <AppButton
                        type="button"
                        disabled={
                            !confirmed ||
                            loading ||
                            students.length === 0
                        }
                        loading={loading}
                        className="h-11 w-full"
                        onClick={handleConfirm}
                    >

                        <Award className="size-4" />

                        Emitir

                    </AppButton>

                </DialogFooter>

            </DialogContent>

        </Dialog>

    )

}