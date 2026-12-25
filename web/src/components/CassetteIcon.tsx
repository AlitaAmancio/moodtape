/** A cassette drawn on a pixel grid: the app's logo (also src/app/icon.svg). */
export function CassetteIcon({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={(size * 12) / 16} viewBox="0 0 16 12" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="1" width="16" height="10" fill="#ffcb4d" />
      <rect x="2" y="2" width="12" height="5" fill="#c9b8ff" />
      <rect x="4" y="3" width="8" height="3" fill="#1b1530" />
      <rect x="5" y="4" width="1" height="1" fill="#ffcb4d" />
      <rect x="10" y="4" width="1" height="1" fill="#ffcb4d" />
      <rect x="3" y="8" width="10" height="3" fill="#d9a531" />
      <rect x="5" y="9" width="1" height="1" fill="#1b1530" />
      <rect x="10" y="9" width="1" height="1" fill="#1b1530" />
    </svg>
  );
}
