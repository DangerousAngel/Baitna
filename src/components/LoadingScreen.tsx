import { Home } from 'lucide-react';

export function LoadingScreen() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 bg-stone-100">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-stone-900 text-amber-200 shadow-lg">
        <Home className="h-6 w-6" aria-hidden />
      </div>
      <div className="text-center">
        <p className="font-serif text-xl text-stone-900">Furnishing your loft</p>
        <p className="mt-1 text-sm text-stone-500">Loading your place...</p>
      </div>
      <div className="h-1 w-40 overflow-hidden rounded-full bg-stone-200">
        <div className="h-full w-1/3 animate-pulse rounded-full bg-stone-700" />
      </div>
    </div>
  );
}
