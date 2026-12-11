import { useEffect, useRef, useState } from 'react'
import type { Profile, PublicExam, Result } from '../api/models'
import { studentApi } from '../api/student'
import { ApiError, canRetry, message } from '../api/client'
import { blank } from '../shared/format'
import { clearDraft, loadDraft, saveDraft } from './answerDraft'

export type Step = 'identify' | 'profile' | 'setup' | 'answers' | 'result'
export const emptyProfile: Profile = { givenNames: '', familyNames: '', phone: '', email: '', career: '', acceptedPrivacy: false }

export function useConsultation(exam: PublicExam) {
  const firstArea = exam.areas[0]?.name ? 0 : exam.areas[0]?.id ?? 0
  const [step, setStep] = useState<Step>('identify')
  const [dni, changeDni] = useState('')
  const [profile, setProfile] = useState(emptyProfile)
  const [areaId, setAreaId] = useState(firstArea)
  const [keyId, setKeyId] = useState(0)
  const [answers, setAnswers] = useState(blank.repeat(exam.questionCount))
  const [result, setResult] = useState<Result | null>(null)
  const [restored, setRestored] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(false)
  const [conflict, setConflict] = useState(false)
  const [retryAt, setRetryAt] = useState(0)
  const active = useRef(false)
  const attempt = useRef<{ key: string; id: string } | null>(null)

  useEffect(() => {
    if (!retryAt) return
    const timer = window.setTimeout(() => setRetryAt(0), Math.max(0, retryAt - Date.now()))
    return () => window.clearTimeout(timer)
  }, [retryAt])

  function setDni(value: string) {
    if (value !== dni) setProfile(emptyProfile)
    changeDni(value)
  }

  function go(next: Step) {
    setError(null)
    setConflict(false)
    setStep(next)
  }

  function start() {
    if (active.current) return false
    active.current = true
    setBusy(true)
    setError(null)
    return true
  }

  function finish() {
    active.current = false
    setBusy(false)
  }

  async function lookup() {
    if (!start()) return
    try {
      const found = (await studentApi.lookup(exam.id, dni)).result
      let draft = loadDraft(exam, dni)
      if (found && draft?.keyId === found.keyId && draft.answers === found.answers) {
        clearDraft(exam, dni)
        draft = null
      }
      const selected = draft?.keyId ?? found?.keyId ?? 0
      attempt.current = null
      setResult(found)
      setRestored(draft !== null)
      setKeyId(selected)
      setAreaId(exam.topics.find(topic => topic.id === selected)?.areaId ?? firstArea)
      setAnswers(draft?.answers ?? found?.answers ?? blank.repeat(exam.questionCount))
      setRetry(false)
      setRetryAt(0)
      go(found ? (draft ? 'answers' : 'result') : 'profile')
    } catch (cause) { setError(message(cause)) }
    finally { finish() }
  }

  function updateAnswer(index: number, value: string) {
    const next = answers.slice(0, index) + value + answers.slice(index + 1)
    setAnswers(next)
    attempt.current = null
    saveDraft(exam.id, { dni, keyId, answers: next, revision: result?.revision ?? 0 })
    setRetry(false)
    setError(null)
  }

  function selectArea(id: number) { setAreaId(id); setKeyId(0) }

  async function submit() {
    if (retryAt > Date.now() || !start()) return false
    setConflict(false)
    try {
      const revision = result?.revision ?? 0
      const previous = loadDraft(exam, dni)
      const sameAttempt = previous?.revision === revision && previous.keyId === keyId && previous.answers === answers
      const key = [dni, keyId, revision, answers].join(':')
      const remembered = attempt.current?.key === key ? attempt.current.id : undefined
      const submissionId = (sameAttempt ? previous.submissionId : undefined) ?? remembered ?? crypto.randomUUID()
      attempt.current = { key, id: submissionId }
      saveDraft(exam.id, { dni, keyId, answers, revision, submissionId })
      const saved = await studentApi.submit(exam.id, { dni, keyId, answers, revision, profile: result ? null : profile, submissionId })
      clearDraft(exam, dni)
      attempt.current = null
      setRetry(false)
      setRestored(false)
      setResult(saved)
      go('result')
      return true
    } catch (cause) {
      const temporary = canRetry(cause)
      setRetry(temporary)
      if (temporary) {
        const delay = cause instanceof ApiError ? cause.retryAfter ?? 3 : 3
        setRetryAt(Date.now() + Math.min(60, delay) * 1000)
        setError('El portal no pudo responder. Tus respuestas siguen marcadas. Espera un momento y vuelve a enviar.')
      } else {
        setConflict(cause instanceof ApiError && cause.status === 409)
        setError(message(cause))
      }
      return false
    } finally { finish() }
  }

  return { step, go, dni, setDni, profile, setProfile, areaId, selectArea, keyId, setKeyId,
    answers, updateAnswer, result, busy, error, lookup, submit, restored, retry, waiting: retryAt !== 0, conflict }
}
