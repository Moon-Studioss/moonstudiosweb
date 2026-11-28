import { useEffect, useId, useRef, useState } from 'react'
import { contact } from '../content'
import PhaseIcon from './PhaseIcon'

const KEY = import.meta.env.VITE_WEB3FORMS_KEY
const whatsappHref = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent('Hi Moon Studios, I would like a website for my business.')}`

// Two layouts take turns: the "sentence" letter and the one-question-at-a-time "steps". Each browser keeps one
// layout for 2 or 3 site loads, then switches. Every enquiry says which layout sent it, so the better one can win.
// ?layout=sentence or ?layout=steps in the address (before the #) forces one, for checking.
// ponytail: per-browser rotation in localStorage; private windows start fresh each time, which is fine for a test
function pickLayout() {
  const forced = new URLSearchParams(location.search).get('layout')
  if (forced === 'sentence' || forced === 'steps') return forced
  try {
    const saved = JSON.parse(localStorage.getItem('contactLayout')) || {}
    let layout = saved.layout || (Math.random() < 0.5 ? 'sentence' : 'steps')
    let left = saved.left || 0
    if (left <= 0) {
      if (saved.layout) layout = layout === 'sentence' ? 'steps' : 'sentence'
      left = 2 + Math.round(Math.random()) // 2 or 3 loads before the next switch
    }
    localStorage.setItem('contactLayout', JSON.stringify({ layout, left: left - 1 }))
    return layout
  } catch {
    return 'sentence'
  }
}
const LAYOUT = pickLayout() // once per site load, so a reload counts and moving between pages doesn't

// Web3Forms when the key is set; otherwise hand the message to the visitor's email app
async function send(fields) {
  if (!KEY) {
    const body = Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join('\n')
    window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent('Website enquiry')}&body=${encodeURIComponent(body)}`
    return false // not sent yet: the visitor still has to press send in their email app
  }
  const data = new FormData()
  Object.entries(fields).forEach(([k, v]) => data.append(k, v))
  data.append('access_key', KEY)
  data.append('subject', 'New enquiry from the Moon Studios site')
  data.append('botcheck', '')
  const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { Accept: 'application/json' }, body: data })
  if (!(await res.json()).success) throw new Error('rejected')
  return true
}

// the real moon texture clipped to its lit part; k: 0 new .. 1 full, eased toward the target
function WaxingMoon({ k, className }) {
  const id = useId()
  const [shown, setShown] = useState(k)
  const cur = useRef(k)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { cur.current = k; setShown(k); return }
    let raf
    const step = () => {
      cur.current += (k - cur.current) * 0.08
      if (Math.abs(k - cur.current) < 0.002) cur.current = k
      setShown(cur.current)
      if (cur.current !== k) raf = requestAnimationFrame(step)
    }
    step()
    return () => cancelAnimationFrame(raf)
  }, [k])
  const r = 200, rx = r * Math.abs(1 - 2 * shown)
  const d = `M${r},0 A${r},${r} 0 0 1 ${r},400 A${rx},${r} 0 0 ${shown < 0.5 ? 0 : 1} ${r},0Z`
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" className={className}>
      <defs><clipPath id={id}><path d={d} /></clipPath></defs>
      <image href="/moon/menu-moon.webp" width="400" height="400" opacity="0.1" />
      <image href="/moon/menu-moon.webp" width="400" height="400" clipPath={`url(#${id})`} />
    </svg>
  )
}

