import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt =
  'TripSplit × Wakeru — Group Travel Splitting, Direct Hotel Bookings & Wanderlust Itineraries';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: 'linear-gradient(135deg, #0c1420 0%, #17263a 60%, #24374f 100%)',
          color: '#fcf8ee',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: '#ff5a36',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '30px',
              fontWeight: 900,
              color: '#fcf8ee',
            }}
          >
            TS
          </div>
          <div
            style={{
              fontSize: '26px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#ffb350',
            }}
          >
            TripSplit × Wakeru
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '960px' }}>
          <div
            style={{
              fontSize: '64px',
              fontWeight: 800,
              lineHeight: 1.08,
              color: '#fcf8ee',
            }}
          >
            Plan Wanderlust Trips. Book Hotels Direct. Split Every Rupee.
          </div>
          <div
            style={{
              fontSize: '28px',
              lineHeight: 1.35,
              color: '#cbd5e1',
            }}
          >
            Smart group expense splitting, min-cash-flow settlements, AI receipt OCR, and zero-commission stays &amp; local experiences.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '20px',
            fontSize: '22px',
            fontWeight: 600,
            color: '#5dd6cc',
          }}
        >
          <span>Split Smarter</span>
          <span>•</span>
          <span>Direct Stay Booking</span>
          <span>•</span>
          <span>Wanderlust Blueprints</span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
