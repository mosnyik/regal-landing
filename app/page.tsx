import {
  ActionBar,
  Approach,
  Cohort,
  CostOfWaiting,
  Different,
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
      <ActionBar />
    </main>
  );
}
