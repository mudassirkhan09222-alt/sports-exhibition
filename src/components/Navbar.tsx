import { getCurrentUser } from "@/lib/auth";
import NavbarClient from "./NavbarClient";

export default async function Navbar() {
  const user = await getCurrentUser();
  return <NavbarClient user={user} />;
}

export function NavbarFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-blue-100/90 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5 font-semibold tracking-tight text-[#0B1E3D]">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#0B1E3D] to-[#1D4ED8] text-sm font-bold text-white shadow-xs">
            SE
          </span>
          <span className="text-base sm:text-lg">SportsExpo</span>
        </div>
        <div className="h-8 w-36 animate-pulse rounded-lg bg-blue-50" />
      </div>
    </header>
  );
}
