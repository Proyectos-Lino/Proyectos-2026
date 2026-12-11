import { randomUUID } from 'node:crypto'
import { performance } from 'node:perf_hooks'

const [base, exam, key, questions, count = '400', concurrency = '60'] = process.argv.slice(2)
const url = new URL(base)
const allowed = ['localhost', '127.0.0.1', '[::1]']
if (!allowed.includes(url.hostname)) throw new Error('Ejecuta esta prueba con una base aislada en localhost.')

const [examId, keyId, questionCount, total, workers] = [exam, key, questions, count, concurrency].map(Number)
if (![examId, keyId, questionCount, total, workers].every(value => Number.isSafeInteger(value) && value > 0)
  || questionCount > 250 || total > 1000 || workers > 150) {
  throw new Error('Usa: node qa/load.mjs URL ID_EXAMEN ID_TEMA PREGUNTAS [CONSULTAS] [CONCURRENCIA].')
}

const root = new URL('/api/public/exams/' + examId + '/', url)
const csrfResponse = await fetch(new URL('/api/csrf', url), { signal: AbortSignal.timeout(5000) })
if (!csrfResponse.ok) throw new Error('No se pudo obtener el token CSRF.')
const csrf = await csrfResponse.json()
const cookie = csrfResponse.headers.getSetCookie().map(value => value.split(';')[0]).join('; ')
const headers = { 'content-type': 'application/json', cookie, [csrf.headerName]: csrf.token }
const firstDni = 70_000_000 + Math.floor(Math.random() * 9_000_000)
let next = 0
const ids = new Set()
const failures = new Map()
const timings = { lookup: [], results: [] }

async function request(path, data) {
  const started = performance.now()
  let response
  try {
    response = await fetch(new URL(path, root), {
      method: 'POST', headers, body: JSON.stringify(data), signal: AbortSignal.timeout(8000),
    })
    const body = await response.json()
    if (response.ok) return body
  } catch {
    // Count transport failures together with HTTP errors.
  } finally {
    timings[path].push(performance.now() - started)
  }
  const failure = path + ':' + (response?.status ?? 'network')
  failures.set(failure, (failures.get(failure) ?? 0) + 1)
  return null
}

async function worker() {
  while (next < total) {
    const sequence = next++
    const dni = String(firstDni + sequence)
    const existing = await request('lookup', { dni })
    if (!existing || existing.result) continue
    const result = await request('results', {
      dni, keyId, answers: '-'.repeat(questionCount), revision: 0, submissionId: randomUUID(),
      profile: { givenNames: 'Carga', familyNames: 'Sintética', phone: '999000000',
        email: 'carga' + sequence + '@example.test', career: 'Prueba de rendimiento', acceptedPrivacy: true },
    })
    if (result?.revision === 1) ids.add(dni)
  }
}

function percentile(values, fraction) {
  const ordered = [...values].sort((left, right) => left - right)
  return Math.round(ordered[Math.max(0, Math.ceil(ordered.length * fraction) - 1)] ?? 0)
}

const started = performance.now()
await Promise.all(Array.from({ length: Math.min(workers, total) }, worker))
const seconds = (performance.now() - started) / 1000
console.log(JSON.stringify({ expected: total, saved: ids.size, concurrency: workers, seconds: +seconds.toFixed(2),
  firstDni, lastDni: firstDni + total - 1, lookupP95Ms: percentile(timings.lookup, .95),
  submissionP95Ms: percentile(timings.results, .95), failures: Object.fromEntries(failures) }, null, 2))
if (ids.size !== total || failures.size > 0) process.exitCode = 1
