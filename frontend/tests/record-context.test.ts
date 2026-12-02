// @vitest-environment happy-dom
/**
 * Header fields panel (ⓘ) of a record (src/record/presentation.ts). The record's tags open with it but lie outside the
 * header: in the header block of the record window, after the header in a `.row > .col-*` on a full page. A pointerdown
 * on their controls, or in a dialog/popover they open, keeps the panel open; anywhere else closes it (1.1.1).
 */
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { createScope } from '../src/boot/runtime'
import { presentRecord } from '../src/record/presentation'

const TEXTS = {
  sections: 'Sections', search: 'Search', empty: 'Nothing', close: 'Close', open: 'Open', actions: 'Actions',
  context: 'Record information', more: 'More', previous: 'Previous', next: 'Next', noRelated: 'No records',
}

const TAGS = `<div class="tagContainer">
  <div class="tag-contents"><div class="detailTagList">
    <span class="tag" data-id="7"><span class="tagLabel">Tag</span><i class="deleteTag fa fa-times"></i></span>
    <a href="javascript:void(0);" class="moreTags"><span class="tagMoreCount">2</span> more</a>
  </div></div>
  <div id="addTagContainer"><a id="addTagTriggerer" class="badge">Add tag</a></div>
</div>`
const HEADER = '<div class="detailview-header"><div class="row"><span class="recordLabel">MU record</span></div></div>'
const CONTENT = '<div class="detailview-content"><table><tr><td class="fieldLabel">Label</td></tr></table></div>'

const VARIANTS = {
  // ModernUI's Record.tpl in #overlayPageContent, the core's single page overlay (a Bootstrap .modal).
  'record window': `<div id="overlayPageContent" class="modal"><div class="overlayDetail detailViewContainer">
    <div class="detailview-header-block">${HEADER}${TAGS}</div>${CONTENT}</div></div>`,
  // Core DetailViewPreProcess.tpl: the tags in a row after the header, inside the header block.
  'full page': `<div class="detailViewContainer"><div class="content-area">
    <div class="detailview-header-block">${HEADER}<div class="row"><div class="col-lg-6">${TAGS}</div></div></div>
    ${CONTENT}</div></div>`,
} as const

function element(selector: string, within: ParentNode = document): HTMLElement {
  const found = within.querySelector<HTMLElement>(selector)
  if (found === null) throw new Error(`no ${selector}`)
  return found
}

function press(target: Element, type: string, init: KeyboardEventInit = {}): Event {
  const event = type === 'keydown' ? new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init }) : new Event(type, { bubbles: true })
  target.dispatchEvent(event)
  return event
}

describe.each(Object.entries(VARIANTS))('header fields panel with tags: %s', (_, markup) => {
  let scope: ReturnType<typeof createScope>
  let root: HTMLElement

  async function open(): Promise<void> {
    await nextTick() // The toggle reads its props, re-rendered after a change of the panel state.
    document.querySelector<HTMLButtonElement>('.mu-record-context-toggle')?.click()
    await nextTick()
    expect(root.classList.contains('mu-record-context-open')).toBe(true)
  }

  function start(): void {
    // happy-dom has no FontFaceSet; the header measures its buttons again once the fonts are ready.
    if (!('fonts' in document)) Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() }, configurable: true })
    document.body.innerHTML = markup
    root = element('.detailViewContainer')
    scope = createScope('record-presentation')
    presentRecord(scope, root, TEXTS)
  }

  afterEach(() => {
    scope.dispose()
    document.body.innerHTML = ''
  })

  it('stays open for the tag controls: delete, more, add tag', async () => {
    start()
    await open()
    for (const selector of ['.deleteTag', '.moreTags', '#addTagTriggerer', '.tagContainer']) {
      press(element(selector, root), 'pointerdown')
      expect(root.classList.contains('mu-record-context-open'), selector).toBe(true)
    }
  })

  it('stays open in the dialogs and popovers the tag controls open', async () => {
    start()
    await open()
    document.body.insertAdjacentHTML('beforeend', `
      <div class="modal myModal"><div class="modal-dialog"><form class="detailShowAllModal"><input name="createNewTag" /></form></div></div>
      <div class="popover"><div class="popover-content"><input name="tagName" /></div></div>`)
    press(element('[name="createNewTag"]'), 'pointerdown')
    press(element('.myModal'), 'pointerdown')
    press(element('[name="tagName"]'), 'pointerdown')
    expect(root.classList.contains('mu-record-context-open')).toBe(true)
  })

  it('closes on any other place, also inside the record and its own overlay', async () => {
    start()
    await open()
    press(element('td.fieldLabel', root), 'pointerdown')
    expect(root.classList.contains('mu-record-context-open')).toBe(false)
    await open()
    press(document.body, 'pointerdown')
    expect(root.classList.contains('mu-record-context-open')).toBe(false)
  })

  it('closes on Escape from the tags without passing it on (the record window closes on Escape too)', async () => {
    start()
    await open()
    let passed = false
    const outer = (): void => { passed = true }
    document.addEventListener('keydown', outer)
    try {
      const event = press(element('.moreTags', root), 'keydown', { key: 'Escape' })
      expect(root.classList.contains('mu-record-context-open')).toBe(false)
      expect(event.defaultPrevented).toBe(true)
      expect(passed).toBe(false)
      // With the panel closed, Escape is left to the record window again.
      press(element('.moreTags', root), 'keydown', { key: 'Escape' })
      expect(passed).toBe(true)
    } finally {
      document.removeEventListener('keydown', outer)
    }
  })
})
