import { ImageResponse } from 'next/og';
import { SITE_NAME, SITE_TITLE } from '../data/site';

// Required for generated images under output: 'export' in Next 16.
export const dynamic = 'force-static';

// Generated at build time (statically optimized) — works with output: 'export'.
export const alt = SITE_TITLE;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          padding: '80px',
          backgroundColor: '#0b1220',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1.05 }}>
          {SITE_NAME}
        </div>
        <div style={{ fontSize: 44, marginTop: 24, color: '#38bdf8' }}>
          .NET Developer
        </div>
        <div style={{ fontSize: 32, marginTop: 16, color: '#94a3b8' }}>
          Production APIs · Clean Architecture · Measurable Performance
        </div>
      </div>
    ),
    { ...size },
  );
}
