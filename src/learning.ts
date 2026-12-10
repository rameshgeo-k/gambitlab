import { Preferences } from '@capacitor/preferences'
import { lessons } from './curriculum'
import { restoreDeviation } from './training'

export type Mistake = { lesson: string; fen: string; played: string; expected: string }
// Keep the stored property name for compatibility. These records are lesson deviations.
export type Checkpoint = { lesson: string; plies: number }
export type Learning = { appearance: 'dark' | 'light'; mistakes: Mistake[]; checkpoint?: Checkpoint }
export const initialLearning: Learning = { appearance: 'dark', mistakes: [] }
const key = 'gambitlab.prototype.v1'

export async function readLearning(): Promise<Learning> {
  const { value } = await Preferences.get({ key })
  try {
    const saved = JSON.parse(value ?? '{}') as Partial<Learning> | null
    const checkpoint = saved?.checkpoint
    const lesson = lessons.find(item => item.id === checkpoint?.lesson)
    return {
      appearance: saved?.appearance === 'light' ? 'light' : 'dark',
      mistakes: Array.isArray(saved?.mistakes) ? saved.mistakes.filter(item =>
        typeof item?.lesson === 'string' && typeof item.fen === 'string'
        && typeof item.played === 'string' && typeof item.expected === 'string'
        && restoreDeviation(item.fen, item.played, item.expected)) : [],
      checkpoint: checkpoint && lesson && Number.isInteger(checkpoint.plies)
        && checkpoint.plies >= 0 && checkpoint.plies % 2 === 0 && checkpoint.plies < lesson.line.length
        ? checkpoint : undefined,
    }
  } catch {
    return initialLearning
  }
}

export async function saveLearning(learning: Learning) {
  await Preferences.set({ key, value: JSON.stringify(learning) })
}
