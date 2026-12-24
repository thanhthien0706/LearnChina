import { Home } from "@/components/Home";
import { sessions } from "@/lib/course";

export default function Page() {
  return <Home sessions={sessions.map(({ id, title, stage }) => ({ id, title, stage }))} />;
}
