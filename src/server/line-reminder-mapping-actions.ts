import type { VercelResponse } from '@vercel/node'
import type { SupabaseAdmin } from './staff-api-auth.js'

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('zh-TW')
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const parsed = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  return (
    parsed.getUTCFullYear() === Number(match[1]) &&
    parsed.getUTCMonth() === Number(match[2]) - 1 &&
    parsed.getUTCDate() === Number(match[3])
  )
}

export async function handleLineReminderMappingAction(
  body: Record<string, unknown>,
  res: VercelResponse,
  supabase: SupabaseAdmin,
  operatorEmail: string,
) {
  const action = text(body.action)
  try {
    if (action === 'load_push_stats') {
      const startDate = text(body.startDate)
      if (!isCalendarDate(startDate)) {
        return res.status(400).json({ error: 'Invalid push stats start date' })
      }

      const { data, error } = await supabase.rpc(
        'get_line_reminder_push_daily_stats',
        { p_start_date: startDate },
      )
      if (error) throw error

      const daily = (data ?? []).map((row: { sent_date?: unknown; push_count?: unknown }) => ({
        date: String(row.sent_date ?? ''),
        count: Number(row.push_count ?? 0),
      }))
      return res.status(200).json({
        startDate,
        daily,
        total: daily.reduce((sum: number, row: { count: number }) => sum + row.count, 0),
      })
    }

    if (action === 'load_reminder_context' || action === 'load_reminder_page') {
      const loadFullPage = action === 'load_reminder_page'
      let bookingIds = Array.isArray(body.bookingIds) ? body.bookingIds : []
      let legacyMemberIds = Array.isArray(body.legacyMemberIds) ? body.legacyMemberIds : []
      const reminderDate = text(body.reminderDate)
      let additionalMemberNames = Array.isArray(body.additionalMemberNames)
        ? body.additionalMemberNames
        : []
      let pageBookings: unknown[] = []
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

      if (loadFullPage) {
        if (!isCalendarDate(reminderDate)) {
          return res.status(400).json({ error: 'Invalid reminder date' })
        }
        const { data, error } = await supabase
          .from('bookings')
          .select(
            'id, boat_id, member_id, contact_name, contact_phone, actual_rider, start_at, duration_min, activity_types, notes, boats:boat_id(id, name, color)',
          )
          .gte('start_at', `${reminderDate}T00:00:00`)
          .lte('start_at', `${reminderDate}T23:59:59`)
          .or('is_coach_practice.is.null,is_coach_practice.eq.false')
          .order('start_at', { ascending: true })
        if (error) throw error
        pageBookings = data ?? []
        bookingIds = pageBookings.flatMap((booking) => {
          const id = (booking as { id?: unknown }).id
          return Number.isInteger(id) && Number(id) > 0 ? [id] : []
        })
        legacyMemberIds = Array.from(new Set(pageBookings.flatMap((booking) => {
          const memberId = (booking as { member_id?: unknown }).member_id
          return typeof memberId === 'string' && uuidPattern.test(memberId) ? [memberId] : []
        })))
        const needsFishCopy = pageBookings.some((booking) =>
          String((booking as { contact_name?: unknown }).contact_name ?? '')
            .split(',')
            .map((name) => name.trim())
            .includes('Fish'),
        )
        additionalMemberNames = needsFishCopy ? ['澤澤'] : []

        if (bookingIds.length === 0) {
          return res.status(200).json({
            bookings: [],
            bookingCoaches: [],
            bookingDrivers: [],
            bookingMembers: [],
            additionalMembers: [],
            bindings: [],
            mappings: [],
            sendHistory: [],
          })
        }
      }

      if (
        bookingIds.length === 0 ||
        bookingIds.length > 200 ||
        !bookingIds.every((id) => Number.isInteger(id) && Number(id) > 0) ||
        !isCalendarDate(reminderDate) ||
        legacyMemberIds.length > 200 ||
        !legacyMemberIds.every((id) => typeof id === 'string' && uuidPattern.test(id)) ||
        additionalMemberNames.length > 10 ||
        !additionalMemberNames.every(
          (name) => typeof name === 'string' && name.trim().length > 0 && name.length <= 100,
        )
      ) {
        return res.status(400).json({ error: 'Invalid reminder context scope' })
      }

      const [
        bookingMembersResult,
        additionalByNameResult,
        additionalByNicknameResult,
        bookingCoachesResult,
        bookingDriversResult,
      ] =
        await Promise.all([
          supabase
            .from('booking_members')
            .select('booking_id, members:member_id(id, name, nickname)')
            .in('booking_id', bookingIds),
          additionalMemberNames.length > 0
            ? supabase
                .from('members')
                .select('id, name, nickname')
                .in('name', additionalMemberNames)
            : Promise.resolve({ data: [], error: null }),
          additionalMemberNames.length > 0
            ? supabase
                .from('members')
                .select('id, name, nickname')
                .in('nickname', additionalMemberNames)
            : Promise.resolve({ data: [], error: null }),
          loadFullPage
            ? supabase
                .from('booking_coaches')
                .select('booking_id, coaches:coach_id(id, name)')
                .in('booking_id', bookingIds)
            : Promise.resolve({ data: [], error: null }),
          loadFullPage
            ? supabase
                .from('booking_drivers')
                .select('booking_id, coaches:driver_id(id, name)')
                .in('booking_id', bookingIds)
            : Promise.resolve({ data: [], error: null }),
        ])
      if (bookingMembersResult.error) throw bookingMembersResult.error
      if (additionalByNameResult.error) throw additionalByNameResult.error
      if (additionalByNicknameResult.error) throw additionalByNicknameResult.error
      if (bookingCoachesResult.error) throw bookingCoachesResult.error
      if (bookingDriversResult.error) throw bookingDriversResult.error

      const additionalMembers = new Map<string, {
        id: string
        name: string | null
        nickname: string | null
      }>()
      for (const member of [
        ...(additionalByNameResult.data ?? []),
        ...(additionalByNicknameResult.data ?? []),
      ]) {
        additionalMembers.set(member.id, member)
      }
      const memberIds = new Set(
        legacyMemberIds.filter((id): id is string => typeof id === 'string'),
      )
      for (const row of bookingMembersResult.data ?? []) {
        const member = Array.isArray(row.members) ? row.members[0] : row.members
        if (member?.id) memberIds.add(member.id)
      }
      additionalMembers.forEach((member) => memberIds.add(member.id))
      const scopedMemberIds = Array.from(memberIds)
      const mappingSelect =
        'id, line_user_id, member_id, booking_id, guest_id, contact_name, normalized_name, line_contact:line_user_id(display_name, friend_status), guest:guest_id(is_active)'
      const [bookingMappings, memberMappings, bindingsResult, sendHistoryResult] = await Promise.all([
        supabase
          .from('line_reminder_mappings')
          .select(mappingSelect)
          .in('booking_id', bookingIds),
        scopedMemberIds.length > 0
          ? supabase
              .from('line_reminder_mappings')
              .select(mappingSelect)
              .in('member_id', scopedMemberIds)
          : Promise.resolve({ data: [], error: null }),
        scopedMemberIds.length > 0
          ? supabase
              .from('line_bindings')
              .select('member_id, can_push')
              .eq('status', 'active')
              .in('member_id', scopedMemberIds)
          : Promise.resolve({ data: [], error: null }),
        supabase
          .from('line_reminder_send_logs')
          .select('recipient_key, created_at, sent_by_email')
          .eq('reminder_date', reminderDate)
          .eq('status', 'sent')
          .order('created_at', { ascending: false })
          .limit(500),
      ])
      if (bookingMappings.error) throw bookingMappings.error
      if (memberMappings.error) throw memberMappings.error
      if (bindingsResult.error) throw bindingsResult.error
      if (sendHistoryResult.error) throw sendHistoryResult.error

      const mappings = new Map<string, unknown>()
      for (const mapping of [...(bookingMappings.data ?? []), ...(memberMappings.data ?? [])]) {
        mappings.set(mapping.id, mapping)
      }
      const latestSendByRecipient = new Map<string, unknown>()
      for (const send of sendHistoryResult.data ?? []) {
        if (!latestSendByRecipient.has(send.recipient_key)) {
          latestSendByRecipient.set(send.recipient_key, send)
        }
      }
      return res.status(200).json({
        ...(loadFullPage ? {
          bookings: pageBookings,
          bookingCoaches: bookingCoachesResult.data ?? [],
          bookingDrivers: bookingDriversResult.data ?? [],
        } : {}),
        bookingMembers: bookingMembersResult.data ?? [],
        additionalMembers: Array.from(additionalMembers.values()),
        bindings: bindingsResult.data ?? [],
        mappings: Array.from(mappings.values()),
        sendHistory: Array.from(latestSendByRecipient.values()),
      })
    }

    if (action === 'list_reminder_mappings') {
      const bookingIds = Array.isArray(body.bookingIds) ? body.bookingIds : []
      const memberIds = Array.isArray(body.memberIds) ? body.memberIds : []
      const validBookingIds = bookingIds.every(
        (id) => Number.isInteger(id) && Number(id) > 0,
      )
      const validMemberIds = memberIds.every(
        (id) =>
          typeof id === 'string' &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
            .test(id),
      )
      if (
        !validBookingIds ||
        !validMemberIds ||
        bookingIds.length > 200 ||
        memberIds.length > 200
      ) {
        return res.status(400).json({ error: 'Invalid reminder mapping scope' })
      }

      const select =
        'id, line_user_id, member_id, booking_id, guest_id, contact_name, normalized_name, line_contact:line_user_id(display_name, friend_status), guest:guest_id(is_active)'
      const [bookingMappings, memberMappings] = await Promise.all([
        bookingIds.length > 0
          ? supabase
              .from('line_reminder_mappings')
              .select(select)
              .in('booking_id', bookingIds)
          : Promise.resolve({ data: [], error: null }),
        memberIds.length > 0
          ? supabase
              .from('line_reminder_mappings')
              .select(select)
              .in('member_id', memberIds)
          : Promise.resolve({ data: [], error: null }),
      ])
      if (bookingMappings.error) throw bookingMappings.error
      if (memberMappings.error) throw memberMappings.error

      const mappings = new Map<string, unknown>()
      for (const mapping of [...(bookingMappings.data ?? []), ...(memberMappings.data ?? [])]) {
        mappings.set(mapping.id, mapping)
      }
      return res.status(200).json({ mappings: Array.from(mappings.values()) })
    }

    if (action === 'list') {
      const [contactsResult, mappingsResult, bindingsResult, guestsResult] = await Promise.all([
        supabase
          .from('line_webhook_contacts')
          .select('line_user_id, display_name, picture_url, friend_status, last_seen_at')
          .eq('profile_complete', true)
          .order('last_seen_at', { ascending: false }),
        supabase
          .from('line_reminder_mappings')
          .select('id, line_user_id, member_id, members:member_id(id, name, nickname, phone)')
          .not('member_id', 'is', null)
          .order('updated_at', { ascending: false }),
        supabase
          .from('line_bindings')
          .select('line_user_id, can_push')
          .eq('status', 'active'),
        supabase
          .from('line_reminder_guests')
          .select('id, line_user_id, name')
          .eq('is_active', true)
          .order('name'),
      ])
      if (contactsResult.error) throw contactsResult.error
      if (mappingsResult.error) throw mappingsResult.error
      if (bindingsResult.error) throw bindingsResult.error
      if (guestsResult.error) throw guestsResult.error
      const bindingByLineUser = new Map(
        (bindingsResult.data ?? []).map((binding) => [binding.line_user_id, binding]),
      )
      return res.status(200).json({
        contacts: (contactsResult.data ?? []).map((contact) => ({
          ...contact,
          formal_binding: bindingByLineUser.get(contact.line_user_id) ?? null,
        })),
        mappings: mappingsResult.data ?? [],
        guests: (guestsResult.data ?? []).filter(
          (guest) => bindingByLineUser.get(guest.line_user_id)?.can_push !== true,
        ),
      })
    }

    if (action === 'search_guests') {
      const query = text(body.query).replace(/[%_]/g, '')
      if (!query) return res.status(200).json({ guests: [] })
      const { data, error } = await supabase.rpc(
        'search_available_line_reminder_guests',
        { p_query: query, p_limit: 10 },
      )
      if (error) throw error
      return res.status(200).json({
        guests: Array.isArray(data) ? data : [],
      })
    }

    if (action === 'get_booking_guests') {
      const bookingId = Number(body.bookingId)
      if (!Number.isInteger(bookingId) || bookingId <= 0) {
        return res.status(400).json({ error: 'bookingId is required' })
      }
      const { data, error } = await supabase
        .from('line_reminder_mappings')
        .select('contact_name, guest:guest_id(id, line_user_id, name, is_active, line_contact:line_user_id(display_name, picture_url, friend_status))')
        .eq('booking_id', bookingId)
        .not('guest_id', 'is', null)
      if (error) throw error
      const guests = (data ?? []).flatMap((mapping) => {
        const guest = Array.isArray(mapping.guest) ? mapping.guest[0] : mapping.guest
        return guest ? [{ ...guest, booking_name: mapping.contact_name ?? null }] : []
      })
      return res.status(200).json({
        guests,
      })
    }

    if (action === 'get_guest_booking_ids') {
      const guestId = text(body.guestId)
      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
          .test(guestId)
      ) {
        return res.status(400).json({ error: 'Valid guestId is required' })
      }
      const { data, error } = await supabase
        .from('line_reminder_mappings')
        .select('booking_id')
        .eq('guest_id', guestId)
        .not('booking_id', 'is', null)
        .limit(500)
      if (error) throw error
      const bookingIds = Array.from(new Set(
        (data ?? []).flatMap((mapping) =>
          Number.isInteger(mapping.booking_id) ? [mapping.booking_id] : []
        ),
      ))
      return res.status(200).json({ bookingIds })
    }

    if (action === 'save_guest') {
      const guestId = text(body.guestId)
      const lineUserId = text(body.lineUserId)
      const name = text(body.name)
      if (!lineUserId || !name) {
        return res.status(400).json({ error: 'lineUserId and name are required' })
      }
      const [
        { data: contact, error: contactError },
        { data: binding, error: bindingError },
        { data: memberMapping, error: memberMappingError },
      ] =
        await Promise.all([
          supabase
            .from('line_webhook_contacts')
            .select('line_user_id, friend_status')
            .eq('line_user_id', lineUserId)
            .maybeSingle(),
          supabase
            .from('line_bindings')
            .select('member_id')
            .eq('line_user_id', lineUserId)
            .eq('status', 'active')
            .eq('can_push', true)
            .maybeSingle(),
          supabase
            .from('line_reminder_mappings')
            .select('id')
            .eq('line_user_id', lineUserId)
            .not('member_id', 'is', null)
            .limit(1)
            .maybeSingle(),
        ])
      if (contactError) throw contactError
      if (bindingError) throw bindingError
      if (memberMappingError) throw memberMappingError
      if (!contact || contact.friend_status !== 'friend') {
        return res.status(409).json({ error: 'LINE contact is not available for reminders' })
      }
      if (binding) {
        return res.status(409).json({ error: 'LINE contact already has a formal member binding' })
      }
      if (memberMapping) {
        return res.status(409).json({ error: 'LINE contact already has a member reminder mapping' })
      }
      const values = {
        line_user_id: lineUserId,
        name,
        normalized_name: normalizeName(name),
        is_active: true,
        updated_at: new Date().toISOString(),
        updated_by_email: operatorEmail.toLowerCase(),
      }
      const result = guestId
        ? await supabase
            .from('line_reminder_guests')
            .update(values)
            .eq('id', guestId)
            .select('id, line_user_id, name, normalized_name, is_active')
            .single()
        : await supabase
            .from('line_reminder_guests')
            .upsert(
              { ...values, created_by_email: operatorEmail.toLowerCase() },
              { onConflict: 'line_user_id' },
            )
            .select('id, line_user_id, name, normalized_name, is_active')
            .single()
      if (result.error) throw result.error
      if (guestId) {
        const { error: mappingError } = await supabase
          .from('line_reminder_mappings')
          .update({
            line_user_id: lineUserId,
            updated_at: new Date().toISOString(),
            updated_by_email: operatorEmail.toLowerCase(),
          })
          .eq('guest_id', guestId)
        if (mappingError) throw mappingError
      }
      return res.status(200).json({ ok: true, guest: result.data })
    }

    if (action === 'delete_guest') {
      const guestId = text(body.guestId)
      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
          .test(guestId)
      ) {
        return res.status(400).json({ error: 'Valid guestId is required' })
      }
      const { data: deleted, error } = await supabase.rpc(
        'delete_line_reminder_guest',
        { p_guest_id: guestId },
      )
      if (error) throw error
      if (!deleted) return res.status(404).json({ error: 'Saved guest not found' })
      return res.status(200).json({ ok: true })
    }

    if (action === 'sync_booking_guests') {
      const bookingId = Number(body.bookingId)
      if (!Number.isInteger(bookingId) || bookingId <= 0) {
        return res.status(400).json({ error: 'bookingId is required' })
      }
      if (!Array.isArray(body.guests)) {
        return res.status(400).json({ error: 'guests must be an array' })
      }
      const guests = body.guests.flatMap((value) => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return []
        const row = value as Record<string, unknown>
        const guestId = text(row.guestId)
        const contactName = text(row.contactName)
        return guestId && contactName ? [{ guestId, contactName }] : []
      })
      const guestNames = new Set(guests.map((guest) => normalizeName(guest.contactName)))
      if (
        guests.length !== body.guests.length ||
        guests.length > 20 ||
        guests.some((guest) =>
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
            .test(guest.guestId)
        ) ||
        guestNames.size !== guests.length
      ) {
        return res.status(400).json({ error: 'guests must contain unique names' })
      }
      const { error } = await supabase.rpc('sync_line_reminder_booking_guests', {
        p_booking_id: bookingId,
        p_guests: guests,
        p_operator_email: operatorEmail.toLowerCase(),
      })
      if (error) {
        if (/booking|guest|LINE|name/i.test(error.message)) {
          return res.status(409).json({ error: error.message })
        }
        throw error
      }
      return res.status(200).json({ ok: true })
    }

    if (action === 'delete_mapping') {
      const mappingId = text(body.mappingId)
      if (!mappingId) return res.status(400).json({ error: 'mappingId is required' })
      const { error } = await supabase.from('line_reminder_mappings').delete().eq('id', mappingId)
      if (error) throw error
      return res.status(200).json({ ok: true })
    }

    if (action !== 'upsert_mapping') {
      return res.status(400).json({ error: 'Unsupported action' })
    }

    const mappingId = text(body.mappingId)
    const lineUserId = text(body.lineUserId)
    const memberId = text(body.memberId)
    if (!lineUserId || !memberId) {
      return res.status(400).json({ error: 'lineUserId and memberId are required' })
    }

    const { data: contact, error: contactError } = await supabase
      .from('line_webhook_contacts')
      .select('line_user_id, friend_status')
      .eq('line_user_id', lineUserId)
      .maybeSingle()
    if (contactError) throw contactError
    if (!contact) return res.status(404).json({ error: 'LINE contact not found' })
    if (contact.friend_status !== 'friend') {
      return res.status(409).json({ error: 'LINE contact is not available for reminders' })
    }
    const { data: lineBinding, error: lineBindingError } = await supabase
      .from('line_bindings')
      .select('member_id')
      .eq('line_user_id', lineUserId)
      .eq('status', 'active')
      .eq('can_push', true)
      .maybeSingle()
    if (lineBindingError) throw lineBindingError
    if (lineBinding) {
      return res.status(409).json({ error: 'LINE contact already has a formal member binding' })
    }
    const { data: savedGuest, error: savedGuestError } = await supabase
      .from('line_reminder_guests')
      .select('id')
      .eq('line_user_id', lineUserId)
      .eq('is_active', true)
      .maybeSingle()
    if (savedGuestError) throw savedGuestError
    if (savedGuest) {
      return res.status(409).json({ error: 'LINE contact is already saved as a non-member' })
    }

    const { data: formalBinding, error: bindingError } = await supabase
      .from('line_bindings')
      .select('member_id')
      .eq('member_id', memberId)
      .eq('status', 'active')
      .eq('can_push', true)
      .maybeSingle()
    if (bindingError) throw bindingError
    if (formalBinding) {
      return res.status(409).json({ error: 'Member already has a push-capable LINE binding' })
    }

    let existingId = mappingId
    if (!existingId) {
      const { data } = await supabase
        .from('line_reminder_mappings')
        .select('id')
        .eq('member_id', memberId)
        .maybeSingle()
      existingId = text(data?.id)
    }

    const values = {
      line_user_id: lineUserId,
      member_id: memberId,
      booking_id: null,
      guest_id: null,
      contact_name: null,
      normalized_name: null,
      contact_phone: null,
      updated_at: new Date().toISOString(),
      updated_by_email: operatorEmail.toLowerCase(),
    }
    const result = existingId
      ? await supabase
          .from('line_reminder_mappings')
          .update(values)
          .eq('id', existingId)
          .select('id')
          .single()
      : await supabase
          .from('line_reminder_mappings')
          .insert({ ...values, created_by_email: operatorEmail.toLowerCase() })
          .select('id')
          .single()
    if (result.error) throw result.error
    return res.status(200).json({
      ok: true,
      mappingId: result.data.id,
    })
  } catch (error) {
    console.error(
      'LINE reminder mapping action failed:',
      error instanceof Error ? error.message : String(error),
    )
    return res.status(500).json({ error: 'Unable to update LINE reminder mappings' })
  }
}
