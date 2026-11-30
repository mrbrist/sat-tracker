import { useEffect, useMemo, useRef, useState } from 'react';
import { search } from '../lib/catalog.js';

/** Type-ahead satellite search. "/" focuses it; arrows + Enter pick; Esc clears. */
export default function SearchBox({ trackedIds, onAdd }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const results = useMemo(() => search(query), [query]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const pick = (entry) => {
    if (!entry) return;
    onAdd(entry.id);
    setQuery('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      pick(results[active]);
    } else if (e.key === 'Escape') {
      setQuery('');
      inputRef.current.blur();
    }
  };

  return (
    <div className="search">
      <label className="search__field">
        <span className="visually-hidden">Find a satellite</span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Find a satellite by name or NORAD ID"
          spellCheck={false}
          autoComplete="off"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="search-results"
        />
        <kbd>/</kbd>
      </label>

      {query && (
        <ul className="search__results" id="search-results" role="listbox" ref={listRef}>
          {results.length === 0 && <li className="search__empty">Nothing matches “{query}”</li>}
          {results.map((r, i) => {
            const tracked = trackedIds.includes(r.id);
            return (
              <li
                key={r.id}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'is-active' : ''}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault(); // keep focus in the input
                  pick(r);
                }}
              >
                <span className="search__name">
                  {r.alias ? (
                    <>
                      {r.alias} <span className="dim">{r.label}</span>
                    </>
                  ) : (
                    r.label
                  )}
                </span>
                <span className="search__meta">{tracked ? 'tracking' : r.id}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
