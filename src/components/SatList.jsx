import { getOrbitInfo } from '../lib/orbit.js';

const fmt = (n, digits = 0) =>
  n.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits });

const latStr = (v) => `${fmt(Math.abs(v), 2)}° ${v >= 0 ? 'N' : 'S'}`;
const lonStr = (v) => `${fmt(Math.abs(v), 2)}° ${v >= 0 ? 'E' : 'W'}`;

function age(date, now) {
  const h = (now - date) / 3600000;
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min old`;
  if (h < 48) return `${Math.round(h)} h old`;
  return `${Math.round(h / 24)} days old`;
}

function Readout({ label, value, unit }) {
  return (
    <span className="readout">
      <span className="readout__label">{label}</span>
      <span className="readout__value">
        {value}
        {unit && <span className="unit">{unit}</span>}
      </span>
    </span>
  );
}

function Details({ sat, now }) {
  const o = getOrbitInfo(sat.satrec);
  return (
    <div className="details">
      <Readout label="Period" value={fmt(o.periodMin, 1)} unit="min" />
      <Readout label="Inclination" value={`${fmt(o.inclination, 1)}°`} />
      <Readout label="Perigee" value={fmt(o.perigee)} unit="km" />
      <Readout label="Apogee" value={fmt(o.apogee)} unit="km" />
      <p className="details__foot">
        NORAD {sat.id} · orbit data {age(o.epoch, now)}
      </p>
    </div>
  );
}

export default function SatList({ satellites, loadingIds, failedIds, selectedId, onSelect, onRemove, now }) {
  if (satellites.length === 0 && loadingIds.length === 0 && failedIds.length === 0) {
    return (
      <p className="empty">
        Nothing tracked yet. Search above or pick one of the suggestions.
      </p>
    );
  }

  return (
    <ol className="satlist">
      {satellites.map((sat, i) => {
        const selected = sat.id === selectedId;
        const p = sat.position;
        return (
          <li key={sat.id} className={`sat${selected ? ' is-selected' : ''}${p ? '' : ' is-lost'}`}>
            <button className="sat__main" onClick={() => onSelect(selected ? null : sat.id)} aria-expanded={selected}>
              <span className="sat__index">{String(i + 1).padStart(2, '0')}</span>
              <span className="sat__name">{sat.shortName}</span>
              {p ? (
                <span className="sat__live">
                  <Readout label="Alt" value={fmt(p.altitude)} unit="km" />
                  <Readout label="Speed" value={fmt(p.speed, 2)} unit="km/s" />
                  <Readout label="Lat" value={latStr(p.latitude)} />
                  <Readout label="Lon" value={lonStr(p.longitude)} />
                </span>
              ) : (
                <span className="sat__status">No position. It may have re-entered the atmosphere.</span>
              )}
            </button>
            <button className="sat__remove" onClick={() => onRemove(sat.id)} aria-label={`Stop tracking ${sat.shortName}`}>
              ×
            </button>
            {selected && sat.satrec && <Details sat={sat} now={now} />}
          </li>
        );
      })}
      {failedIds.map((id) => (
        <li key={id} className="sat is-lost">
          <span className="sat__main">
            <span className="sat__index">!!</span>
            <span className="sat__name">#{id}</span>
            <span className="sat__status">Couldn’t reach CelesTrak. Retrying every minute.</span>
          </span>
          <button className="sat__remove" onClick={() => onRemove(id)} aria-label={`Stop tracking #${id}`}>
            ×
          </button>
        </li>
      ))}
      {loadingIds.map((id) => (
        <li key={id} className="sat is-loading">
          <span className="sat__main">
            <span className="sat__index">··</span>
            <span className="sat__name">Fetching #{id}…</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
