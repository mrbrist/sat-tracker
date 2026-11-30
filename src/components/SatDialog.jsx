import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, Typography } from '@mui/material';

function Stat({ label, value, unit }) {
  return (
    <Grid item xs={6}>
      <Typography variant="subtitle1">{label}</Typography>
      <Typography variant="h4" component="span">
        {value}
      </Typography>
      {unit && (
        <Typography variant="h6" component="span" sx={{ ml: 1 }}>
          {unit}
        </Typography>
      )}
    </Grid>
  );
}

export default function SatDialog({ satellite, onClose }) {
  const pos = satellite?.position;

  return (
    <Dialog open={Boolean(satellite)} onClose={onClose}>
      <DialogTitle>{satellite?.name ?? 'Not found'}</DialogTitle>
      <DialogContent>
        {pos ? (
          <Grid container spacing={4}>
            <Stat label="Altitude" value={Math.round(pos.altitude)} unit="km" />
            <Stat label="Speed" value={pos.speed.toFixed(2)} unit="km/s" />
            <Stat label="Latitude" value={pos.latitude.toFixed(3)} />
            <Stat label="Longitude" value={pos.longitude.toFixed(3)} />
          </Grid>
        ) : (
          <Typography>No current position (the object may have decayed).</Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
