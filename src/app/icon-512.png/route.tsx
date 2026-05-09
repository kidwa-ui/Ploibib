import { ImageResponse } from 'next/og'

export const dynamic = 'force-static'

const SIZE = 512

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
          borderRadius: 96,
          fontSize: 224,
          fontWeight: 800,
          letterSpacing: -8,
          color: 'white',
        }}
      >
        <span>P</span>
        <span style={{ color: '#FFB800' }}>B</span>
      </div>
    ),
    { width: SIZE, height: SIZE },
  )
}
