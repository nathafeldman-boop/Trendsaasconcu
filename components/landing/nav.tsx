import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { CtaButton } from "@/components/landing/cta-button";

const ACCOUNT_LINK =
  "h-10 items-center whitespace-nowrap rounded-[10px] border border-ink/15 px-2.5 font-body text-[13px] font-medium text-ink transition-colors hover:border-ink/35 sm:px-4 sm:text-[14px]";

export function Nav() {
  return (
    <header className="sticky top-0 z-50 [[data-signed-in]_&]:top-9 border-b border-ink/8 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
        <Link href="/" aria-label="SaaSFounder, accueil" className="inline-flex shrink-0 origin-left max-sm:-mr-7 max-sm:scale-[0.82]">
          <Logo />
        </Link>
        <div className="flex items-center gap-2 sm:gap-5">
          <nav className="hidden items-center gap-5 whitespace-nowrap font-body text-[14px] text-ink-muted lg:flex">
            <Link href="/#comment" className="transition-colors hover:text-ink">
              Comment ça marche
            </Link>
            <Link href="/#questions" className="transition-colors hover:text-ink">
              Questions
            </Link>
            <Link href="/blog" className="transition-colors hover:text-ink">
              Blog
            </Link>
          </nav>
          {/* On phones too: the way back into an account. */}
          <Link href="/connexion" className={`${ACCOUNT_LINK} inline-flex [[data-signed-in]_&]:hidden`}>
            Connexion
          </Link>
          <Link href="/espace" prefetch={false} className={`${ACCOUNT_LINK} hidden [[data-signed-in]_&]:inline-flex`}>
            Mon espace
          </Link>
          <CtaButton from="nav" size="sm" shortLabel="Commencer" className="whitespace-nowrap max-sm:px-2.5 max-sm:text-[13px] max-sm:[&>svg]:hidden" />
        </div>
      </div>
    </header>
  );
}
