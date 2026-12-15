import Link from "next/link";
import { WaveBackground } from "@/components/layout/WaveBackground";
import { MarketingNavbar } from "@/components/landing/navbar";
import { DevDocsSection } from "@/components/developers/dev-docs-section";
import { ActionButton } from "@/components/ui/buttons";
import { WordReveal } from "@/components/motion/WordReveal";

export default function PublicDevelopersPage() {
  return (
    <div className="min-h-screen bg-[#F8F8F8] text-[#111111] relative">
      <WaveBackground />
      <MarketingNavbar />
      <main className="relative z-10 max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-16 pt-32 pb-24 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E8E8EB] meta-label text-[#55545A]">
              DEVELOPER PORTAL &amp; DOCS
            </span>
            <WordReveal
              text="Give agents a payment tool, never a private key."
              as="h1"
              className="font-display font-extrabold text-[40px] sm:text-[52px] tracking-[-0.055em] leading-[1.02] text-[#111111]"
            />
            <p className="text-[15.5px] text-[#55545A] leading-relaxed">
              Integrate SEPARA into OpenAI Agents, LangGraph, Claude MCP, or custom
              autonomous runtimes in minutes.
            </p>
          </div>
          <Link href="/dashboard/developers">
            <ActionButton withArrow>Manage API Keys</ActionButton>
          </Link>
        </div>

        <DevDocsSection />
      </main>
    </div>
  );
}
