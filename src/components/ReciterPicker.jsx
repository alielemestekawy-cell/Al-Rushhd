import React, { useEffect, useId, useRef, useState } from 'react';
import { filterReciters } from '../lib/moreSearch.js';
import {
  chooseReciterSearch, clearReciterSearch, reciterSearchText,
} from '../lib/reciterPicker.js';

// Reciter combobox (Ali, 2026-12-29/30): audio library only — tap,
// type a name in any of the 15 languages, tap the result and that
// reciter is selected. This is an app-built list, not native datalist:
// Android Chrome (browser and installed PWA alike) would neither
// open the native list nor let Ali clear the current name. Synced
// pickers choose among three reciters, so they keep no search.
const btn = {
  border: '1px solid var(--line-soft)', borderRadius: 14,
  background: 'var(--bg2)', color: 'var(--gold)', cursor: 'pointer',
};
const listStyle = {
  position: 'relative', display: 'grid', gap: 4, maxHeight: 'min(320px,50vh)',
  overflowY: 'auto', padding: 6, border: '1px solid var(--line-soft)',
  borderRadius: 14, background: 'var(--bg2)',
};
const optionStyle = (selected) => ({
  width: '100%', padding: '10px 12px', border: 0, borderRadius: 10,
  background: selected ? 'var(--card)' : 'transparent',
  color: 'var(--ink)', cursor: 'pointer', textAlign: 'start',
});

export default function ReciterPicker({ items, value, onChange, nameOf, fieldsOf, query = '', setQuery, labels, search = true }) {
  const [open, setOpen] = useState(false);
  // null = show the selected reciter; '' = name cleared for typing.
  const [draft, setDraft] = useState(() => query || null);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();

  const reset = () => { setDraft(null); setQuery(''); setOpen(false); };
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!rootRef.current?.contains(e.target)) reset(); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  useEffect(() => {
    if (!open || draft) return;
    const list = listRef.current;
    const selected = list?.querySelector('[aria-selected="true"]');
    if (list && selected) list.scrollTop = Math.max(0, selected.offsetTop - list.clientHeight / 2);
  }, [open, draft, value]);

  if (!search) return <div className="rp"><select value={value} aria-label={labels.reciters}
    onChange={(e) => onChange(e.target.value)}>
    {items.map((i) => <option key={i.value} value={i.value}>{nameOf(i.reciter)}</option>)}</select></div>;

  const current = items.find((i) => i.value === value) ?? null;
  const { matches } = filterReciters(items, draft ?? '', fieldsOf, current);
  const choose = (item) => {
    const next = chooseReciterSearch(item);
    onChange(next.value); setDraft(next.draft); setQuery(next.query); setOpen(next.open);
    inputRef.current?.blur();
  };
  const clear = () => {
    const next = clearReciterSearch();
    setDraft(next.draft); setQuery(next.query); setOpen(next.open);
    inputRef.current?.focus();
  };
  const startSearch = () => { if (draft === null) { setDraft(''); setQuery(''); } setOpen(true); };

  return <div className="rp" ref={rootRef}
    onBlur={(e) => { if (e.relatedTarget && !rootRef.current?.contains(e.relatedTarget)) reset(); }}>
    <div className="rsr"><label className="searchbox">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input ref={inputRef} type="text" inputMode="search" enterKeyHint="search"
        autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
        role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
        aria-label={labels.search} placeholder={labels.search}
        style={{ padding: 11, border: '1px solid var(--line-soft)', borderRadius: 14, background: 'var(--bg2)', color: 'var(--ink)', maxWidth: '100%', minHeight: 44 }}
        value={reciterSearchText(draft, current ? nameOf(current.reciter) : '')}
        onFocus={startSearch} onClick={startSearch}
        onChange={(e) => { setDraft(e.target.value); setQuery(e.target.value); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && matches.length) { e.preventDefault(); choose(matches[0]); }
          else if (e.key === 'ArrowDown') { e.preventDefault(); startSearch(); }
          else if (e.key === 'Escape') reset();
        }} /></label>
      <button type="button" className="rc" style={btn} aria-label={labels.clear}
        onMouseDown={(e) => e.preventDefault()} onClick={clear}>✕</button>
      <button type="button" className="rc" style={btn} aria-label={labels.reciters}
        aria-expanded={open} aria-controls={listId}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => (open ? reset() : startSearch())}>
        <span aria-hidden="true" style={{ display: 'inline-block', transform: open ? 'rotate(180deg)' : 'none' }}>▾</span>
      </button></div>
    {open && (matches.length
      ? <div id={listId} ref={listRef} role="listbox" aria-label={labels.reciters} style={listStyle}>
        {matches.map((item) => {
          const selected = item.value === value;
          return <button key={item.value} type="button" role="option" tabIndex={-1} aria-selected={selected}
            style={optionStyle(selected)} onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(item)}>{selected ? '✓ ' : ''}{nameOf(item.reciter)}</button>;
        })}
      </div>
      : <p className="notice">{labels.noResults}</p>)}
    {draft?.trim() && matches.length > 0
      && <p className="notice" role="status">{labels.count(matches.length)} {labels.results}</p>}
  </div>;
}
