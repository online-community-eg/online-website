"use client";

import { useEffect, useMemo, useState } from "react";
import { Link2, Newspaper, Search, Share2 } from "lucide-react";
import { formatDate, formatNumber, useLang, useT } from "../i18n";
import { href } from "../lib/router";
import { useResource } from "../lib/useResource";
import { content, type NewsArticle, type Page } from "../services";
import PageHero from "../components/PageHero";
import Reveal from "../components/Reveal";
import Img from "../components/Img";
import { BrandIcon } from "../components/Icons";
import { FeaturedNews, NewsCard } from "../components/Cards";
import { useToast } from "../components/Toast";
import { Async, CardSkeletons, Chips, EmptyState, SectionHeader, TextLink } from "../components/ui";

function NewsList({ initialList }: { initialList?: Page<NewsArticle> }) {
  const t = useT();
  const { lang } = useLang();
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const news = useResource((signal) => content.listNews(lang, page, signal), [lang, page], {
    initialData: initialList,
    initialDeps: ["en", 1],
  });

  return (
    <>
      <PageHero
        eyebrow={t("News & Media", "الأخبار والإعلام")}
        title={
          <>
            {t("Notes, stories and", "ملاحظات وقصص")}{" "}
            <em>{t("ideas worth sharing.", "وأفكار تستحق المشاركة.")}</em>
          </>
        }
        lead={t("Published updates from the ONLINE community.", "آخر ما ينشره مجتمع ONLINE.")}
      />
      <section className="section section-tight">
        <div className="container">
          <Async resource={news} skeleton={<CardSkeletons count={3} />}>
            {(data) => {
              const categories = Array.from(new Set(data.items.map((a) => a.category)));
              const q = query.trim().toLowerCase();
              const filtered = data.items.filter(
                (a) =>
                  (category === "all" || a.category === category) &&
                  (!q || `${a.title} ${a.excerpt} ${a.category}`.toLowerCase().includes(q)),
              );
              const filtering = q !== "" || category !== "all";
              const [featured, ...rest] = filtering ? [undefined, ...filtered] : filtered;
              return (
                <>
                  <div className="toolbar">
                    <label className="search">
                      <Search size={18} aria-hidden />
                      <span className="sr-only">{t("Search news", "ابحث في الأخبار")}</span>
                      <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t("Search stories", "ابحث في القصص")}
                      />
                    </label>
                    <Chips
                      label={t("Filter by category", "تصفية حسب التصنيف")}
                      value={category}
                      onChange={setCategory}
                      options={[
                        { value: "all", label: t("All", "الكل") },
                        ...categories.map((c) => ({ value: c, label: c })),
                      ]}
                    />
                  </div>
                  <p className="result-count" aria-live="polite">
                    {filtering
                      ? t(
                          `Matching stories: ${filtered.length}`,
                          `النتائج المطابقة: ${formatNumber(filtered.length, lang)}`,
                        )
                      : t(
                          `Stories: ${data.items.length}`,
                          `عدد القصص: ${formatNumber(data.items.length, lang)}`,
                        )}
                  </p>
                  {filtered.length === 0 ? (
                    <EmptyState
                      icon={<Newspaper size={28} />}
                      title={
                        filtering
                          ? t("No stories match your search", "لا توجد قصص مطابقة لبحثك")
                          : t("No published news yet", "لا توجد أخبار منشورة بعد")
                      }
                      body={
                        filtering
                          ? t(
                              "Try another word or clear the filters.",
                              "جرّب كلمة أخرى أو امسح عوامل التصفية.",
                            )
                          : undefined
                      }
                      action={
                        filtering ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-small"
                            onClick={() => {
                              setQuery("");
                              setCategory("all");
                            }}
                          >
                            {t("Clear filters", "مسح التصفية")}
                          </button>
                        ) : undefined
                      }
                    />
                  ) : (
                    <>
                      {featured && (
                        <Reveal>
                          <FeaturedNews article={featured} />
                        </Reveal>
                      )}
                      <Reveal className="card-grid news-grid" stagger>
                        {rest.map((a) => a && <NewsCard key={a.slug} article={a} />)}
                      </Reveal>
                    </>
                  )}
                  {data.hasMore && (
                    <div className="load-more">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setPage((p) => p + 1)}
                      >
                        {t("Load more stories", "عرض المزيد")}
                      </button>
                    </div>
                  )}
                </>
              );
            }}
          </Async>
        </div>
      </section>
    </>
  );
}

