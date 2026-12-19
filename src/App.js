import { Route, Routes, useLocation } from "react-router-dom";
import Home from "../src/components/Home";
import AddTv from "./components/addTv";
import Compare from "./components/Compare";
import TvDetails from "./components/TvDetails";
import { ContextProvider } from "./components/Context";
import Novosti from "./components/Novosti";
import NewsArticle from "./components/NewsArticle";
import Edu from "./components/Edu";
import OdberiTv from "./components/OdberiTv";
import Uslovi from "./components/Uslovi";
import Privatnost from "./components/Privatnost";
import Admin from "./components/Admin";
import ArticlePreview from "./components/ArticlePreview";
import AppPromo from "./components/AppPromo";

function App() {
  const { pathname } = useLocation();

  /*
    Админ панелот не е за посетители — таму нема потреба од известувањето.
    Истото важи и за прегледот на закажана статија: тој е алатка за уредникот и
    треба да ја покаже статијата онака како што изгледа, без попап врз неа.
  */
  const showAppPromo = !pathname.startsWith("/admin") && !pathname.startsWith("/pregled");

  return (
    <ContextProvider>
      {showAppPromo && <AppPromo />}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="addTv" element={<AddTv />} />
        <Route path="compare" element={<Compare />} />
        <Route path="/tv/:brand/:model" element={<TvDetails />} />
        <Route path="novosti" element={<Novosti />} />
        <Route path="novosti/:slug" element={<NewsArticle section="novosti" />} />
        <Route path="edu" element={<Edu />} />
        <Route path="edu/:slug" element={<NewsArticle section="edu" />} />
        <Route path="odberi-tv" element={<OdberiTv />} />
        <Route path="uslovi" element={<Uslovi />} />
        <Route path="privatnost" element={<Privatnost />} />
        <Route path="admin" element={<Admin />} />
        {/*
          Преглед на закажана статија. Бара најава (ArticlePreview прашува
          /api/admin/me), серверот ја враќа патеката со noindex и robots.txt ја
          забранува — види го коментарот во ArticlePreview.js.
        */}
        <Route path="pregled/:section/:slug" element={<ArticlePreview />} />
      </Routes>
    </ContextProvider>
  );
}

export default App;
