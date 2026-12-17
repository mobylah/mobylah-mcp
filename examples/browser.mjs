import { PhoneError } from '../src/client.mjs'

// Optional local browser pass. Only visit the two requested GitHub release pages.
// Expose no GitHub credentials, installed extensions or personal browser profile.
export async function verifyMobile(releases, { webkit, inspect } = {}) {
  if (!webkit) {
    try { ({ webkit } = await import('playwright')) }
    catch { throw new PhoneError('Install the optional Playwright package and WebKit. See docs/browser.md.') }
  }
  const browser = await webkit.launch({ headless: true })
  try {
    for (const { repo, tag, date, url, breaking } of releases) {
      const start = 'https://github.com/' + repo + '/releases/latest'
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
        serviceWorkers: 'block', acceptDownloads: false, locale: 'en-US', timezoneId: 'UTC'
      })
      try {
        await page.route('**/*', route => {
          const req = route.request()
          const u = new URL(req.url())
          const pass = req.resourceType() === 'document'
            ? req.url() === start || req.url() === url
            : ['https://github.githubassets.com','https://avatars.githubusercontent.com'].includes(u.origin)
          return req.method() === 'GET' && pass ? route.continue() : route.abort()
        })
        const response = await page.goto(start, { waitUntil: 'domcontentloaded', timeout: 25000 })
        if (!response?.ok() || page.url() !== url) throw new PhoneError('Release link changed. Check GitHub again.')
        const heading = page.locator('main h1').first()
        const time = page.locator('main relative-time[datetime]').first()
        await heading.waitFor({ state: 'visible', timeout: 8000 })
        const rendered = await page.locator('main').innerText()
        const tagMatch = rendered.split(/\s+/).some(word => word === tag)
        const headingFound = await page.locator('main .markdown-body :is(h1,h2,h3,h4,h5,h6)').evaluateAll(nodes =>
          nodes.some(h => /^[^a-z0-9]*breaking changes?\b/i.test(h.innerText)))
        if (headingFound !== breaking || !tagMatch || !await time.isVisible() || await time.getAttribute('datetime') !== date) {
          throw new PhoneError('Mobile page and release metadata disagree. No phone changes.')
        }
        await inspect?.(page, { repo, tag, date })
      } finally {
        await page.close()
      }
    }
  } finally {
    await browser.close()
  }
}
