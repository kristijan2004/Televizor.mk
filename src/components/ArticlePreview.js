import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { Link, useParams } from "react-router-dom";

import Navigation from "./Navigation";
import NewsArticle from "./NewsArticle";
import { adminApi } from "../lib/adminApi";

/*
  Преглед на закажана статија: /pregled/<дел>/<слаг>.

  Ја црта ВИСТИНСКАТА страница (истата NewsArticle компонента, со истиот
  распоред, слики и поврзани статии), само што бара во нефилтрираната листа —
  значи статија со иден датум се гледа како што ќе изгледа кога ќе излезе, без
  да ѝ се менува датумот и без да се објави предвреме.

  Заштита: прво прашува /api/admin/me и не црта ништо додека не добие одговор.
  Самата статија и онака веќе лежи во JavaScript пакетот (види го коментарот во
  src/Data/news.js) — оваа проверка не е тајна врз текстот, туку значи дека
  адресата не е страница што случаен посетител ќе ја отвори и прочита. Серверот
  ја враќа патеката со noindex, а robots.txt ја забранува.

  Preview of a scheduled article. Draws the REAL page (the same NewsArticle
  component), but looks in the unfiltered list, so an article dated in the
  future can be seen as it will look, without changing its date and without
  publishing it early.

  Guarded by /api/admin/me. The article already sits in the JavaScript bundle
  (see the comment in src/Data/news.js), so this is not secrecy over the text —
  it means the address is not a page a passing visitor will open and read. The
  server answers this path with noindex and robots.txt disallows it.
*/

const PageCont = styled.div`
  min-height: 100vh;
  background-color: #f7f7f9;
`;

const Centered = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-height: 60vh;
  padding: 0 20px;
  color: #888;
  font-size: 14px;
  text-align: center;
`;

const LoginLink = styled(Link)`
  color: #242582;
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

/*
  Лента која јасно кажува дека ова не е јавната страница. Намерно е fixed и со
  силна боја: кога прегледот изгледа точно како живата статија, единственото
  нешто што ги разликува е оваа лента.
*/
const Banner = styled.div`
  position: sticky;
  top: 0;
  z-index: 60;

  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;

  padding: 9px 16px;

  background: #9a5b00;
  color: white;

  font-size: 13px;
  font-weight: 700;
  text-align: center;
`;

const BannerLink = styled(Link)`
  color: white;
  font-size: 12px;
  font-weight: 700;
  text-decoration: underline;
`;

const SECTION_LABEL = { novosti: "Новости", edu: "Еду" };

const ArticlePreview = () => {
  const { section, slug } = useParams();

  const [status, setStatus] = useState("loading"); // loading | in | guest

  useEffect(() => {
    let cancelled = false;

    adminApi
      .me()
      .then(() => {
        if (!cancelled) setStatus("in");
      })
      .catch(() => {
        if (!cancelled) setStatus("guest");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "loading") {
    return (
      <PageCont>
        <Navigation />
        <Centered>Се проверува најавата...</Centered>
      </PageCont>
    );
  }

  if (status === "guest") {
    return (
      <PageCont>
        <Navigation />
        <Centered>
          <span>Прегледот на закажани статии бара најава во админ-панелот.</span>
          <LoginLink to="/admin">Кон админ-панелот</LoginLink>
        </Centered>
      </PageCont>
    );
  }

  const known = SECTION_LABEL[section];

  if (!known) {
    return (
      <PageCont>
        <Navigation />
        <Centered>
          <span>Непознат дел „{section}".</span>
          <LoginLink to="/admin">Кон админ-панелот</LoginLink>
        </Centered>
      </PageCont>
    );
  }

  return (
    <>
      <Banner>
        <span>Преглед — статијата сè уште не е објавена јавно.</span>
        <BannerLink to="/admin">Назад кон админ-панелот</BannerLink>
      </Banner>

      {/*
        key: при движење меѓу прегледи NewsArticle мора да се прецрта од
        почеток, инаку задржува состојба од претходната статија.
      */}
      <NewsArticle key={`${section}/${slug}`} section={section} preview />
    </>
  );
};

export default ArticlePreview;
