import { useState, type ReactNode } from 'react'
import { lessons, opening } from './curriculum'
import type { Learning, Mistake } from './learning'

export const tabs = { home: 'Home', library: 'Library', practice: 'Practice', progress: 'Progress' } as const
export type Tab = keyof typeof tabs
export type Page = Tab | 'opening' | 'lesson' | 'trap' | 'defense' | 'complete' | 'variations'
  | 'demonstration' | 'computer' | 'analysis' | 'unexpected' | 'compare' | 'recommend' | 'mistakes' | 'settings' | 'themes' | 'credits'

export const gambitMetadata = `Play as Black · ${opening.eco} · ${lessons.length} lessons`
const tabPaths: Record<Tab, string> = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
  library: 'M4 5h6a2 2 0 0 1 2 2v13a3 3 0 0 0-3-2H4z M20 5h-6a2 2 0 0 0-2 2v13a3 3 0 0 1 3-2h5z',
  practice: 'M12 2 4 13h7l-1 9 10-12h-8z',
  progress: 'M4 20h16 M6 17v-4 M12 17V8 M18 17V4',
}

export function TabIcon({ tab }: { tab: Tab }) {
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={tabPaths[tab]} />
  </svg>
}

export const responses = {
  accepted: { title: 'Accepted', moves: opening.moves, description: 'White takes on c6. Black recaptures with the d-pawn and opens lines for development.' },
  declined: { title: 'Declined', moves: [...opening.moves.slice(0, 6), 'Nf3'], description: 'White retreats the knight instead of taking on c6. This is a reference position for Explore, with no guided lesson attached.' },
} as const
export type Response = keyof typeof responses

export function Heading({ title, detail }: { title: string; detail?: string }) {
  return <div className="screen-title"><h1>{title}</h1>{detail && <p>{detail}</p>}</div>
}

export function Row({ title, detail, onClick, disabled = false }: {
  title: string; detail?: string; onClick: () => void; disabled?: boolean;
}) {
  return <button className="line-row" onClick={onClick} disabled={disabled}>
    <span><strong>{title}</strong>{detail && <small>{detail}</small>}</span><span aria-hidden="true">›</span>
  </button>
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="section"><h2>{title}</h2>{children}</section>
}

export function Library({ open, compare, completed }: { open: () => void; compare: () => void; completed: boolean }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const matches = [opening.name, opening.eco, 'Petrov Defense'].join(' ').toLowerCase().includes(query.trim().toLowerCase())
    && (filter !== 'unfinished' || !completed) && (filter !== 'completed' || completed)
  return <>
    <Heading title="Gambit library" />
    <label className="field">Search gambits<input type="search" placeholder="Try Stafford or C42" value={query} onChange={event => setQuery(event.target.value)} /></label>
    <label className="field">Lesson status<select value={filter} onChange={event => setFilter(event.target.value)}>
      <option value="all">All gambits</option><option value="unfinished">To finish</option><option value="completed">Completed</option>
    </select></label>
    {matches ? <Row title={opening.name} detail={gambitMetadata} onClick={open} /> : <div className="empty" role="status">
      <strong>No matching gambits</strong><p>Try a different name or clear your filters.</p>
      <button className="secondary" onClick={() => { setQuery(''); setFilter('all') }}>Clear search and filters</button>
    </div>}
    <Row title="Compare responses" detail="Accepted and declined Stafford lines" onClick={compare} />
  </>
}

export function Recommendation({ go }: { go: (page: Page) => void }) {
  const [interest, setInterest] = useState('attack')
  const [answer, setAnswer] = useState(false)
  return <>
    <Heading title="Gambit recommendation" detail="Try a goal-based suggestion from the available Stafford material." />
    <label className="field">What do you want to practise?<select value={interest} onChange={event => { setInterest(event.target.value); setAnswer(false) }}>
      <option value="attack">Attacking patterns</option><option value="defense">Defensive development</option>
    </select></label>
    <button className="primary" onClick={() => setAnswer(true)}>See suggestion</button>
    {answer && <Section title="Stafford Gambit">
      <p>{interest === 'defense' ? 'Practise development as White in Defend as White.' : 'Practise the f2 attack and queen bait as Black.'} This suggestion follows your selected goal.</p>
      <Row title="Open Stafford Gambit" onClick={() => go('opening')} />
    </Section>}
    <p className="note">Prototype scope · one gambit is available. Cross-gambit personalization and player modelling are unavailable.</p>
  </>
}

export function ProgressScreen({ completed, learning, go }: { completed: string[]; learning: Learning; go: (p: Page) => void }) {
  const total = lessons.filter(item => completed.includes(item.id)).length
  return <>
    <Heading title="Learning progress" detail="Stafford Gambit" />
    <div className="progress-total"><strong>{total} / {lessons.length}</strong><span>guided lessons complete</span></div>
    <progress max={lessons.length} value={total} aria-label="Guided lessons complete" />
    {total === 0 && <p>No lessons completed yet. Start with Aim at f2.</p>}
    <Section title="Lesson history">
      {lessons.map(item => <div className="status-row" key={item.id}><span>{item.title}</span><strong>{completed.includes(item.id) ? 'Complete' : 'To do'}</strong></div>)}
    </Section>
    <Row title="Lesson deviations" detail={`${learning.mistakes.length} saved positions`} onClick={() => go('mistakes')} />
    <p className="note">Completion records practice. Mastery scoring is outside this prototype.</p>
  </>
}

export function Deviations({ items, review }: { items: Mistake[]; review: (item: Mistake) => void }) {
  return <>
    <Heading title="Lesson deviations" detail="Review legal alternatives to the lesson line. These positions have no engine classification." />
    {items.length ? items.map((item, index) => <Row key={index} title={`${item.played} instead of ${item.expected}`}
      detail={lessons.find(lesson => lesson.id === item.lesson)?.title} onClick={() => review(item)} />)
      : <div className="empty"><strong>No saved deviations</strong><p>Try a practice drill to collect positions for review.</p></div>}
  </>
}
