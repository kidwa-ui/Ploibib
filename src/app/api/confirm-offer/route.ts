import { createClient } from '@/lib/supabase-server'
import { createClient as createAdminClient } from '@supabase/supabase-js'

function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) return null
  return createAdminClient(url, serviceKey)
}

export async function POST(req: Request) {
  try {
    const { offerId, role } = await req.json()
    if (!offerId || !role || (role !== 'buyer' && role !== 'seller')) {
      return Response.json({ error: 'Invalid request' }, { status: 400 })
    }

    // Verify user identity via cookies
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Verify user is actually the buyer or seller of this offer
    const { data: offer } = await supabase
      .from('offers')
      .select('id, buyer_id, seller_id, buyer_confirmed, seller_confirmed, status')
      .eq('id', offerId)
      .single()

    if (!offer) {
      return Response.json({ error: 'Offer not found' }, { status: 404 })
    }

    if (role === 'buyer' && offer.buyer_id !== user.id) {
      return Response.json({ error: 'Not the buyer' }, { status: 403 })
    }
    if (role === 'seller' && offer.seller_id !== user.id) {
      return Response.json({ error: 'Not the seller' }, { status: 403 })
    }

    if (offer.status !== 'accepted') {
      return Response.json({ error: 'Offer is not in accepted state' }, { status: 400 })
    }

    // Try admin client first (bypasses RLS), fallback to user client
    const adminSupabase = getAdminSupabase()
    const db = adminSupabase || supabase

    // Check if the other party has already confirmed
    const otherConfirmed = role === 'buyer' ? offer.seller_confirmed : offer.buyer_confirmed
    const field = role === 'buyer' ? 'buyer_confirmed' : 'seller_confirmed'

    let updateData: Record<string, any>

    if (otherConfirmed) {
      // Both will be confirmed → must update status to 'completed' atomically
      // (DB CHECK constraint requires status='completed' when both confirmed)
      updateData = {
        [field]: true,
        status: 'completed',
        completed_at: new Date().toISOString(),
      }
    } else {
      // Only this party confirming → just set the flag
      updateData = { [field]: true }
    }

    const { error: updateError } = await db
      .from('offers')
      .update(updateData)
      .eq('id', offerId)

    if (updateError) {
      return Response.json({ error: updateError.message }, { status: 400 })
    }

    const bothConfirmed = !!otherConfirmed

    return Response.json({
      ok: true,
      bothConfirmed,
      otherUserId: role === 'buyer' ? offer.seller_id : offer.buyer_id,
    })
  } catch (err: any) {
    return Response.json({ error: err.message || 'Internal error' }, { status: 500 })
  }
}
