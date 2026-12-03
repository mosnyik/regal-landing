import { ActionBar, Approach, Cohort, Hero, Testimonials } from "@/components/Sections";

export default function Home() {
  return (
    <main id="top">
      <Hero />
      <Approach />
      <Testimonials />
      <Cohort />
      <ActionBar />
    </main>
  );
}
