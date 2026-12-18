/*
  Политика за приватност за сајтот И за апликацијата за Android — Google Play
  бара јавна адреса, и таа е https://display.mk/privatnost. Ако се смени
  што собира сајтот или апликацијата (нов колаче, аналитика, нов сервис за
  е-пошта), смени ја и оваа страница и датумот.

  Самиот текст е во src/lib/legalPages.js, затоа што го исцртуваат две
  страни: React овде и серверот во HTML-от (server/seoBody.js).
*/

import React from "react";

import LegalPage from "./LegalPage";
import { PRIVATNOST } from "../lib/legalPages";
import { usePageMeta } from "../lib/usePageMeta";

const Privatnost = () => {
  usePageMeta({
    title: PRIVATNOST.metaTitle,
    description: PRIVATNOST.metaDescription,
    path: PRIVATNOST.path,
  });

  return <LegalPage page={PRIVATNOST} />;
};

export default Privatnost;
