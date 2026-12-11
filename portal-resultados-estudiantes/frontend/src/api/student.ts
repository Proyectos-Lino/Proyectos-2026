import { api } from './client'
import type { ExamSummary, PublicExam, Result, Submission } from './models'

function studentRequest<T>(url: string, init?: RequestInit) {
  return api<T>(url, { ...init, signal: AbortSignal.timeout(10_000) })
}

const path = (id: number) => '/public/exams/' + id

export const studentApi = {
  exams: () => studentRequest<ExamSummary[]>('/public/exams'),
  exam: (id: number) => studentRequest<PublicExam>(path(id)),
  lookup: (id: number, dni: string) =>
    studentRequest<{ result: Result | null }>(path(id) + '/lookup', { method: 'POST', body: JSON.stringify({ dni }) }),
  submit: (id: number, data: Submission) =>
    studentRequest<Result>(path(id) + '/results', { method: 'POST', body: JSON.stringify(data) }),
}
