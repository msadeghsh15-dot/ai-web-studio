export default function CatalogLoading() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8" aria-busy="true" aria-label="در حال بارگذاری کاتالوگ دروس">
      <div className="flex flex-wrap gap-2">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="skeleton-block h-11 w-28 rounded-full" />
        ))}
      </div>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="skeleton-block h-12 w-12 rounded-2xl" />
          <div className="space-y-2">
            <div className="skeleton-block h-3 w-32 rounded" />
            <div className="skeleton-block h-5 w-48 rounded" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="space-y-3 rounded-3xl border border-line bg-surface p-5">
              <div className="skeleton-block h-5 w-2/3 rounded" />
              <div className="skeleton-block h-4 w-full rounded" />
              <div className="skeleton-block h-11 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