function ShareBar({ title }: { title: string }) {
  const t = useT();
  const toast = useToast();
  const [url, setUrl] = useState("");
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    setUrl(window.location.href);
    setCanShare("share" in navigator);
  }, []);
  const encoded = encodeURIComponent(url);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast(t("Link copied to clipboard.", "تم نسخ الرابط."), "success");
    } catch {
      toast(t("Copy isn’t available in this browser.", "النسخ غير متاح في هذا المتصفح."), "error");
    }
  }
  async function nativeShare() {
    try {
      await navigator.share({ title, url });
    } catch {
      /* dismissed */
    }
  }
  return (
    <div className="share">
      <span className="share-label">{t("Share", "شارك")}</span>
      <a
        className="icon-button"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("Share on LinkedIn", "شارك على LinkedIn")}
      >
        <BrandIcon name="linkedin" size={17} />
      </a>
      <a
        className="icon-button"
        href={`https://www.facebook.com/sharer/sharer.php?u=${encoded}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("Share on Facebook", "شارك على Facebook")}
      >
        <BrandIcon name="facebook" size={17} />
      </a>
      <button
        type="button"
        className="icon-button"
        onClick={copy}
        aria-label={t("Copy link", "نسخ الرابط")}
      >
        <Link2 size={18} aria-hidden />
      </button>
      {canShare && (
        <button
          type="button"
          className="icon-button"
          onClick={nativeShare}
          aria-label={t("More sharing options", "خيارات مشاركة أخرى")}
        >
          <Share2 size={18} aria-hidden />
        </button>
      )}
    </div>
  );
}

function Article({
  slug,
  initialArticle,
}: {
  slug: string;
  initialArticle?: { article: NewsArticle; related: NewsArticle[] } | null;
}) {
  const t = useT();
  const { lang } = useLang();
  const result = useResource((signal) => content.getArticle(lang, slug, signal), [lang, slug], {
    initialData: initialArticle === undefined ? undefined : initialArticle,
    initialDeps: ["en", slug],
  });
  const notFound = useMemo(
    () => (
      <section className="section">
        <div className="container">
          <EmptyState
            icon={<Newspaper size={28} />}
            title={t("This story isn’t available", "هذه القصة غير متاحة")}
            body={t("It may have been moved or is not published.", "ربما نُقلت أو لم تُنشر.")}
            action={<TextLink to={href("news")}>{t("Back to news", "العودة إلى الأخبار")}</TextLink>}
          />
        </div>
      </section>
    ),
    [t],
  );
  return (
    <Async
      resource={result}
      skeleton={
        <section className="section">
          <div className="container">
            <CardSkeletons count={1} />
          </div>
        </section>
      }
    >
      {(data) =>
        !data ? (
          notFound
        ) : (
          <>
            <PageHero
              eyebrow={data.article.category}
              trail={{ label: t("News", "الأخبار"), to: href("news") }}
              title={data.article.title}
              lead={data.article.excerpt}
            >
              <p className="hero-meta">
                <time dateTime={data.article.publishedAt}>
                  {formatDate(data.article.publishedAt, lang)}
                </time>
              </p>
            </PageHero>
            <article className="section article">
              <div className="container article-layout">
                {data.article.cover && (
                  <div className="article-cover">
                    <Img media={data.article.cover} sizes="(min-width: 1024px) 1100px, 100vw" />
                  </div>
                )}
                <div className="article-body">
                  {data.article.body.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                <aside className="article-aside">
                  <ShareBar title={data.article.title} />
                </aside>
              </div>
            </article>
            {data.related.length > 0 && (
              <section className="section surface-mist">
                <div className="container">
                  <SectionHeader
                    eyebrow={t("Keep reading", "تابع القراءة")}
                    title={t("Related stories", "قصص ذات صلة")}
                  />
                  <div className="card-grid">
                    {data.related.map((a) => (
                      <NewsCard key={a.slug} article={a} />
                    ))}
                  </div>
                </div>
              </section>
            )}
          </>
        )
      }
    </Async>
  );
}

export default function News({
  slug,
  initialList,
  initialArticle,
}: {
  slug?: string;
  initialList?: Page<NewsArticle>;
  initialArticle?: { article: NewsArticle; related: NewsArticle[] } | null;
}) {
  return slug ? (
    <Article slug={slug} initialArticle={initialArticle} />
  ) : (
    <NewsList initialList={initialList} />
  );
}
