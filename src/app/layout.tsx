import type { Metadata, Viewport } from 'next'

import localFont from 'next/font/local'
import { SITE_URL } from '@/lib/site'
import './globals.css'

const sans = localFont({
  src: [
    { path: '../fonts/alegreya-sans-400.woff2', weight: '400' },
    { path: '../fonts/alegreya-sans-500.woff2', weight: '500' },
    { path: '../fonts/alegreya-sans-700.woff2', weight: '700' },
  ],
  variable: '--font-sans',
  display: 'swap',
})
// A mesma letra da plaquinha e da etiqueta das peças
const marca = localFont({ src: '../fonts/marcellus.woff2', weight: '400', variable: '--font-marca', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: 'Zavina: crochê feito à mão, bolsas e calçados',
    template: '%s | Zavina',
  },

  description:
    'Croppeds, saias e bolsas em crochê feitos à mão em Campina Grande, na Paraíba, além de sandálias e tamancos. Encomendas sob medida e envio para todo o Brasil.',

  keywords: [
    'crochê artesanal', 'cropped de crochê', 'saia de crochê', 'bolsa de crochê', 'moda crochê',
    'macramê', 'crochê sob medida', 'crochê Paraíba', 'crochê Campina Grande', 'zavina brand',
  ],

  authors: [{ name: 'Zavina Brand', url: SITE_URL }],
  creator: 'Zavina Brand',

  alternates: {
    canonical: SITE_URL,
  },

  openGraph: {
    title: 'Zavina: crochê feito à mão, bolsas e calçados',
    description:
    'Croppeds, saias e bolsas em crochê feitos à mão em Campina Grande, na Paraíba, além de sandálias e tamancos. Encomendas sob medida e envio para todo o Brasil.',
    url: SITE_URL,
    siteName: 'Zavina Brand',
    locale: 'pt_BR',
    type: 'website',
    images: [
      {
        url: '/images/og.jpg',
        width: 1200,
        height: 630,
        alt: 'Detalhe do Cropped Lua terracota, com pérolas e medalhas douradas',
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',
    title: 'Zavina: crochê feito à mão, bolsas e calçados',
    description:
    'Croppeds, saias e bolsas em crochê feitos à mão em Campina Grande, na Paraíba, além de sandálias e tamancos. Encomendas sob medida e envio para todo o Brasil.',
    images: ['/images/og.jpg'],
  },

  verification: {
    google: '78LoXQf9xyta5b8r9772t8qO49_WugocZXmInGzt4Zs',
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export const viewport: Viewport = { themeColor: '#400000' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${sans.variable} ${marca.variable}`} data-scroll-behavior="smooth">
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
