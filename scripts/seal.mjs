/**
 * Seal / open the epilogue of ARCHIVE G.
 *
 *   node scripts/seal.mjs            seal .gate/epilogue.md into src/data/sealed.json
 *   node scripts/seal.mjs --open     decrypt src/data/sealed.json to stdout
 *   node scripts/seal.mjs --check    round trip + a negative case, writes nothing
 *
 * The cryptography is imported from `src/lib/gate-crypto.ts` — the same module
 * the browser uses. Node 24 strips the types, so there is exactly one
 * implementation of the KDF parameters and the two cannot drift apart.
 *
 * The plaintext and the three credentials live in `.gate/`, which is ignored.
 * The epilogue must never be committed: the SITE is public even when the
 * repository is not. Nothing here is irreplaceable — `--open` recovers the text
 * from the ciphertext, and the three credentials are design constants.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AAD, KDF, bytesToB64, deriveKey, openSeal, sha256Hex } from '../src/lib/gate-crypto.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const KEYS = join(ROOT, '.gate', 'keys.json')
const PLAIN = join(ROOT, '.gate', 'epilogue.md')
const SEALED = join(ROOT, 'src', 'data', 'sealed.json')

const enc = new TextEncoder()

function readKeys() {
  if (!existsSync(KEYS)) {
    console.error('missing ' + KEYS)
    console.error('  { "value": "...", "representation": "...", "operation": "..." }')
    process.exit(1)
  }
  const keys = JSON.parse(readFileSync(KEYS, 'utf8'))
  for (const field of ['value', 'representation', 'operation']) {
    if (typeof keys[field] !== 'string' || !keys[field].trim()) {
      console.error('keys.json: ' + field + ' must be a non-empty string')
      process.exit(1)
    }
  }
  return keys
}

async function seal(text, keys) {
  const key = await deriveKey(keys.value, keys.representation, keys.operation, ['encrypt', 'decrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: enc.encode(AAD) },
    key,
    enc.encode(text)
  )
  return {
    v: 1,
    kdf: { ...KDF },
    cipher: 'AES-GCM',
    iv: bytesToB64(iv),
    aad: AAD,
    ct: bytesToB64(new Uint8Array(ct)),
  }
}

const mode = process.argv[2] ?? '--seal'
const keys = readKeys()

if (mode === '--open') {
  const sealed = JSON.parse(readFileSync(SEALED, 'utf8'))
  process.stdout.write(await openSeal(sealed, keys.value, keys.representation, keys.operation))
  process.exit(0)
}

if (!existsSync(PLAIN)) {
  console.error('missing ' + PLAIN + ' — that file is the plaintext, and it is the point of sealing it')
  process.exit(1)
}
const plain = readFileSync(PLAIN, 'utf8')

if (mode === '--check') {
  const sealed = await seal(plain, keys)
  const back = await openSeal(sealed, keys.value, keys.representation, keys.operation)
  if (back !== plain) {
    console.error('round trip changed the text')
    process.exit(1)
  }
  let refused = false
  try {
    await openSeal(sealed, keys.value, keys.representation, keys.operation + 'X')
  } catch {
    refused = true
  }
  if (!refused) {
    console.error('a wrong operation decrypted — AES-GCM is not authenticating')
    process.exit(1)
  }
  const digest = await sha256Hex(plain)
  console.log('check ok — ' + plain.length + ' chars, sha256 ' + digest.slice(0, 16) + '..., wrong key refused')
  process.exit(0)
}

const sealedOut = await seal(plain, keys)
writeFileSync(SEALED, JSON.stringify(sealedOut, null, 2) + '\n')
console.log('sealed ' + plain.length + ' chars -> src/data/sealed.json (' + sealedOut.ct.length + ' b64 chars)')