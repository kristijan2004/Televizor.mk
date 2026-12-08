import React from "react";
import styled from "styled-components";

import Navigation from "./Navigation";
import { usePageMeta } from "../lib/usePageMeta";

/*
  Политика за приватност за сајтот И за апликацијата за Android — Google Play
  бара јавна адреса, и таа е https://display.mk/privatnost. Ако се смени
  што собира сајтот или апликацијата (нов колаче, аналитика, нов сервис за
  е-пошта), смени ја и оваа страница и датумот.
*/

const CONTACT_EMAIL = "kristijanivanovski2004@gmail.com";

const PageCont = styled.div`
  min-height: 100vh;
  background-color: #f7f7f9;
`;

const Inner = styled.main`
  width: 100%;
  max-width: 820px;
  margin: 0 auto;
  padding: 50px 20px 80px;
  box-sizing: border-box;
`;

const Card = styled.section`
  padding: 45px 45px 50px;
  box-sizing: border-box;
  background: white;
  border: 1px solid #e8e8ef;
  border-radius: 16px;

  @media (max-width: 700px) {
    padding: 30px 22px 35px;
  }
`;

const Title = styled.h1`
  margin: 0 0 6px;
  color: #242582;
  font-size: 30px;
  font-weight: 800;
  letter-spacing: -0.4px;

  @media (max-width: 700px) {
    font-size: 24px;
  }
`;

const Updated = styled.p`
  margin: 0 0 30px;
  color: #999;
  font-size: 13px;
`;

const Section = styled.h2`
  margin: 32px 0 10px;
  color: #333;
  font-size: 17px;
  font-weight: 700;
`;

const Text = styled.p`
  margin: 0 0 12px;
  color: #555;
  font-size: 15px;
  line-height: 1.65;

  a {
    color: #242582;
  }
`;

const List = styled.ul`
  margin: 0 0 12px;
  padding-left: 20px;
  color: #555;
  font-size: 15px;
  line-height: 1.65;
`;

const Privatnost = () => {
  usePageMeta({
    title: "Политика за приватност | Display.mk",
    description:
      "Кои податоци ги обработуваат сајтот и апликацијата Display.mk — без сметки, без реклами и без следење.",
    path: "/privatnost",
  });

  return (
    <PageCont>
    <Navigation />

    <Inner>
      <Card>
        <Title>Политика за приватност</Title>
        <Updated>Последна измена: 8 декември 2026</Updated>

        <Text>
          Оваа политика важи за сајтот display.mk и за апликацијата Display.mk
          за Android. Нема кориснички сметки и нема регистрација. Подолу е
          сè што се обработува и зошто.
        </Text>

        <Section>Што не собираме</Section>
        <List>
          <li>Име, телефон, адреса или друг личен податок (освен е-пошта, само ако сам ја внесеш за известување за цена — види подолу).</li>
          <li>Локација, контакти, фотографии или други податоци од телефонот.</li>
          <li>Идентификатори на уредот или рекламни идентификатори.</li>
        </List>
        <Text>
          Нема реклами, нема аналитика и нема алатки за следење од трети
          страни, ни на сајтот ни во апликацијата.
        </Text>

        <Section>Барања до серверот</Section>
        <Text>
          За да ги прикажат телевизорите, цените и статиите, сајтот и
          апликацијата праќаат барања до display.mk. Тие содржат што
          пребаруваш, кои филтри ги избираш, кои модели ги отвораш или
          споредуваш и одговорите од „Одбери ТВ", за да ги пресметаме
          препораките.
        </Text>
        <Text>
          Како секој веб-сервер, нашиот ја гледа IP-адресата од која доаѓа
          барањето. Ја користиме само за да го ограничиме бројот на барања и
          да го заштитиме сервисот од злоупотреба. Не ја поврзуваме со
          личност, не ја продаваме и не ја споделуваме.
        </Text>

        <Section>Известување за цена (само на сајтот)</Section>
        <Text>
          Ако на страницата на телевизор побараш известување кога ќе му падне
          цената, ја зачувуваме твојата е-пошта и кој телевизор го следиш.
          Ги користиме само за пораката за потврда и за известувањата за
          цената, ништо друго.
        </Text>
        <List>
          <li>
            Пораките ги праќаме преку сервисот Resend, кој ја добива твојата
            е-пошта само за да ја испорача пораката.
          </li>
          <li>
            Секоја порака има линк за откажување. Со него записот се брише од
            нашата база веднаш.
          </li>
          <li>
            Прелистувачот (localStorage) памети само дека веќе го следиш тој
            телевизор, за копчето да го покаже тоа.
          </li>
        </List>

        <Section>Колачиња и фонтови</Section>
        <Text>
          Сајтот не поставува колачиња за посетителите. Колачиња користи само
          најавата во административниот панел, кој не е јавен.
        </Text>
        <Text>
          Фонтовите на сајтот се вчитуваат од Google Fonts, па Google ја гледа
          IP-адресата на прелистувачот кога ги вчитува.
        </Text>

        <Section>Апликацијата за Android</Section>
        <List>
          <li>
            <strong>Зачувани телевизори</strong> се чуваат само на телефонот и
            не се праќаат до нас.
          </li>
          <li>
            <strong>Привремена меморија (кеш)</strong>: последните одговори од
            серверот се чуваат за апликацијата да работи без интернет и се
            бришат сами по една недела.
          </li>
        </List>
        <Text>
          Ако резервната копија на Android е вклучена, системот може да ги
          вклучи и овие податоци во резервната копија на твојата Google
          сметка. Тоа го управува Google, не ние, и може да се исклучи во
          поставките на телефонот. Сите податоци на апликацијата се бришат
          кога ќе ја деинсталираш.
        </Text>

        <Section>Линкови до трговци</Section>
        <Text>
          Кога ќе отвориш понуда, те праќаме на страницата на трговецот (на
          пример Anhoch, Setec, Neptun, DDStore). Таму важи политиката за
          приватност на тој трговец.
        </Text>

        <Section>Деца</Section>
        <Text>
          Сервисот не е наменет за деца под 13 години и свесно не собираме
          податоци од деца.
        </Text>

        <Section>Промени</Section>
        <Text>
          Ако ја смениме оваа политика, новата верзија ќе биде на оваа
          страница, со нов датум горе.
        </Text>

        <Section>Контакт</Section>
        <Text>
          За прашања за приватноста или за бришење на твоите податоци, пиши ни
          на <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </Text>
      </Card>
      </Inner>
    </PageCont>
  );
};

export default Privatnost;
