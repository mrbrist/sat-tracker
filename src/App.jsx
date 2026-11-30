import { useEffect, useMemo, useState } from 'react';

import MapView from './components/MapView.jsx';
import SearchBox from './components/SearchBox.jsx';
import SatList from './components/SatList.jsx';
import { useTles } from './hooks/useTles.js';
import { useNow } from './hooks/useNow.js';
import { useStoredState } from './hooks/useStoredState.js';
import { useMediaQuery } from './hooks/useMediaQuery.js';
import { getPosition } from './lib/orbit.js';
import { QUICK_PICKS, displayName } from './lib/catalog.js';

const DEFAULT_IDS = [25544, 20580]; // ISS, Hubble

const utc = (d) => d.toISOString().slice(11, 19);

export default function App() {
  const [ids, setIds] = useStoredState('sat-tracker:ids', DEFAULT_IDS);
  const [projection, setProjection] = useStoredState('sat-tracker:projection', 'mercator');
  const [selectedId, setSelectedId] = useState(null);
  const [follow, setFollow] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);

  const narrow = useMediaQuery('(max-width: 720px)');
  const inset = useMemo(
    () => ({
      left: panelOpen && !narrow ? 360 : 0,
      bottom: panelOpen && narrow ? Math.round(window.innerHeight * 0.48) : 0,
    }),
    [panelOpen, narrow],
  );

  const { tles, loadingIds, failedIds } = useTles(ids);
  const now = useNow(1000);

  // TLEs are fetched rarely; positions are propagated locally every second.
  const satellites = useMemo(
    () =>
      tles.map((t) => ({
        ...t,
        shortName: displayName(t.id, t.name),
        position: t.satrec ? getPosition(t.satrec, now) : null,
      })),
    [tles, now],
  );

  const add = (id) => {
    setIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    select(id);
  };
  const remove = (id) => {
    setIds((prev) => prev.filter((x) => x !== id));
    if (selectedId === id) select(null);
  };
  const select = (id) => {
    setSelectedId(id);
    setFollow(id !== null);
  };

  // Esc deselects (when the search box isn't handling it).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && document.activeElement?.tagName !== 'INPUT') select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const suggestions = QUICK_PICKS.filter((id) => !ids.includes(id));
  const selected = satellites.find((s) => s.id === selectedId);

  return (
    <div className={`app${panelOpen ? '' : ' panel-closed'}`}>
      <MapView
        satellites={satellites}
        selectedId={selectedId}
        onSelect={select}
        follow={follow}
        onFollowChange={setFollow}
        projection={projection}
        now={now}
        inset={inset}
      />

      <aside className="panel" aria-label="Tracked satellites">
        <header className="panel__head">
          <h1 className="wordmark">
            Sat<span>/</span>Track
          </h1>
          <time className="clock" dateTime={now.toISOString()}>
            {utc(now)} <span>UTC</span>
          </time>
          <button className="panel__toggle" onClick={() => setPanelOpen((o) => !o)} aria-expanded={panelOpen}>
            {panelOpen ? 'Hide' : 'Show list'}
          </button>
        </header>

        <div className="panel__body">
          <SearchBox trackedIds={ids} onAdd={add} />

          {suggestions.length > 0 && (
            <div className="suggest">
              <span className="suggest__label">Try</span>
              {suggestions.map((id) => (
                <button key={id} onClick={() => add(id)}>
                  {displayName(id)}
                </button>
              ))}
            </div>
          )}

          <h2 className="section-title">
            Tracking <span>{ids.length}</span>
          </h2>

          <SatList
            satellites={satellites}
            loadingIds={loadingIds}
            failedIds={failedIds}
            selectedId={selectedId}
            onSelect={select}
            onRemove={remove}
            now={now}
          />

        </div>

        <footer className="panel__foot">
          Orbit data: <a href="https://celestrak.org/">CelesTrak</a>. Press <kbd>/</kbd> to search, <kbd>Esc</kbd> to
          deselect.
        </footer>
      </aside>

      <div className="map-tools" role="toolbar" aria-label="Map options">
        <div className="segmented" role="group" aria-label="Projection">
          <button aria-pressed={projection === 'mercator'} onClick={() => setProjection('mercator')}>
            Flat
          </button>
          <button aria-pressed={projection === 'globe'} onClick={() => setProjection('globe')}>
            Globe
          </button>
        </div>
        {selected?.position && (
          <button className="follow" aria-pressed={follow} onClick={() => setFollow((f) => !f)}>
            {follow ? 'Following' : 'Follow'} {selected.shortName}
          </button>
        )}
      </div>
    </div>
  );
}
