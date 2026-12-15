import { evidence } from './evidence';
import { exactBlank } from './wording';
import { usable } from './facts';
import type { DraftCard } from './index';

export function previewDraft(card: DraftCard, lines: string[]) {
  const quote = card.quote ?? evidence(card, lines);
  const blank = quote && !card.front.includes('_____') ? exactBlank(quote, card.back) : undefined;
  const alternate: DraftCard | undefined =
    blank && usable(blank) ? { ...blank, source: card.source } : undefined;
  return { card, quote, alternate };
}
export type PreviewDraft = ReturnType<typeof previewDraft>;
export function swapWording(item: PreviewDraft): PreviewDraft {
  return item.alternate ? { ...item, card: item.alternate, alternate: item.card } : item;
}
