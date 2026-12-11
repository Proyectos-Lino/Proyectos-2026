import { useState } from 'react'
import type { KeyPreview } from '../api/models'

const automaticCredit = '*'
export type KeyChoices = Record<string, Record<number, string>>

export function MissingKeysEditor({ topics, alternatives, choices, onChange, pending, busy }: {
  topics: KeyPreview['topics']
  alternatives: string
  choices: KeyChoices
  onChange: (choices: KeyChoices) => void
  pending: number
  busy: boolean
}) {
  const [topicCode, setTopicCode] = useState(topics[0].code)
  const topic = topics.find(item => item.code === topicCode) ?? topics[0]

  function resolvePending() {
    onChange(Object.fromEntries(topics.map(item => [item.code, Object.fromEntries(
      item.missingQuestions.map(question => [question, choices[item.code]?.[question] || automaticCredit]),
    )])))
  }

  return <section className="missing-key-editor" aria-label="Resolver preguntas sin clave">
    <div className="missing-key-heading"><strong>Preguntas sin clave</strong>
      <span className="muted" role="status">{pending} por resolver</span></div>
    <p className="muted">Elige la alternativa correcta o marca la pregunta como correcta para todos, aunque la hayan dejado en blanco.</p>
    <div className="missing-key-tabs" role="group" aria-label="Temas con preguntas sin clave">
      {topics.map(item => {
        const remaining = item.missingQuestions.filter(question => !choices[item.code]?.[question]).length
        return <button key={item.code} type="button" className="button secondary" aria-pressed={topic.code === item.code}
          onClick={() => setTopicCode(item.code)}>Tema {item.code} · {remaining} {remaining === 1 ? 'pendiente' : 'pendientes'}</button>
      })}
    </div>
    <fieldset className="missing-key-fields" disabled={busy}>
      <legend>Tema {topic.code}</legend>
      {topic.missingQuestions.map(question =>
        <label className="field" key={question}><span>Pregunta {question}</span>
          <select aria-label={'Tema ' + topic.code + ', pregunta ' + question} value={choices[topic.code]?.[question] ?? ''}
            onChange={event => onChange({ ...choices, [topic.code]: { ...choices[topic.code], [question]: event.target.value } })}>
            <option value="">Selecciona una opción</option>
            {[...alternatives].map(value => <option value={value} key={value}>Alternativa {value}</option>)}
            <option value={automaticCredit}>Correcta para todos</option>
          </select>
        </label>)}
    </fieldset>
    <div><button className="button secondary" type="button" onClick={resolvePending} disabled={busy || pending === 0}>Dar por correctas las pendientes</button></div>
  </section>
}
