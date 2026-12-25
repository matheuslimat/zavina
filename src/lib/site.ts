export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.zavina.com.br'
export const INSTAGRAM = 'https://www.instagram.com/zavina_brand/'
/** Mesmo número publicado na bio do Instagram da marca. */
export const WHATSAPP = '5583999190391'
export const WHATSAPP_LABEL = '(83) 99919-0391'
export const MAPS =
  'https://www.google.com/maps/search/Rua+Cantidiano+de+Andrade+790+Catol%C3%A9+do+Rocha+PB'

export const waLink = (text = 'Olá! Vim pelo site e quero conhecer as peças da Zavina.') =>
  `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`
