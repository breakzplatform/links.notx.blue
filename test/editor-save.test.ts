// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initLocale } from '../src/i18n'
import { createEditorState, releaseEditor, renderEditor, type EditorState } from '../src/ui/editor'
import { encodeIcon } from '../src/lib/image/encode'
import { saveLink } from '../src/lib/profile-links'
import type { Xrpc } from '../src/lib/types'

vi.mock('../src/lib/image/encode', () => ({ encodeIcon: vi.fn() }))
vi.mock('../src/lib/profile-links', async importOriginal => ({
  ...await importOriginal<typeof import('../src/lib/profile-links')>(),
  saveLink: vi.fn(async () => ({ uri: 'at://did:plc:alice/app.bsky.actor.link/a', cid: 'cid' })),
}))

type Encoded = { blob: Blob; size: number; mime: string }

describe('editor save', () => {
  let state: EditorState
  let main: HTMLElement
  let encodes: { label: string; resolve: (value: Encoded) => void }[]

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    initLocale()
    encodes = []
    vi.mocked(encodeIcon).mockImplementation(() => new Promise(resolve => {
      encodes.push({ label: state.presetText, resolve })
    }))
    state = createEditorState()
    state.url = 'https://example.com'
    state.presetTouched = true
    main = document.createElement('main')
    document.body.append(main)
    renderEditor(main, {
      state, shownCount: 0, xrpc: {} as Xrpc,
      onBack() {}, onStatus() {}, onSaved() {}, onSaveFailed() {}, onConflict() {},
    })
  })
  afterEach(() => {
    releaseEditor(state)
    main.remove()
    vi.useRealTimers()
  })

  function input(id: string, value: string) {
    const field = main.querySelector<HTMLInputElement>(`#${id}`)!
    field.value = value
    field.dispatchEvent(new Event('input', { bubbles: true }))
  }
  function finish(index: number) {
    const encode = encodes[index]!
    const blob = new Blob([encode.label], { type: 'image/png' })
    encode.resolve({ blob, size: 256, mime: 'image/png' })
  }
  function submit() {
    main.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }))
  }
  async function settle() {
    for (let index = 0; index < 10; index++) await Promise.resolve()
  }

  it('uploads the icon of the newest edit when an encode overtakes the save', async () => {
    input('preset-text', 'B')
    await vi.advanceTimersByTimeAsync(160)
    finish(0)
    await settle()
    input('preset-text', 'C')
    submit()
    input('preset-text', 'D')
    await vi.advanceTimersByTimeAsync(160)
    finish(1)
    await settle()
    expect(saveLink).not.toHaveBeenCalled()
    finish(2)
    await settle()
    expect(saveLink).toHaveBeenCalledOnce()
    const icon = vi.mocked(saveLink).mock.calls[0]![1].icon as Blob
    expect(await icon.text()).toBe('D')
  })

  it('does not save after the editor is released during the encode', async () => {
    input('preset-text', 'B')
    await vi.advanceTimersByTimeAsync(160)
    finish(0)
    await settle()
    input('preset-text', 'C')
    submit()
    releaseEditor(state)
    finish(encodes.length - 1)
    await settle()
    expect(saveLink).not.toHaveBeenCalled()
  })
})
