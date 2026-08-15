import type { Metadata } from "next"

import { baseUrl } from "@/config/constants"
import { routing } from "@/i18n/routing"
import prisma from "@/lib/prisma"

import ExpressionDetailClient from "./ExpressionDetailClient"

type PageParams = Promise<{ id: string; locale: string }>

function expressionUrl(locale: string, id: string): string {
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`
  return `${baseUrl}${prefix}/expressions/${id}`
}

export async function generateMetadata({
  params,
}: {
  params: PageParams
}): Promise<Metadata> {
  const { id, locale } = await params

  const expression = await prisma.expression.findUnique({
    where: { id },
    select: { title: true, definition: true },
  })

  if (!expression) {
    return { title: "Expression not found" }
  }

  const title = expression.title
  const description = expression.definition
    ? expression.definition.slice(0, 160)
    : `${title} — Swiss dialect expression on Dialektli`

  const canonicalUrl = expressionUrl(locale, id)

  const alternates: Record<string, string> = {
    "x-default": expressionUrl(routing.defaultLocale, id),
  }
  for (const l of routing.locales) {
    alternates[l] = expressionUrl(l, id)
  }

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: alternates,
    },
    openGraph: {
      title: `${title} | Dialektli`,
      description,
      type: "article",
      url: canonicalUrl,
      images: [
        {
          url: `${baseUrl}/assets/dialektli_logo.svg`,
          width: 1200,
          height: 630,
          alt: "Dialektli Logo",
        },
      ],
    },
    twitter: {
      card: "summary",
      title: `${title} | Dialektli`,
      description,
      images: [`${baseUrl}/assets/dialektli_logo.svg`],
    },
  }
}

export default async function ExpressionDetailPage({
  params,
}: {
  params: PageParams
}) {
  const { id, locale } = await params

  const expression = await prisma.expression.findUnique({
    where: { id },
    select: { title: true, definition: true },
  })

  const jsonLd = expression
    ? JSON.stringify({
        "@context": "https://schema.org",
        "@type": "DefinedTerm",
        name: expression.title,
        description: expression.definition ?? undefined,
        url: expressionUrl(locale, id),
        inDefinedTermSet: {
          "@type": "DefinedTermSet",
          name: "Dialektli",
          url: baseUrl,
        },
        inLanguage: "de-CH",
      })
    : null

  return (
    <>
      {jsonLd && (
        <script
          id="json-ld-expression"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
      )}
      <ExpressionDetailClient expressionId={id} />
    </>
  )
}
