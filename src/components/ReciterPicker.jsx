import React, { useEffect, useId, useRef, useState } from 'react';
import { filterReciters } from '../lib/moreSearch.js';
import {
  chooseReciterSearch, clearReciterSearch, reciterSearchText,
} from '../lib/reciterPicker.js';
import { variantKeyOf } from '../lib/reciterVariants.js';

// Recitation-version names in all 15 languages live in this lazy
// chunk (not the initial bundle): [label, murattal, mujawwad,
// muallim, 1967 recording, Hafs, Warsh, Qalun, al-Duri].
const VARIANT_NAMES = {
  ar: ["نسخة التلاوة", "مرتل", "مجود", "المصحف المعلم", "تسجيل عام 1967", "حفص عن عاصم", "ورش عن نافع", "قالون عن نافع", "الدوري عن أبي عمرو"],
  en: ["Recitation version", "Murattal", "Mujawwad", "Muallim (teaching)", "1967 recording", "Hafs from Asim", "Warsh from Nafi", "Qalun from Nafi", "Al-Duri from Abu Amr"],
  ur: ["تلاوت کا نسخہ", "مرتل", "مجود", "معلم (تعلیمی)", "1967 کی ریکارڈنگ", "حفص عن عاصم", "ورش عن نافع", "قالون عن نافع", "الدوری عن ابی عمرو"],
  bn: ["তিলাওয়াতের সংস্করণ", "মুরাত্তাল", "মুজাওয়াদ", "মুআল্লিম (শিক্ষামূলক)", "১৯৬৭ সালের রেকর্ডিং", "আসিম থেকে হাফস", "নাফি থেকে ওয়ারশ", "নাফি থেকে কালুন", "আবু আমর থেকে আদ-দুরি"],
  ml: ["പാരായണ പതിപ്പ്", "മുറത്തൽ", "മുജവ്വദ്", "മുഅല്ലിം (പഠന)", "1967 റെക്കോർഡിംഗ്", "ആസിമിൽ നിന്ന് ഹഫ്സ്", "നാഫിഇൽ നിന്ന് വർശ്", "നാഫിഇൽ നിന്ന് ഖാലൂൻ", "അബൂ അംറിൽ നിന്ന് അദ്-ദൂരി"],
  hi: ["तिलावत का संस्करण", "मुरत्तल", "मुजव्वद", "मुअल्लिम (शिक्षण)", "1967 की रिकॉर्डिंग", "आसिम से हफ़्स", "नाफ़े से वर्श", "नाफ़े से क़ालून", "अबू अम्र से अद-दूरी"],
  fil: ["Bersyon ng pagbigkas", "Murattal", "Mujawwad", "Muallim (pagtuturo)", "Recording noong 1967", "Hafs mula kay Asim", "Warsh mula kay Nafi", "Qalun mula kay Nafi", "Al-Duri mula kay Abu Amr"],
  fr: ["Version de la récitation", "Murattal", "Mujawwad", "Muallim (enseignement)", "Enregistrement de 1967", "Hafs d'après Asim", "Warsh d'après Nafi", "Qalun d'après Nafi", "Al-Duri d'après Abu Amr"],
  es: ["Versión de la recitación", "Murattal", "Muyawwad", "Muallim (enseñanza)", "Grabación de 1967", "Hafs de Asim", "Warsh de Nafi", "Qalun de Nafi", "Al-Duri de Abu Amr"],
  tr: ["Tilavet sürümü", "Mürettel", "Mücevved", "Muallim (öğretici)", "1967 kaydı", "Asım'dan Hafs", "Nafi'den Verş", "Nafi'den Kalun", "Ebu Amr'dan ed-Duri"],
  fa: ["نسخه تلاوت", "مرتل", "مجود", "معلم (آموزشی)", "ضبط سال ۱۹۶۷", "حفص از عاصم", "ورش از نافع", "قالون از نافع", "دوری از ابوعمرو"],
  id: ["Versi tilawah", "Murattal", "Mujawwad", "Muallim (pengajaran)", "Rekaman tahun 1967", "Hafs dari Ashim", "Warsy dari Nafi", "Qalun dari Nafi", "Ad-Duri dari Abu Amr"],
  ms: ["Versi bacaan", "Murattal", "Mujawwad", "Muallim (pengajaran)", "Rakaman tahun 1967", "Hafs daripada Asim", "Warsh daripada Nafi", "Qalun daripada Nafi", "Al-Duri daripada Abu Amr"],
  sw: ["Toleo la usomaji", "Murattal", "Mujawwad", "Muallim (kufundisha)", "Rekodi ya 1967", "Hafs kutoka kwa Asim", "Warsh kutoka kwa Nafi", "Qalun kutoka kwa Nafi", "Al-Duri kutoka kwa Abu Amr"],
  ne: ["तिलावत संस्करण", "मुरत्तल", "मुजव्वद", "मुअल्लिम (शिक्षण)", "सन् १९६७ को रेकर्डिङ", "आसिमबाट हफ्स", "नाफेबाट वर्श", "नाफेबाट कालुन", "अबू अम्रबाट अद-दूरी"]
};
const STYLE_I = { murattal: 1, mujawwad: 2, muallim: 3, archival1967: 4 };
const REWAYA_I = { hafs: 5, warsh: 6, qalun: 7, duri: 8 };

// Reciter combobox (Ali, 2026-12-29/30): audio library only — tap,
// type a name in any of the 15 languages, tap the result and that
// reciter is selected. This is an app-built list, not native datalist:
// Android Chrome (browser and installed PWA alike) would neither
// open the native list nor let Ali clear the current name. Synced
// pickers choose among three reciters, so they keep no search.
const btn = {
  border: '1px solid var(--ls)', borderRadius: 14,
  background: 'var(--bg2)', color: 'var(--gold)', cursor: 'pointer',
};
const listStyle = {
  position: 'relative', display: 'grid', gap: 4, maxHeight: 'min(320px,50vh)',
  overflowY: 'auto', padding: 6, border: '1px solid var(--ls)',
  borderRadius: 14, background: 'var(--bg2)',
};
const optionStyle = (selected) => ({
  width: '100%', padding: '10px 12px', border: 0, borderRadius: 10,
  background: selected ? 'var(--card)' : 'transparent',
  color: 'var(--ink)', cursor: 'pointer', textAlign: 'start',
});

export default function ReciterPicker({ items, value, onChange, nameOf, fieldsOf, query = '', setQuery, labels, search = true, vs, vk, onVk, lang }) {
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
        style={{ padding: 11, border: '1px solid var(--ls)', borderRadius: 14, background: 'var(--bg2)', color: 'var(--ink)', maxWidth: '100%', minHeight: 44 }}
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
    {vs?.length > 1 && (() => { const names = VARIANT_NAMES[lang] ?? VARIANT_NAMES.en; return (
      <label className="searchbox" style={{ marginTop: 8 }}>
        <span>{names[0]}</span>
        <select value={vs.some((v) => variantKeyOf(v) === vk) ? vk : variantKeyOf(vs[0])}
          aria-label={names[0]} style={{ minHeight: 44, flex: 1 }}
          onChange={(e) => onVk(e.target.value)}>
          {vs.map((v) => <option key={variantKeyOf(v)} value={variantKeyOf(v)}>
            {names[REWAYA_I[v.rewaya]]} — {names[STYLE_I[v.style]]}</option>)}
        </select></label>); })()}
  </div>;
}
