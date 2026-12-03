import {

    Users,

    FileCheck,

    Award,

    CheckSquare,

} from "lucide-react"

import {

    GlassCard,

} from "@/components/ui/glass-card"


type Props = {

    total: number

    issued: number

    available: number

    selected: number

    loading: boolean

    error: boolean

}


export function CertificateIssuerStats({

    total,

    issued,

    available,

    selected,

    loading,

    error,

}: Props) {

    const cards = [

        {

            label: "Alunos ativos",

            value: total,

            icon: Users,

            requiresStatus: false,

        },

        {

            label: "Já certificados",

            value: issued,

            icon: FileCheck,

            requiresStatus: true,

        },

        {

            label: "Disponíveis",

            value: available,

            icon: Award,

            requiresStatus: true,

        },

        {

            label: "Selecionados",

            value: selected,

            icon: CheckSquare,

            requiresStatus: true,

        },

    ]


    return (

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

                            {

                                card.requiresStatus &&
                                    (loading || error)

                                    ? "—"

                                    : card.value

                            }

                        </p>

                    </GlassCard>

                )

            })}

        </div>

    )

}