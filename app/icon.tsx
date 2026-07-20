import { ImageResponse } from 'next/og';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

// Reuses the exact rounded badge shape from the app's own Logo component
// (see app/components/Logo.tsx), so the installed-app icon matches the
// in-product brand mark instead of introducing a second one.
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
          background: '#00648d',
        }}
      >
        <svg width="330" height="358" viewBox="0 0 48 52" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M24 2c7 0 16 3 16 3v19c0 14-8 22.5-16 26.5C16 46.5 8 38 8 24V5s9-3 16-3Z"
            fill="white"
          />
          <path
            d="M16 26.5 21 32 33 18"
            fill="none"
            stroke="#00648d"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
