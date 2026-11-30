import { useMemo, useState } from 'react';
import { Alert, AppBar, Box, CssBaseline, Toolbar, Typography } from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';

import SatMap from './components/SatMap.jsx';
import SatSearch from './components/SatSearch.jsx';
import SatDialog from './components/SatDialog.jsx';
import { useTles } from './hooks/useTles.js';
import { useNow } from './hooks/useNow.js';
import { getPosition } from './lib/orbit.js';

const darkTheme = createTheme({ palette: { mode: 'dark' } });

const DEFAULT_IDS = [25544, 20580]; // ISS, Hubble

export default function App() {
  const [selectedIds, setSelectedIds] = useState(DEFAULT_IDS);
  const [openId, setOpenId] = useState(null);
  const { tles, error } = useTles(selectedIds);
  const now = useNow(1000);

  // TLEs are fetched rarely; positions are propagated locally every second.
  const satellites = useMemo(
    () =>
      tles
        .filter((t) => selectedIds.includes(t.id))
        .map((t) => ({ ...t, position: t.satrec ? getPosition(t.satrec, now) : null })),
    [tles, selectedIds, now],
  );

  const missing = satellites.filter((s) => !s.position);
  const openSat = satellites.find((s) => s.id === openId) ?? null;

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <AppBar position="fixed">
        <Toolbar sx={{ gap: 2, py: 1 }}>
          <Typography variant="h6" noWrap sx={{ flexGrow: 1, display: { xs: 'none', sm: 'block' } }}>
            Satellite Tracker
          </Typography>
          <SatSearch selectedIds={selectedIds} onChange={setSelectedIds} />
        </Toolbar>
      </AppBar>

      <SatMap satellites={satellites} onSelect={setOpenId} />

      <Box sx={{ position: 'fixed', bottom: 24, left: 16, zIndex: 1000, display: 'grid', gap: 1 }}>
        {error && <Alert severity="error">{error}</Alert>}
        {missing.length > 0 && (
          <Alert severity="warning">
            No position for: {missing.map((s) => s.name ?? `#${s.id}`).join(', ')}
          </Alert>
        )}
      </Box>

      <SatDialog satellite={openSat} onClose={() => setOpenId(null)} />
    </ThemeProvider>
  );
}
