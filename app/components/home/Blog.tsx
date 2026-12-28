import { memo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Link, Image } from '@salla.sa/twilight-theme-engine/common';
import { useDate } from '@salla.sa/twilight-theme-engine/hooks';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { blog } from '@salla.sa/twilight-theme-engine/api/blog';
import { ScrollCarousel } from '../common';
import { CalendarIcon, UserIcon } from '../icons';
import {
  blogArticleAuthor,
  blogArticleExcerpt,
  blogArticleId,
  type BlogArticleData,
} from '../../lib/blogArticle';

export interface BlogProps {
  data: {
    posts?: unknown[];
    title?: string;
    description?: string;
    background_color?: string;
    position?: number;
    [key: string]: unknown;
  };
}

const IMAGE_LINK_PROPS = { tabIndex: -1, 'aria-hidden': true } as const;

function ArticleCard({ article }: { article: BlogArticleData }) {
  const { format } = useDate();
  const author = blogArticleAuthor(article);
  const excerpt = blogArticleExcerpt(article);
  const { created_at: createdAt } = article;
  const date =
    typeof createdAt === 'string' && Number.isNaN(Date.parse(createdAt))
      ? createdAt
      : createdAt && format(createdAt);
  const url = article.url || '#';

  return (
    <article className="s-blog-card">
      <Link to={url} className="s-blog-card__image" {...IMAGE_LINK_PROPS}>
        {article.image && (
          <Image
            src={article.image}
            alt=""
            className="w-full h-full object-cover"
            width={640}
            height={290}
          />
        )}
      </Link>
      {(date || author) && (
        <div className="s-blog-card__meta">
          {date && (
            <span>
              <CalendarIcon aria-hidden="true" />
              {date}
            </span>
          )}
          {author && (
            <span>
              <UserIcon aria-hidden="true" />
              {author}
            </span>
          )}
        </div>
      )}
      <h3 className="s-blog-card__title">
        <Link to={url}>{article.name}</Link>
      </h3>
      {excerpt && <p className="s-blog-card__excerpt">{excerpt}</p>}
    </article>
  );
}

export const Blog = memo(function Blog({ data }: BlogProps) {
  const { t } = useTranslation();
  const picked = (data.posts ?? [])
    .map((item) => ({ item, id: blogArticleId(item) }))
    .filter((entry): entry is { item: unknown; id: string } => Boolean(entry.id));

  const results = useQueries({
    queries: picked.map(({ id }) => ({ ...blog.queries.article(id), retry: false })),
  });

  const slots = picked
    .map(({ item, id }, index) => {
      const result = results[index];
      if (result?.isLoading) return { id, article: null };
      const saved = item && typeof item === 'object' ? (item as BlogArticleData) : undefined;
      const article = (result?.data as BlogArticleData | undefined) ?? saved;
      return article?.name ? { id, article } : undefined;
    })
    .filter((slot): slot is { id: string; article: BlogArticleData | null } => Boolean(slot));

  if (!slots.length) return null;

  const title = (data.title ?? t('blocks.home.blog', 'Blog')).trim();
  const description = data.description?.trim();
  const background = data.background_color?.trim();

  return (
    <div className="s-blog" style={background ? { backgroundColor: background } : undefined}>
      {(title || description) && (
        <div className="container s-blog__head">
          {title && <h2 className="s-blog__title">{title}</h2>}
          {description && <p className="s-blog__desc">{description}</p>}
        </div>
      )}
      <ScrollCarousel
        prevLabel={t('blocks.home.reviews_prev', 'Previous')}
        nextLabel={t('blocks.home.reviews_next', 'Next')}
      >
        {slots.map(({ id, article }, index) =>
          article ? (
            <ArticleCard key={`${id}:${index}`} article={article} />
          ) : (
            <div key={`${id}:${index}`} className="s-blog-card is-loading" />
          )
        )}
      </ScrollCarousel>
    </div>
  );
});
