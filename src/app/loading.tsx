const SKELETON_CARDS = Array.from({ length: 8 }, (_, index) => index);

export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading videos"
      className="mx-auto flex max-w-7xl flex-col gap-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="h-9 w-52 animate-pulse rounded-md bg-surface-container" />
        <div className="flex gap-1">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-7 w-16 animate-pulse rounded-full bg-surface-container" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {SKELETON_CARDS.map((card) => (
          <div key={card} className="-m-2 flex flex-col gap-2 p-2">
            <div className="aspect-video w-full animate-pulse rounded-md bg-surface-container" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-surface-container" />
            <div className="h-3 w-1/3 animate-pulse rounded bg-surface-container" />
          </div>
        ))}
      </div>
    </div>
  );
}
