import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, Calendar, MapPin, User, Newspaper } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { DEFAULT_ARTICLES, getArticlePath, type ArticleItem } from '@/lib/defaultArticles';
import ShareArticleBar from '@/components/ShareArticleBar';

export const revalidate = 0;

async function findArticleBySlugOrId(rawSlug: string): Promise<ArticleItem | null> {
  const decoded = decodeURIComponent(rawSlug).trim();
  if (!decoded) return null;

  try {
    const dbArticle = await prisma.article.findFirst({
      where: {
        OR: [{ slug: decoded }, { id: decoded }],
      },
    });
    if (dbArticle) {
      return {
        id: dbArticle.id,
        slug: dbArticle.slug,
        title: dbArticle.title,
        category: dbArticle.category,
        publishedAt: dbArticle.publishedAt,
        excerpt: dbArticle.excerpt,
        content: dbArticle.content,
        author: dbArticle.author,
        imageUrl: dbArticle.imageUrl,
      };
    }
  } catch (error) {
    console.error('Error loading article detail:', error);
  }

  return (
    DEFAULT_ARTICLES.find((a) => a.slug === decoded || a.id === decoded) || null
  );
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const article = await findArticleBySlugOrId(params.slug);
  if (!article) {
    return {
      title: 'Berita Tidak Ditemukan - YASMIN',
    };
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || 'https://yasmin-sigma.vercel.app';
  const pageUrl = `${baseUrl}${getArticlePath(article)}`;
  const rawImage = article.imageUrl || '/images/imigran.jpg';
  const normalizedImage = rawImage.startsWith('/') ? rawImage : `/${rawImage}`;
  const imageUrl = rawImage.startsWith('http') ? rawImage : `${baseUrl}${normalizedImage}`;

  return {
    title: `${article.title} | YASMIN`,
    description: article.excerpt,
    openGraph: {
      title: article.title,
      description: article.excerpt,
      url: pageUrl,
      type: 'article',
      siteName: 'YASMIN - Yayasan Studi Migran Indonesia',
      images: [
        {
          url: imageUrl,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: article.title,
      description: article.excerpt,
      images: [imageUrl],
    },
  };
}

export default async function BeritaDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const article = await findArticleBySlugOrId(params.slug);
  if (!article) {
    notFound();
  }

  let relatedArticles: ArticleItem[] = [];
  try {
    const dbRelated = await prisma.article.findMany({
      where: {
        id: { not: article.id },
      },
      orderBy: { publishedAt: 'desc' },
      take: 3,
    });
    relatedArticles =
      dbRelated.length > 0
        ? dbRelated
        : DEFAULT_ARTICLES.filter((a) => a.id !== article.id);
  } catch {
    relatedArticles = DEFAULT_ARTICLES.filter((a) => a.id !== article.id);
  }

  const articlePath = getArticlePath(article);

  return (
    <div className="bg-slate-50 min-h-screen py-10 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Tombol Kembali */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/#berita-terupdate"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700 hover:text-emerald-800 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-xs transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Daftar Berita</span>
          </Link>

          <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
            {article.category}
          </span>
        </div>

        {/* Kartu Artikel Utama */}
        <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          {article.imageUrl && (
            <div className="relative h-64 sm:h-96 w-full bg-slate-100 overflow-hidden">
              <img
                src={article.imageUrl}
                alt={article.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
              {article.locationTag && (
                <div className="absolute bottom-4 left-4 text-xs font-bold text-white px-3.5 py-1.5 rounded-xl bg-slate-900/80 backdrop-blur-sm shadow flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{article.locationTag}</span>
                </div>
              )}
            </div>
          )}

          <div className="p-6 sm:p-10 space-y-6">
            <div className="space-y-4 border-b border-slate-100 pb-6">
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight tracking-tight">
                {article.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Calendar className="w-4 h-4 text-emerald-600" />
                  {new Date(article.publishedAt).toLocaleDateString('id-ID', {
                    dateStyle: 'full',
                  })}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <User className="w-4 h-4 text-emerald-600" />
                  {article.author}
                </span>
              </div>

              {/* Baris Bagikan di Atas Artikel */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-700">Bagikan Berita Ini:</span>
                <ShareArticleBar
                  title={article.title}
                  excerpt={article.excerpt}
                  path={articlePath}
                  variant="full"
                />
              </div>
            </div>

            {/* Ringkasan / Lead */}
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border-l-4 border-emerald-600 text-slate-900 font-medium text-sm sm:text-base leading-relaxed">
              {article.excerpt}
            </div>

            {/* Isi Artikel */}
            <div className="whitespace-pre-line text-sm sm:text-base leading-relaxed text-slate-800 space-y-4">
              {article.content || article.excerpt}
            </div>

            {/* Baris Bagikan di Bawah Artikel */}
            <div className="pt-6 mt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-slate-500 font-medium">
                Yayasan Studi Migran Indonesia (YASMIN) • Press Rilis & Warta Berita
              </div>
              <ShareArticleBar
                title={article.title}
                excerpt={article.excerpt}
                path={articlePath}
                variant="full"
              />
            </div>
          </div>
        </article>

        {/* Berita Lainnya */}
        {relatedArticles.length > 0 && (
          <div className="space-y-4 pt-4">
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-emerald-700" />
              <span>Press Rilis & Warta Berita Lainnya</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedArticles.map((item) => (
                <Link
                  key={item.id}
                  href={getArticlePath(item)}
                  className="bg-white rounded-2xl p-4 border border-slate-200 hover:border-emerald-500 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-2"
                >
                  <div className="space-y-2">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-50 text-brand-blue-900">
                      {item.category}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900 line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {new Date(item.publishedAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
