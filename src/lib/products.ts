import type { PhotoId } from './photos'

export type Category = 'Crochê' | 'Bolsas' | 'Calçados' | 'Brasil'
export const CATEGORIES: Category[] = ['Crochê', 'Bolsas', 'Calçados', 'Brasil']

export interface Shot {
  photo: PhotoId
  /** Nome da cor ou do ângulo, mostrado no seletor da peça. */
  label: string
}

export interface Product {
  id: string
  name: string
  category: Category
  description: string
  shots: Shot[]
  /**
   * Preço em reais. Enquanto for null, o site mostra "Preço sob consulta".
   * Exemplo: price: 189.9
   */
  price: number | null
}

export const formatPrice = (price: number | null) =>
  price === null
    ? 'Preço sob consulta'
    : price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** Nomes conforme as legendas de @zavina_brand. */
export const products: Product[] = [
  {
    id: 'cropped-lua-terracota', name: 'Cropped Lua terracota', category: 'Crochê', price: null,
    description: 'Um ombro só, com pérolas e medalhas douradas presas uma a uma na trama.',
    shots: [
      { photo: 'cropped-lua-terracota', label: 'Frente' },
      { photo: 'cropped-lua-terracota-detalhe', label: 'Detalhe' },
      { photo: 'cropped-lua-terracota-espelho', label: 'Costas' },
    ],
  },
  {
    id: 'cropped-lua', name: 'Cropped Lua', category: 'Crochê', price: null,
    description: 'Tomara que caia off white, salpicado de pérolas e pingentes.',
    shots: [{ photo: 'cropped-lua-off-white', label: 'Off white' }],
  },
  {
    id: 'cropped-lua-assimetrico', name: 'Cropped Lua assimétrico', category: 'Crochê', price: null,
    description: 'Off white, de um ombro só, com a barra em ponta.',
    shots: [{ photo: 'cropped-lua-assimetrico', label: 'Off white' }],
  },
  {
    id: 'cropped-franjas', name: 'Cropped Franjas', category: 'Crochê', price: null,
    description: 'Em fio Encanto off white. As franjas acompanham cada movimento.',
    shots: [
      { photo: 'cropped-franjas-off-white', label: 'De perto' },
      { photo: 'cropped-franjas-noite', label: 'No look' },
    ],
  },
  {
    id: 'top-multiuso', name: 'Top Multiúso', category: 'Crochê', price: null,
    description: 'Uma peça, várias formas de usar. Franjas longas e amarração no pescoço.',
    shots: [
      { photo: 'top-multiuso-amarelo', label: 'Amarelo' },
      { photo: 'top-multiuso-off-white', label: 'Off white' },
    ],
  },
  {
    id: 'saia-paraiso-tropical', name: 'Saia Paraíso Tropical', category: 'Crochê', price: null,
    description: 'Listras em vermelho, laranja, café e branco, com fios soltos pela saia.',
    shots: [
      { photo: 'saia-paraiso-tropical', label: 'No corpo' },
      { photo: 'saia-paraiso-tropical-plana', label: 'Aberta' },
    ],
  },
  {
    id: 'cropped-fio-de-ouro', name: 'Cropped Fio de Ouro', category: 'Crochê', price: null,
    description: 'Busto verde e franja dourada com brilho.',
    shots: [{ photo: 'cropped-fio-de-ouro', label: 'Verde e dourado' }],
  },
  {
    id: 'top-atena', name: 'Top Atena', category: 'Crochê', price: null,
    description: 'Metade branco, metade dourado, com alça fina.',
    shots: [{ photo: 'top-atena', label: 'Branco e dourado' }],
  },
  {
    id: 'bolsa-candy', name: 'Bolsa Candy', category: 'Bolsas', price: null,
    description: 'Amarelo suave, alça de pérolas e acabamento dourado.',
    shots: [
      { photo: 'bolsa-candy', label: 'Alça curta' },
      { photo: 'bolsa-candy-alca-longa', label: 'Alça longa' },
    ],
  },
  {
    id: 'bolsa-tote-brisa', name: 'Bolsa Tote Brisa', category: 'Bolsas', price: null,
    description: 'Crochê encorpado com alça de madeira.',
    shots: [
      { photo: 'bolsa-tote-brisa', label: 'Frente' },
      { photo: 'bolsa-tote-brisa-detalhe', label: 'Detalhe' },
    ],
  },
  {
    id: 'bag-aurora', name: 'Bag Aurora', category: 'Bolsas', price: null,
    description: 'Bolsa de ombro com ilhoses e tachas douradas. Faz par com o Tamanco Aurora.',
    shots: [
      { photo: 'bag-aurora-dourada', label: 'Dourada' },
      { photo: 'bag-aurora-cafe', label: 'Café, com o tamanco' },
    ],
  },
  {
    id: 'sandalia-lumiere', name: 'Sandália Lumière', category: 'Calçados', price: null,
    description: 'Meia-pata e salto bloco, tudo metalizado.',
    shots: [
      { photo: 'sandalia-lumiere-dourada', label: 'Gold' },
      { photo: 'sandalia-lumiere-prata', label: 'Silver' },
    ],
  },
  {
    id: 'sandalia-isis', name: 'Sandália Isis', category: 'Calçados', price: null,
    description: 'Anabela alta com tiras finas e fivela no tornozelo.',
    shots: [
      { photo: 'sandalia-isis-prata', label: 'Prata' },
      { photo: 'sandalia-isis-dupla', label: 'Prata e dourada' },
    ],
  },
  {
    id: 'scarpin-lauren', name: 'Scarpin Lauren', category: 'Calçados', price: null,
    description: 'Bico e salto dourados, com tira no tornozelo.',
    shots: [
      { photo: 'scarpin-lauren-cafe', label: 'Café' },
      { photo: 'scarpin-lauren-creme', label: 'Creme' },
    ],
  },
  {
    id: 'papete-lara', name: 'Papete Lara', category: 'Calçados', price: null,
    description: 'Plataforma de dedo com fivela dourada.',
    shots: [
      { photo: 'papete-lara-cafe', label: 'Café' },
      { photo: 'papete-lara-dourada', label: 'Dourada' },
    ],
  },
  {
    id: 'tamanco-serena', name: 'Tamanco Serena', category: 'Calçados', price: null,
    description: 'Bico fino dourado e salto médio.',
    shots: [
      { photo: 'tamanco-serena-cafe', label: 'Café' },
      { photo: 'tamanco-serena-creme', label: 'Creme' },
    ],
  },
  {
    id: 'tamanco-suzana', name: 'Tamanco Suzana', category: 'Calçados', price: null,
    description: 'Tiras cruzadas, bico quadrado e salto baixo.',
    shots: [
      { photo: 'tamanco-suzana-creme', label: 'Creme' },
      { photo: 'tamanco-suzana-cafe', label: 'Café' },
    ],
  },
  {
    id: 'sandalia-margot', name: 'Sandália Margot', category: 'Calçados', price: null,
    description: 'Tiras cruzadas em café, bico dourado e salto bloco.',
    shots: [{ photo: 'sandalia-margot', label: 'Café' }],
  },
  {
    id: 'tamanco-leah', name: 'Tamanco Leah', category: 'Calçados', price: null,
    description: 'Anabela de 9 cm em corino e verniz. A forma é pequena.',
    shots: [{ photo: 'tamanco-leah', label: 'Creme' }],
  },
  {
    id: 'tamanco-michele', name: 'Tamanco Michele', category: 'Calçados', price: null,
    description: 'Fivela grande, salto bloco baixo.',
    shots: [{ photo: 'tamanco-michele', label: 'Creme' }],
  },
  {
    id: 'tamanco-louise', name: 'Tamanco Louise', category: 'Calçados', price: null,
    description: 'Bico quadrado e salto fino, em off white.',
    shots: [{ photo: 'tamanco-louise', label: 'Off white' }],
  },
  {
    id: 'tamanco-laura', name: 'Tamanco Laura', category: 'Calçados', price: null,
    description: 'Anabela de dedo em café.',
    shots: [{ photo: 'tamanco-laura', label: 'Café' }],
  },
  {
    id: 'rasteira-larissa', name: 'Rasteira Larissa', category: 'Calçados', price: null,
    description: 'Rasteira off white com detalhe dourado.',
    shots: [{ photo: 'rasteira-larissa', label: 'Off white' }],
  },
  {
    id: 'conjunto-bandeira', name: 'Conjunto Bandeira', category: 'Brasil', price: null,
    description: 'Cropped bandeira com saia de franjas em camadas.',
    shots: [
      { photo: 'conjunto-bandeira', label: 'Frente' },
      { photo: 'conjunto-bandeira-costas', label: 'Costas' },
    ],
  },
  {
    id: 'saia-paraiso-brasil', name: 'Saia Paraíso Tropical Brasil', category: 'Brasil', price: null,
    description: 'A saia listrada em verde, amarelo, azul e branco.',
    shots: [{ photo: 'saia-paraiso-tropical-brasil', label: 'No corpo' }],
  },
  {
    id: 'cropped-encanto-brasil', name: 'Cropped Encanto Brasil', category: 'Brasil', price: null,
    description: 'Busto bandeira, franjas brancas e costas trançadas.',
    shots: [{ photo: 'cropped-encanto-brasil', label: 'Frente e costas' }],
  },
  {
    id: 'top-verde-brasil', name: 'Top Verde Brasil', category: 'Brasil', price: null,
    description: 'Um ombro só, em listras verdes, amarelas e azuis.',
    shots: [{ photo: 'top-verde-brasil', label: 'No corpo' }],
  },
  {
    id: 'bandana-bandeira', name: 'Bandana Bandeira', category: 'Brasil', price: null,
    description: 'Na cabeça, no pescoço ou amarrada na cintura.',
    shots: [{ photo: 'bandana-bandeira', label: 'Na cintura' }],
  },
  {
    id: 'bandana-plataforma', name: 'Bandana + plataforma', category: 'Brasil', price: null,
    description: 'A Bandana Bandeira com uma plataforma de tira transparente.',
    shots: [
      { photo: 'bandana-plataforma-natural', label: 'Natural' },
      { photo: 'bandana-plataforma-dourada', label: 'Dourada' },
    ],
  },
  {
    id: 'vestido-infantil', name: 'Vestido infantil Paraíso Tropical', category: 'Brasil', price: null,
    description: 'Corpo em crochê listrado e saia de tule amarelo.',
    shots: [{ photo: 'vestido-infantil-paraiso-tropical', label: 'Frente' }],
  },
]

export const byId = (id: string) => products.find((p) => p.id === id)!
