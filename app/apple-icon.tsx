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
          background: '#1e3a8a',
        }}
      >
        <svg width="112" height="123" viewBox="0 0 200 220" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M100 0 L190 35 V95 C190 150 150 195 100 220 C50 195 10 150 10 95 V35 Z" fill="white" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
