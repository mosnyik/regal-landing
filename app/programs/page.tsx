import type { Metadata } from "next";
import { ActionBar, Cohort, Curriculum, Instructor, WhoItsFor } from "@/components/Sections";

export const metadata: Metadata = {
  title: "Programs | Regal Cyber Academy",
  description:
    "What you will learn on the Regal Cyber Academy GRC program, who it is for, your lead instructor and the next cohort.",
  alternates: { canonical: "/programs" },
};

export default function ProgramsPage() {
  return (
    <main id="top">
      <Curriculum as="h1" />
      <WhoItsFor />
      <Instructor />
      <Cohort />
      <ActionBar />
    </main>
  );
}
