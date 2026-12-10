import { analyze } from './engine'
self.onmessage = ({ data }: MessageEvent<string>) => {
  try {
    self.postMessage(analyze(data))
  } catch {
    self.postMessage({ error: true })
  }
}
