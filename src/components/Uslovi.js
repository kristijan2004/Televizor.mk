import React from "react";

import LegalPage from "./LegalPage";
import { USLOVI } from "../lib/legalPages";
import { usePageMeta } from "../lib/usePageMeta";

const Uslovi = () => {
  usePageMeta({
    title: USLOVI.metaTitle,
    description: USLOVI.metaDescription,
    path: USLOVI.path,
  });

  return <LegalPage page={USLOVI} />;
};

export default Uslovi;
