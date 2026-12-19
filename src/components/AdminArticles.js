import React, { useEffect, useState } from "react";
import styled from "styled-components";

import { adminApi } from "../lib/adminApi";

const PURPLE = "#242582";

const SectionFilter = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 18px;
`;

const FilterButton = styled.button`
  height: 38px;
  padding: 0 16px;
  border: 1px solid ${(props) => (props.$active ? PURPLE : "#dedee5")};
  border-radius: 9px;
  background: ${(props) => (props.$active ? PURPLE : "white")};
  color: ${(props) => (props.$active ? "white" : "#555")};
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;

  &:hover {
    border-color: ${PURPLE};
  }
`;

const Row = styled.div`
  padding: 13px 16px;
  border: 1px solid #e8e8ef;
  border-radius: 10px;
  margin-bottom: 8px;
  background: white;
`;

const RowTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
`;

const RowTitle = styled.span`
  color: #333;
  font-size: 14px;
  font-weight: 700;
`;

const RowMeta = styled.span`
  display: block;
  margin-top: 2px;
  color: #888;
  font-size: 12px;
  font-weight: 500;
`;

const Badge = styled.span`
  padding: 3px 9px;
  border-radius: 999px;
  background: ${(props) => (props.$ok ? "#e8f5ee" : "#fdf3e5")};
  color: ${(props) => (props.$ok ? "#1b7a4b" : "#9a5b00")};
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
`;

const EditButton = styled.button`
  height: 34px;
  padding: 0 14px;
  border: 1px solid #dedee5;
  border-radius: 8px;
  background: white;
  color: #555;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;

  &:hover {
    border-color: ${PURPLE};
    color: ${PURPLE};
  }
`;

const FieldWrap = styled.div`
  display: flex;
  flex-direction: column;
`;

const EditForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 12px;
  padding-top: 14px;
  border-top: 1px solid #e8e8ef;
`;

/*
  Полињата стојат во редови што се прекршуваат: на телефон секое поле зафаќа цел
  ред, на екран седат едно до друго. Без ова уредувачот бараше хоризонтално
  лизгање на мал екран.
*/
const FieldRow = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 12px;
  flex-wrap: wrap;
`;

const WideField = styled(FieldWrap)`
  flex: 1 1 100%;
  min-width: 0;
`;

const ButtonRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
`;

const TextArea = styled.textarea`
  width: 100%;
  min-height: 320px;
  padding: 12px;
  box-sizing: border-box;
  border: 1px solid #dedee5;
  border-radius: 8px;
  background: #f8f8fa;
  color: #333;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
  line-height: 1.65;
  resize: vertical;

  &:focus {
    outline: none;
    background: white;
    border-color: ${PURPLE};
    box-shadow: 0 0 0 3px rgba(36, 37, 130, 0.08);
  }
`;

const CheckWrap = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  color: #555;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
`;

const Hint = styled.p`
  margin: 0;
  color: #999;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.5;
`;

const PreviewButton = styled.a`
  display: inline-flex;
  align-items: center;
  height: 38px;
  padding: 0 14px;
  box-sizing: border-box;
  border: 1px solid #dedee5;
  border-radius: 8px;
  background: white;
  color: #555;
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;

  &:hover {
    border-color: ${PURPLE};
    color: ${PURPLE};
  }
`;

const FieldLabel = styled.label`
  margin-bottom: 6px;
  color: #555;
  font-size: 12px;
  font-weight: 600;
`;

const TextInput = styled.input`
  height: 38px;
  padding: 0 12px;
  box-sizing: border-box;
  border: 1px solid #dedee5;
  border-radius: 8px;
  background: #f8f8fa;
  color: #333;
  font-size: 14px;
  min-width: 170px;

  &:focus {
    outline: none;
    background: white;
    border-color: ${PURPLE};
    box-shadow: 0 0 0 3px rgba(36, 37, 130, 0.08);
  }
`;

