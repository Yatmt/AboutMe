/**
 * Gate crypto — everything that decides whether an answer is right.
 *
 * Shared by the browser (`src/scripts/gate.ts`) and by the Node tooling:
 * `scripts/seal.mjs` imports this very file (Node 24 strips the types natively).
 * One implementation means the KDF parameters cannot drift between the page
 * that decrypts and the script that sealed.
 */

export const KDF = {
  name: 'PBKDF2',
  hash: 'SHA-256',
  iterations: 210000,
  salt: 'about.yatmt.site/g/v1',
} as const

/**
 * Additional authenticated data. Bump it and every sealed payload has to be
 * re-sealed — which is the point: it is the one field that makes a stale
 * ciphertext fail loudly instead of decrypting into something from an older
 * draft of the text.
 */
export const AAD = 'seal.v1'

const enc = new TextEncoder()
const dec = new TextDecoder('utf-8', { fatal: true })

export interface Sealed {
  v: number
  kdf: { name: string; hash: string; iterations: number; salt: string }
  cipher: string
  iv: string
  aad: string
  ct: string
}

/**
 * Answers are typed by hand, so fold everything a keyboard adds by accident:
 * surrounding space, doubled spaces, full-width punctuation (NFKC), and case.
 */
export const normalize = (input: string): string =>
  input.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()

/** For designations (S—04): drop everything that is not a letter or a digit. */
export const normalizeToken = (input: string): string =>
  input.normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '')

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(text))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

export const bytesToB64 = (bytes: Uint8Array): string =>
  btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))

/* Built over an explicit ArrayBuffer rather than `Uint8Array.from`: under the
   current lib the latter widens to `Uint8Array<ArrayBufferLike>`, which
   WebCrypto's `BufferSource` parameters refuse. Inference here yields
   `Uint8Array<ArrayBuffer>` and the call sites stay clean. */
export const b64ToBytes = (text: string) => {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** Base64 back to text, or null when the bytes are not valid UTF-8. */
export function decodeBase64Text(text: string): string | null {
  try {
    return dec.decode(b64ToBytes(text))
  } catch {
    return null
  }
}

/**
 * The door. A path segment that is Base64 of something short and printable.
 *
 * The pathname is attacker-controlled, so this is deliberately strict: a
 * whitelisted alphabet, a length cap, valid UTF-8, no control characters, and
 * a round-trip re-encode. Whatever it returns gets written to the page with
 * `textContent` and never as markup.
 */
export function decodePathToken(
  pathname: string,
  maxLength = 48
): { encoded: string; decoded: string } | null {
  let raw: string
  try {
    raw = decodeURIComponent(pathname.replace(/^\/+|\/+$/g, ''))
  } catch {
    return null
  }
  if (!/^[A-Za-z0-9+/=_-]{4,64}$/.test(raw)) return null

  const base64 = raw.replace(/-/g, '+').replace(/_/g, '/')
  const full = base64 + '='.repeat((4 - (base64.length % 4)) % 4)

  let decoded: string
  try {
    decoded = dec.decode(b64ToBytes(full))
  } catch {
    return null
  }
  if (!decoded || decoded.length > maxLength) return null
  if (/[\u0000-\u001F\u007F]/.test(decoded)) return null
  /* and it has to round-trip, so the page never echoes something the encoder
     would not have produced */
  if (bytesToB64(enc.encode(decoded)).replace(/=+$/, '') !== full.replace(/=+$/, '')) return null

  return { encoded: raw, decoded }
}

/**
 * The seal key: value + representation + operation, in that order, separated by
 * NUL so that no concatenation of the three can collide with another reading of
 * the same three fields.
 */
export async function deriveKey(
  value: string,
  representation: string,
  operation: string,
  usages: KeyUsage[] = ['decrypt']
): Promise<CryptoKey> {
  const password = [normalize(value), normalize(representation), normalize(operation)].join('\u0000')
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(KDF.salt),
      iterations: KDF.iterations,
      hash: KDF.hash,
    },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    usages
  )
}

/** Decrypt the sealed document. Throws when the three fields are not the three. */
export async function openSeal(
  sealed: Sealed,
  value: string,
  representation: string,
  operation: string
): Promise<string> {
  const key = await deriveKey(value, representation, operation)
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64ToBytes(sealed.iv), additionalData: enc.encode(sealed.aad) },
    key,
    b64ToBytes(sealed.ct)
  )
  return new TextDecoder().decode(plain)
}

/** True when this document can do the cryptography at all. */
export const canDecrypt = (): boolean =>
  typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined'