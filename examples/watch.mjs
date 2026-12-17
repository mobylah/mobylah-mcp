import { PhoneError } from '../src/client.mjs'

function check(ok, message = 'Unexpected screen. Inspect the phone before continuing.') {
  if (!ok) throw new PhoneError(message)
}

// Never infer a button from its position. Only use IDs from the latest response.
export async function saveReview(client, brief, report = () => {}) {
  const { task, body, title } = brief
  let s = await client.call('phone_screen')
  const expect = app => {
    check(s?.app === app && s.loading === false && /^[a-f0-9]{24}$/.test(s.revision) && Array.isArray(s.controls))
    check(new Set(s.controls.map(c => c.control)).size === s.controls.length)
  }
  const match = label => s.controls.filter(c => c.label === label)
  const control = (label, field = false) => {
    const items = match(label).filter(c => !!c.field === field)
    check(items.length === 1 && /^v\d{1,4}$/.test(items[0].control))
    return items[0]
  }
  const act = async (name, args, app) => {
    const revision = s.revision
    s = await client.call(name, { ...args, revision })
    expect(app)
    check(s.revision !== revision)
    await report(app, name)
  }
  const tap = (label, app = s.app) => act('phone_tap', { control: control(label).control }, app)
  const type = async (label, text) => {
    const field = control(label, true)
    check(field.value === '', 'The field already has text. Stopped without replacing it.')
    await act('phone_type', { control: field.control, text }, s.app)
    check(control(label, true).value === text)
  }
  expect('home')
  for (const label of ['Notes','Calendar']) control(label)
  check(s.controls.some(c => /^Reminders(?: \d+ open)?$/.test(c.label) && !c.field),
    'Share Notes, Calendar and Reminders with this client first.')
  await tap('Notes', 'Notes')
  check(control('Search notes', true).value === '')
  const saved = () => s.controls.filter(c => !c.field && c.label.startsWith(title + ' '))
  check(saved().length <= 1, 'More than one matching note. Inspect the phone.')
  const created = !saved().length
  if (created) {
    // An empty phone can have two New note buttons. Filter the list to leave
    // only the header action before selecting a unique control.
    if (match('New note').length > 1) await type('Search notes', title)
    await tap('New note')
    await type('Note text', body)
    await tap('Done')
  }
  check(saved().length === 1, 'The new note was not visible. Inspect Notes.')
  await tap(saved()[0].label)
  check(control('Note text', true).value === body, 'The saved note differs. Stopped before scheduling.')
  await tap('Notes')
  await act('phone_home', {}, 'home')
  const scheduled = () => match('Complete ' + task).length + match('Reopen ' + task).length
  const reminderApp = s.controls.find(c => /^Reminders(?: \d+ open)?$/.test(c.label) && !c.field)
  check(reminderApp)
  await tap(reminderApp.label, 'Reminders')
  check(scheduled() <= 1)
  if (scheduled()) return { created, scheduled: false }
  await tap('View in Calendar', 'Calendar')
  await tap('Tomorrow')
  check(scheduled() === 0)
  await type('New reminder', task)
  await tap('Add reminder')
  check(match('Complete ' + task).length === 1, 'Check Calendar before trying again.')
  await tap('Open Reminders', 'Reminders')
  check(match('Complete ' + task).length === 1, 'Check Reminders before trying again.')
  return { created, scheduled: true }
}
