import { useMemo, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

type FieldType = 'text' | 'number' | 'select' | 'toggle'
interface Field { type: FieldType; label: string; options?: string[]; required?: boolean }
interface Schema { title: string; submit: string; fields: Field[] }

const presets: Record<string, Schema> = {
  Payment: {
    title: 'Send money',
    fields: [
      { type: 'text', label: 'Recipient', required: true },
      { type: 'number', label: 'Amount', required: true },
      { type: 'select', label: 'From account', options: ['Savings', 'Current'] },
      { type: 'toggle', label: 'Save recipient' },
    ],
    submit: 'Send',
  },
  Delivery: {
    title: 'Book a delivery',
    fields: [
      { type: 'select', label: 'Time slot', options: ['Morning', 'Evening'] },
      { type: 'text', label: 'Address', required: true },
      { type: 'toggle', label: 'Leave at the door' },
    ],
    submit: 'Book',
  },
  Feedback: {
    title: 'Rate your visit',
    fields: [
      { type: 'number', label: 'Score out of 10', required: true },
      { type: 'text', label: 'Comment' },
    ],
    submit: 'Send rating',
  },
}

const TYPES: FieldType[] = ['text', 'number', 'select', 'toggle']
const MAX_FIELDS = 5

// One field per line, so the whole form definition fits in the panel.
function format({ title, fields, submit }: Schema) {
  const lines = fields.map(field =>
    `    { ${Object.entries(field).map(([key, value]) => `"${key}": ${JSON.stringify(value).replace(/,/g, ', ')}`).join(', ')} }`)
  return `{\n  "title": ${JSON.stringify(title)},\n  "fields": [\n${lines.join(',\n')}\n  ],\n  "submit": ${JSON.stringify(submit)}\n}`
}

// Returns the form, or a sentence that says what to fix.
function parse(source: string): Schema | string {
  let value: unknown
  try { value = JSON.parse(source) } catch { return 'This is not valid JSON yet. Check the commas and quotes.' }
  const form = value as Partial<Schema> | null
  if (!form || !Array.isArray(form.fields)) return 'Add a "fields" list.'
  if (form.fields.length > MAX_FIELDS) return `This demo draws up to ${MAX_FIELDS} fields.`
  for (const [index, field] of form.fields.entries()) {
    if (!TYPES.includes(field?.type)) return `Field ${index + 1} needs a type: ${TYPES.join(', ')}.`
    if (typeof field.label !== 'string' || !field.label) return `Field ${index + 1} needs a label.`
    if (field.type === 'select' && !(Array.isArray(field.options) && field.options.every(option => typeof option === 'string'))) return `Field ${index + 1} needs a list of options.`
  }
  if (new Set(form.fields.map(field => field.label)).size < form.fields.length) return 'Give each field its own label.'
  return { title: String(form.title ?? ''), submit: String(form.submit ?? 'Submit'), fields: form.fields }
}

function highlight(source: string) {
  return source.split(/("(?:[^"\\\n]|\\.)*"(?:\s*:)?|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?\b)/g).map((part, index) => {
    if (index % 2 === 0) return part
    const kind = /:$/.test(part) ? 'key' : part.startsWith('"') ? 'string' : 'value'
    return <span key={index} className={`json-${kind}`}>{part}</span>
  })
}

function FieldInput({ field, id }: { field: Field; id: string }) {
  if (field.type === 'toggle') {
    return <label className="demo-toggle" htmlFor={id}>{field.label}<input id={id} type="checkbox" role="switch" /></label>
  }
  return (
    <>
      <label htmlFor={id}>{field.label}{!field.required && field.type !== 'select' && <small>Optional</small>}</label>
      {field.type === 'select'
        ? <select id={id}>{field.options?.map((option, index) => <option key={index}>{option}</option>)}</select>
        : <input id={id} type={field.type} required={field.required} autoComplete="off" />}
    </>
  )
}

export function FormDemo() {
  const [source, setSource] = useState(() => format(presets.Payment))
  const [status, setStatus] = useState('')
  const lastValid = useRef(presets.Payment)
  const backdrop = useRef<HTMLPreElement>(null)
  const result = useMemo(() => parse(source), [source])
  const error = typeof result === 'string' ? result : ''
  if (typeof result !== 'string') lastValid.current = result
  const schema = lastValid.current

  const edit = (next: string) => { setSource(next); setStatus('') }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    setStatus('Every required field is filled in. This demo sends nothing.')
  }

  return (
    <div className="demo">
      <div className="demo-code">
        <div className="demo-bar">
          {Object.entries(presets).map(([name, preset]) => (
            <button key={name} type="button" aria-pressed={source === format(preset)} onClick={() => edit(format(preset))}>{name}</button>
          ))}
        </div>
        <label className="demo-label" htmlFor="demo-json">Form definition</label>
        <div className="demo-editor">
          <pre ref={backdrop} aria-hidden="true">{highlight(source)}{'\n'}</pre>
          <textarea id="demo-json" value={source} spellCheck={false} autoCapitalize="off" autoComplete="off" wrap="off"
            aria-describedby="demo-error" aria-invalid={!!error}
            onChange={event => edit(event.target.value)}
            onScroll={event => {
              if (!backdrop.current) return
              backdrop.current.scrollTop = event.currentTarget.scrollTop
              backdrop.current.scrollLeft = event.currentTarget.scrollLeft
            }} />
        </div>
        <p id="demo-error" className="demo-error" role="status">{error}</p>
      </div>
      <form className="demo-form" onSubmit={submit} data-stale={!!error} aria-label={schema.title || 'Rendered form'}>
        <h3>{schema.title}</h3>
        <AnimatePresence initial={false} mode="popLayout">
          {schema.fields.map(field => (
            <motion.div layout="position" key={`${field.type}-${field.label}`} className="demo-field"
              initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: .25, ease: 'easeOut' }}>
              <FieldInput field={field} id={`demo-${field.type}-${field.label.replace(/\W+/g, '-')}`} />
            </motion.div>
          ))}
        </AnimatePresence>
        <motion.div layout="position" transition={{ duration: .25 }}>
          <button type="submit" className="site-btn site-btn-main">{schema.submit}</button>
          <p className="demo-status" role="status">{status}</p>
        </motion.div>
      </form>
    </div>
  )
}
