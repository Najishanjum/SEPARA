import { WaveBackground } from "@/components/layout/WaveBackground";
import { MarketingNavbar } from "@/components/landing/navbar";
import { HeroSection } from "@/components/landing/hero-section";
import { TrustSection } from "@/components/landing/trust-section";
import { ArchitectureSection } from "@/components/landing/architecture-section";
import { MultichainEcosystemSection } from "@/components/multichain/MultichainEcosystemSection";
import { ProductAndPricingSections } from "@/components/landing/product-pricing-footer";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F8F8F8] text-[#111111] relative">
      <WaveBackground />
      <MarketingNavbar />
      <main>
        <HeroSection />
        <TrustSection />
        <ArchitectureSection />
        <MultichainEcosystemSection />
        <ProductAndPricingSections />
      </main>
    </div>
  );
}
