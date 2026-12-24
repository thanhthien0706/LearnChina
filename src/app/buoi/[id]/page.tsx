import { notFound } from "next/navigation";
import { SessionView } from "@/components/SessionView";
import { lessons, lessonsReviewedBy, sectionsFor, sessions } from "@/lib/course";

export const dynamicParams = false;
export const generateStaticParams = () => sessions.map((s) => ({ id: String(s.id) }));

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = sessions.find((s) => String(s.id) === id);
  if (!session) notFound();
  const all = session.lesson ? lessons[session.lesson - 1].sections : [];
  return (
    <SessionView
      key={session.id}
      session={session}
      sections={sectionsFor(session).map((section) => ({ section, index: all.indexOf(section) }))}
      reviewed={session.lesson ? [] : lessonsReviewedBy(session)}
      tables={lessons.slice(0, 5).flatMap((l) => l.sections.filter((s) => s.type === "table"))}
    />
  );
}
