import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import Abertura from '@/components/sections/Abertura'
import Franjas from '@/components/sections/Franjas'
import Destaques from '@/components/sections/Destaques'
import SobMedida from '@/components/sections/SobMedida'
import Calcados from '@/components/sections/Calcados'
import Catalogo from '@/components/sections/Catalogo'
import Fundadora from '@/components/sections/Fundadora'
import Contato from '@/components/sections/Contato'
import { ProductProvider } from '@/components/ui/ProductDialog'
import { SITE_URL } from '@/lib/site'

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'LocalBusiness',
      '@id': `${SITE_URL}/#business`,
      name: 'Zavina Brand',
      description:
        'Croppeds, saias e bolsas em crochê feitos à mão, além de sandálias e tamancos. Encomendas sob medida e envio para todo o Brasil.',
      url: SITE_URL,
      telephone: '+5583999190391',
      image: `${SITE_URL}/images/og.jpg`,
      logo: `${SITE_URL}/icon.svg`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Campina Grande',
        addressRegion: 'PB',
        addressCountry: 'BR',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: -7.2041,
        longitude: -35.8815,
      },
      sameAs: ['https://www.instagram.com/zavina_brand/'],
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '09:00',
          closes: '18:00',
        },
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: 'Saturday',
          opens: '09:00',
          closes: '14:00',
        },
      ],
      priceRange: '$$',
      currenciesAccepted: 'BRL',
      paymentAccepted: 'PIX, transferência bancária',
      areaServed: {
        '@type': 'Country',
        name: 'Brasil',
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'Zavina Brand',
      inLanguage: 'pt-BR',
      publisher: { '@id': `${SITE_URL}/#business` },
    },
  ],
}

export default function Home() {
  return (
    <ProductProvider>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a href="#lua" className="fixed left-4 top-3 z-50 -translate-y-20 rounded-full bg-white px-5 py-2 text-vinho focus:translate-y-0">
        Pular para as peças
      </a>
      <div id="topo" />
      <Navbar />
      <main>
        <Abertura />
        <Franjas />
        <Destaques />
        <SobMedida />
        <Calcados />
        <Catalogo />
        <Fundadora />
        <Contato />
      </main>
      <Footer />
    </ProductProvider>
  )
}
