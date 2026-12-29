import React from 'react';
import { filterReciters } from '../lib/moreSearch.js';
// Reciter combobox (Ali, 2026-12-29): audio library only — tap,
// type a name in any of the 15 languages, tap the result and that
// reciter is selected. Synced pickers choose among three: no search.
export default function ReciterPicker({ items, value, onChange, nameOf, fieldsOf, query = '', setQuery, labels, search = true }) {
  if (!search) return <div className="rp"><select value={value} aria-label={labels.reciters}
    onChange={(e) => onChange(e.target.value)}>
    {items.map((i) => <option key={i.value} value={i.value}>{nameOf(i.reciter)}</option>)}</select></div>;
  const current = items.find((i) => i.value === value) ?? null;
  const { matches } = filterReciters(items, query, fieldsOf, current);
  const choose = (item) => { onChange(item.value); setQuery(''); };
  return <div className="rp">
    <div className="rsr"><label className="searchbox">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input type="search" list="ro" aria-label={labels.search}
        value={query || (current ? nameOf(current.reciter) : '')}
        onFocus={(e) => { setQuery(''); e.target.select(); }}
        onChange={(e) => { const q = e.target.value; setQuery(q);
          const hit = matches.find((i) => nameOf(i.reciter) === q); if (hit) choose(hit); }}
        onKeyDown={(e) => { if (e.key === 'Enter' && matches.length) { e.preventDefault(); choose(matches[0]); } }} /></label>
      {query.trim() && <button type="button" className="rc" aria-label={labels.clear} onClick={() => setQuery('')}>✕</button>}</div>
    <datalist id="ro">{matches.map((item) => <option key={item.value} value={nameOf(item.reciter)} />)}</datalist>
    {query.trim() && (matches.length
      ? <p className="notice" role="status">{labels.count(matches.length)} {labels.results}</p>
      : <p className="notice">{labels.noResults}</p>)}
  </div>;
}
