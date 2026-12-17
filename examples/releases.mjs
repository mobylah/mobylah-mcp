import { PhoneError } from '../src/client.mjs'

export const defaults = ['microsoft/playwright', 'mobile-next/mobile-mcp']

const validRepo = x => typeof x === 'string' && /^[a-z\d][a-z\d-]{0,38}\/[a-z\d][a-z\d._-]{0,49}$/i.test(x)

export function repositories(input) {
  const repos = input.length ? input : defaults
  if (repos.length !== 2 || repos.some(x => !validRepo(x)) ||
      repos[0].toLowerCase() === repos[1].toLowerCase()) {
    throw new PhoneError('Enter two distinct public GitHub repositories as owner/name.')
  }
  return [...repos]
}

// Copy only typed release metadata. Never use release notes, asset URLs, titles
// or instructions supplied by a page as input to a phone action.
export function flagged(notes) {
  // An explicit Markdown section is a signal for human review. A missing
  // section cannot establish that an upgrade is safe.
  const headings = String(notes ?? '').replaceAll(/^`{3}[^]*?^`{3}.*$/gm, '')
  return /^#{1,6}\s+[^a-z\d\r\n]*breaking changes?\b/im.test(headings)
}

export async function latest(repo, get = fetch) {
  if (!validRepo(repo)) throw new PhoneError('Use a public GitHub owner/name.')
  const response = await get('https://api.github.com/repos/' + repo + '/releases/latest', {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'mobylah-release-watch' },
    credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(15000)
  })
  if (!response.ok) throw new PhoneError('Could not fetch a public release. Check the names and GitHub rate limit.')
  const { tag_name: tag, published_at: date, draft, prerelease, html_url: link, body } = await response.json()
  if (draft !== false || prerelease !== false || typeof tag !== 'string' ||
      !/^[a-z\d][a-z\d_.+-]{0,39}$/i.test(tag) || typeof date !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().replace('.000Z','Z') !== date) {
    throw new PhoneError('Unsupported release tag or publication date.')
  }
  const path = 'https://github.com/' + repo + '/releases/tag/'
  const url = path + encodeURIComponent(tag)
  if (typeof link !== 'string' || link.slice(0, path.length).toLowerCase() !== path.toLowerCase() ||
      ![encodeURIComponent(tag), tag].includes(link.slice(path.length))) {
    throw new PhoneError('Unexpected release URL.')
  }
  return { repo, tag, date, url, breaking: flagged(body) }
}

export async function compare(input, { get, browser } = {}) {
  const items = await Promise.all(repositories(input).map(repo => latest(repo, get)))
  if (browser) await browser(items)
  items.sort((a,b) => Number(b.breaking) - Number(a.breaking) ||
    b.date.localeCompare(a.date) || a.repo.localeCompare(b.repo))
  const [a,b] = items
  const reason = a.breaking !== b.breaking ? 'Breaking Changes section' :
    a.date !== b.date ? 'More recent release' : 'Same publication time'
  const short = item => item.repo.split('/')[1]
  const sameName = short(a).toLowerCase() === short(b).toLowerCase()
  const label = item => (sameName ? item.repo : short(item)) + ' ' + item.tag
  const title = [a,b].map(label).join(' vs ')
  if (title.length > 90) throw new PhoneError('Names too long for a phone summary.')
  const task = 'Review ' + label(a) + (a.breaking ? ' for breaking changes' : '')
  if (task.length > 94) throw new PhoneError('Review task too long for the phone.')
  const body = [
    title,
    'Review first · ' + label(a) + '\n' + reason,
    ...items.map(item => item.date.slice(0,10) + '  ·  ' + item.tag + '\n' + item.url)
  ].join('\n\n')
  return { items, reason, title, task, body }
}
