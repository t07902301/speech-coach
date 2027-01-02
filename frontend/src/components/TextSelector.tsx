export interface CharacterTimestamp {
  text: string;
  start: number;
  end: number;
}

export interface SelectedRange {
  start: number;
  end: number;
  text: string;
}

export interface TextSelectorProps {
  timestamps: CharacterTimestamp[];
  onRangeSelected: (range: SelectedRange) => void;
}

// KMP Implementation
const getFirstMatchIndex = (text: string, pattern: string): number => {
  if (!pattern) return 0;

  const lps: number[] = new Array(pattern.length).fill(0);
  let prevLPS = 0;
  let i = 1;

  while (i < pattern.length) {
    if (pattern[i] === pattern[prevLPS]) {
      lps[i++] = ++prevLPS;
    } else if (prevLPS === 0) {
      lps[i++] = 0;
    } else {
      prevLPS = lps[prevLPS - 1] ?? 0;
    }
  }

  i = 0;
  let j = 0;

  while (i < text.length) {
    if (text[i] === pattern[j]) {
      i++;
      j++;
    } else if (j === 0) {
      i++;
    } else {
      j = lps[j - 1] ?? 0;
    }

    if (j === pattern.length) return i - pattern.length;
  }

  return -1;
};
/**
 * Renders text built from character-level timestamps and reports the timing range
 * of any substring highlighted by the user.
 *
 * On `onMouseUp`, reads the active `window.getSelection()`, ignores empty or
 * whitespace-only selections, finds the first match in the joined text using the
 * KMP algorithm (`getFirstMatchIndex`), and invokes `onRangeSelected` with
 * `{ start, end, text }` mapped from the matching character timestamps.
 *
 * Note: Duplicate substrings always resolve to their first occurrence in
 * `timestamps` rather than the specific instance highlighted.
 *
 * @param props.timestamps - Ordered character entries with `text`, `start`, and `end`.
 * @param props.onRangeSelected - Callback receiving the matched range and selected text.
 */
function TextSelector({ timestamps, onRangeSelected }: TextSelectorProps): React.JSX.Element {
  // Combine individual character objects back into a cohesive string
  const fullSentence = timestamps.map((item) => item.text).join('');

  const handleTextSelection = (): void => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const textString = selection.toString();
    if (!textString.trim()) return;

    const matchIndex = getFirstMatchIndex(fullSentence, textString);
    const endIndex = matchIndex + textString.length - 1;

    if (
      matchIndex !== -1 &&
      timestamps[matchIndex] !== undefined &&
      timestamps[endIndex] !== undefined
    ) {
      onRangeSelected({
        start: timestamps[matchIndex].start,
        end: timestamps[endIndex].end,
        text: textString,
      });
    }
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
      <h4>Highlight any part of the text below with your mouse:</h4>
      <p
        onMouseUp={handleTextSelection}
        style={{
          fontSize: '24px',
          userSelect: 'text',
          cursor: 'text',
          backgroundColor: '#f9f9f9',
          padding: '10px',
          borderRadius: '4px',
          display: 'inline-block',
        }}
      >
        {fullSentence}
      </p>
    </div>
  );
}

export default TextSelector;