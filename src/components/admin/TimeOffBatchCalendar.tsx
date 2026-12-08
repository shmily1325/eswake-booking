import { useState, type CSSProperties } from 'react'
import { designSystem, getFontSize } from '../../styles/designSystem'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'] as const
type DateSelectionMode = 'dates' | 'range'

function formatShortDate(date: string): string {
  const [, month, day] = date.split('-').map(Number)
  return `${month}/${day}`
}

function isNextDate(previousDate: string, currentDate: string): boolean {
  const [year, month, day] = previousDate.split('-').map(Number)
  const next = new Date(Date.UTC(year, month - 1, day))
  next.setUTCDate(next.getUTCDate() + 1)
  return next.toISOString().slice(0, 10) === currentDate
}

function formatSelectedDateSummary(dates: string[]): string {
  if (dates.length === 0) return ''

  const sortedDates = [...dates].sort()
  const ranges: Array<{ start: string; end: string }> = []
  let start = sortedDates[0]
  let end = sortedDates[0]

  for (let index = 1; index < sortedDates.length; index += 1) {
    const date = sortedDates[index]
    if (isNextDate(end, date)) {
      end = date
    } else {
      ranges.push({ start, end })
      start = date
      end = date
    }
  }
  ranges.push({ start, end })

  const visibleRanges = ranges.slice(0, 4).map(range => (
    range.start === range.end
      ? formatShortDate(range.start)
      : `${formatShortDate(range.start)}–${formatShortDate(range.end)}`
  ))
  if (ranges.length > visibleRanges.length) {
    visibleRanges.push(`另 ${ranges.length - visibleRanges.length} 段`)
  }
  return visibleRanges.join('、')
}

function shiftMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const shifted = new Date(Date.UTC(year, monthNumber - 1 + offset, 1))
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}`
}

function formatMonthLabel(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number)
  return `${year} 年 ${monthNumber} 月`
}

function getMonthCells(month: string): Array<string | null> {
  const [year, monthNumber] = month.split('-').map(Number)
  const firstWeekday = new Date(year, monthNumber - 1, 1).getDay()
  const dayCount = new Date(year, monthNumber, 0).getDate()
  const cells: Array<string | null> = Array.from({ length: firstWeekday }, () => null)

  for (let day = 1; day <= dayCount; day += 1) {
    cells.push(`${year}-${String(monthNumber).padStart(2, '0')}-${String(day).padStart(2, '0')}`)
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export function TimeOffBatchCalendar({
  month,
  onMonthChange,
  draftDateLabels,
  existingDateLabels,
  onToggleDate,
  onSelectRange,
  onClearDates,
}: {
  month: string
  onMonthChange: (month: string) => void
  draftDateLabels: Map<string, string>
  existingDateLabels: Map<string, string>
  onToggleDate: (date: string) => void
  onSelectRange: (startDate: string, endDate: string) => boolean
  onClearDates: () => void
}) {
  const [selectionMode, setSelectionMode] = useState<DateSelectionMode>('dates')
  const [rangeStart, setRangeStart] = useState<string | null>(null)
  const cells = getMonthCells(month)
  const selectedDateSummary = formatSelectedDateSummary([...draftDateLabels.keys()])
  const handleDateClick = (date: string) => {
    if (selectionMode === 'dates') {
      onToggleDate(date)
      return
    }

    if (!rangeStart) {
      setRangeStart(date)
      return
    }

    if (onSelectRange(rangeStart, date)) {
      setRangeStart(null)
      setSelectionMode('dates')
    }
  }
  const cellBase: CSSProperties = {
    minWidth: 0,
    minHeight: '52px',
    padding: '6px 3px',
    border: `1px solid ${designSystem.colors.border.light}`,
    borderRadius: designSystem.borderRadius.md,
    background: designSystem.colors.background.card,
    color: designSystem.colors.text.primary,
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '3px',
  }

  return (
    <div style={{ marginBottom: '16px' }}>
      <div
        role="group"
        aria-label="日期選取方式"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          marginBottom: '12px',
          padding: '3px',
          border: `1px solid ${designSystem.colors.border.light}`,
          borderRadius: designSystem.borderRadius.md,
          background: designSystem.colors.background.main,
        }}
      >
        {([
          { value: 'dates' as const, label: '點選日期', trackId: 'staff_time_off_selection_dates' },
          { value: 'range' as const, label: '選擇連續區間', trackId: 'staff_time_off_selection_range' },
        ]).map(option => {
          const selected = selectionMode === option.value
          return (
            <button
              key={option.value}
              type="button"
              data-track={option.trackId}
              aria-pressed={selected}
              onClick={() => {
                setSelectionMode(option.value)
                setRangeStart(null)
              }}
              style={{
                padding: '7px 8px',
                border: selected ? '1px solid rgba(184, 132, 63, 0.28)' : '1px solid transparent',
                borderRadius: '8px',
                background: selected ? designSystem.colors.warning[50] : 'transparent',
                color: selected
                  ? designSystem.colors.warning[700]
                  : designSystem.colors.text.secondary,
                cursor: 'pointer',
                fontSize: getFontSize('bodySmall', false),
                fontWeight: selected ? 700 : 500,
                lineHeight: 1.3,
              }}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      {selectionMode === 'range' && (
        <div style={{
          marginBottom: '8px',
          color: rangeStart ? designSystem.colors.warning[700] : designSystem.colors.text.secondary,
          fontSize: getFontSize('caption', false),
          lineHeight: 1.5,
        }}>
          {rangeStart
            ? `開始 ${formatShortDate(rangeStart)} · 點選結束日`
            : '點選開始日'}
        </div>
      )}

      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        marginBottom: '10px',
      }}>
        <div style={{
          color: draftDateLabels.size > 0
            ? designSystem.colors.warning[700]
            : designSystem.colors.text.secondary,
          fontSize: getFontSize('caption', false),
          fontWeight: draftDateLabels.size > 0 ? 700 : 400,
        }}>
          已選 {draftDateLabels.size} 天
          {draftDateLabels.size > 0 && (
            <button
              type="button"
              onClick={onClearDates}
              style={{
                marginLeft: '8px',
                padding: 0,
                border: 0,
                background: 'transparent',
                color: designSystem.colors.text.secondary,
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              清除
            </button>
          )}
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: '32px minmax(108px, auto) 32px',
          alignItems: 'center',
          border: `1px solid ${designSystem.colors.border.light}`,
          borderRadius: designSystem.borderRadius.md,
          background: designSystem.colors.background.card,
          overflow: 'hidden',
        }}>
          <button
            type="button"
            data-track="staff_time_off_previous_month"
            aria-label="上個月"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
            style={{
              height: '34px',
              border: 0,
              background: 'transparent',
              color: designSystem.colors.text.secondary,
              cursor: 'pointer',
              fontSize: '20px',
              lineHeight: 1,
            }}
          >
            ‹
          </button>
          <label style={{
            position: 'relative',
            height: '34px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            textAlign: 'center',
            color: designSystem.colors.text.primary,
            fontSize: getFontSize('bodySmall', false),
            fontWeight: 600,
            whiteSpace: 'nowrap',
            cursor: 'pointer',
          }}>
            {formatMonthLabel(month)}
            <span aria-hidden style={{ color: designSystem.colors.text.disabled, fontSize: '10px' }}>
              ▼
            </span>
            <input
              type="month"
              aria-label="選擇月份"
              value={month}
              onChange={event => {
                if (event.target.value) onMonthChange(event.target.value)
              }}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                border: 0,
                opacity: 0,
                cursor: 'pointer',
              }}
            />
          </label>
          <button
            type="button"
            data-track="staff_time_off_next_month"
            aria-label="下個月"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
            style={{
              height: '34px',
              border: 0,
              background: 'transparent',
              color: designSystem.colors.text.secondary,
              cursor: 'pointer',
              fontSize: '20px',
              lineHeight: 1,
            }}
          >
            ›
          </button>
        </div>
      </div>

      {selectedDateSummary && (
        <div style={{
          margin: '-2px 0 10px',
          color: designSystem.colors.text.secondary,
          fontSize: getFontSize('caption', false),
          lineHeight: 1.5,
          overflowWrap: 'anywhere',
        }}>
          {selectedDateSummary}
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
        gap: '5px',
      }}>
        {WEEKDAYS.map((weekday, index) => (
          <div
            key={weekday}
            style={{
              padding: '3px 0',
              textAlign: 'center',
              color: index === 0 || index === 6
                ? designSystem.colors.text.disabled
                : designSystem.colors.text.secondary,
              fontSize: getFontSize('caption', false),
              fontWeight: 600,
            }}
          >
            {weekday}
          </div>
        ))}

        {cells.map((date, index) => {
          if (!date) return <div key={`empty-${index}`} aria-hidden />

          const draftLabel = draftDateLabels.get(date)
          const selected = Boolean(draftLabel)
          const existingLabel = existingDateLabels.get(date)
          const disabled = Boolean(existingLabel)
          const isRangeStart = rangeStart === date
          const day = Number(date.slice(-2))

          return (
            <button
              key={date}
              type="button"
              data-track="staff_time_off_batch_date"
              aria-pressed={selected}
              disabled={disabled}
              title={disabled
                ? `已有休假：${existingLabel}`
                : isRangeStart
                  ? '區間開始日'
                : draftLabel
                  ? `本次設定：${draftLabel}`
                  : selectionMode === 'range'
                    ? rangeStart ? '點一下設為結束日' : '點一下設為開始日'
                    : '點一下套用目前時段'}
              onClick={() => handleDateClick(date)}
              style={{
                ...cellBase,
                borderColor: selected || isRangeStart
                  ? designSystem.colors.warning[500]
                  : designSystem.colors.border.light,
                background: selected || isRangeStart
                  ? designSystem.colors.warning[50]
                  : disabled
                    ? designSystem.colors.background.main
                    : designSystem.colors.background.card,
                color: selected || isRangeStart
                  ? designSystem.colors.warning[700]
                  : disabled
                    ? designSystem.colors.text.disabled
                    : designSystem.colors.text.primary,
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.72 : 1,
                boxShadow: selected || isRangeStart
                  ? `inset 0 0 0 1px ${designSystem.colors.warning[500]}`
                  : 'none',
              }}
            >
              <span style={{ fontSize: getFontSize('body', false), fontWeight: selected ? 700 : 600 }}>
                {day}
              </span>
              <span style={{
                minHeight: '12px',
                maxWidth: '100%',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontSize: '10px',
                lineHeight: 1.1,
              }}>
                {draftLabel || existingLabel || ''}
              </span>
            </button>
          )
        })}
      </div>

    </div>
  )
}
