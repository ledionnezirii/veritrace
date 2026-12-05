import { NotFoundView } from "@/components/not-found-view";
import { DemoBanner, Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <DemoBanner />
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-2xl items-center px-4 py-3">
          <Logo />
        </div>
      </header>
      <main className="px-4">
        <NotFoundView />
      </main>
    </div>
  );
}
