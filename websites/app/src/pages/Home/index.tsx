import React, { useState } from 'react'
import styled from 'styled-components'
import { Page } from 'components/Page'
import ScrollTop from 'components/ScrollTop'
import { SubmissionSelectionModal } from 'components/SubmissionSelectionModal'
import { useDocumentTitle } from 'hooks/useDocumentTitle'
import { Activity, RewardsNote, Totals } from './Activity'
import { Board } from './Board'
import { Hero } from './Hero'
import { Lists } from './Lists'

const HomePage = styled(Page)`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  padding-top: 24px;
`

const Band = styled.div`
  padding: 28px 0 24px;
`

const Home: React.FC = () => {
  // The home page is the site itself: the tab reads "Scout · Kleros".
  useDocumentTitle(undefined)
  const [isChoosing, setIsChoosing] = useState(false)
  return (
    <HomePage>
      <ScrollTop />
      <div>
        <Hero onSubmit={() => setIsChoosing(true)} />
      </div>
      <Band>
        <Totals />
      </Band>
      <Lists />
      <Board />
      <Activity />
      <RewardsNote />
      <SubmissionSelectionModal
        isOpen={isChoosing}
        onClose={() => setIsChoosing(false)}
      />
    </HomePage>
  )
}

export default Home
