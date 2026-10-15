import { createServerClient, createClient } from '@/lib/neon-supabase-compat'
import { NextRequest, NextResponse } from 'next/server'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  )
}

export async function POST(request: NextRequest) {
  try {
    console.log('[Logo Upload] Processing request...')

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    console.log('[Logo Upload] File:', file.name, 'Size:', file.size, 'Type:', file.type)

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Only image files are allowed' }, { status: 400 })
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size must be less than 5MB' }, { status: 400 })
    }

    // Read file as buffer
    const buffer = Buffer.from(await file.arrayBuffer())

    // Generate unique filename
    const timestamp = Date.now()
    const filename = `logos/${timestamp}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '')}`

    console.log('[Logo Upload] Uploading to:', filename)

    // Upload to Supabase Storage
    const { data, error } = await getSupabase().storage
      .from('evaluation-assets')
      .upload(filename, buffer, {
        contentType: file.type,
        upsert: false,
      })

    if (error) {
      console.error('[Logo Upload] Upload failed:', error)
      return NextResponse.json({ error: 'Upload failed: ' + error.message }, { status: 500 })
    }

    console.log('[Logo Upload] Uploaded successfully:', data)

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('evaluation-assets')
      .getPublicUrl(filename)

    const publicUrl = urlData?.publicUrl

    console.log('[Logo Upload] Public URL:', publicUrl)

    if (!publicUrl) {
      return NextResponse.json({ error: 'Failed to get public URL' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename: data.path,
    })
  } catch (error) {
    console.error('[Logo Upload] Error:', error)
    return NextResponse.json(
      { error: 'Upload failed: ' + String(error) },
      { status: 500 }
    )
  }
}