const SaveButton = styled.button`
  height: 38px;
  padding: 0 18px;
  border: none;
  border-radius: 8px;
  background: ${PURPLE};
  color: white;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: #1b1c68;
  }

  &:disabled {
    background: #a9a9c8;
    cursor: default;
  }
`;

const CancelButton = styled.button`
  height: 38px;
  padding: 0 14px;
  border: 1px solid #dedee5;
  border-radius: 8px;
  background: white;
  color: #555;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
`;

const SuccessMsg = styled.span`
  color: #1b7a4b;
  font-size: 13px;
  font-weight: 700;
`;

const ErrorMsg = styled.div`
  margin-top: 10px;
  padding: 10px 14px;
  border-radius: 8px;
  background: #fdecec;
  border: 1px solid #f3c6c6;
  color: #a4302f;
  font-size: 13px;
  font-weight: 600;
`;

const Empty = styled.div`
  padding: 30px;
  text-align: center;
  color: #999;
  font-size: 14px;
`;

const SECTION_LABEL = { novosti: "Новости", edu: "Еду" };

function formatWhen(article) {
  const stamp = article.publishAt || article.date;
  if (!stamp) return "—";

  const local = stamp.includes(":") ? stamp.replace(" ", "T") : `${stamp}T00:00`;
  const time = new Date(local);

  if (Number.isNaN(time.getTime())) return stamp;

  return time.toLocaleString("mk-MK", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/*
  Уредувач на една статија: распоред (датум/час) плус содржината — наслов, краток
  опис, категорија, автор, потпис под сликата, време на читање и самиот текст во
  markdown.

  Текстот се вчитува свеж од серверот кога ќе се отвори формата (GET), не од
  листата: листата носи само преглед на полињата, а уредувањето мора да тргне од
  она што навистина стои во .md фајлот.

  НАМЕРНО не се менуваат slug-от и патеката до сликата. Slug-от е адресата на
  статијата — менувањето кине линкови и индексирање; сликата ја решава
  buildNews.js од името на фајлот.

  Editor for one article: the schedule plus the content. The text is loaded fresh
  from the server when the form opens (GET), not taken from the list — the list
  carries only a summary, and editing must start from what the .md file actually
  holds. The slug and image path are deliberately not editable.
*/
const EditRow = ({ article, onSaved, onCancel, onSessionExpired }) => {
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    adminApi.articles
      .get(article.section, article.slug)
      .then((data) => {
        if (cancelled) return;

        setForm({
          date: data.date || "",
          publishAt: data.publishAt || "",
          title: data.title || "",
          category: data.category || "",
          excerpt: data.excerpt || "",
          author: data.author || "",
          imageCaption: data.imageCaption || "",
          readTime: data.readTime === "" ? "" : String(data.readTime),
          featured: Boolean(data.featured),
          body: data.body || "",
        });
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) onSessionExpired();
        else setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [article.section, article.slug, onSessionExpired]);

  const setField = (key) => (event) => {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);

    /*
      readTime се праќа само ако е пополнет: празно поле значи „пресметај го
      сам", а тоа buildNews.js веќе го прави од должината на текстот.
    */
    const patch = {
      date: form.date,
      publishAt: form.publishAt,
      title: form.title,
      category: form.category,
      excerpt: form.excerpt,
      author: form.author,
      imageCaption: form.imageCaption,
      featured: form.featured,
      body: form.body,
    };

    if (String(form.readTime).trim() !== "") {
      patch.readTime = Number(form.readTime);
    }

    adminApi.articles
      .update(article.section, article.slug, patch)
      .then((updated) => onSaved(updated))
      .catch((err) => {
        if (err.status === 401) onSessionExpired();
        else setError(err.message);
      })
      .finally(() => setSaving(false));
  };

  if (loading) {
    return <Empty>Се вчитува статијата...</Empty>;
  }

  if (!form) {
    return <ErrorMsg role="alert">{error || "Статијата не можеше да се вчита."}</ErrorMsg>;
  }

  const id = (name) => `${name}-${article.section}-${article.slug}`;

  return (
    <EditForm onSubmit={submit}>
      <FieldRow>
        <FieldWrap>
          <FieldLabel htmlFor={id("date")}>Датум</FieldLabel>
          <TextInput id={id("date")} type="date" value={form.date} onChange={setField("date")} />
        </FieldWrap>

        <FieldWrap>
          <FieldLabel htmlFor={id("publishAt")}>
            Време на објава (опционално, ГГГГ-ММ-ДД ЧЧ:МИ)
          </FieldLabel>
          <TextInput
            id={id("publishAt")}
            type="text"
            placeholder="2026-11-10 09:00"
            value={form.publishAt}
            onChange={setField("publishAt")}
          />
        </FieldWrap>

        <FieldWrap>
          <FieldLabel htmlFor={id("readTime")}>Читање (мин.)</FieldLabel>
          <TextInput
            id={id("readTime")}
            type="number"
            min="1"
            max="120"
            placeholder="сам"
            style={{ minWidth: 110 }}
            value={form.readTime}
            onChange={setField("readTime")}
          />
        </FieldWrap>

        <CheckWrap htmlFor={id("featured")}>
          <input
            id={id("featured")}
            type="checkbox"
            checked={form.featured}
            onChange={setField("featured")}
          />
          Истакната
        </CheckWrap>
      </FieldRow>

      <FieldRow>
        <WideField>
          <FieldLabel htmlFor={id("title")}>Наслов</FieldLabel>
          <TextInput id={id("title")} type="text" value={form.title} onChange={setField("title")} />
        </WideField>
      </FieldRow>

      <FieldRow>
        <FieldWrap style={{ flex: "1 1 220px", minWidth: 0 }}>
          <FieldLabel htmlFor={id("category")}>Категорија</FieldLabel>
          <TextInput
            id={id("category")}
            type="text"
            value={form.category}
            onChange={setField("category")}
          />
        </FieldWrap>

        <FieldWrap style={{ flex: "1 1 220px", minWidth: 0 }}>
          <FieldLabel htmlFor={id("author")}>Автор (опционално)</FieldLabel>
          <TextInput
            id={id("author")}
            type="text"
            value={form.author}
            onChange={setField("author")}
          />
        </FieldWrap>
      </FieldRow>

      <FieldRow>
        <WideField>
          <FieldLabel htmlFor={id("excerpt")}>Краток опис</FieldLabel>
          <TextInput
            id={id("excerpt")}
            type="text"
            value={form.excerpt}
            onChange={setField("excerpt")}
          />
          <Hint>Ако е празен, се зема првиот пасус од текстот.</Hint>
        </WideField>
      </FieldRow>

      <FieldRow>
        <WideField>
          <FieldLabel htmlFor={id("imageCaption")}>Потпис под сликата (опционално)</FieldLabel>
          <TextInput
            id={id("imageCaption")}
            type="text"
            value={form.imageCaption}
            onChange={setField("imageCaption")}
          />
        </WideField>
      </FieldRow>

      <FieldRow>
        <WideField>
          <FieldLabel htmlFor={id("body")}>Текст на статијата (markdown)</FieldLabel>
          <TextArea id={id("body")} value={form.body} onChange={setField("body")} spellCheck />
          <Hint>
            ## за поднаслов, **задебелено**, - за список. Наводниците во текстот се „ и ", не
            знакот ". Сликата и адресата (slug) се менуваат во самиот фајл, не тука.
          </Hint>
        </WideField>
      </FieldRow>

      <ButtonRow>
        <SaveButton type="submit" disabled={saving}>
          {saving ? "Се зачувува..." : "Зачувај"}
        </SaveButton>

        <CancelButton type="button" onClick={onCancel} disabled={saving}>
          Откажи
        </CancelButton>

        {/*
          Прегледот ја чита зачуваната верзија од серверот, затоа отвора нов таб
          наместо да ја замени формата — незачуваните измени остануваат тука.
        */}
        <PreviewButton
          href={`/pregled/${article.section}/${encodeURIComponent(article.slug)}`}
          target="_blank"
          rel="noreferrer"
        >
          Види ја страницата ↗
        </PreviewButton>
      </ButtonRow>

      <Hint>Прегледот ја покажува последната зачувана верзија — прво зачувај.</Hint>

      {error && <ErrorMsg role="alert">{error}</ErrorMsg>}
    </EditForm>
  );
};

const AdminArticles = ({ onSessionExpired }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [section, setSection] = useState("all");
  const [editingKey, setEditingKey] = useState(null);
  const [savedKey, setSavedKey] = useState(null);

  const load = React.useCallback(() => {
    setLoading(true);
    adminApi.articles
      .list()
      .then((data) => setItems(data.items || []))
      .catch((err) => {
        if (err.status === 401) onSessionExpired();
        else setError(err.message);
      })
      .finally(() => setLoading(false));
  }, [onSessionExpired]);

  useEffect(() => {
    load();
  }, [load]);

  const keyFor = (a) => `${a.section}/${a.slug}`;

  const handleSaved = (updated) => {
    setItems((current) =>
      current.map((a) => (keyFor(a) === keyFor(updated) ? { ...a, ...updated } : a))
    );
    setEditingKey(null);
    setSavedKey(keyFor(updated));
    setTimeout(() => setSavedKey(null), 2500);
  };

  const visible = items.filter((a) => section === "all" || a.section === section);

  if (error) return <Empty>{error}</Empty>;
  if (loading) return <Empty>Се вчитува...</Empty>;

  return (
    <div>
      <SectionFilter>
        <FilterButton type="button" $active={section === "all"} onClick={() => setSection("all")}>
          Сите
        </FilterButton>
        <FilterButton
          type="button"
          $active={section === "novosti"}
          onClick={() => setSection("novosti")}
        >
          Новости
        </FilterButton>
        <FilterButton type="button" $active={section === "edu"} onClick={() => setSection("edu")}>
          Еду
        </FilterButton>
      </SectionFilter>

      {visible.length === 0 && <Empty>Нема статии.</Empty>}

      {visible.map((article) => {
        const key = keyFor(article);
        const editing = editingKey === key;

        return (
          <Row key={key}>
            <RowTop>
              <span>
                <RowTitle>{article.title}</RowTitle>
                <RowMeta>
                  {SECTION_LABEL[article.section] || article.section} · {formatWhen(article)}
                </RowMeta>
              </span>

              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {savedKey === key && <SuccessMsg>Зачувано.</SuccessMsg>}

                <Badge $ok={article.status === "live"}>
                  {article.status === "live" ? "живо" : "закажано"}
                </Badge>

                {!editing && (
                  <>
                    {/*
                      Закажаната статија нема јавна адреса, па линкот оди кон
                      прегледот; живата се отвора таму каде што ја гледаат и
                      посетителите.
                    */}
                    <PreviewButton
                      href={
                        article.status === "live"
                          ? `/${article.section}/${encodeURIComponent(article.slug)}`
                          : `/pregled/${article.section}/${encodeURIComponent(article.slug)}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      style={{ height: 34 }}
                    >
                      Види ↗
                    </PreviewButton>

                    <EditButton type="button" onClick={() => setEditingKey(key)}>
                      Измени
                    </EditButton>
                  </>
                )}
              </span>
            </RowTop>

            {editing && (
              <EditRow
                article={article}
                onSaved={handleSaved}
                onCancel={() => setEditingKey(null)}
                onSessionExpired={onSessionExpired}
              />
            )}
          </Row>
        );
      })}
    </div>
  );
};

export default AdminArticles;
