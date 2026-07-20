import { ImageResponse } from 'next/og';

// 180x180 is Apple's recommended max resolution for the home-screen icon.
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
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
        <svg width="116" height="126" viewBox="0 0 48 52" fill="none" xmlns="http://www.w3.org/2000/svg">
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
