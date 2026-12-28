import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { product, type ProductsListSource } from '@salla.sa/twilight-theme-engine/api/product';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { ScrollCarousel } from '../common';
import { ProductCard, TallahProductCard } from '../product';
import { blockLimit } from '../../lib/blockLimit';

const SKELETON_SLIDES = 5;

function ProductsCarouselSkeleton() {
  return (
    <div className="scroll-carousel" aria-hidden="true" data-testid="products-carousel-skeleton">
      <div className="scroll-carousel__track" style={{ overflowX: 'hidden' }}>
        {Array.from({ length: SKELETON_SLIDES }, (_, index) => (
          <div key={index} className="s-products-carousel__slide">
            <div className="ar-our-products__skeleton-image" />
            <div className="ar-our-products__skeleton-content">
              <span className="ar-our-products__skeleton-title" />
              <div className="ar-our-products__skeleton-sub">
                <span className="ar-our-products__skeleton-price" />
                <span className="ar-our-products__skeleton-button" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface ProductsSliderProps {
  data: {
    products?: { source?: ProductsListSource; source_value?: number | number[] | null };
    title?: string;
    limit?: number | string;
    display_all_url?: string;
    position?: number;
    [key: string]: unknown;
  };
  onResolve?: (count: number) => void;
  tallahCards?: boolean;
}

export function ProductsSlider({ data, onResolve, tallahCards }: ProductsSliderProps) {
  const { t } = useTranslation();
  const source = data.products?.source;
  const sourceValue = data.products?.source_value ?? undefined;
  const limit = blockLimit(data.limit);

  const {
    data: result,
    isSuccess,
    isError,
  } = useQuery({
    ...product.queries.list({ source: source as ProductsListSource, sourceValue, perPage: limit }),
    enabled: !!source,
  });
  const items = result?.items?.slice(0, limit);

  const onResolveRef = useRef(onResolve);
  useEffect(() => {
    onResolveRef.current = onResolve;
  });

  useEffect(() => {
    if (isSuccess) onResolveRef.current?.(items?.length ?? 0);
  }, [isSuccess, items?.length]);

  if (!source) return null;
  if (isError || (isSuccess && items?.length === 0)) return null;
  if (source === 'reorder' && !isSuccess) return null;

  const { title } = data;
  const displayAll = data.display_all_url;
  const displayAllUrl = displayAll && displayAll !== '' && displayAll !== '#' ? displayAll : '';

  return (
    <div className="s-products-carousel">
      {(title || displayAllUrl) && (
        <div className="s-products-carousel__head">
          {title && <h2 className="s-products-carousel__title">{title}</h2>}
          {displayAllUrl && (
            <Link to={displayAllUrl} className="s-block__display-all">
              {t('blocks.home.display_all', 'View All')}
              <i className="sicon-arrow-left" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}

      {!isSuccess ? (
        <ProductsCarouselSkeleton />
      ) : (
        <ScrollCarousel
          prevLabel={t('blocks.home.reviews_prev', 'Previous')}
          nextLabel={t('blocks.home.reviews_next', 'Next')}
        >
          {(items ?? []).map((item) => (
            <div key={item.id} className="s-products-carousel__slide">
              {tallahCards ? <TallahProductCard product={item} /> : <ProductCard product={item} />}
            </div>
          ))}
        </ScrollCarousel>
      )}
    </div>
  );
}
