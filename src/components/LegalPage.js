/*
  Заедничкиот изглед на „Услови за користење" и „Политика за приватност".

  Двете страници отсекогаш имаа ист изглед (иста картичка, исти наслови, ист
  распоред) и го повторуваа истиот styled-components код. Сега текстот доаѓа
  од src/lib/legalPages.js, а оттаму го чита и серверот (server/seoBody.js),
  за во HTML-от да стои истото што го гледа посетителот — порано телото на
  овие две страници беше празно за Google.
*/

import React from "react";
import styled from "styled-components";

import Navigation from "./Navigation";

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

  a {
    color: #242582;
  }
`;

// Ист облик на текстот како кај статиите: {text, bold, href}.
const spans = (content) =>
  (content || []).map((span, i) => {
    const body = span.bold ? <strong>{span.text}</strong> : span.text;
    if (!span.href) return <React.Fragment key={i}>{body}</React.Fragment>;
    return (
      <a key={i} href={span.href}>
        {body}
      </a>
    );
  });

const LegalPage = ({ page }) => (
  <PageCont>
    <Navigation />

    <Inner>
      <Card>
        <Title>{page.title}</Title>
        <Updated>{page.updated}</Updated>

        {page.blocks.map((block, i) => {
          if (block.type === "heading") {
            return <Section key={i}>{spans(block.content)}</Section>;
          }

          if (block.type === "list") {
            return (
              <List key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>{spans(item)}</li>
                ))}
              </List>
            );
          }

          return <Text key={i}>{spans(block.content)}</Text>;
        })}
      </Card>
    </Inner>
  </PageCont>
);

export default LegalPage;
