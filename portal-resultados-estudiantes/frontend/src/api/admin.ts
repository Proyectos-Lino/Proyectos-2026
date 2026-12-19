import { api, apiFile, query, resetCsrf } from './client'
import type { AdminStudent, DraftExam, ExamConfiguration, ExamKeyDetails, ExamStatus, ExamSummary, KeyPreview, KeyResolution, Page } from './models'

const path = (id: number) => '/admin/exams/' + id
const keys = (id: number, area: number) => path(id) + '/areas/' + area + '/keys'
const json = (method: string, data: unknown) => ({ method, body: JSON.stringify(data) })
const upload = (file: File) => { const form = new FormData(); form.append('file', file); return form }

type StudentFilters = { exam?: number; search?: string }
export type StudentExportFormat = 'csv' | 'pdf'

export const adminApi = {
  session: () => api<{ username: string }>('/admin/session'),
  async login(username: string, password: string) {
    await api('/admin/login', { method: 'POST', body: new URLSearchParams({ username, password }) })
    resetCsrf()
  },
  async logout() {
    await api('/admin/logout', { method: 'POST' })
    resetCsrf()
  },
  exams: (filters: { search?: string; status?: ExamStatus; page?: number; size?: number }) =>
    api<Page<ExamSummary>>('/admin/exams' + query(filters)),
  exam: (id: number) => api<ExamConfiguration>(path(id)),
  save: (id: number | null, data: DraftExam) =>
    api<ExamConfiguration>(id === null ? '/admin/exams' : path(id), json(id === null ? 'POST' : 'PUT', data)),
  window: (id: number, data: Pick<DraftExam, 'opensAt' | 'closesAt'>) =>
    api<ExamConfiguration>(path(id) + '/window', json('PUT', data)),
  status: (id: number, status: ExamStatus) =>
    api<ExamConfiguration>(path(id) + '/status/' + status, { method: 'PUT' }),
  formula: (formula: string, originalScore: number) =>
    api<{ officialScore: number }>('/admin/exams/formula-preview', json('POST', { formula, originalScore })),
  preview: (id: number, area: number, file: File) =>
    api<KeyPreview>(keys(id, area) + '/preview', { method: 'POST', body: upload(file) }),
  import(id: number, area: number, file: File, fingerprint: string, resolutions: KeyResolution[]) {
    const body = upload(file)
    body.append('confirmation', new Blob([JSON.stringify({ resolutions })], { type: 'application/json' }))
    return api<ExamConfiguration>(keys(id, area) + query({ fingerprint }), { method: 'POST', body })
  },
  examKey: (id: number, key: number) => api<ExamKeyDetails>(path(id) + '/keys/' + key),
  updateExamKey: (id: number, key: number, data: { previousAnswers: string; answers: string }) =>
    api<ExamConfiguration>(path(id) + '/keys/' + key, json('PUT', data)),
  saveManualKey: (id: number, area: number, data: { topic: string; answers: string; replaceExisting: boolean }) =>
    api<ExamConfiguration>(keys(id, area) + '/manual', json('POST', data)),
  remove: (id: number, area: number) =>
    api<ExamConfiguration>(keys(id, area), { method: 'DELETE' }),
  students: (filters: StudentFilters & { page?: number; size?: number }) =>
    api<Page<AdminStudent>>('/admin/students' + query(filters)),
  exportStudents: (format: StudentExportFormat, filters: StudentFilters) =>
    apiFile('/admin/students/export/' + format + query(filters)),
}
