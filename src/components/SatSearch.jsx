import { Autocomplete, TextField } from '@mui/material';
import catalog from '../data/sats.json';

const byId = new Map(catalog.map((s) => [s.id, s]));

export default function SatSearch({ selectedIds, onChange }) {
  const value = selectedIds.map((id) => byId.get(id) ?? { id, label: String(id) });

  return (
    <Autocomplete
      multiple
      disablePortal
      size="small"
      sx={{ minWidth: 300, maxWidth: 600 }}
      options={catalog}
      value={value}
      getOptionLabel={(o) => o.label}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      renderOption={(props, o) => (
        <li {...props} key={o.id}>
          {o.label}
          <small style={{ opacity: 0.6, marginLeft: 8 }}>#{o.id}</small>
        </li>
      )}
      onChange={(_, selected) => onChange(selected.map((s) => s.id))}
      renderInput={(params) => <TextField {...params} label="Search satellites" />}
    />
  );
}
