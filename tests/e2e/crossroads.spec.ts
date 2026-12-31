import { test, expect, type Page } from '@playwright/test'

const entry = '/crossroads.html'

async function catalogOnly(page: Page) {
  // The local gateway is never allowed to spend real provider credits in CI.
  await page.route('**/__abq/director', async (route) => {
    if (route.request().postDataJSON().action !== 'models') {
      await route.abort()
      throw Error('Unexpected generation in an offline game')
    }
    await route.fulfill({ json: { models: [{ id: 'offline/qa', label: 'No network' }] } })
  })
}
async function offline(page: Page) {
  await catalogOnly(page)
  await page.goto(entry)
  await page.getByRole('button', { name: '游戏设置', exact: true }).click()
  await page.getByRole('button', { name: '本地推演', exact: true }).click()
  await page.getByRole('button', { name: '完成', exact: true }).click()
  await page.getByRole('button', { name: '进入街区' }).click()
}
test('the game is reachable from the existing landing and does not reclaim Story or chat', async ({ page }) => {
  await catalogOnly(page)
  await page.goto('/')
  await page.locator('a.abq-entry').click()
  await expect(page).toHaveURL(/crossroads\.html$/)
  await expect(page.getByRole('heading', { name: '日落之前' })).toBeVisible()
  await page.goBack()
  await expect(page.locator('.cold-open-showcase')).toBeVisible()
})
test('offline play begins with an identity, decisions survive reload and a fork keeps the old future', async ({
  page,
}) => {
  test.setTimeout(90000)
  await offline(page)
  await page.getByRole('button', { name: /自定$/ }).click()
  await page.getByLabel('自定义身份').fill('深夜送报员')
  await page.getByLabel('你想改变什么？').fill('我想送出最后一份报纸。')
  await page.getByRole('button', { name: '开始改写' }).click()
  await expect(page.locator('.hudclock')).toContainText('17:20')
  await page.locator('.choice').first().click()
  await expect(page.locator('.hudclock')).toContainText('17:25')
  await page.reload()
  await expect(page.locator('.resume-line')).toContainText('深夜送报员')
  await page.getByRole('button', { name: '继续游戏' }).click()
  await expect(page.locator('.hudclock')).toContainText('17:25')
  await page.getByRole('button', { name: '随身手记' }).click()
  await page.getByRole('button', { name: '时间线', exact: true }).click()
  await page.locator('.node-row').first().click()
  await page.getByRole('button', { name: '从这里改写' }).click()
  await page.locator('.choice').nth(1).click()
  await expect(page.locator('.hudclock')).toContainText('17:26')
  await page.getByRole('button', { name: '随身手记' }).click()
  await page.getByRole('button', { name: '时间线', exact: true }).click()
  await expect(page.locator('.node-row')).toHaveCount(3)
  await page.keyboard.press('Escape')
  for (let i = 0; i < 11 && (await page.locator('.choice').count()); i++)
    await page.locator('.choice').first().click()
  await expect(page.getByRole('button', { name: '查看尾声' })).toBeVisible()
  await page.getByRole('button', { name: '查看尾声' }).click()
  await expect(page.locator('.contrast')).toContainText('原来的故事')
  await expect(page.locator('.contrast')).toContainText('你留下的结局')
})
test('a cut-off model response cannot advance time, lose draft text, or trigger another attempt', async ({
  page,
}) => {
  test.setTimeout(60000)
  let calls = 0
  await page.route('**/__abq/director', async (route) => {
    const msg = route.request().postDataJSON()
    if (msg.action === 'models') {
      await route.fulfill({ json: { models: [{ id: 'unit/invalid', label: 'Incomplete' }] } })
      return
    }
    calls++
    await route.fulfill({ json: { model: 'unit/invalid', text: '{"headline":"unfinished' } })
  })
  await page.goto(entry)
  await expect(page.locator('button.status')).toContainText('Incomplete')
  await page.getByRole('button', { name: '进入街区' }).click()
  await page.getByRole('button', { name: '开始改写' }).click()
  await page.getByRole('button', { name: '这一步用本地推演' }).click()
  await page.locator('.free-action textarea').fill('去邮局确认那个地址。')
  await page.getByRole('button', { name: '执行自由行动' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.hudclock')).toContainText('17:20')
  await expect(page.locator('.free-action textarea')).toHaveValue('去邮局确认那个地址。')
  expect(calls).toBe(2)
})
test('a narrow viewport can choose the destination, expand the sheet and inspect a clue', async ({ page }) => {
  test.setTimeout(90000)
  await page.setViewportSize({ width: 390, height: 844 })
  await offline(page)
  await page.getByRole('button', { name: '开始改写' }).click()
  await page.getByRole('button', { name: '展开', exact: true }).click()
  await expect(page.locator('.scene.expanded')).toBeVisible()
  await page.locator('.physical').click()
  if (!(await page.getByRole('dialog', { name: '找到物证' }).isVisible())) await page.locator('.search-go').click()
  await page.getByRole('button', { name: '收进手记' }).click({ timeout: 40000 })
  await page.getByRole('button', { name: '街区地图' }).click()
  await expect(page.locator('.map-index button')).toHaveCount(6)
  await page.locator('.map-index button').filter({ hasText: '日落旅馆' }).click()
  await expect(page.locator('.scene-nav')).toContainText('日落旅馆', { timeout: 42000 })
  await expect(page.locator('.hudclock')).toContainText('17:20')
  expect(await page.locator('main').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})

test('keyboard navigation, archive roundtrip, and changing mode after cancellation', async ({ page }) => {
  test.setTimeout(90000)
  let turns = 0
  let finish: () => void = () => {}
  const barrier = new Promise<void>((resolve) => {
    finish = resolve
  })
  await page.route('**/__abq/director', async (route) => {
    const msg = route.request().postDataJSON()
    if (msg.action === 'models') {
      await route.fulfill({ json: { models: [{ id: 'unit/pending', label: 'In transit' }] } })
      return
    }
    turns++
    await barrier
    await route.fulfill({ json: { error: 'cancelled' } }).catch(() => {})
  })
  await page.goto(entry)
  const start = page.getByRole('button', { name: '进入街区' })
  await start.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: '开始改写' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect.poll(() => turns).toBe(1)
  await page.keyboard.press('Escape')
  finish()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: '游戏设置', exact: true }).click()
  await page.getByRole('button', { name: '本地推演', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '开始改写' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('main.mode-street')).toBeVisible()
  await page.keyboard.press('m')
  await expect(page.getByRole('heading', { name: '街区地图' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '随身手记' }).click()
  await page.getByRole('button', { name: '我的时间线与备份' }).click()
  const file = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出' }).click()
  const saved = await file
  expect(saved.suggestedFilename()).toMatch(/^ABQ-.*\.json$/)
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"nodes":[]}') })
  await expect(page.getByRole('alert')).toBeVisible()
  await page.locator('input[type=file]').setInputFiles(await saved.path())
  await expect(page.locator('main.mode-scene')).toBeVisible()
  await page.getByRole('button', { name: '随身手记' }).click()
  await page.getByRole('button', { name: '我的时间线与备份' }).click()
  await expect(page.locator('.save-row')).toHaveCount(2)
  expect(turns).toBe(1)
})
