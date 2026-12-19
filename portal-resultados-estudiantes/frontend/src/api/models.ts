export interface Page<T> { items: T[]; total: number; page: number; size: number }
export type ExamStatus = 'DRAFT' | 'OPEN' | 'CLOSED'
export interface ExamSummary {
  id: number
  title: string
  status: ExamStatus
  questionCount: number
  opensAt: string | null
  closesAt: string | null
}
export interface Area { id: number; code: string; name: string | null }
export interface Topic { id: number; areaId: number; topic: string; omitted: number; automaticCorrect: number }
export interface ExamKey { id: number; areaId: number; topic: string; solution: string }
export interface ExamKeyDetails { key: ExamKey; editable: boolean }
export interface Exam extends ExamSummary {
  alternatives: string
  pointsCorrect: number
  pointsWrong: number
  pointsBlank: number
  officialFormula: string | null
}
export interface ExamConfiguration { exam: Exam; areas: Area[]; topics: Topic[] }
export interface PublicExam {
  id: number
  title: string
  questionCount: number
  alternatives: string
  areas: Area[]
  topics: Topic[]
}
export interface DraftExam {
  title: string
  questionCount: number
  alternatives: string
  pointsCorrect: number
  pointsWrong: number
  pointsBlank: number
  officialFormula: string | null
  opensAt: string | null
  closesAt: string | null
  areas: { code: string; name: string }[]
}
export interface KeyPreview {
  fingerprint: string
  questionCount: number
  sourceArea: string | null
  topics: { code: string; missingQuestions: number[] }[]
  issues: string[]
}
export interface KeyResolution { topic: string; answers: string }
export interface Profile {
  givenNames: string
  familyNames: string
  phone: string
  email: string
  career: string
}
export interface Points {
  correct: number
  wrong: number
  blank: number
  omitted: number
  automaticCorrect: number
  originalScore: number
  officialScore: number | null
}
export interface Result {
  keyId: number
  topic: string
  area: string | null
  answers: string
  revision: number
  points: Points
  updatedAt: string
}
export interface Submission {
  dni: string
  keyId: number
  answers: string
  revision: number
  submissionId: string
  profile: Profile | null
}
export interface AdminStudent extends Profile {
  dni: string
  examId: number
  exam: string
  area: string | null
  topic: string
  originalScore: number
  officialScore: number | null
  revision: number
  updatedAt: string
}
