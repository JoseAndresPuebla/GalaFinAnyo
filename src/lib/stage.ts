import type { Category, EntryItem, Gala } from '../types/gala';

export type StageSlide =
  | { type: 'cover'; id: string }
  | {
      type: 'category-intro';
      id: string;
      categoryIndex: number;
      category: Category;
    }
  | {
      type: 'mention-reveal';
      id: string;
      categoryIndex: number;
      category: Category;
      mentionIndex: number;
      mention: EntryItem;
    }
  | {
      type: 'nominee-reveal';
      id: string;
      categoryIndex: number;
      category: Category;
      nomineeIndex: number;
      nominee: EntryItem;
    }
  | {
      type: 'suspense';
      id: string;
      categoryIndex: number;
      category: Category;
    }
  | {
      type: 'winner-reveal';
      id: string;
      categoryIndex: number;
      category: Category;
      winner: EntryItem;
    }
  | { type: 'summary'; id: string };

/**
 * Builds the strict awards ceremony sequence:
 * Cover -> For each category: Category Intro -> Honorable Mentions (1 by 1) ->
 * Nominees (1 by 1) -> All Nominees Suspense -> Winner Reveal -> Final Summary.
 */
export function buildStageSlides(gala: Gala): StageSlide[] {
  const slides: StageSlide[] = [{ type: 'cover', id: 'cover' }];

  gala.categories.forEach((category, categoryIndex) => {
    slides.push({
      type: 'category-intro',
      id: `cat-${category.id}-intro`,
      categoryIndex,
      category,
    });

    category.honorableMentions.forEach((mention, mentionIndex) => {
      slides.push({
        type: 'mention-reveal',
        id: `cat-${category.id}-mention-${mention.id}`,
        categoryIndex,
        category,
        mentionIndex,
        mention,
      });
    });

    category.nominees.forEach((nominee, nomineeIndex) => {
      slides.push({
        type: 'nominee-reveal',
        id: `cat-${category.id}-nominee-${nominee.id}`,
        categoryIndex,
        category,
        nomineeIndex,
        nominee,
      });
    });

    slides.push({
      type: 'suspense',
      id: `cat-${category.id}-suspense`,
      categoryIndex,
      category,
    });

    const winner =
      category.nominees.find((n) => n.id === category.winnerId) ??
      category.nominees[0];

    if (winner) {
      slides.push({
        type: 'winner-reveal',
        id: `cat-${category.id}-winner-${winner.id}`,
        categoryIndex,
        category,
        winner,
      });
    }
  });

  slides.push({ type: 'summary', id: 'summary' });
  return slides;
}

export function getNextActionLabel(
  current: StageSlide,
  next: StageSlide | undefined
): string {
  if (!next) return 'Finalizar';
  if (current.type === 'cover') return 'Comenzar la Gala';

  switch (next.type) {
    case 'category-intro':
      return next.categoryIndex === 0
        ? 'Primera categoría'
        : 'Siguiente categoría';
    case 'mention-reveal':
      return next.mentionIndex === 0
        ? 'Menciones honoríficas'
        : 'Siguiente mención';
    case 'nominee-reveal':
      return next.nomineeIndex === 0
        ? 'Ver nominados'
        : 'Siguiente nominado';
    case 'suspense':
      return 'Ver todos los nominados';
    case 'winner-reveal':
      return 'Revelar ganador';
    case 'summary':
      return 'Ver palmarés final';
    default:
      return 'Siguiente';
  }
}
