import type { PublicExam } from '../api/models'
import { blank } from '../shared/format'

const lifetime = 4 * 60 * 60 * 1000
const storageKey = (exam: number) => 'portal:answers:' + exam

interface AnswerDraft {
  dni: string
  keyId: number
  answers: string
  revision: number
  submissionId?: string
}

export function loadDraft(exam: PublicExam, dni: string): AnswerDraft | null {
  try {
    const key = storageKey(exam.id)
    const draft = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (!draft) return null
    if (!Number.isFinite(draft.expiresAt) || draft.expiresAt <= Date.now()) {
      sessionStorage.removeItem(key)
      return null
    }
    if (draft.dni !== dni || !exam.topics.some(topic => topic.id === draft.keyId)
      || typeof draft.answers !== 'string' || draft.answers.length !== exam.questionCount
      || ![...draft.answers].every(answer => answer === blank || exam.alternatives.includes(answer))
      || !Number.isSafeInteger(draft.revision) || draft.revision < 0) return null
    const { keyId, answers, revision, submissionId } = draft
    return { dni, keyId, answers, revision,
      submissionId: typeof submissionId === 'string' && /^[a-f0-9-]{36}$/i.test(submissionId) ? submissionId : undefined }
  } catch { return null }
}

export function saveDraft(exam: number, draft: AnswerDraft) {
  try {
    sessionStorage.setItem(storageKey(exam), JSON.stringify({ ...draft, expiresAt: Date.now() + lifetime }))
  } catch { /* The current form stays usable when browser storage is disabled. */ }
}

export function clearDraft(exam: PublicExam, dni: string) {
  if (!loadDraft(exam, dni)) return
  try { sessionStorage.removeItem(storageKey(exam.id)) } catch { /* Best effort. */ }
}
