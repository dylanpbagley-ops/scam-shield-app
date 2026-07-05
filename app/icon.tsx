import { ImageResponse } from 'next/og';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

// Reuses the exact shield outline already used as the homepage's
// ShieldBackdrop (see app/page.tsx), so the app icon matches the brand
// mark instead of introducing a new one.
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#1e3a8a',
        }}
      >
        <svg width="320" height="352" viewBox="0 0 200 220" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M100 0 L190 35 V95 C190 150 150 195 100 220 C50 195 10 150 10 95 V35 Z" fill="white" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
