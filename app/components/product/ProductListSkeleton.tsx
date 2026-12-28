import { FiltersSkeleton, Pulse, ProductsListSkeleton } from '@salla.sa/twilight-components-react';

export function ProductListSkeleton({ hideFilters = false }: { hideFilters?: boolean }) {
  return (
    <div className="tallah-list-container container px-2.5 mb-10">
      <nav className="breadcrumbs w-full py-5" aria-hidden="true">
        <ol className="s-breadcrumb-wrapper">
          <Pulse className="h-4 w-64" />
        </ol>
      </nav>

      <h1 className="font-bold text-xl mb-4">
        <Pulse className="h-5 w-56" />
      </h1>

      <div className="s-catalog-toolbar" aria-hidden="true" />

      <div className={hideFilters ? '' : 'md:grid md:grid-cols-[288px_1fr] gap-8'}>
        {!hideFilters && <FiltersSkeleton className="hidden md:block" />}
        <ProductsListSkeleton count={hideFilters ? 10 : 12} columns={hideFilters ? 4 : 3} />
      </div>
    </div>
  );
}
