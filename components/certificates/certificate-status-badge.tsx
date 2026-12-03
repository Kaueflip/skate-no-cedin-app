import {

    CheckCircle2,

    Clock,

    AlertCircle,

    Ban,

    Award,

} from "lucide-react"

import type {

    StudentCertificateStatus,

} from "@/types/certificate"

import {

    getCertificateStatusLabel,

} from "@/lib/certificate-status"


type Props = {

    status: StudentCertificateStatus

}


const statusConfig = {

    disponivel: {

        icon: Award,

        className:
            "border-border bg-muted/40 text-muted-foreground",

    },

    emitido: {

        icon: CheckCircle2,

        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",

    },

    processando: {

        icon: Clock,

        className:
            "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",

    },

    revogado: {

        icon: Ban,

        className:
            "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400",

    },

    falha: {

        icon: AlertCircle,

        className:
            "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",

    },

}


export function CertificateStatusBadge({

    status,

}: Props) {

    const config = statusConfig[status]

    const Icon = config.icon

    return (

        <span className={`
            inline-flex
            max-w-full
            items-center
            gap-1.5
            rounded-md
            border
            px-2
            py-1
            text-[11px]
            font-medium

            ${config.className}
        `}>

            <Icon className="size-3 shrink-0" />

            <span>

                {getCertificateStatusLabel(status)}

            </span>

        </span>

    )

}