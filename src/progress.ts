import { Preferences } from '@capacitor/preferences'

const key = 'gambitlab.progress.v1'
export async function readProgress(): Promise<string[]> {
  const { value } = await Preferences.get({ key })
  try {
    const parsed: unknown = JSON.parse(value ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export async function saveProgress(completed: string[]) {
  await Preferences.set({ key, value: JSON.stringify(completed) })
}
