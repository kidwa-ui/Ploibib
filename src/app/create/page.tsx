'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase-client'
import Header from '@/components/Header'
import dynamic from 'next/dynamic'
import {
  CATEGORIES, CATEGORY_KEYS, CategoryKey,
  GEAR_TYPES, SHOE_BRANDS, HOTEL_AMENITIES, SHOE_INCLUDES,
  SHIRT_SIZES, DEFAULT_DISTANCES,
} from '@/lib/categories'

const LocationPickerMap = dynamic(() => import('@/components/LocationPickerMap'), { ssr: false })

export default function CreateListingWrapper() {
  return (
    <Suspense fallback={<div className="pb-24"><Header title="ลงขาย" showBack /><div className="p-4 text-center py-16 text-gray-400">กำลังโหลด...</div></div>}>
      <CreateListingPage />
    </Suspense>
  )
}

function CreateListingPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  const [events, setEvents] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Category
  const [category, setCategory] = useState<CategoryKey>('bib_road')
  const catDef = CATEGORIES[category]

  // Event search
  const [eventSearch, setEventSearch] = useState('')
  const [showEventDropdown, setShowEventDropdown] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<any>(null)
  const [showAddEvent, setShowAddEvent] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // New event form
  const [newEventName, setNewEventName] = useState('')
  const [newEventNameEn, setNewEventNameEn] = useState('')
  const [newEventDate, setNewEventDate] = useState('')
  const [newEventProvince, setNewEventProvince] = useState('')
  const [newEventVenue, setNewEventVenue] = useState('')

  // Form state (shared)
  const [type, setType] = useState<'sell' | 'buy'>('sell')
  const [meetup, setMeetup] = useState('')
  const [note, setNote] = useState('')
  const [priceMode, setPriceMode] = useState<'open' | 'hidden'>('open')
  const [askingPrice, setAskingPrice] = useState('')
  const [minPrice, setMinPrice] = useState('')

  // Bib-specific
  const [distance, setDistance] = useState('')
  const [customDistance, setCustomDistance] = useState('')
  const [bibNumber, setBibNumber] = useState('')
  const [bibChecked, setBibChecked] = useState(true)
  const [bibGender, setBibGender] = useState('ชาย')
  const [shirtChecked, setShirtChecked] = useState(false)
  const [shirtSize, setShirtSize] = useState('')
  const [finisherChecked, setFinisherChecked] = useState(false)
  const [finisherSize, setFinisherSize] = useState('')
  const [medalChecked, setMedalChecked] = useState(false)
  const [otherChecked, setOtherChecked] = useState(false)
  const [otherText, setOtherText] = useState('')

  // Hotel-specific
  const [hotelName, setHotelName] = useState('')
  const [roomType, setRoomType] = useState('')
  const [maxGuests, setMaxGuests] = useState('')
  const [hotelAmenities, setHotelAmenities] = useState<Record<string, boolean>>({})
  const [hotelOtherText, setHotelOtherText] = useState('')

  // Gear-specific
  const [listingMode, setListingMode] = useState<'sell' | 'rent'>('sell')
  const [gearType, setGearType] = useState('')

  // Shoe-specific
  const [shoeBrand, setShoeBrand] = useState('')
  const [shoeModel, setShoeModel] = useState('')
  const [shoeSize, setShoeSize] = useState('')
  const [sellReason, setSellReason] = useState('')
  const [shoeIncludes, setShoeIncludes] = useState<Record<string, boolean>>({})
  const [shoeOtherText, setShoeOtherText] = useState('')

  // Photo upload
  const [photos, setPhotos] = useState<{ file: File; preview: string }[]>([])
  const [uploadingPhotos, setUploadingPhotos] = useState(false)
  const photoInputRef = useRef<HTMLInputElement>(null)

  // GPS / Location picker
  const [useGps, setUseGps] = useState(false)
  const [showMapPicker, setShowMapPicker] = useState(false)
  const [latitude, setLatitude] = useState<number | null>(null)
  const [longitude, setLongitude] = useState<number | null>(null)
  const [gpsError, setGpsError] = useState('')

  // Fetch events
  useEffect(() => {
    async function fetchEvents() {
      const { data } = await supabase
        .from('events')
        .select('*')
        .eq('is_active', true)
        .gte('event_date', new Date().toISOString().split('T')[0])
        .order('event_date', { ascending: true })
      const evts = data || []
      setEvents(evts)

      // Pre-fill from URL params
      const paramType = searchParams.get('type')
      const paramEvent = searchParams.get('event')
      const paramDistance = searchParams.get('distance')
      const paramCategory = searchParams.get('category') as CategoryKey | null

      if (paramCategory && CATEGORY_KEYS.includes(paramCategory)) setCategory(paramCategory)
      if (paramType === 'buy' || paramType === 'sell') setType(paramType)

      if (paramEvent) {
        const found = evts.find((e: any) => e.id === paramEvent)
        if (found) {
          setSelectedEvent(found)
          setEventSearch(found.name)
        }
      }

      if (paramDistance) setDistance(paramDistance)
    }
    fetchEvents()
  }, [])

  // Close dropdown
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowEventDropdown(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

    // Trigram similarity for fuzzy event search
  function trigramSim(a: string, b: string): number {
    if (!a || !b) return 0
    const trigrams = (s: string) => {
      const p = `  ${s.toLowerCase()}  `
      const set = new Set<string>()
      for (let i = 0; i < p.length - 2; i++) set.add(p.slice(i, i + 3))
      return set
    }
    const ta = trigrams(a), tb = trigrams(b)
    let n = 0; ta.forEach(t => { if (tb.has(t)) n++ })
    return (2 * n) / (ta.size + tb.size)
  }

  const filteredEvents = (() => {
    const q = eventSearch.trim()
    if (!q) return events
    const ql = q.toLowerCase()
    return events
      .map(e => {
        const exactMatch = e.name?.toLowerCase().includes(ql) || e.name_en?.toLowerCase().includes(ql) || e.province?.toLowerCase().includes(ql)
        const sim = Math.max(
          trigramSim(q, e.name || ''),
          trigramSim(q, e.name_en || ''),
          trigramSim(q, e.province || ''),
        )
        return { ...e, _score: exactMatch ? 1 : sim }
      })
      .filter(e => e._score > 0.1)
      .sort((a, b) => b._score - a._score)
  })()

  const availableDistances = selectedEvent?.available_distances?.length > 0
    ? [...selectedEvent.available_distances] : DEFAULT_DISTANCES

  const handleSelectEvent = (ev: any) => {
    setSelectedEvent(ev)
    setEventSearch(ev.name)
    setShowEventDropdown(false)
    setDistance('')
    setShowAddEvent(false)
  }

  const handleAddNewEvent = async () => {
    if (!newEventName || !newEventDate || !newEventProvince) {
      setError('กรุณากรอกชื่องาน วันที่ และจังหวัด')
      return
    }
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login?redirect=/create'); return }

    const { data, error: insertError } = await supabase.from('events').insert({
      name: newEventName, name_en: newEventNameEn || null, event_date: newEventDate,
      province: newEventProvince, venue: newEventVenue || null,
      available_distances: DEFAULT_DISTANCES, is_verified: false, is_active: true, created_by: user.id,
    }).select().single()

    if (insertError) { setError('เพิ่มงานไม่สำเร็จ: ' + insertError.message); return }
    setEvents(prev => [...prev, data])
    handleSelectEvent(data)
    setShowAddEvent(false)
    setError('')
  }

  // Photo handlers
  const handlePhotoAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const remaining = catDef.maxPhotos - photos.length

    files.slice(0, remaining).forEach(file => {
      if (file.size > 2097152) { alert('ไฟล์ใหญ่เกินไป (สูงสุด 2MB)'); return }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { alert('รองรับเฉพาะ JPG, PNG, WEBP'); return }
      const preview = URL.createObjectURL(file)
      setPhotos(prev => [...prev, { file, preview }])
    })
    e.target.value = ''
  }

  const handlePhotoRemove = (index: number) => {
    setPhotos(prev => {
      URL.revokeObjectURL(prev[index].preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  const uploadPhotos = async (userId: string): Promise<{ bibImageUrl: string | null; additionalImages: string[] }> => {
    if (photos.length === 0) return { bibImageUrl: null, additionalImages: [] }

    setUploadingPhotos(true)
    const urls: string[] = []

    for (let i = 0; i < photos.length; i++) {
      const file = photos[i].file
      const ext = file.name.split('.').pop()
      const path = `${userId}/${Date.now()}-${i}.${ext}`

      const { error: uploadError } = await supabase.storage.from('listing-images').upload(path, file)
      if (uploadError) continue

      const { data: { publicUrl } } = supabase.storage.from('listing-images').getPublicUrl(path)
      urls.push(publicUrl)
    }

    setUploadingPhotos(false)
    return {
      bibImageUrl: urls[0] || null,
      additionalImages: urls.slice(1),
    }
  }

  // GPS / Location picker
  const handleOpenMapPicker = () => {
    if (!useGps) {
      setShowMapPicker(true)
      setGpsError('')
    } else {
      setUseGps(false)
      setLatitude(null)
      setLongitude(null)
      setShowMapPicker(false)
    }
  }

  const handleLocationSelect = (lat: number, lng: number) => {
    setLatitude(lat)
    setLongitude(lng)
    setUseGps(true)
    setShowMapPicker(false)
    setGpsError('')
  }

  const handleSubmit = async () => {
    // Validation per category
    if (category === 'bib_road' || category === 'bib_trail') {
      const finalDistance = distance === 'อื่นๆ' ? customDistance : distance
      if (!selectedEvent || !finalDistance || !askingPrice) {
        setError('กรุณากรอกข้อมูลให้ครบ: งานวิ่ง, ระยะทาง, ราคา')
        return
      }
      // Validate distance is in event's available_distances
      if (
        selectedEvent.available_distances?.length > 0 &&
        distance !== 'อื่นๆ' &&
        !selectedEvent.available_distances.includes(finalDistance)
      ) {
        setError(`ระยะทาง "${finalDistance}" ไม่ถูกต้องสำหรับงานนี้ กรุณาเลือกระยะทางที่มีในงาน`)
        return
      }
    } else if (category === 'hotel') {
      if (!selectedEvent || !hotelName || !roomType || !askingPrice) {
        setError('กรุณากรอกข้อมูลให้ครบ: งานวิ่ง, ชื่อโรงแรม, ประเภทห้อง, ราคา')
        return
      }
    } else if (category === 'gear') {
      if (!gearType || !askingPrice) {
        setError('กรุณากรอกข้อมูลให้ครบ: ประเภทอุปกรณ์, ราคา')
        return
      }
    } else if (category === 'shoes') {
      if (!shoeBrand || !shoeModel || !shoeSize || !askingPrice) {
        setError('กรุณากรอกข้อมูลให้ครบ: แบรนด์, รุ่น, ไซส์, ราคา')
        return
      }
    }

    // Price must be a positive number (type="number" still allows 0 / negatives)
    const askingPriceNum = parseInt(askingPrice)
    const minPriceNum = minPrice ? parseInt(minPrice) : null
    if (isNaN(askingPriceNum) || askingPriceNum <= 0) {
      setError('กรุณากรอกราคาเป็นตัวเลขมากกว่า 0')
      return
    }
    if (priceMode === 'hidden' && minPriceNum !== null && minPriceNum <= 0) {
      setError('กรุณากรอกราคาเป็นตัวเลขมากกว่า 0')
      return
    }

    setLoading(true)
    setError('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login?redirect=/create'); return }

    // Check for duplicate bib number (if provided)
    if ((category === 'bib_road' || category === 'bib_trail') && type === 'sell' && bibNumber.trim()) {
      const finalDist = distance === 'อื่นๆ' ? customDistance : distance
      // .single() errors (→ null data) when duplicates already exist, which
      // would let the check pass — limit(1)+maybeSingle is safe either way
      const { data: existingBib } = await supabase
        .from('listings')
        .select('id')
        .eq('event_id', selectedEvent!.id)
        .eq('distance', finalDist)
        .eq('bib_number', bibNumber.trim())
        .eq('status', 'waiting')
        .limit(1)
        .maybeSingle()
      if (existingBib) {
        setError(`เลขบิบ ${bibNumber.trim()} ถูกลงในงาน ${finalDist} แล้ว กรุณาตรวจสอบ`)
        setLoading(false)
        return
      }
    }

    // Rate limiting: max 3 listings per day
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)
    const { count: todayCount } = await supabase
      .from('listings')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', todayStart.toISOString())
    if (todayCount != null && todayCount >= 3) {
      setError('ลงได้สูงสุด 3 ประกาศต่อวัน')
      setLoading(false)
      return
    }

    // Hidden price restriction: need at least 1 completed deal
    if (priceMode === 'hidden') {
      const { data: statsData } = await supabase
        .from('user_stats')
        .select('completed_deals')
        .eq('user_id', user.id)
        .single()
      if (!statsData || statsData.completed_deals < 1) {
        setError('ราคาซ่อนเปิดใช้ได้หลังทำดีลสำเร็จ 1 ครั้ง')
        setLoading(false)
        return
      }
    }

    // Upload photos
    let bibImageUrl = null
    let additionalImages: string[] = []
    if (type === 'sell' && photos.length > 0) {
      const uploaded = await uploadPhotos(user.id)
      bibImageUrl = uploaded.bibImageUrl
      additionalImages = uploaded.additionalImages
    }

    const finalDistance = distance === 'อื่นๆ' ? customDistance : distance
    const isBib = category === 'bib_road' || category === 'bib_trail'

    // Build hotel_includes JSON
    let hotelIncludesJson = null
    if (category === 'hotel') {
      const items: (string | { other: string })[] = []
      HOTEL_AMENITIES.forEach(a => {
        if (a.key === 'other' && hotelAmenities[a.key] && hotelOtherText) {
          items.push({ other: hotelOtherText })
        } else if (hotelAmenities[a.key]) {
          items.push(a.key)
        }
      })
      if (items.length > 0) hotelIncludesJson = items
    }

    // Build shoe_includes JSON
    let shoeIncludesJson = null
    if (category === 'shoes') {
      const items: (string | { other: string })[] = []
      SHOE_INCLUDES.forEach(s => {
        if (s.key === 'other' && shoeIncludes[s.key] && shoeOtherText) {
          items.push({ other: shoeOtherText })
        } else if (shoeIncludes[s.key]) {
          items.push(s.key)
        }
      })
      if (items.length > 0) shoeIncludesJson = items
    }

    const insertData: any = {
      user_id: user.id,
      category,
      type,
      listing_mode: category === 'gear' ? listingMode : 'sell',
      price_mode: priceMode,
      asking_price: askingPriceNum,
      meetup_location: meetup || null,
      note: note || null,
      bib_image_url: bibImageUrl,
      additional_images: additionalImages.length > 0 ? additionalImages : null,
      status: 'waiting',
      latitude: useGps ? latitude : null,
      longitude: useGps ? longitude : null,
    }

    // Category-specific fields
    if (isBib) {
      insertData.bib_number = type === 'sell' && bibNumber.trim() ? bibNumber.trim() : null
      insertData.event_id = selectedEvent.id
      insertData.distance = finalDistance
      insertData.includes_bib = type === 'sell' ? bibChecked : true
      insertData.bib_gender = type === 'sell' && bibChecked ? bibGender : null
      insertData.includes_shirt = type === 'sell' ? shirtChecked : false
      insertData.shirt_size = type === 'sell' && shirtChecked ? shirtSize : null
      insertData.includes_finisher_shirt = type === 'sell' ? finisherChecked : false
      insertData.finisher_shirt_size = type === 'sell' && finisherChecked ? finisherSize : null
      insertData.includes_medal = type === 'sell' ? medalChecked : false
      insertData.includes_other = type === 'sell' && otherChecked && otherText ? otherText : null
    } else if (category === 'hotel') {
      insertData.event_id = selectedEvent.id
      insertData.hotel_name = hotelName
      insertData.room_type = roomType
      insertData.max_guests = maxGuests ? parseInt(maxGuests) : null
      insertData.hotel_includes = hotelIncludesJson
    } else if (category === 'gear') {
      insertData.event_id = selectedEvent?.id || null
      insertData.gear_type = gearType
    } else if (category === 'shoes') {
      insertData.event_id = selectedEvent?.id || null
      insertData.shoe_brand = shoeBrand
      insertData.shoe_model = shoeModel
      insertData.shoe_size = shoeSize
      insertData.sell_reason = sellReason || null
      insertData.shoe_includes = shoeIncludesJson
    }

    const { data: newListing, error: insertError } = await supabase
      .from('listings').insert(insertData).select('id').single()

    setLoading(false)
    if (insertError) {
      const msg = insertError.message.includes('rate_limit_exceeded')
        ? 'ลงได้สูงสุด 3 ประกาศต่อวัน'
        : insertError.message
      setError(msg)
      return
    }

    // Hidden-mode prices live in listing_private (owner-only RLS) so other
    // users can't read them via the API. Must be saved BEFORE auto-match runs.
    if (newListing?.id && priceMode === 'hidden' && minPriceNum) {
      await supabase.from('listing_private').upsert({
        listing_id: newListing.id,
        min_price: type === 'sell' ? minPriceNum : null,
        max_price: type === 'buy' ? minPriceNum : null,
      })
    }

    // Auto-match hidden price listings
    if (newListing?.id && priceMode === 'hidden') {
      Promise.resolve(supabase.rpc('auto_match_listing', { new_listing_id: newListing.id })).catch(() => {})
    }

    // Notify event subscribers (fire-and-forget) — server builds the message
    // from the listing row, so we only need to send the id
    if (newListing?.id && selectedEvent && (category === 'bib_road' || category === 'bib_trail')) {
      fetch('/api/notify-event-subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId: newListing.id }),
      }).catch(() => {})
    }

    setSuccess(true)
    setTimeout(() => router.push('/search'), 1500)
  }

  if (success) {
    return (
      <div className="pb-24">
        <Header title="ลงขาย" />
        <div className="p-4 flex flex-col items-center justify-center min-h-[60vh]">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">สำเร็จ!</h2>
          <p className="text-gray-400 text-sm">กำลังพาไปหน้าตลาด...</p>
        </div>
      </div>
    )
  }

  const typeLabels = {
    bib_road: { sell: 'ปล่อยบิบ 📤', buy: 'ตั้งรับบิบ 🔍' },
    bib_trail: { sell: 'ปล่อยบิบ 📤', buy: 'ตั้งรับบิบ 🔍' },
    hotel: { sell: 'ปล่อยห้อง 📤', buy: 'หาห้อง 🔍' },
    gear: { sell: 'ขาย/ให้เช่า 📤', buy: 'หาอุปกรณ์ 🔍' },
    shoes: { sell: 'ขายรองเท้า 📤', buy: 'หารองเท้า 🔍' },
  }

  return (
    <div className="pb-24">
      <Header title="ลงขาย" showBack />
      <div className="p-4 space-y-4">

        {/* Category Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">เลือกหมวดหมู่</label>
          <div className="grid grid-cols-3 gap-2">
            {CATEGORY_KEYS.map(k => {
              const c = CATEGORIES[k]
              const active = category === k
              return (
                <button key={k} type="button" onClick={() => {
                  if (k !== category && photos.length > 0) {
                    if (!confirm('การเปลี่ยนหมวดหมู่จะล้างรูปที่อัปโหลดไว้ทั้งหมด ยืนยันหรือไม่?')) return
                  }
                  setCategory(k); setPhotos([])
                }}
                  className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl text-xs font-semibold transition border
                    ${active ? `${c.color} text-white border-transparent shadow-sm` : 'bg-white text-gray-500 border-gray-100 hover:border-gray-200'}`}>
                  <span className="text-lg">{c.icon}</span>
                  <span className="leading-tight text-center">{c.labelShort}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Sell / Buy Toggle */}
        <div className="flex bg-gray-100 rounded-xl p-1">
          {(['sell', 'buy'] as const).map(v =>
            <button key={v} onClick={() => setType(v)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${type === v ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>
              {typeLabels[category][v]}
            </button>
          )}
        </div>

        {/* Gear: Sell vs Rent */}
        {category === 'gear' && type === 'sell' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">โหมด</label>
            <div className="flex bg-gray-100 rounded-xl p-1">
              {([
                { v: 'sell' as const, l: '🏷️ ขาย' },
                { v: 'rent' as const, l: '🔄 ให้เช่า' },
              ]).map(t =>
                <button key={t.v} type="button" onClick={() => setListingMode(t.v)}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${listingMode === t.v ? 'bg-white shadow-sm text-orange-600' : 'text-gray-400'}`}>
                  {t.l}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Form */}
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">

          {/* ── Event Search (for event-based categories + gear/shoes optional) ── */}
          {(catDef.requiresEvent || category === 'gear' || category === 'shoes') && (
            <>
              <div ref={dropdownRef} className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  งานวิ่ง {catDef.requiresEvent ? '*' : ''}
                  {(category === 'gear' || category === 'shoes') && (
                    <span className="text-[10px] text-gray-400 font-normal ml-1">
                      (ไม่บังคับ — ระบุเพื่อให้ปรากฏในหน้างานวิ่งนั้น)
                    </span>
                  )}
                </label>
                <input type="text" value={eventSearch}
                  onChange={e => { setEventSearch(e.target.value); setShowEventDropdown(true); if (selectedEvent && e.target.value !== selectedEvent.name) setSelectedEvent(null) }}
                  onFocus={() => setShowEventDropdown(true)}
                  placeholder="พิมพ์ค้นหาชื่องานวิ่ง (ไทยหรืออังกฤษ)..."
                  className="w-full p-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-300" />
                {selectedEvent && (
                  <div className="absolute right-3 top-[38px] text-emerald-500">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  </div>
                )}
                {showEventDropdown && !selectedEvent && (
                  <div className="absolute z-30 w-full mt-1 bg-white rounded-xl shadow-lg border border-gray-100 max-h-64 overflow-y-auto">
                    {filteredEvents.map(ev => {
                      const d = new Date(ev.event_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
                      return (
                        <button key={ev.id} onClick={() => handleSelectEvent(ev)}
                          className="w-full text-left px-4 py-3 hover:bg-blue-50 transition border-b border-gray-50 last:border-0">
                          <div className="font-semibold text-sm text-gray-800">{ev.name}</div>
                          {ev.name_en && <div className="text-xs text-gray-400">{ev.name_en}</div>}
                          <div className="text-xs text-gray-400 mt-0.5">{d} • {ev.province}</div>
                        </button>
                      )
                    })}
                    {filteredEvents.length === 0 && eventSearch.trim() && (
                      <div className="px-4 py-3 text-sm text-gray-400 text-center">ไม่พบงานที่ค้นหา</div>
                    )}
                    <button onClick={() => { setShowAddEvent(true); setShowEventDropdown(false) }}
                      className="w-full text-left px-4 py-3 hover:bg-blue-50 transition text-blue-600 font-semibold text-sm flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                      เพิ่มงานวิ่งใหม่
                    </button>
                  </div>
                )}
              </div>

              {selectedEvent && (
                <div className="bg-blue-50 rounded-xl p-3 text-sm">
                  <div className="font-semibold text-blue-700">{selectedEvent.name}</div>
                  <div className="text-xs text-blue-500 mt-0.5">
                    {new Date(selectedEvent.event_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })}
                    {selectedEvent.province && ` • ${selectedEvent.province}`}
                  </div>
                  <button onClick={() => { setSelectedEvent(null); setEventSearch(''); setDistance('') }}
                    className="text-xs text-blue-400 mt-1 underline">เปลี่ยนงาน</button>
                </div>
              )}

              {/* Add New Event */}
              {showAddEvent && !selectedEvent && (
                <div className="bg-amber-50 rounded-xl p-4 space-y-3 border border-amber-200">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-sm text-amber-800">เพิ่มงานวิ่งใหม่</h3>
                    <button onClick={() => setShowAddEvent(false)} className="text-amber-400 text-xs">ยกเลิก</button>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">ชื่องาน (ไทย) *</label>
                    <input type="text" value={newEventName} onChange={e => setNewEventName(e.target.value)} placeholder="เช่น เชียงใหม่ มาราธอน 2025" className="w-full p-2.5 border border-gray-200 rounded-lg text-sm" />
                  </div>
                  {/* Similarity suggestions — show before user fills out rest of form */}
                  {newEventName.trim().length >= 3 && (() => {
                    const suggested = events
                      .map(e => ({ ...e, _score: Math.max(trigramSim(newEventName, e.name || ''), trigramSim(newEventName, e.name_en || '')) }))
                      .filter(e => e._score > 0.25)
                      .sort((a, b) => b._score - a._score)
                      .slice(0, 3)
                    if (suggested.length === 0) return null
                    return (
                      <div className="bg-white rounded-lg border border-amber-200 p-3 space-y-2">
                        <p className="text-xs font-semibold text-amber-700">🔍 พบงานที่คล้ายกัน — ใช้งานที่มีอยู่แทนได้เลย</p>
                        {suggested.map(ev => (
                          <div key={ev.id} className="flex items-center justify-between gap-2 py-1.5 border-b border-amber-50 last:border-0">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-gray-800 truncate">{ev.name}</div>
                              <div className="text-[10px] text-gray-400">
                                {new Date(ev.event_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })} • {ev.province}
                              </div>
                            </div>
                            <button
                              onClick={() => { handleSelectEvent(ev); setShowAddEvent(false) }}
                              className="shrink-0 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold whitespace-nowrap">
                              ใช้รายการนี้
                            </button>
                          </div>
                        ))}
                        <p className="text-[10px] text-amber-600 pt-1">หากไม่ใช่งานข้างต้น กรอกข้อมูลด้านล่างเพื่อสร้างใหม่</p>
                      </div>
                    )
                  })()}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">ชื่องาน (อังกฤษ)</label>
                    <input type="text" value={newEventNameEn} onChange={e => setNewEventNameEn(e.target.value)} placeholder="เช่น Chiang Mai Marathon 2025" className="w-full p-2.5 border border-gray-200 rounded-lg text-sm" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">วันที่แข่ง *</label>
                      <input type="date" value={newEventDate} onChange={e => setNewEventDate(e.target.value)} className="w-full p-2.5 border border-gray-200 rounded-lg text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">จังหวัด *</label>
                      <input type="text" value={newEventProvince} onChange={e => setNewEventProvince(e.target.value)} placeholder="เชียงใหม่" className="w-full p-2.5 border border-gray-200 rounded-lg text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">สถานที่</label>
                    <input type="text" value={newEventVenue} onChange={e => setNewEventVenue(e.target.value)} placeholder="สนามช้างอารีนา" className="w-full p-2.5 border border-gray-200 rounded-lg text-sm" />
                  </div>
                  <button onClick={handleAddNewEvent} className="w-full py-2.5 bg-amber-500 text-white rounded-lg font-semibold text-sm hover:bg-amber-600 transition">เพิ่มงานวิ่ง</button>
                </div>
              )}
            </>
          )}

          {/* ── BIB FIELDS ── */}
          {(category === 'bib_road' || category === 'bib_trail') && (
            <>
              {/* Distance */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ระยะทาง *</label>
                <div className="flex flex-wrap gap-2">
                  {availableDistances.map((d: string) => (
                    <button key={d} type="button" onClick={() => { setDistance(d); setCustomDistance('') }}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${distance === d ? 'bg-blue-600 text-white shadow-sm' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>{d}</button>
                  ))}
                  <button type="button" onClick={() => setDistance('อื่นๆ')}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${distance === 'อื่นๆ' ? 'bg-blue-600 text-white shadow-sm' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>อื่นๆ</button>
                </div>
                {distance === 'อื่นๆ' && (
                  <input type="text" value={customDistance} onChange={e => setCustomDistance(e.target.value)}
                    placeholder="พิมพ์ระยะทาง เช่น 15K, 50K" className="w-full mt-2 p-3 border border-gray-200 rounded-xl text-sm" />
                )}
              </div>

              {/* Includes - only for sellers */}
              {type === 'sell' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">สิ่งที่รวม</label>
                  <div className="space-y-3">
                    <div className={`border rounded-xl p-3 transition ${bibChecked ? 'border-blue-200 bg-blue-50/30' : 'border-gray-100'}`}>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={bibChecked} onChange={e => setBibChecked(e.target.checked)} className="w-4 h-4 text-blue-600 rounded" />
                        <span className="text-sm font-medium">บิบ</span>
                      </label>
                      {bibChecked && (
                        <div className="mt-2 ml-6 flex gap-2">
                          {['ชาย', 'หญิง'].map(g =>
                            <button key={g} type="button" onClick={() => setBibGender(g)}
                              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${bibGender === g ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-500'}`}>
                              {g === 'ชาย' ? '👨 ชาย' : '👩 หญิง'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <div className={`border rounded-xl p-3 transition ${shirtChecked ? 'border-blue-200 bg-blue-50/30' : 'border-gray-100'}`}>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={shirtChecked} onChange={e => setShirtChecked(e.target.checked)} className="w-4 h-4 text-blue-600 rounded" />
                        <span className="text-sm font-medium">เสื้อวิ่ง</span>
                      </label>
                      {shirtChecked && (
                        <div className="mt-2 ml-6">
                          <div className="text-xs text-gray-400 mb-1.5">เลือกไซส์</div>
                          <div className="flex flex-wrap gap-1.5">
                            {SHIRT_SIZES.map(s => <button key={s} type="button" onClick={() => setShirtSize(s)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${shirtSize === s ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-500'}`}>{s}</button>)}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className={`border rounded-xl p-3 transition ${finisherChecked ? 'border-blue-200 bg-blue-50/30' : 'border-gray-100'}`}>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={finisherChecked} onChange={e => setFinisherChecked(e.target.checked)} className="w-4 h-4 text-blue-600 rounded" />
                        <span className="text-sm font-medium">เสื้อ Finisher</span>
                      </label>
                      {finisherChecked && (
                        <div className="mt-2 ml-6">
                          <div className="text-xs text-gray-400 mb-1.5">เลือกไซส์</div>
                          <div className="flex flex-wrap gap-1.5">
                            {SHIRT_SIZES.map(s => <button key={s} type="button" onClick={() => setFinisherSize(s)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${finisherSize === s ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-500'}`}>{s}</button>)}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className={`border rounded-xl p-3 transition ${medalChecked ? 'border-blue-200 bg-blue-50/30' : 'border-gray-100'}`}>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={medalChecked} onChange={e => setMedalChecked(e.target.checked)} className="w-4 h-4 text-blue-600 rounded" />
                        <span className="text-sm font-medium">เหรียญ</span>
                      </label>
                    </div>
                    <div className={`border rounded-xl p-3 transition ${otherChecked ? 'border-blue-200 bg-blue-50/30' : 'border-gray-100'}`}>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={otherChecked} onChange={e => setOtherChecked(e.target.checked)} className="w-4 h-4 text-blue-600 rounded" />
                        <span className="text-sm font-medium">อื่นๆ</span>
                      </label>
                      {otherChecked && (
                        <div className="mt-2 ml-6">
                          <input type="text" value={otherText} onChange={e => setOtherText(e.target.value)}
                            placeholder="เช่น ถุงผ้า, หมวก, โปสเตอร์..." className="w-full p-2.5 border border-gray-200 rounded-lg text-sm" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Bib Number (optional, sell only) */}
          {(category === 'bib_road' || category === 'bib_trail') && type === 'sell' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                เลขบิบ
                <span className="text-[10px] text-gray-400 font-normal ml-1">(ไม่บังคับ — ป้องกันการลงซ้ำ)</span>
              </label>
              <input
                type="text"
                value={bibNumber}
                onChange={e => setBibNumber(e.target.value)}
                placeholder="เช่น 1234 (ถ้าทราบแล้ว)"
                className="w-full p-3 border border-gray-200 rounded-xl text-sm"
                maxLength={20}
              />
            </div>
          )}

          {/* ── HOTEL FIELDS ── */}
          {category === 'hotel' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อโรงแรม *</label>
                <input type="text" value={hotelName} onChange={e => setHotelName(e.target.value)}
                  placeholder="เช่น Holiday Inn, Novotel..." className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ประเภทห้องพัก *</label>
                <input type="text" value={roomType} onChange={e => setRoomType(e.target.value)}
                  placeholder="เช่น Superior Twin, Deluxe King..." className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">พักได้สูงสุดกี่คน</label>
                <input type="number" value={maxGuests} onChange={e => setMaxGuests(e.target.value)}
                  placeholder="2" className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
              </div>

              {/* Hotel amenities */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">สิ่งที่รวม</label>
                <div className="space-y-2">
                  {HOTEL_AMENITIES.map(a => (
                    <div key={a.key} className={`border rounded-xl p-3 transition ${hotelAmenities[a.key] ? 'border-purple-200 bg-purple-50/30' : 'border-gray-100'}`}>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={!!hotelAmenities[a.key]}
                          onChange={e => setHotelAmenities(prev => ({ ...prev, [a.key]: e.target.checked }))}
                          className="w-4 h-4 text-purple-600 rounded" />
                        <span className="text-sm font-medium">{a.label}</span>
                      </label>
                      {a.key === 'other' && hotelAmenities[a.key] && (
                        <div className="mt-2 ml-6">
                          <input type="text" value={hotelOtherText} onChange={e => setHotelOtherText(e.target.value)}
                            placeholder="ระบุเพิ่มเติม..." className="w-full p-2.5 border border-gray-200 rounded-lg text-sm" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ── GEAR FIELDS ── */}
          {category === 'gear' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">ประเภทอุปกรณ์ *</label>
              <div className="flex flex-wrap gap-2">
                {GEAR_TYPES.map(g => (
                  <button key={g} type="button" onClick={() => setGearType(g)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${gearType === g ? 'bg-orange-500 text-white shadow-sm' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                    {g}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── SHOES FIELDS ── */}
          {category === 'shoes' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">แบรนด์ *</label>
                <div className="flex flex-wrap gap-2">
                  {SHOE_BRANDS.map(b => (
                    <button key={b} type="button" onClick={() => setShoeBrand(b)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${shoeBrand === b ? 'bg-rose-500 text-white shadow-sm' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                      {b}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อรุ่น *</label>
                <input type="text" value={shoeModel} onChange={e => setShoeModel(e.target.value)}
                  placeholder="เช่น Vaporfly 3, Novablast 4..." className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ไซส์ *</label>
                <input type="text" value={shoeSize} onChange={e => setShoeSize(e.target.value)}
                  placeholder="เช่น US 9, EU 42, 27cm" className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">เหตุผลที่ขาย</label>
                <textarea value={sellReason} onChange={e => setSellReason(e.target.value)} rows={2}
                  placeholder="เช่น ใส่ไม่พอดี, ซื้อมาผิดรุ่น..." className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
              </div>

              {/* Shoe includes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">สิ่งที่รวม</label>
                <div className="space-y-2">
                  {SHOE_INCLUDES.map(s => (
                    <div key={s.key} className={`border rounded-xl p-3 transition ${shoeIncludes[s.key] ? 'border-rose-200 bg-rose-50/30' : 'border-gray-100'}`}>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={!!shoeIncludes[s.key]}
                          onChange={e => setShoeIncludes(prev => ({ ...prev, [s.key]: e.target.checked }))}
                          className="w-4 h-4 text-rose-600 rounded" />
                        <span className="text-sm font-medium">{s.label}</span>
                      </label>
                      {s.key === 'other' && shoeIncludes[s.key] && (
                        <div className="mt-2 ml-6">
                          <input type="text" value={shoeOtherText} onChange={e => setShoeOtherText(e.target.value)}
                            placeholder="ระบุเพิ่มเติม..." className="w-full p-2.5 border border-gray-200 rounded-lg text-sm" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ── SHARED FIELDS ── */}

          {/* Photo Upload */}
          {type === 'sell' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">แนบรูป (สูงสุด {catDef.maxPhotos} รูป, 2MB/รูป)</label>
              <div className="flex gap-2 flex-wrap">
                {photos.map((p, i) => (
                  <div key={i} className="relative w-24 h-24 rounded-xl overflow-hidden border border-gray-200">
                    <img src={p.preview} alt="" className="w-full h-full object-cover" />
                    <button onClick={() => handlePhotoRemove(i)}
                      className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs shadow">✕</button>
                  </div>
                ))}
                {photos.length < catDef.maxPhotos && (
                  <button type="button" onClick={() => photoInputRef.current?.click()}
                    className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 hover:border-blue-300 hover:text-blue-500 transition">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-[10px] mt-1">เพิ่มรูป</span>
                  </button>
                )}
              </div>
              <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoAdd} className="hidden" multiple />
            </div>
          )}

          {/* Note */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">หมายเหตุ</label>
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={2}
              className="w-full p-3 border border-gray-200 rounded-xl text-sm" placeholder="รายละเอียดเพิ่มเติม..." />
          </div>
        </div>

        {/* Meetup Location */}
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
          <label className="block text-sm font-medium text-gray-700">📍 จุดนัดรับ/ส่งของ (ไม่บังคับ)</label>

          {/* Option: Pin on map */}
          <button type="button" onClick={handleOpenMapPicker}
            className={`w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition border text-left
              ${useGps ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
            <span>📍</span>
            <div className="flex-1">
              <div>{useGps ? 'ปักหมุดแล้ว' : 'เลือกตำแหน่งบนแผนที่'}</div>
              {useGps && <div className="text-[10px] font-normal text-emerald-500">({latitude?.toFixed(4)}, {longitude?.toFixed(4)}) — จะแสดงในผล &ldquo;ใกล้ฉัน&rdquo;</div>}
            </div>
            {useGps && <span className="text-xs text-emerald-500">แก้ไข</span>}
          </button>
          {gpsError && <p className="text-xs text-red-500">{gpsError}</p>}

          {/* Map picker */}
          {showMapPicker && (
            <LocationPickerMap
              initialLat={latitude}
              initialLng={longitude}
              onSelect={handleLocationSelect}
              onCancel={() => setShowMapPicker(false)}
            />
          )}

          {/* Option: Type location */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">หรือพิมพ์สถานที่</label>
            <input type="text" value={meetup} onChange={e => setMeetup(e.target.value)}
              placeholder="เช่น BTS อโศก, 7-11 หน้าม.เกษตร, หน้างานวิ่ง"
              className="w-full p-3 border border-gray-200 rounded-xl text-sm" />
          </div>

          <p className="text-[10px] text-gray-400">
            ไม่ระบุจุด = ส่งทางขนส่งเท่านั้น (ไม่ขึ้นในผล &ldquo;ใกล้ฉัน&rdquo; แต่ยังขึ้นในผลค้นหาปกติ)
          </p>
        </div>

        {/* Price */}
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
          <label className="block text-sm font-medium text-gray-700">โหมดราคา</label>
          <div className="flex bg-gray-100 rounded-xl p-1">
            {[{ v: 'open' as const, l: '💰 เปิดราคา' }, { v: 'hidden' as const, l: '🔒 ราคาซ่อน' }].map(t =>
              <button key={t.v} type="button" onClick={() => setPriceMode(t.v)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${priceMode === t.v ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>{t.l}</button>
            )}
          </div>
          <p className="text-xs text-gray-400">{priceMode === 'open' ? 'ผู้ซื้อเห็นราคาเลย' : 'ระบบจะคำนวณราคากลางเมื่อจับคู่สำเร็จ'}</p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {type === 'sell'
                ? (category === 'gear' && listingMode === 'rent' ? 'ราคาเช่า ฿ *' : 'ราคาที่อยากได้ ฿ *')
                : 'ราคาที่อยากจ่าย ฿ *'}
            </label>
            <input type="number" value={askingPrice} onChange={e => setAskingPrice(e.target.value)} placeholder="1800" className="w-full p-3 border border-gray-200 rounded-xl text-lg font-bold" />
          </div>
          {priceMode === 'hidden' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{type === 'sell' ? 'ราคาต่ำสุดที่รับได้ ฿' : 'ราคาสูงสุดที่รับได้ ฿'}</label>
              <input type="number" value={minPrice} onChange={e => setMinPrice(e.target.value)} placeholder="1500" className="w-full p-3 border border-gray-200 rounded-xl text-lg font-bold" />
            </div>
          )}
        </div>

        {/* Summary - bib sellers only */}
        {(category === 'bib_road' || category === 'bib_trail') && type === 'sell' && (bibChecked || shirtChecked || finisherChecked || medalChecked || otherChecked) && (
          <div className="bg-gray-50 rounded-2xl p-4">
            <div className="text-xs text-gray-400 mb-2">สรุปสิ่งที่รวม</div>
            <div className="flex flex-wrap gap-2">
              {bibChecked && <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">บิบ ({bibGender})</span>}
              {shirtChecked && shirtSize && <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">เสื้อวิ่ง {shirtSize}</span>}
              {shirtChecked && !shirtSize && <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">เสื้อวิ่ง (ยังไม่เลือกไซส์)</span>}
              {finisherChecked && finisherSize && <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">เสื้อ Finisher {finisherSize}</span>}
              {finisherChecked && !finisherSize && <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">เสื้อ Finisher (ยังไม่เลือกไซส์)</span>}
              {medalChecked && <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">เหรียญ</span>}
              {otherChecked && otherText && <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700">{otherText}</span>}
            </div>
          </div>
        )}

        {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-xl">{error}</div>}

        <button onClick={handleSubmit} disabled={loading || uploadingPhotos}
          className="w-full py-4 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm shadow-blue-600/20 disabled:opacity-50">
          {loading || uploadingPhotos ? 'กำลังดำเนินการ...' : `${type === 'sell' ? 'ลงขาย' : 'ลงหา'}${catDef.labelShort}`}
        </button>
      </div>
    </div>
  )
}
