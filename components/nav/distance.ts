export function distanceLabel(meters: number): string {
  const roundedMeters = Math.round(meters / 10) * 10;
  if (roundedMeters < 1000) return `${roundedMeters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}