const Status = ({ status }) => (
  <p role="status" className="mt-5 min-h-[1.5em] font-display text-regolith">
    {status === 'error' && <>The message didn't send. Check your connection and try again, or <a className="underline underline-offset-4" href={whatsappHref} target="_blank" rel="noreferrer">use WhatsApp</a>.</>}
  </p>
)

// rather talk? the direct lines, under either layout
const Direct = () => (
  <p className="mt-10 flex flex-wrap gap-x-6 gap-y-2 font-display text-[0.95rem] text-moondust/70">
    <span>Rather talk?</span>
    <a className="text-moondust underline decoration-regolith underline-offset-4" href={whatsappHref} target="_blank" rel="noreferrer">WhatsApp</a>
    <a className="text-moondust underline decoration-regolith underline-offset-4" href={`tel:${contact.phone}`}>Call us</a>
    <a className="text-moondust underline decoration-regolith underline-offset-4" href={`mailto:${contact.email}`}>{contact.email}</a>
    <a className="text-moondust underline decoration-regolith underline-offset-4" href={contact.instagram} target="_blank" rel="noreferrer">Instagram</a>
  </p>
)

const NEEDS = ['a business website', 'an online store', 'to talk it through']

// 01: the form is one sentence with blanks to fill in
function Sentence() {
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  async function onSubmit(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setStatus('sending')
    try {
      const sent = await send({ name: f.get('name'), business: f.get('business'), need: f.get('need'), reach: f.get('reach'), layout: 'sentence' })
      setStatus(sent ? 'sent' : 'idle')
    } catch {
      setStatus('error')
    }
  }
  const blank = (name, placeholder, extra) => (
    <input name={name} required placeholder={placeholder} aria-label={placeholder} size={placeholder.length} className="letter-blank" {...extra} />
  )

  return (
    <>
      <img src="/moon/menu-moon.webp" alt="" className="letter-moon" />
      <div className="relative">
        <p className="font-display text-[0.7rem] font-medium uppercase tracking-[0.34em] text-moondust/55">Get a free quote</p>
        {status === 'sent' ? (
          <p className="letter mt-6">Thank you. We'll reply within a day with what we'd build and how long it takes.</p>
        ) : (
          <form onSubmit={onSubmit}>
            <p className="letter mt-6">
              Hi Moon Studios, I'm {blank('name', 'your name', { autoComplete: 'name' })} and I run {blank('business', 'what your business does')}.
              {' '}I'd like{' '}
              <select name="need" aria-label="What you need" className="letter-blank letter-select">
                {NEEDS.map((n) => <option key={n}>{n}</option>)}
              </select>.
              {' '}Reach me on {blank('reach', 'phone or email', { autoComplete: 'email' })}.
            </p>
            <button type="submit" disabled={status === 'sending'} className="mt-10 rounded-full bg-moondust px-7 py-3 font-display text-night transition-colors hover:bg-regolith disabled:opacity-60">
              {status === 'sending' ? 'Sending' : 'Send it →'}
            </button>
            <Status status={status} />
          </form>
        )}
        <Direct />
      </div>
    </>
  )
}

// 05: one question at a time; four phases mark progress and a moon waxes in the corner
const QUESTIONS = [
  { name: 'name', q: 'First, what’s your name?', placeholder: 'Type here', autoComplete: 'name' },
  { name: 'business', q: 'What does your business do?', placeholder: 'A dental clinic, a bakery, a salon…' },
  { name: 'reach', q: 'Where should we reply?', placeholder: 'Phone or email', autoComplete: 'email' },
]
const PHASES = [0.02, 0.25, 0.5, 1]

function Steps() {
  const [step, setStep] = useState(0) // 0..2 questions, 3 done
  const [answers, setAnswers] = useState({})
  const [status, setStatus] = useState('idle')
  const input = useRef(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return } // don't grab focus (or scroll) on arrival
    input.current?.focus({ preventScroll: true })
  }, [step])

  async function onSubmit(e) {
    e.preventDefault()
    const q = QUESTIONS[step]
    if (!answers[q.name]?.trim()) return input.current.focus()
    if (step < 2) return setStep(step + 1)
    setStatus('sending')
    try {
      const sent = await send({ ...answers, layout: 'steps' })
      setStatus(sent ? 'sent' : 'idle')
      if (sent) setStep(3)
    } catch {
      setStatus('error')
    }
  }

  const q = QUESTIONS[step]
  return (
    <>
      <WaxingMoon k={PHASES[step]} className="steps-moon" />
      <form onSubmit={onSubmit} className="relative">
        <div className="flex items-center gap-4" aria-hidden="true">
          {PHASES.map((p, i) => (
            <span key={i} className={`transition-[opacity,transform] duration-500 ${i <= step ? 'scale-110 opacity-100' : 'opacity-30'}`}>
              <PhaseIcon lit={p} size={28} />
            </span>
          ))}
        </div>
        <p className="sr-only">Step {Math.min(step + 1, 3)} of 3</p>

        {step < 3 ? (
          <div key={step} className="step-in">
            <label htmlFor={`q-${q.name}`} className="statement mb-7 mt-14 block max-w-[18ch] text-[clamp(2.2rem,4.8vw,4rem)]">{q.q}</label>
            <input
              ref={input}
              id={`q-${q.name}`}
              value={answers[q.name] || ''}
              onChange={(e) => setAnswers({ ...answers, [q.name]: e.target.value })}
              placeholder={q.placeholder}
              autoComplete={q.autoComplete}
              className="steps-input w-full max-w-[720px] border-0 border-b border-mare bg-transparent py-3 font-body text-[clamp(1.4rem,2.6vw,2.2rem)] text-moondust outline-none transition-colors placeholder:text-moondust/30 focus:border-regolith"
            />
            <div className="mt-8 flex flex-wrap items-center gap-5 font-display">
              <button type="submit" disabled={status === 'sending'} className="rounded-full bg-moondust px-7 py-3 text-night transition-colors hover:bg-regolith disabled:opacity-60">
                {status === 'sending' ? 'Sending' : step === 2 ? 'Send ↵' : 'Next ↵'}
              </button>
              {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="text-moondust/60 hover:text-moondust">← Back</button>}
              <span className="hidden text-sm text-moondust/40 md:inline">or press Enter</span>
            </div>
            <Status status={status} />
          </div>
        ) : (
          <p className="statement step-in mt-14 max-w-[16ch] text-[clamp(2.2rem,4.8vw,4rem)]">Full moon. We’ll reply within a day.</p>
        )}
      </form>
      <div className="relative"><Direct /></div>
    </>
  )
}

export default function Contact() {
  return (
    <section id="contact" data-layout={LAYOUT} className="relative z-10 min-h-[100svh] overflow-hidden px-5 pb-[14vh] pt-[22vh] md:px-[8vw]">
      {LAYOUT === 'steps' ? <Steps /> : <Sentence />}
    </section>
  )
}
