import { ActionBar, Approach, Cohort, CostOfWaiting, Hero, Problem, Testimonials } from "@/components/Sections";

export default function Home() {
  return (
    <main id="top">
      <Hero />
      <Problem />
      <CostOfWaiting />
      <Approach />
      <Testimonials />
      <Cohort />
      <ActionBar />
    </main>
  );
}
