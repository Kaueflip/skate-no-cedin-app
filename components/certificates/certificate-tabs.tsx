"use client"

import {
    useState,
} from "react"

import {
    Eye,
    Award,
    History,
    Info,
    ShieldCheck,
} from "lucide-react"

import {
    CertificateGenerator,
} from "./certificate-generator"

import {
    CertificateIssuer,
} from "./certificate-issuer"

import type {
    CertificateStudent,
    CertificateTemplateOption,
} from "@/types/certificate"

import {
    CertificateHistory,
} from "./certificate-history"


type CertificateTab =
    | "preview"
    | "issue"
    | "history"


type Props = {

    students: CertificateStudent[]

    templates: CertificateTemplateOption[]

    signaturesReady: boolean

    today: string

}


const tabs = [

    {
        id: "preview",
        label: "Pré-visualizar",
        icon: Eye,
    },

    {
        id: "issue",
        label: "Emitir",
        icon: Award,
    },

    {
        id: "history",
        label: "Histórico",
        icon: History,
    },

] as const


export function CertificateTabs({

    students,

    templates,

    signaturesReady,

    today,

}: Props) {

    const [activeTab, setActiveTab] =
        useState<CertificateTab>("preview")


    return (

        <div className="min-w-0 space-y-4">

            {/* NAVEGAÇÃO */}

            <nav
                aria-label="Módulo de certificados"
                className="
                    grid
                    grid-cols-3
                    gap-1
                    rounded-[10px]
                    border
                    border-border
                    bg-muted/30
                    p-1
                "
            >

                {tabs.map((tab) => {

                    const Icon = tab.icon

                    const active =
                        activeTab === tab.id

                    return (

                        <button
                            key={tab.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                                setActiveTab(tab.id)
                            }
                            className={`
                                flex
                                min-h-12
                                min-w-0
                                items-center
                                justify-center
                                gap-1.5
                                rounded-lg
                                px-2
                                py-2
                                text-xs
                                font-medium
                                transition-colors

                                sm:text-sm

                                ${active

                                    ? "bg-background text-foreground shadow-sm"

                                    : "text-muted-foreground hover:text-foreground"
                                }
                            `}
                        >

                            <Icon className="size-4 shrink-0" />

                            <span>
                                {tab.label}
                            </span>

                        </button>

                    )

                })}

            </nav>


            {/* PRÉ-VISUALIZAÇÃO */}

            {activeTab === "preview" && (

                <div className="space-y-3">

                    <div className="
                        flex
                        items-start
                        gap-3
                        rounded-[10px]
                        border
                        border-blue-500/20
                        bg-blue-500/5
                        p-3
                    ">

                        <Info className="
                            mt-0.5
                            size-5
                            shrink-0
                            text-blue-500
                        " />

                        <div className="space-y-1">

                            <p className="text-sm font-medium">
                                Ambiente de testes
                            </p>

                            <p className="
                                text-xs
                                leading-relaxed
                                text-muted-foreground
                            ">
                                Utilize esta área para conferir
                                o design e testar os campos
                                do certificado. Nenhum registro
                                oficial será criado.
                            </p>

                        </div>

                    </div>

                    <CertificateGenerator />

                </div>

            )}


            {/* EMISSÃO OFICIAL */}

            {activeTab === "issue" && (

                <div className="space-y-3">

                    <div className="
                        flex
                        items-start
                        gap-3
                        rounded-[10px]
                        border
                        border-amber-500/20
                        bg-amber-500/5
                        p-3
                    ">

                        <ShieldCheck className="
                            mt-0.5
                            size-5
                            shrink-0
                            text-amber-500
                        " />

                        <div className="space-y-1">

                            <p className="text-sm font-medium">
                                Emissão oficial
                            </p>

                            <p className="
                                text-xs
                                leading-relaxed
                                text-muted-foreground
                            ">
                                Os documentos gerados nesta
                                área serão registrados no
                                histórico e armazenados
                                no sistema.
                            </p>

                        </div>

                    </div>

                    <CertificateIssuer
                        students={students}
                        templates={templates}
                        signaturesReady={signaturesReady}
                        today={today}
                    />

                </div>

            )}


            {/* HISTÓRICO */}

            {activeTab === "history" && (

                <CertificateHistory />

            )}

        </div>

    )

}