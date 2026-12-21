import React, { useEffect, useRef, useState } from 'react'
import { useGetCollegesQuery } from '../../services/collegeApi'

export function CollegeCombobox({ selected, onSelect }) {
  const [typed, setTyped] = useState(selected?.name || '')
  const [term, setTerm] = useState('')
  const [cursor, setCursor] = useState(null)
  const [results, setResults] = useState({ key: '', items: [] })
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const sentinel = useRef(null)
  const searchGeneration = useRef(0)
  const requestedCursors = useRef(new Set())
  useEffect(() => {
    const timer = setTimeout(() => setTerm(typed.trim()), 300)
    return () => clearTimeout(timer)
  }, [typed])
  const searching = open && term.length >= 2
  const { currentData, isFetching, isError, refetch } = useGetCollegesQuery(
    { q: term, cursor }, { skip: !searching },
  )
  const page = currentData?.data
  const items = searching && results.key === term ? results.items : []
  useEffect(() => {
    if (!page || !searching) return
    setResults((previous) => {
      const prior = previous.key === term ? previous.items : []
      const seen = new Set(prior.map((item) => item.id))
      const added = page.items.filter((item) => !seen.has(item.id))
      if (previous.key === term && !added.length) return previous
      return { key: term, items: [...prior, ...added] }
    })
  }, [page, searching, term])
  const loadMore = (nextCursor, generation) => {
    if (!nextCursor || searchGeneration.current !== generation ||
      requestedCursors.current.has(nextCursor)) return
    requestedCursors.current.add(nextCursor)
    setCursor(nextCursor)
  }
  useEffect(() => {
    if (!page?.hasMore || !page.nextCursor || isFetching || !sentinel.current || !searching ||
      typeof IntersectionObserver === 'undefined') return undefined
    const generation = searchGeneration.current
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) loadMore(page.nextCursor, generation)
    })
    observer.observe(sentinel.current)
    return () => observer.disconnect()
  }, [page, isFetching, searching])
  const change = (value) => {
    searchGeneration.current += 1
    requestedCursors.current.clear()
    setTyped(value)
    setTerm('')
    setResults({ key: '', items: [] })
    setCursor(null)
    setActive(0)
    setOpen(true)
    onSelect(null)
  }
  const choose = (item) => {
    searchGeneration.current += 1
    requestedCursors.current.clear()
    onSelect(item)
    setTyped(item.name)
    setTerm('')
    setCursor(null)
    setResults({ key: '', items: [] })
    setOpen(false)
  }
  const keyDown = (event) => {
    if (event.key === 'Escape') { setOpen(false); return }
    if (!open || !items.length) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((value) => (value + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length)
    }
    if (event.key === 'Enter') { event.preventDefault(); choose(items[active]) }
  }
  return <div className="relative">
    <label htmlFor="collegeSearch" className="block mb-1 text-sm font-medium">College</label>
    <input id="collegeSearch" role="combobox" aria-autocomplete="list" aria-expanded={open}
      aria-controls="college-options" aria-activedescendant={open && items[active] ? `college-${items[active].id}` : undefined}
      value={typed} onChange={(event) => change(event.target.value)} onFocus={() => setOpen(true)}
      onKeyDown={keyDown} autoComplete="off" placeholder="Search college, district or state"
      className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-sm" />
    {selected && <p className="text-xs text-green-700 mt-1">Selected: {selected.name}, {selected.district_name}, {selected.state_name}</p>}
    {open && <div id="college-options" role="listbox" className="absolute z-20 bg-white border rounded-xl shadow-lg w-full mt-1 max-h-64 overflow-auto">
      {term.length < 2 && <p className="p-3 text-sm">Type at least two characters to search.</p>}
      {isFetching && <p className="p-3 text-sm">Searching colleges...</p>}
      {isError && <p role="alert" className="p-3 text-sm">Search failed. <button type="button" onClick={refetch} className="underline">Retry</button></p>}
      {!isFetching && !isError && searching && !items.length && <p className="p-3 text-sm">No colleges found.</p>}
      {items.map((item, index) => <button key={item.id} id={`college-${item.id}`} type="button" role="option"
        aria-selected={index === active} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(item)}
        className={`block w-full text-left p-3 text-sm border-b ${index === active ? 'bg-blue-50' : 'hover:bg-gray-50'}`}>
        <span className="block font-medium">{item.name}</span>
        <span className="text-gray-600">{item.district_name}, {item.state_name}</span>
      </button>)}
      {page?.hasMore && <div ref={sentinel} className="p-2 text-center text-xs">
        <button type="button" onClick={() => loadMore(page.nextCursor, searchGeneration.current)}
          disabled={isFetching} className="underline text-blue-700">Load more colleges</button>
      </div>}
    </div>}
  </div>
}
