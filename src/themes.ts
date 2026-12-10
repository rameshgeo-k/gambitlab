import { Preferences } from '@capacitor/preferences'

export const boardThemes = { green: 'Green', 'blue-gray': 'Blue Gray' } as const
export const pieceThemes = { staunty: 'Staunty', custom: 'GambitLab Custom' } as const

export type Themes = {
  board: keyof typeof boardThemes
  pieces: keyof typeof pieceThemes
}

const key = 'gambitlab.themes.v1'
export const defaultThemes: Themes = { board: 'green', pieces: 'staunty' }

export async function readThemes(): Promise<Themes> {
  const { value } = await Preferences.get({ key })
  try {
    const saved = JSON.parse(value ?? '{}') as Partial<Themes> | null
    return {
      board: saved?.board === 'blue-gray' ? 'blue-gray' : defaultThemes.board,
      pieces: saved?.pieces === 'custom' ? 'custom' : defaultThemes.pieces,
    }
  } catch {
    return defaultThemes
  }
}

export async function saveThemes(themes: Themes) {
  await Preferences.set({ key, value: JSON.stringify(themes) })
}
