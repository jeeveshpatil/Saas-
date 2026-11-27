import Link from "next/link";
import { Sparkles } from "lucide-react";
import { ButtonLink, Logo } from "@/components/ui";

export default function DemoLayout({ children }: LayoutProps<"/demo">) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="bg-accent px-4 py-2 text-center text-sm text-accent-fg">
        <Sparkles className="mr-1.5 inline size-4 align-[-3px]" aria-hidden />
        You&apos;re viewing a demo with sample data.{" "}
        <Link href="/signup" className="font-semibold underline underline-offset-2">
          Sign up free
        </Link>{" "}
        to analyse your own feedback.
      </div>
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-8">
          <Link href="/" aria-label="Pulseboard home">
            <Logo />
          </Link>
          <ButtonLink href="/signup" className="py-1.5">
            Get started
          </ButtonLink>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
