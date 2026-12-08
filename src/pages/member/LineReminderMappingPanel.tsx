import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useResponsive } from '../../hooks/useResponsive'
import { ClearableSearchInput, HighlightedText, useToast } from '../../components/ui'
import { Modal } from '../../components/ui/Modal'
import {
  designSystem,
  getBadgeStyle,
  getButtonStyle,
  getEmptyStateStyle,
  getInputStyle,
  getLabelStyle,
} from '../../styles/designSystem'

type MemberOption = {
  id: string
  name: string
  nickname: string | null
  phone: string | null
  line_binding_can_push?: boolean
}

type LineContact = {
  line_user_id: string
  display_name: string
  picture_url: string | null
  friend_status: 'friend' | 'blocked' | 'unknown'
  last_seen_at: string
  formal_binding: {
    can_push: boolean
  } | null
}

type ReminderMapping = {
  id: string
  line_user_id: string
  member_id: string | null
  members?: MemberOption | null
}

type SavedGuest = {
  id: string
  line_user_id: string
  name: string
}

type Props = {
  members: MemberOption[]
}

async function callMappingApi(body: Record<string, unknown>) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('登入已失效，請重新登入')
  const response = await fetch('/api/line-reminder-send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  const result = await response.json().catch(() => null) as Record<string, unknown> | null
  if (!response.ok) throw new Error(typeof result?.error === 'string' ? result.error : '操作失敗')
  return result
}

