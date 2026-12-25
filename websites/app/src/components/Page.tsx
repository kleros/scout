import React from 'react'
import styled, { keyframes } from 'styled-components'

/** A page's column: the same width and side padding as the header and the footer. */
export const Page = styled.div`
  width: 100%;
  max-width: var(--page-width);
  margin: 0 auto;
  padding: 40px var(--page-padding) 88px;

  @media (max-width: 700px) {
    padding-top: 24px;
    padding-bottom: 56px;
  }
`

export const PageTitle = styled.h1`
  margin: 0;
  font-size: 34px;
  line-height: 40px;

  @media (max-width: 700px) {
    font-size: 28px;
    line-height: 34px;
  }
`

export const PageLead = styled.p`
  max-width: 62ch;
  margin: 10px 0 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 23px;
`

/** The one box content sits in. Boxes never go inside boxes. */
export const Panel = styled.section`
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: rgba(16, 16, 27, 0.72);
`

export const PanelHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 16px;
  min-height: 62px;
  padding: 14px 16px 10px;

  h2 {
    margin: 0;
    font-size: 18px;
    line-height: 24px;
  }
`

export const PanelNote = styled.span`
  color: var(--faint);
  font-size: 13px;
  line-height: 18px;
`

export const RowList = styled.ul`
  margin: 0;
  padding: 0 0 8px;
  list-style: none;
`

const breathe = keyframes`
  50% { opacity: 0.45; }
`

/** A quiet block in the place of something still loading. */
export const Placeholder = styled.span<{
  $width?: string
  $height?: number
  $radius?: number
}>`
  display: inline-block;
  width: ${({ $width = '100%' }) => $width};
  max-width: 100%;
  height: ${({ $height = 14 }) => $height}px;
  border-radius: ${({ $radius = 6 }) => $radius}px;
  background: rgba(255, 255, 255, 0.07);
  vertical-align: middle;
  animation: ${breathe} 1.6s ease-in-out infinite;
`

const LoadingRow = styled.li`
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) 72px;
  align-items: center;
  gap: 14px;
  min-height: 60px;
  padding: 10px 16px;

  > span:nth-child(2) {
    display: grid;
    gap: 8px;
  }
`

/** Rows in the shape of EntryRow while they load, so nothing moves when they arrive. */
export const LoadingRows: React.FC<{ count: number }> = ({ count }) => (
  <>
    {Array.from({ length: count }, (_, index) => (
      <LoadingRow key={index} aria-hidden="true">
        <Placeholder $width="36px" $height={36} $radius={10} />
        <span>
          <Placeholder $width={`${38 + ((index * 17) % 30)}%`} />
          <Placeholder $width={`${52 + ((index * 11) % 26)}%`} $height={11} />
        </span>
        <Placeholder />
      </LoadingRow>
    ))}
  </>
)

export const formatNumber = (value: number) => value.toLocaleString('en-US')
