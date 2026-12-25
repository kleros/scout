import React from 'react'
import styled from 'styled-components'
import { Panel, Placeholder } from 'components/Page'

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 368px;
  gap: 24px 40px;
  margin-top: 58px;

  @media (max-width: 960px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }
`

const Head = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;

  > span:last-child {
    display: grid;
    flex: 1;
    gap: 12px;
  }
`

const Rows = styled(Panel).attrs({ as: 'div' })`
  display: grid;
  gap: 28px;
  margin-top: 24px;
  padding: 26px 20px;
`

/** The entry page while it loads, in the shape it will have. */
const LoadingEntry: React.FC = () => (
  <div role="status">
    <span className="visually-hidden">Loading the entry</span>
    <Grid aria-hidden="true">
      <div>
        <Head>
          <Placeholder $width="64px" $height={64} $radius={18} />
          <span>
            <Placeholder $width="46%" $height={26} />
            <Placeholder $width="32%" />
          </span>
        </Head>
        <Rows>
          {[62, 24, 38, 30, 46].map((width) => (
            <Placeholder key={width} $width={`${width}%`} $height={16} />
          ))}
        </Rows>
      </div>
      <Rows style={{ marginTop: 0, alignContent: 'start' }}>
        <Placeholder $width="40%" $height={16} />
        <Placeholder $width="60%" $height={30} />
        <Placeholder $height={46} $radius={23} />
      </Rows>
    </Grid>
  </div>
)

export default LoadingEntry
