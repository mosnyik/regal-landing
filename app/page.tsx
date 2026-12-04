import {
  ActionBar,
  Approach,
  Cohort,
  CostOfWaiting,
  Different,
  Faq,
  FinalCta,
  Hero,
  Problem,
  Testimonials,
} from "@/components/Sections";

export default function Home() {
  return (
    <main id="top">
      <Hero />
      <Problem />
      <CostOfWaiting />
      <Approach />
      <Different />
      <Testimonials />
      <Cohort />
      <Faq short />
      <FinalCta />
      <ActionBar />
    </main>
  );
}
