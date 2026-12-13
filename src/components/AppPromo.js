import React, { useEffect, useState } from "react";
import styled, { keyframes } from "styled-components";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGooglePlay } from "@fortawesome/free-brands-svg-icons";
import { faXmark } from "@fortawesome/free-solid-svg-icons";

/*
  Мало известување горе на средина дека сајтот го има и како Android
  апликација. Намерно е ситно и се затвора.

  Се покажува само на Android телефони — апликацијата не може да се
  инсталира на компјутер ниту на iPhone. На сите други уреди линкот
  сепак стои во подножјето.

  Затворањето важи само за тековната посета — при освежување на
  страницата се појавува повторно.
*/

export const APP_URL =
  "https://play.google.com/store/apps/details?id=mk.display.app";

// Се појавува со мало задоцнување за да не се бори со вчитувањето на страницата.
const SHOW_DELAY_MS = 1200;

const slideDown = keyframes`
  from {
    opacity: 0;
    transform: translateY(-14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

const Wrap = styled.div`
  position: fixed;

  top: 14px;
  left: 50%;

  /* Центрирањето оди преку margin, не преку translate — така
     анимацијата слободно го користи transform. */
  margin-left: -260px;
  width: 520px;

  z-index: 1200;

  box-sizing: border-box;

  animation: ${slideDown} 0.28s ease-out;

  @media (max-width: 600px) {
    left: 12px;
    right: 12px;
    margin-left: 0;
    width: auto;
  }
`;

const Card = styled.div`
  display: flex;
  align-items: center;

  gap: 14px;

  padding: 12px 14px;

  background: #ffffff;

  border: 1px solid rgba(36, 37, 130, 0.12);
  border-radius: 14px;

  box-shadow: 0 12px 30px rgba(20, 20, 60, 0.18);

  @media (max-width: 600px) {
    gap: 11px;
    padding: 11px 12px;
  }
`;

const Icon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;

  width: 40px;
  height: 40px;

  flex-shrink: 0;

  color: #ffffff;

  font-size: 17px;

  background: #242582;

  border-radius: 11px;

  @media (max-width: 600px) {
    width: 36px;
    height: 36px;
    font-size: 15px;
  }
`;

const Text = styled.div`
  flex: 1;

  min-width: 0;

  display: flex;
  flex-direction: column;

  gap: 2px;
`;

const Title = styled.span`
  color: #1a1a2e;

  font-size: 14px;
  font-weight: 800;

  letter-spacing: -0.1px;

  @media (max-width: 600px) {
    font-size: 13px;
  }
`;

const Sub = styled.span`
  color: rgba(26, 26, 46, 0.6);

  font-size: 12px;
  font-weight: 600;

  @media (max-width: 400px) {
    display: none;
  }
`;

const Action = styled.a`
  display: inline-flex;
  align-items: center;

  flex-shrink: 0;

  padding: 9px 16px;

  color: #ffffff;

  font-size: 11px;
  font-weight: 700;

  text-transform: uppercase;
  letter-spacing: 1.2px;
  text-decoration: none;
  white-space: nowrap;

  background: #242582;

  border-radius: 999px;

  transition: 0.2s;

  &:hover {
    background: #1b1c66;

    transform: translateY(-1px);
  }

  &:focus-visible {
    outline: 2px solid #242582;
    outline-offset: 3px;
  }

  @media (max-width: 600px) {
    padding: 8px 13px;
    font-size: 10px;
    letter-spacing: 1px;
  }
`;

const Close = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;

  width: 28px;
  height: 28px;

  flex-shrink: 0;

  padding: 0;

  color: rgba(26, 26, 46, 0.4);

  font-size: 14px;

  background: transparent;

  border: none;
  border-radius: 8px;

  cursor: pointer;

  transition: 0.2s;

  &:hover {
    color: #1a1a2e;

    background: rgba(36, 37, 130, 0.07);
  }

  &:focus-visible {
    outline: 2px solid #242582;
    outline-offset: 2px;
  }
`;

const isAndroid = () =>
  typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

const AppPromo = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isAndroid()) return undefined;

    const timer = setTimeout(() => setVisible(true), SHOW_DELAY_MS);

    return () => clearTimeout(timer);
  }, []);

  const dismiss = () => setVisible(false);

  if (!visible) return null;

  return (
    <Wrap role="region" aria-label="Display.mk Android апликација">
      <Card>
        <Icon aria-hidden="true">
          <FontAwesomeIcon icon={faGooglePlay} />
        </Icon>

        <Text>
          <Title>Display.mk сега и на Android</Title>
          <Sub>Споредувај телевизори од твојот телефон</Sub>
        </Text>

        <Action
          href={APP_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={dismiss}
        >
          Преземи
        </Action>

        <Close type="button" onClick={dismiss} aria-label="Затвори">
          <FontAwesomeIcon icon={faXmark} />
        </Close>
      </Card>
    </Wrap>
  );
};

export default AppPromo;
