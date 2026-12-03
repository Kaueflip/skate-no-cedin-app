"use client"

import { useState } from "react"

import {

    ShieldAlert,

    AlertTriangle,

} from "lucide-react"

import { toast } from "sonner"

import {

    Dialog,

    DialogContent,

    DialogHeader,

    DialogTitle,

    DialogDescription,

    DialogFooter,

} from "@/components/ui/dialog"

import { Textarea } from "@/components/ui/textarea"

import { Label } from "@/components/ui/label"

import { AppButton } from "@/components/ui/app-button"

import type {

    CertificateHistoryItem,

} from "@/types/certificate"


type Props = {

    certificate: CertificateHistoryItem

    open: boolean

    onOpenChange: (open: boolean) => void

    onRevoked: () => void

}


export function CertificateRevokeDialog({

    certificate,

    open,

    onOpenChange,

    onRevoked,

}: Props) {

    const [reason, setReason] =
        useState("")

    const [confirmed, setConfirmed] =
        useState(false)

    const [loading, setLoading] =
        useState(false)


    function handleClose(value: boolean) {

        if (loading) return

        if (!value) {

            setReason("")

            setConfirmed(false)

        }

        onOpenChange(value)

    }


    async function handleRevoke() {

        if (

            loading ||

            !confirmed ||

            reason.trim().length < 10 ||

            reason.length > 500

        ) return


        setLoading(true)

        try {

            const response = await fetch(

                "/api/certificates/revoke",

                {

                    method: "POST",

                    headers: {

                        "Content-Type": "application/json",

                    },

                    body: JSON.stringify({

                        certificateId: certificate.id,

                        reason: reason.trim(),

                    }),

                }

            )

            const result =
                await response.json()

            if (!response.ok) {

                throw new Error(

                    result.error ||

                    "Não foi possível revogar o certificado."

                )

            }

            toast.success(
                "Certificado revogado com sucesso."
            )

            setReason("")

            setConfirmed(false)

            onOpenChange(false)

            onRevoked()

        } catch (error: unknown) {

            toast.error(

                error instanceof Error

                    ? error.message

                    : "Erro ao revogar certificado."

            )

        } finally {

            setLoading(false)

        }

    }


    return (

        <Dialog

            open={open}

            onOpenChange={handleClose}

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
                            bg-destructive/10
                        ">

                            <ShieldAlert className="
                                size-5
                                text-destructive
                            " />

                        </div>

                        <div>

                            <DialogTitle>

                                Revogar certificado

                            </DialogTitle>

                            <DialogDescription>

                                Esta operação não pode
                                ser desfeita.

                            </DialogDescription>

                        </div>

                    </div>

                </DialogHeader>


                <div className="
                    min-h-0
                    flex-1
                    space-y-4
                    overflow-y-auto
                    p-4
                ">

                    <div className="
                        space-y-1
                        rounded-lg
                        border
                        p-3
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

                            Certificado de participação
                            {" · "}
                            {certificate.ano_projeto}

                        </p>

                    </div>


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
                            size-5
                            shrink-0
                            text-amber-500
                        " />

                        <p className="
                            text-xs
                            leading-relaxed
                        ">

                            O certificado permanecerá
                            no histórico, mas não poderá
                            mais ser baixado pelo módulo.
                            Cópias anteriores não serão
                            alteradas automaticamente.

                        </p>

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor="revoke-reason">

                            Motivo da revogação

                        </Label>

                        <Textarea

                            id="revoke-reason"

                            value={reason}

                            disabled={loading}

                            maxLength={500}

                            rows={4}

                            className="text-base md:text-sm"

                            placeholder="Informe a justificativa..."

                            onChange={(event) =>

                                setReason(event.target.value)

                            }

                        />

                        <p className="
                            text-right
                            text-xs
                            text-muted-foreground
                        ">

                            {reason.length}/500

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

                            checked={confirmed}

                            disabled={loading}

                            className="mt-1 size-4 shrink-0"

                            onChange={(event) =>

                                setConfirmed(
                                    event.target.checked
                                )

                            }

                        />

                        Confirmo a revogação
                        deste certificado.

                    </label>

                </div>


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
                            handleClose(false)
                        }

                    >

                        Cancelar

                    </AppButton>

                    <AppButton
                        type="button"
                        variant="secondary"
                        loading={loading}
                        disabled={
                            loading ||
                            !confirmed ||
                            reason.trim().length < 10
                        }
                        className="
        h-11
        w-full
        border-destructive/30
        bg-destructive/10
        text-destructive
        hover:bg-destructive/20
    "
                        onClick={handleRevoke}
                    >
                        Revogar
                    </AppButton>

                </DialogFooter>

            </DialogContent>

        </Dialog>

    )

}