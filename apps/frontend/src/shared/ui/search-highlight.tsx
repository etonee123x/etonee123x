/** Splits text into highlighted and plain graphemes using the search's case-insensitive matching. */
const getSearchHighlightParts = (text: string, query: string) => {
  const normalizedText = text.toLowerCase();
  // Post excerpts collapse whitespace, while file names and paths retain it.
  const rawQuery = query.toLowerCase();
  const normalizedQuery = normalizedText.includes(rawQuery) ? rawQuery : rawQuery.replaceAll(/\s+/g, ' ');
  const parts: Array<{ text: string; matched: boolean }> = [];
  let matchStart = normalizedQuery ? normalizedText.indexOf(normalizedQuery) : -1;
  let matchEnd = matchStart + normalizedQuery.length;
  let offset = 0;

  // Lowercasing can expand a grapheme, so offsets must be tracked separately from the original text.
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)) {
    const nextOffset = offset + segment.toLowerCase().length;
    const matched = matchStart !== -1 && offset < matchEnd && nextOffset > matchStart;
    const previous = parts.at(-1);
    if (previous?.matched === matched) {
      previous.text += segment;
    } else {
      parts.push({ text: segment, matched });
    }

    if (matched && nextOffset >= matchEnd) {
      matchStart = normalizedText.indexOf(normalizedQuery, matchEnd);
      matchEnd = matchStart + normalizedQuery.length;
    }
    offset = nextOffset;
  }

  return parts;
};

/** Highlights search matches consistently in post and content results. */
export const SearchHighlight = ({ text, query }: { text: string; query: string }) => {
  return getSearchHighlightParts(text, query).map((part, index) => {
    return part.matched ? (
      <mark className="bg-primary text-primary-foreground" key={index}>
        {part.text}
      </mark>
    ) : (
      part.text
    );
  });
};
