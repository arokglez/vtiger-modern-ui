// @vitest-environment happy-dom
/**
 * Cloud list adapter (src/adapters/v7/lists.ts) on a minimal v7 list: the magnifier toggles the search row of the
 * original table; with layout.listSearch (1.1.0) the row stays open and the toggle is not offered. Teardown restores v7.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createScope } from '../src/boot/runtime'
import { startLists } from '../src/adapters/v7/lists'

const TEXTS = { filters: 'Lists', search: 'Search columns', more: 'More', close: 'Close', rowActions: 'Actions' }

function renderList(searchParams = '[]'): void {
  document.body.innerHTML = `
    <div id="page"><nav class="app-fixed-navbar"><div id="appnav"></div></nav>
      <input type="hidden" id="view" value="List" />
      <div id="listViewContent" class="listViewPageDiv">
        <input type="hidden" id="currentSearchParams" value='${searchParams}' />
        <div id="listview-actions"><div class="listViewActionsContainer"></div></div>
        <div id="table-content"><table id="listview-table"><thead>
          <tr class="listViewContentHeader"><th>Name</th></tr>
          <tr class="searchRow"><th><input type="text" name="accountname" /></th></tr>
        </thead></table></div>
      </div>
    </div>`
}

const html = document.documentElement
const searchButton = (): HTMLButtonElement | null => document.querySelector<HTMLButtonElement>('.mu-list-search')

describe('list search row', () => {
  let scope: ReturnType<typeof createScope>
  beforeEach(() => { scope = createScope('lists') })
  afterEach(() => {
    scope.dispose()
    document.body.innerHTML = ''
  })

  it('is closed by default and opened by the magnifier', () => {
    renderList()
    startLists(scope, TEXTS)
    expect(html.hasAttribute('data-mu-list-search')).toBe(false)
    const button = searchButton()
    expect(button?.hidden).toBe(false)
    button?.click()
    expect(html.hasAttribute('data-mu-list-search')).toBe(true)
    expect(button?.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(document.querySelector('.searchRow input'))
    button?.click()
    expect(html.hasAttribute('data-mu-list-search')).toBe(false)
  })

  it('stays open when an existing search is restored', () => {
    renderList('[[["accountname","c","MU"]]]')
    startLists(scope, TEXTS)
    expect(html.hasAttribute('data-mu-list-search')).toBe(true)
    expect(searchButton()?.hidden).toBe(false)
  })

  it('is always open with layout.listSearch: no toggle, a click cannot close it, teardown restores v7', () => {
    renderList()
    startLists(scope, TEXTS, { alwaysSearch: true })
    expect(html.hasAttribute('data-mu-list-search')).toBe(true)
    const button = searchButton()
    expect(button?.hidden).toBe(true)
    button?.click()
    expect(html.hasAttribute('data-mu-list-search')).toBe(true)
    scope.dispose()
    expect(html.hasAttribute('data-mu-list-search')).toBe(false)
    expect(searchButton()).toBeNull()
  })
})
