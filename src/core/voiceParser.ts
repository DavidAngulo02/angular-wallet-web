import type { GeneralCategory } from '../types/wallet'

export interface LaundryParsedItem {
  pileKeyword: string
  garmentKeyword: string
  qty: number
}

export type ParsedVoiceCommand =
  | { type: 'general'; category: GeneralCategory; amount: number; note: string }
  | { type: 'koox_ride'; isFreeTransfer: boolean }
  | { type: 'koox_recharge'; amount: number; place: string }
  | { type: 'laundry'; items: LaundryParsedItem[] }
  | { type: 'unknown'; rawText: string }

const NUMBER_WORDS: Record<string, number> = {
  un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5,
  seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11,
  doce: 12, trece: 13, catorce: 14, quince: 15, veinte: 20,
  veinticinco: 25, treinta: 30, cuarenta: 40, cincuenta: 50,
  sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100,
  ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400,
  quinientos: 500, mil: 1000,
}

const GARMENTS: [string, string][] = [
  ['polos', 'Polos'], ['polo', 'Polos'],
  ['playeras', 'Playeras'], ['playera', 'Playeras'],
  ['calcetines', 'Calcetines'], ['calcetin', 'Calcetines'],
  ['pantalones', 'Pantalones'], ['pantalon', 'Pantalones'],
  ['camisas', 'Camisas'], ['camisa', 'Camisas'],
  ['shorts', 'Shorts'], ['short', 'Shorts'],
  ['interiores', 'Ropa interior'], ['interior', 'Ropa interior'],
  ['sabanas', 'Sábanas / Toallas'], ['toallas', 'Sábanas / Toallas'], ['toalla', 'Sábanas / Toallas'],
]

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/á/g, 'a')
    .replace(/é/g, 'e')
    .replace(/í/g, 'i')
    .replace(/ó/g, 'o')
    .replace(/ú/g, 'u')
    .replace(/ñ/g, 'n')
    .replace(/\$/g, '')
    .replace(/,/g, '.')
    .trim()
}

function extractFirstNumber(text: string): number | null {
  const m = text.match(/\d+(?:\.\d+)?/)
  if (m) {
    const n = Number(m[0])
    if (Number.isFinite(n)) return n
  }
  const tokens = text.split(/\s+/)
  for (let i = 0; i < tokens.length; i++) {
    const base = NUMBER_WORDS[tokens[i]]
    if (base === undefined) continue
    if (i + 2 < tokens.length && tokens[i + 1] === 'y') {
      const extra = NUMBER_WORDS[tokens[i + 2]] ?? 0
      return base + extra
    }
    return base
  }
  return null
}

/**
 * Offline Spanish quick-text / dictation parser ported directly from Android VoiceCommandParser.kt
 */
export function parseSpanishCommand(rawInput: string): ParsedVoiceCommand {
  const text = normalize(rawInput)
  if (!text) return { type: 'unknown', rawText: rawInput }

  if (GARMENTS.some(([kw]) => text.includes(kw))) {
    const segments = text.split(/\s+y\s+|\s*;\s*|\.\s+/)
    const items: LaundryParsedItem[] = []
    let lastPile = text.includes('monton 1') ? 'Montón 1' : text.includes('monton 2') ? 'Montón 2' : ''
    for (const seg of segments) {
      const pile = seg.includes('monton 1') ? 'Montón 1' : seg.includes('monton 2') ? 'Montón 2' : lastPile
      lastPile = pile
      const matchGarment = GARMENTS.find(([kw]) => seg.includes(kw))
      const segWithoutPile = seg.replace(/monton\s+(\d+|uno|dos|tres|cuatro)/g, '')
      const qty = Math.trunc(extractFirstNumber(segWithoutPile) ?? 0)
      if (matchGarment && qty > 0) {
        items.push({ pileKeyword: pile, garmentKeyword: matchGarment[1], qty })
      }
    }
    if (items.length > 0) {
      return { type: 'laundry', items }
    }
  }

  if (
    text.includes('koox') ||
    text.includes('coox') ||
    text.includes('ko ox') ||
    text.includes('camion') ||
    text.includes('transbordo')
  ) {
    if (text.includes('recarga')) {
      const amount = extractFirstNumber(text) ?? 50
      const place = text.includes('willy')
        ? 'Súper Willys'
        : text.includes('oxxo')
          ? 'OXXO'
          : 'Dunosusa'
      return { type: 'koox_recharge', amount, place }
    }
    if (text.includes('transbordo')) {
      return { type: 'koox_ride', isFreeTransfer: true }
    }
    return { type: 'koox_ride', isFreeTransfer: false }
  }

  const amount = extractFirstNumber(text)
  const cat: GeneralCategory | null = text.includes('oxxo')
    ? 'OXXO'
    : text.includes('super') || text.includes('chedraui') || text.includes('willy') || text.includes('bodega') || text.includes('despensa')
      ? 'SUPER'
      : text.includes('cena') || text.includes('taco') || text.includes('panucho') || text.includes('hamburguesa') || text.includes('pizza')
        ? 'CENAS'
        : text.includes('tiend') || text.includes('abarrot') || text.includes('garraf') || text.includes('tortill')
          ? 'TIENDITA'
          : null

  if (cat && amount && amount > 0) {
    return { type: 'general', category: cat, amount, note: rawInput.trim() }
  }
  if (amount && amount > 0) {
    return { type: 'general', category: 'TIENDITA', amount, note: rawInput.trim() }
  }
  return { type: 'unknown', rawText: rawInput }
}
