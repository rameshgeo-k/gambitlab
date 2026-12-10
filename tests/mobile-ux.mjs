import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const artifactRoot = process.env.GAMBITLAB_UX_SCREENSHOTS
const url = 'http://127.0.0.1:4186/'
const server = await preview({ preview: { host: '127.0.0.1', port: 4186, strictPort: true } })
const executablePath = process.env.GAMBITLAB_CHROMIUM_PATH
try {
  const browser = await chromium.launch({ executablePath, headless: true })
  try {
    for (const [profile, width, height, appearance] of [
      ['small-dark', 360, 568, 'dark'], ['small-light', 360, 568, 'light'],
      ['standard-dark', 412, 843, 'dark'], ['standard-light', 412, 843, 'light'],
      ['compact-enlarged', 320, 480, 'light'],
    ]) {
      const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })
      let remoteRequests = 0
      await context.route('**/*', route => {
        if (route.request().url().startsWith(url)) return route.continue()
        remoteRequests++
        return route.abort()
      })
      const page = await context.newPage()
      const pageErrors = []
      page.on('pageerror', error => pageErrors.push(error.message))
      const btn = (name, exact = true) => page.getByRole('button', { name, exact })
      const tap = (name, exact) => btn(name, exact).tap()
      const tab = name => page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name, exact: true }).tap()
      const back = () => tap('Go back')
      const heading = name => page.getByRole('heading', { name, exact: true }).waitFor()
      const move = async (...squares) => {
        for (const sq of squares) await btn(new RegExp('^' + sq + '(,|$)')).tap()
      }
      const snapshot = () => page.locator('.board .square').evaluateAll(squares => squares.map(square => square.getAttribute('aria-label')))
      const shot = async name => {
        if (!artifactRoot) return
        const dir = artifactRoot + '/' + profile
        await mkdir(dir, { recursive: true })
        await page.evaluate(async () => {
          await Promise.all([...document.querySelectorAll('.piece')].map(img => img.decode()))
          window.scrollTo(0, 0)
        })
        await page.screenshot({ path: dir + '/' + name + '.png', animations: 'disabled' })
      }
      const controlsFit = async (...names) => {
        for (const name of names) {
          const rect = await btn(name).boundingBox()
          assert.ok(rect && rect.height >= 48 && rect.y >= 0 && rect.y + rect.height <= height + 1
            && rect.x >= 0 && rect.x + rect.width <= width + 1, JSON.stringify({ profile, name, rect }))
        }
      }
      const enlarge = () => {
        if (profile === 'compact-enlarged') return page.evaluate(() => { document.documentElement.style.fontSize = '130%' })
      }

      await page.goto(url)
      if (appearance === 'light') {
        await tap('Settings')
        await page.getByRole('radio', { name: 'Light' }).check()
        await back()
      }
      await enlarge()
      await heading('Continue learning')
      assert.equal(await page.locator('.board').count(), 0)
      await controlsFit('Start first lesson', 'Explore gambits', 'Computer practice', 'Position analysis')
      assert.equal(await page.locator('nav button svg').count(), 4)
      await shot('01-home')
      await tap('Explore gambits')
      assert.equal(await btn('Library').getAttribute('aria-current'), 'page')
      await page.getByText('Play as Black · C42 · Petrov Defense · 3 lessons').waitFor()
      await shot('02-library')
      await tap('Stafford Gambit', false)
      await shot('03-gambit-details')
      await tap('Watch a guided demonstration', false)
      await page.getByText('Guided demonstration · Ply 0/1').waitFor()
      assert.equal(await page.locator('nav').count(), 0)
      const startPosition = await snapshot()
      await tap('Next move')
      await page.getByText('Guided demonstration · Ply 1/1').waitFor()
      assert.notDeepEqual(await snapshot(), startPosition)
      await shot('04-demonstration')
      await tap('Previous move')
      assert.deepEqual(await snapshot(), startPosition)
      await tap('Start practice drill')
      await page.getByText('Practice drill · Step 1/1').waitFor()
      await tap('Hint')
      await page.getByRole('img', { name: 'Hint: f8 to c5' }).waitFor()
      await controlsFit('Hint', 'Restart')
      await shot('05-hint-arrow')
      await move('f8', 'e7')
      await page.getByText('Be7 is legal. It differs from this drill’s line.').waitFor()
      await shot('06-lesson-deviation')
      await tap('Review deviation')
      await heading('Unexpected move analysis')
      assert.deepEqual(await snapshot(), startPosition)
      await controlsFit('Suggest move', 'Replay deviation')
      await tap('Replay deviation')
      await btn('e7, Black bishop').waitFor()
      await back()
      await move('f8', 'c5')
      await heading('Lesson complete')
      await tap('Next lesson')
      await move('f6', 'e4')
      await page.getByText('Practice drill · Step 2/3').waitFor()
      const checkpoint = await snapshot()
      await shot('07-trap-checkpoint')
      await page.reload()
      await enlarge()
      await tap('Resume Spot the queen bait')
      assert.deepEqual(await snapshot(), checkpoint)
      await back()
      await tab('Progress')
      await tap('Lesson deviations', false)
      await tap('Be7 instead of Bc5', false)
      assert.deepEqual(await snapshot(), startPosition)
      await back()
      await tab('Library')
      await tap('Stafford Gambit', false)
      await tap('Opponent variations', false)
      await tap('Declined')
      await controlsFit('Previous move', 'Next move', 'Analyse deviation')
      await shot('08-opponent-variations')
      await tap('Analyse deviation')
      await heading('Unexpected move analysis')
      await tap('Suggest move')
      await page.getByText('Engine suggests', { exact: false }).waitFor()
      await page.getByRole('img', { name: /Engine suggestion: [a-h][1-8] to [a-h][1-8]/ }).waitFor()
      await controlsFit('Suggest move', 'Undo', 'Reset')
      assert.equal(await page.locator('.square[data-arrow=true]').count(), 2)
      await shot('09-engine-suggestion')
      await tap('Undo')
      assert.equal(await page.locator('.board-arrow').count(), 0)
      assert.equal(remoteRequests, 0)
      assert.deepEqual(pageErrors, [])
      await context.close()
      console.log(profile + ': navigation, demonstration, drill, saved deviation, checkpoint, suggestion and 48 px actions passed')
    }
  } finally {
    await browser.close()
  }
} finally {
  server.httpServer.close()
}
