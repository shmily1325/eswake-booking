import { useResponsive } from '../../../../hooks/useResponsive'
import { designSystem, getFontSize } from '../../../../styles/designSystem'
import type { MonthlyStats } from '../types'

interface AnnualHoursTrendChartProps {
  year: number
  current: MonthlyStats[]
  previous: MonthlyStats[]
}

const WIDTH = 720
const HEIGHT = 250
const PADDING = { top: 24, right: 18, bottom: 38, left: 48 }

function monthNumber(month: MonthlyStats): number {
  return Number(month.month.slice(5, 7))
}

function formatHours(minutes: number): string {
  return `${(minutes / 60).toLocaleString('zh-TW', {
    maximumFractionDigits: 1,
  })} 小時`
}

export function AnnualHoursTrendChart({
  year,
  current,
  previous,
}: AnnualHoursTrendChartProps) {
  const { isMobile } = useResponsive()
  const previousMonthsWithData = previous.filter(
    (month) => month.totalMinutes > 0 || month.bookingCount > 0,
  )
  const previousHasData = previousMonthsWithData.length > 0
  const visiblePrevious = previousMonthsWithData
  const allValues = [...current, ...visiblePrevious].map((month) => month.totalMinutes)
  const maxMinutes = Math.max(...allValues, 60)
  const chartWidth = WIDTH - PADDING.left - PADDING.right
  const chartHeight = HEIGHT - PADDING.top - PADDING.bottom
  const x = (month: number) => PADDING.left + ((month - 1) / 11) * chartWidth
  const y = (minutes: number) =>
    PADDING.top + chartHeight - (minutes / maxMinutes) * chartHeight
  const points = (rows: MonthlyStats[]) =>
    rows
      .map((month) => `${x(monthNumber(month))},${y(month.totalMinutes)}`)
      .join(' ')
  const cardStyle = {
    marginBottom: designSystem.spacing.lg,
    padding: isMobile ? designSystem.spacing.md : designSystem.spacing.lg,
    background: designSystem.colors.background.card,
    border: `1px solid ${designSystem.colors.border.light}`,
    borderRadius: designSystem.borderRadius.lg,
  } as const

  if (current.length === 0 && visiblePrevious.length === 0) {
    return (
      <section style={{
        ...cardStyle,
        minHeight: isMobile ? 260 : 300,
        display: 'grid',
        placeItems: 'center',
        boxSizing: 'border-box',
        color: designSystem.colors.text.disabled,
        fontSize: getFontSize('bodySmall', isMobile),
      }}>
        載入年度趨勢…
      </section>
    )
  }

  return (
    <section style={cardStyle}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        gap: designSystem.spacing.sm,
        marginBottom: designSystem.spacing.sm,
      }}>
        <div>
          <h3 style={{
            margin: 0,
            color: designSystem.colors.text.primary,
            fontSize: getFontSize('h3', isMobile),
          }}>
            每月已扣款時數
          </h3>
          <p style={{
            margin: '4px 0 0',
            color: designSystem.colors.text.disabled,
            fontSize: getFontSize('caption', isMobile),
          }}>
            單位：小時
          </p>
        </div>
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px 14px',
          color: designSystem.colors.text.secondary,
          fontSize: getFontSize('caption', isMobile),
        }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              width: 18,
              borderTop: `3px solid ${designSystem.colors.primary[500]}`,
            }} />
            {year}
          </span>
          {previousHasData && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{
                width: 18,
                borderTop: `2px dashed ${designSystem.colors.text.disabled}`,
              }} />
              {year - 1}
            </span>
          )}
        </div>
      </div>

      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`${year} 年每月已扣款時數趨勢${
            previousHasData ? `，並與 ${year - 1} 年比較` : ''
          }`}
          style={{ display: 'block', width: '100%', minWidth: isMobile ? 560 : undefined }}
        >
          {[0, 0.5, 1].map((ratio) => {
            const lineY = PADDING.top + chartHeight * ratio
            const value = maxMinutes * (1 - ratio)
            return (
              <g key={ratio}>
                <line
                  x1={PADDING.left}
                  y1={lineY}
                  x2={WIDTH - PADDING.right}
                  y2={lineY}
                  stroke={designSystem.colors.border.light}
                  strokeWidth="1"
                />
                <text
                  x={PADDING.left - 8}
                  y={lineY + 4}
                  textAnchor="end"
                  fill={designSystem.colors.text.disabled}
                  fontSize="11"
                >
                  {Math.round(value / 60).toLocaleString('zh-TW')}
                </text>
              </g>
            )
          })}

          {Array.from({ length: 12 }, (_, index) => index + 1).map((month) => (
            <text
              key={month}
              x={x(month)}
              y={HEIGHT - 12}
              textAnchor="middle"
              fill={designSystem.colors.text.secondary}
              fontSize="11"
            >
              {month}月
            </text>
          ))}

          {visiblePrevious.length >= 2 && (
            <polyline
              points={points(visiblePrevious)}
              fill="none"
              stroke={designSystem.colors.text.disabled}
              strokeWidth="2"
              strokeDasharray="6 5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          <polyline
            points={points(current)}
            fill="none"
            stroke={designSystem.colors.primary[500]}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {visiblePrevious.map((month) => (
            <circle
              key={`previous-${month.month}`}
              cx={x(monthNumber(month))}
              cy={y(month.totalMinutes)}
              r="3"
              fill={designSystem.colors.background.card}
              stroke={designSystem.colors.text.disabled}
              strokeWidth="2"
            >
              <title>{`${year - 1} 年 ${monthNumber(month)} 月：${formatHours(month.totalMinutes)}`}</title>
            </circle>
          ))}
          {current.map((month) => (
            <circle
              key={`current-${month.month}`}
              cx={x(monthNumber(month))}
              cy={y(month.totalMinutes)}
              r="4"
              fill={designSystem.colors.background.card}
              stroke={designSystem.colors.primary[500]}
              strokeWidth="3"
            >
              <title>{`${year} 年 ${monthNumber(month)} 月：${formatHours(month.totalMinutes)}`}</title>
            </circle>
          ))}
        </svg>
      </div>
    </section>
  )
}
