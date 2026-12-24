import React from "react";
import styled from "styled-components";
import { Link } from "react-router-dom";

import ScoutMark from "svgs/header/scout-mark.svg";

/*
 * The winged horse exactly as Kleros draws it, and the name beside it in capitals. Only the drawing
 * is the brand: the name is live text in the site's own face, a third of the drawing's height.
 */
const LogoLink = styled(Link)`
  display: flex;
  align-items: center;
  flex: none;
  gap: 10px;
  color: var(--text);
  font-size: 17px;
  line-height: 1;
  font-weight: 500;
  white-space: nowrap;
  transition: opacity 0.18s var(--ease);

  &:hover {
    opacity: 0.8;
  }

  svg {
    display: block;
    flex: none;
    width: auto;
    height: 36px;
  }
`;

/* The space after the last letter is not part of the word. */
const Name = styled.span`
  margin-right: -0.1em;
  letter-spacing: 0.1em;
  text-transform: uppercase;
`;

const Logo: React.FC = () => (
  <LogoLink to="/home" aria-label="Kleros Scout, home">
    <ScoutMark aria-hidden="true" focusable="false" />
    <Name aria-hidden="true">Scout</Name>
  </LogoLink>
);

export default Logo;
