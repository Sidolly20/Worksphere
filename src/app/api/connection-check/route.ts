export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) {
    return Response.json({
      connected: false,
      message: 'Supabase environment variables are missing.',
    }, { status: 500 })
  }

  try {
    const response = await fetch(`${url}/auth/v1/health`, {
      headers: {
        apikey: key,
      },
      cache: 'no-store',
    })

    return Response.json({
      connected: response.ok,
      status: response.status,
      message: response.ok
        ? 'WorkSphere successfully reached Supabase.'
        : 'Supabase rejected the request. Check the project URL and publishable key.',
    })
  } catch {
    return Response.json({
      connected: false,
      message: 'Could not reach Supabase.',
    }, { status: 502 })
  }
}