export function LineReminderMappingPanel({ members }: Props) {
  const { isMobile } = useResponsive()
  const toast = useToast()
  const [contacts, setContacts] = useState<LineContact[]>([])
  const [mappings, setMappings] = useState<ReminderMapping[]>([])
  const [guests, setGuests] = useState<SavedGuest[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'unmatched' | 'saved' | 'member' | 'bound' | 'all'>(
    'unmatched',
  )
  const [selectedContact, setSelectedContact] = useState<LineContact | null>(null)
  const [editingMappingId, setEditingMappingId] = useState('')
  const [targetType, setTargetType] = useState<'member' | 'guest'>('member')
  const [memberId, setMemberId] = useState('')
  const [memberSearch, setMemberSearch] = useState('')
  const [savedGuestName, setSavedGuestName] = useState('')
  const [saving, setSaving] = useState(false)
  const [editingGuest, setEditingGuest] = useState<SavedGuest | null>(null)
  const [guestNameDraft, setGuestNameDraft] = useState('')
  const [guestLineDraft, setGuestLineDraft] = useState('')
  const [guestSaving, setGuestSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const result = await callMappingApi({ action: 'list' })
      setContacts((result?.contacts ?? []) as LineContact[])
      setMappings((result?.mappings ?? []) as ReminderMapping[])
      setGuests((result?.guests ?? []) as SavedGuest[])
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '載入失敗')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const guestByLineUser = useMemo(
    () => new Map(guests.map((guest) => [guest.line_user_id, guest])),
    [guests],
  )

  const mappingsByLineUser = useMemo(() => {
    return new Map(
      mappings
        .filter((mapping) => Boolean(mapping.member_id))
        .map((mapping) => [mapping.line_user_id, mapping] as const),
    )
  }, [mappings])
  const availableGuestContacts = useMemo(
    () => contacts.filter((contact) => {
      if (contact.friend_status !== 'friend' || contact.formal_binding?.can_push) return false
      const assignedGuest = guestByLineUser.get(contact.line_user_id)
      const hasMemberMapping = mappingsByLineUser.has(contact.line_user_id)
      return !hasMemberMapping && (!assignedGuest || assignedGuest.id === editingGuest?.id)
    }),
    [contacts, editingGuest?.id, guestByLineUser, mappingsByLineUser],
  )

  const searchMatchedContacts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('zh-TW')
    return contacts.filter((contact) => {
      if (!term) return true
      const savedGuest = guestByLineUser.get(contact.line_user_id)
      const mapping = mappingsByLineUser.get(contact.line_user_id)
      const mappingText = [
        mapping?.members?.name,
        mapping?.members?.nickname,
        mapping?.members?.phone,
      ].filter(Boolean).join(' ')
      return `${contact.display_name} ${savedGuest?.name ?? ''} ${mappingText}`
        .toLocaleLowerCase('zh-TW')
        .includes(term)
    })
  }, [contacts, guestByLineUser, mappingsByLineUser, search])

  const filteredContacts = useMemo(() => {
    return searchMatchedContacts.filter((contact) => {
      const hasReminderMapping = mappingsByLineUser.has(contact.line_user_id)
      const savedGuest = guestByLineUser.get(contact.line_user_id)
      const isMatched = hasReminderMapping || Boolean(savedGuest) || contact.formal_binding?.can_push === true
      const isEligible = contact.friend_status === 'friend'
      if (filter === 'unmatched' && (isMatched || !isEligible)) return false
      if (filter === 'saved' && !savedGuest) return false
      if (filter === 'member' && !hasReminderMapping) return false
      if (filter === 'bound' && contact.formal_binding?.can_push !== true) return false
      return true
    })
  }, [filter, guestByLineUser, mappingsByLineUser, searchMatchedContacts])

  const unmatchedCount = useMemo(
    () => searchMatchedContacts.filter((contact) =>
      contact.friend_status === 'friend' &&
      !mappingsByLineUser.has(contact.line_user_id) &&
      !guestByLineUser.has(contact.line_user_id) &&
      contact.formal_binding?.can_push !== true,
    ).length,
    [searchMatchedContacts, guestByLineUser, mappingsByLineUser],
  )
  const savedCount = useMemo(
    () => searchMatchedContacts.filter((contact) =>
      guestByLineUser.has(contact.line_user_id),
    ).length,
    [guestByLineUser, searchMatchedContacts],
  )
  const memberCount = useMemo(
    () => searchMatchedContacts.filter((contact) =>
      mappingsByLineUser.has(contact.line_user_id),
    ).length,
    [mappingsByLineUser, searchMatchedContacts],
  )
  const boundCount = useMemo(
    () => searchMatchedContacts.filter((contact) =>
      contact.formal_binding?.can_push === true,
    ).length,
    [searchMatchedContacts],
  )
  const memberCandidates = useMemo(() => {
    const term = memberSearch.trim().toLocaleLowerCase('zh-TW')
    const digits = memberSearch.replace(/\D/g, '')
    return members
      .filter((member) => !member.line_binding_can_push)
      .filter((member) => {
        if (!term) return true
        const searchable = `${member.name} ${member.nickname || ''} ${member.phone || ''}`
          .toLocaleLowerCase('zh-TW')
        return searchable.includes(term) ||
          (digits.length >= 3 && (member.phone || '').replace(/\D/g, '').includes(digits))
      })
      .slice(0, 30)
  }, [memberSearch, members])

  const beginPairing = (contact: LineContact, mapping?: ReminderMapping) => {
    setSelectedContact(contact)
    setEditingMappingId(mapping?.id ?? '')
    setTargetType('member')
    setMemberId(mapping?.member_id ?? '')
    setMemberSearch(
      mapping?.members?.nickname ||
      mapping?.members?.name ||
      '',
    )
    setSavedGuestName('')
  }

  const saveMapping = async () => {
    if (!selectedContact) return
    if (targetType === 'member' && !memberId) {
      toast.warning('請選擇會員')
      return
    }
    if (targetType === 'guest' && !savedGuestName.trim()) {
      toast.warning('請輸入建檔姓名')
      return
    }
    setSaving(true)
    try {
      if (targetType === 'member') {
        await callMappingApi({
          action: 'upsert_mapping',
          mappingId: editingMappingId || null,
          lineUserId: selectedContact.line_user_id,
          memberId,
        })
        toast.success('LINE 提醒配對已儲存')
      } else {
        await callMappingApi({
          action: 'save_guest',
          lineUserId: selectedContact.line_user_id,
          name: savedGuestName.trim(),
        })
        toast.success('已建檔')
      }
      setSelectedContact(null)
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '儲存失敗')
    } finally {
      setSaving(false)
    }
  }

  const deleteMapping = async (mapping: ReminderMapping) => {
    if (!window.confirm('確定解除這筆提醒配對嗎？')) return
    try {
      await callMappingApi({ action: 'delete_mapping', mappingId: mapping.id })
      setMappings((current) => current.filter((row) => row.id !== mapping.id))
      toast.success('已解除配對')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '解除失敗')
    }
  }

  const openGuestEditor = (guest: SavedGuest) => {
    setEditingGuest(guest)
    setGuestNameDraft(guest.name)
    setGuestLineDraft(guest.line_user_id)
  }

  const saveGuest = async () => {
    if (!editingGuest || !guestNameDraft.trim() || !guestLineDraft) return
    setGuestSaving(true)
    try {
      await callMappingApi({
        action: 'save_guest',
        guestId: editingGuest.id,
        lineUserId: guestLineDraft,
        name: guestNameDraft.trim(),
      })
      toast.success('建檔已更新')
      setEditingGuest(null)
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '更新建檔失敗')
    } finally {
      setGuestSaving(false)
    }
  }

  const deleteGuest = async (guest: SavedGuest) => {
    if (!window.confirm(
      `確定永久刪除「${guest.name}」？相關預約的 LINE 提醒配對也會一併刪除，且無法復原。`,
    )) return
    setGuestSaving(true)
    try {
      await callMappingApi({ action: 'delete_guest', guestId: guest.id })
      toast.success('建檔已刪除')
      if (editingGuest?.id === guest.id) setEditingGuest(null)
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '刪除建檔失敗')
    } finally {
      setGuestSaving(false)
    }
  }

  return (
    <div>
      <div
        style={{
          padding: '12px',
          marginBottom: '12px',
          borderRadius: designSystem.borderRadius.md,
          background: designSystem.colors.info[50],
          color: designSystem.colors.text.secondary,
          fontSize: '14px',
          lineHeight: 1.55,
        }}
      >
        會員可手動配對；非會員請先建檔，再到預約中加入人物。
      </div>
      <ClearableSearchInput
        value={search}
        onValueChange={setSearch}
        isMobile={isMobile}
        placeholder="搜尋 LINE、會員、姓名或電話"
        aria-label="搜尋 LINE 聯絡人"
        dataTrack="line_reminder_search"
        clearDataTrack="line_reminder_search_clear"
        containerStyle={{ marginBottom: 12 }}
      />
      <div
        role="group"
        aria-label="LINE 聯絡人篩選"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, minmax(68px, 1fr))',
          gap: 6,
          overflowX: 'auto',
          marginBottom: 12,
        }}
      >
        {([
          { value: 'unmatched', label: `待配對 ${unmatchedCount}` },
          { value: 'saved', label: `建檔 ${savedCount}` },
          { value: 'member', label: `會員 ${memberCount}` },
          { value: 'bound', label: `綁定 ${boundCount}` },
          { value: 'all', label: `全部 ${searchMatchedContacts.length}` },
        ] as const).map((option) => (
          <button
            key={option.value}
            type="button"
            data-track={`line_reminder_filter:${option.value}`}
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
            style={{
              ...getButtonStyle(filter === option.value ? 'primary' : 'outline', 'medium', isMobile),
              minHeight: isMobile ? 48 : 42,
              minWidth: 0,
              padding: isMobile ? '10px 4px' : undefined,
              whiteSpace: 'nowrap',
            }}
          >
            {option.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={getEmptyStateStyle(isMobile)}>載入 LINE 聯絡人中…</div>
      ) : filteredContacts.length === 0 ? (
        <div style={getEmptyStateStyle(isMobile)}>尚無符合的 LINE 聯絡人</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filteredContacts.map((contact) => {
            const hasFormalPushBinding = contact.formal_binding?.can_push === true
            const savedGuest = guestByLineUser.get(contact.line_user_id)
            const memberMapping = mappingsByLineUser.get(contact.line_user_id)
            const canAddPairing =
              contact.friend_status === 'friend' &&
              !hasFormalPushBinding &&
              !savedGuest &&
              !memberMapping
            return (
              <div
                key={contact.line_user_id}
                style={{
                  padding: isMobile ? 12 : 14,
                  border: `1px solid ${designSystem.colors.border.light}`,
                  borderRadius: designSystem.borderRadius.md,
                  background: designSystem.colors.background.card,
                }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  {contact.picture_url ? (
                    <img
                      src={contact.picture_url}
                      alt=""
                      style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{
                      width: 48,
                      height: 48,
                      borderRadius: '50%',
                      display: 'grid',
                      placeItems: 'center',
                      background: designSystem.colors.secondary[100],
                    }}>LINE</div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      display: 'flex',
                      gap: 6,
                      alignItems: 'center',
                      minWidth: 0,
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                    }}>
                      <strong style={{
                        minWidth: 28,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}>
                        <HighlightedText text={contact.display_name} query={search} />
                      </strong>
                      {savedGuest && (
                        <button
                          type="button"
                          data-track="line_reminder_guest_manage"
                          disabled={guestSaving}
                          onClick={() => openGuestEditor(savedGuest)}
                          aria-label={`管理建檔 ${savedGuest.name}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            flexShrink: 0,
                            minHeight: isMobile ? 44 : 32,
                            maxWidth: isMobile ? 116 : 162,
                            padding: 0,
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                          }}
                        >
                          <span style={{
                            ...getBadgeStyle('success', 'small'),
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            minWidth: 0,
                            maxWidth: '100%',
                          }}>
                            <span style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}>
                              建檔：<HighlightedText text={savedGuest.name} query={search} />
                            </span>
                            <span aria-hidden="true" style={{ flexShrink: 0 }}>›</span>
                          </span>
                        </button>
                      )}
                      {hasFormalPushBinding && (
                        <span style={{
                          ...getBadgeStyle('info', 'small'),
                          flexShrink: 0,
                          background: '#dcefe5',
                          color: '#24553a',
                        }}>
                          正式綁定
                        </span>
                      )}
                      {memberMapping && (
                        <span style={getBadgeStyle('info', 'small')}>
                          會員：{memberMapping.members?.nickname ||
                            memberMapping.members?.name ||
                            '已配對'}
                        </span>
                      )}
                      {contact.friend_status !== 'friend' && (
                        <span style={getBadgeStyle(
                          contact.friend_status === 'blocked' ? 'warning' : 'default',
                          'small',
                        )}>
                          {contact.friend_status === 'blocked' ? '已封鎖' : '待確認'}
                        </span>
                      )}
                    </div>
                    <div style={{ color: designSystem.colors.text.secondary, fontSize: 12, marginTop: 3 }}>
                      最近 {new Date(contact.last_seen_at).toLocaleString('zh-TW', {
                        month: 'numeric',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                  {canAddPairing && (
                    <button
                      type="button"
                      data-track="line_reminder_pair_open"
                      onClick={() => beginPairing(contact)}
                      style={{
                        ...getButtonStyle(
                          'outline',
                          isMobile ? 'medium' : 'small',
                          isMobile,
                        ),
                        minHeight: isMobile ? 46 : undefined,
                      }}
                    >
                      配對
                    </button>
                  )}
                </div>

                {memberMapping && !hasFormalPushBinding && (
                  <div style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: 6,
                    marginTop: 8,
                  }}>
                    <button
                      type="button"
                      data-track="line_reminder_mapping_edit"
                      onClick={() => beginPairing(contact, memberMapping)}
                      style={getButtonStyle('ghost', 'small', isMobile)}
                    >
                      修改會員
                    </button>
                    <button
                      type="button"
                      data-track="line_reminder_mapping_delete"
                      onClick={() => void deleteMapping(memberMapping)}
                      style={getButtonStyle('ghost', 'small', isMobile)}
                    >
                      解除
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {selectedContact && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'grid',
            placeItems: 'center',
            padding: 16,
            background: 'rgba(0,0,0,0.45)',
          }}
          onClick={() => !saving && setSelectedContact(null)}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              width: 'min(520px, 100%)',
              padding: 20,
              maxHeight: isMobile ? '88dvh' : '90vh',
              overflowY: 'auto',
              boxSizing: 'border-box',
              borderRadius: designSystem.borderRadius.lg,
              background: designSystem.colors.background.card,
              boxShadow: designSystem.shadows.elevation[3],
            }}
          >
            <h2 style={{ marginTop: 0, fontSize: 20 }}>
              {editingMappingId ? '修改' : '設定'} {selectedContact.display_name}
            </h2>
            {!editingMappingId && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                {(['member', 'guest'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    data-track={`line_reminder_target:${type}`}
                    onClick={() => setTargetType(type)}
                    style={getButtonStyle(targetType === type ? 'primary' : 'outline', 'small', isMobile)}
                  >
                    {type === 'member' ? '會員' : '建檔'}
                  </button>
                ))}
              </div>
            )}
            {targetType === 'member' ? (
              <div>
                <input
                  data-track="line_reminder_member_search"
                  value={memberSearch}
                  onChange={(event) => {
                    setMemberSearch(event.target.value)
                    setMemberId('')
                  }}
                  autoFocus
                  placeholder="搜尋姓名、暱稱或電話"
                  style={{
                    ...getInputStyle(isMobile),
                    width: '100%',
                    minHeight: isMobile ? 50 : 44,
                    boxSizing: 'border-box',
                  }}
                />
                <div
                  style={{
                    maxHeight: isMobile ? 240 : 220,
                    overflowY: 'auto',
                    marginTop: 8,
                    border: `1px solid ${designSystem.colors.border.light}`,
                    borderRadius: designSystem.borderRadius.md,
                  }}
                >
                  {memberCandidates.length === 0 ? (
                    <div style={{ padding: 14, color: designSystem.colors.text.secondary }}>
                      找不到符合的會員
                    </div>
                  ) : memberCandidates.map((member) => {
                    const selected = member.id === memberId
                    return (
                      <button
                        key={member.id}
                        type="button"
                        data-track="line_reminder_member_select"
                        onClick={() => {
                          setMemberId(member.id)
                          setMemberSearch(member.nickname || member.name)
                        }}
                        style={{
                          width: '100%',
                          minHeight: isMobile ? 50 : 44,
                          padding: '10px 12px',
                          border: 'none',
                          borderBottom: `1px solid ${designSystem.colors.border.light}`,
                          background: selected
                            ? designSystem.colors.secondary[100]
                            : designSystem.colors.background.card,
                          color: designSystem.colors.text.primary,
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <strong>{member.nickname || member.name}</strong>
                        {member.nickname && member.nickname !== member.name
                          ? `（${member.name}）`
                          : ''}
                        {member.phone ? ` · ${member.phone}` : ''}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <label>
                  <span style={getLabelStyle(isMobile)}>建檔名稱</span>
                  <input
                    data-track="line_reminder_guest_name"
                    value={savedGuestName}
                    onChange={(event) => setSavedGuestName(event.target.value)}
                    autoFocus
                    placeholder="輸入姓名，之後可加入預約"
                    style={{
                      ...getInputStyle(isMobile),
                      width: '100%',
                      minHeight: isMobile ? 50 : 44,
                      boxSizing: 'border-box',
                    }}
                  />
                </label>
                <div style={{ color: designSystem.colors.text.secondary, fontSize: 13 }}>
                  建檔後，請在預約編輯頁將此人物加入對應預約。
                </div>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
              <button
                type="button"
                data-track="line_reminder_pair_cancel"
                disabled={saving}
                onClick={() => setSelectedContact(null)}
                style={getButtonStyle('outline', 'medium', isMobile)}
              >
                取消
              </button>
              <button
                type="button"
                data-track={editingMappingId
                  ? 'line_reminder_pair_save_edit'
                  : 'line_reminder_pair_save'}
                disabled={
                  saving ||
                  (targetType === 'member'
                    ? !memberId
                    : !savedGuestName.trim())
                }
                onClick={() => void saveMapping()}
                style={getButtonStyle('primary', 'medium', isMobile)}
              >
                {saving
                  ? '儲存中…'
                  : editingMappingId
                    ? '儲存修改'
                    : targetType === 'guest'
                      ? '儲存建檔'
                      : '儲存配對'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(editingGuest)}
        onClose={() => !guestSaving && setEditingGuest(null)}
        title="編輯建檔"
        size="small"
        footer={(
          <>
            <div style={{ flex: 1 }} />
            <button
              type="button"
              data-track="line_reminder_guest_edit_cancel"
              disabled={guestSaving}
              onClick={() => setEditingGuest(null)}
              style={getButtonStyle('outline', 'medium', isMobile)}
            >
              取消
            </button>
            <button
              type="button"
              data-track="line_reminder_guest_edit_save"
              disabled={guestSaving || !guestNameDraft.trim() || !guestLineDraft}
              onClick={() => void saveGuest()}
              style={getButtonStyle('primary', 'medium', isMobile)}
            >
              {guestSaving ? '儲存中…' : '儲存'}
            </button>
          </>
        )}
      >
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: designSystem.spacing.lg,
        }}>
          <label>
            <span style={getLabelStyle(isMobile)}>名稱</span>
            <input
              value={guestNameDraft}
              onChange={(event) => setGuestNameDraft(event.target.value)}
              style={{
                ...getInputStyle(isMobile),
                width: '100%',
                boxSizing: 'border-box',
              }}
            />
          </label>
          <label>
            <span style={getLabelStyle(isMobile)}>LINE</span>
            <select
              value={guestLineDraft}
              onChange={(event) => setGuestLineDraft(event.target.value)}
              style={{
                ...getInputStyle(isMobile),
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              {availableGuestContacts.map((contact) => (
                <option key={contact.line_user_id} value={contact.line_user_id}>
                  {contact.display_name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            data-track="line_reminder_guest_delete"
            disabled={guestSaving}
            onClick={() => editingGuest && void deleteGuest(editingGuest)}
            style={{
              ...getButtonStyle('danger', 'medium', isMobile),
              width: '100%',
              minHeight: isMobile ? 46 : undefined,
            }}
          >
            刪除建檔
          </button>
        </div>
      </Modal>
    </div>
  )
}
