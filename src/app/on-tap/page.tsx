import { ReviewDeck } from "@/components/ReviewDeck";
import { allCards } from "@/lib/course";

export default function Page() {
  return <ReviewDeck cards={[...allCards.values()]} />;
}
