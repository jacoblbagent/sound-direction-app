import React, { useRef, useEffect } from 'react';

interface Word {
  text: string;
  index: number;
}

interface WordDisplayProps {
  words: Word[];
  currentWordIndex: number;
  isListening: boolean;
}

const MAX_VISIBLE_WORDS = 60;

const WordDisplay: React.FC<WordDisplayProps> = ({ words, currentWordIndex, isListening }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to keep current word visible
  useEffect(() => {
    if (currentWordIndex >= 0 && scrollRef.current) {
      const currentEl = scrollRef.current.querySelector(`[data-word-idx="${currentWordIndex}"]`);
      if (currentEl) {
        currentEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
  }, [currentWordIndex]);

  // Show recent words
  const visibleWords = words.slice(-MAX_VISIBLE_WORDS);
  const offset = Math.max(0, words.length - MAX_VISIBLE_WORDS);

  if (words.length === 0) {
    return (
      <div className="word-display">
        <div className="word-display-empty">
          {isListening ? (
            <>
              <div className="listening-pulse">
                <span className="pulse-dot" />
                <span className="pulse-dot" />
                <span className="pulse-dot" />
              </div>
              <p>Listening... start speaking</p>
            </>
          ) : (
            <p>Press <strong>Start</strong> and begin speaking</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="word-display">
      <div className="word-display-header">
        <span className="word-count">{words.length} words</span>
      </div>
      <div className="word-scroll" ref={scrollRef}>
        <div className="word-stream">
          {visibleWords.map((word, i) => {
            const actualIndex = offset + i;
            const isCurrent = actualIndex === currentWordIndex;
            const isRecent = actualIndex > currentWordIndex - 3 && actualIndex <= currentWordIndex;
            const distance = currentWordIndex - actualIndex;

            let className = 'word-item';
            if (isCurrent) className += ' word-current';
            else if (isRecent && distance > 0) className += ' word-recent';

            return (
              <span
                key={actualIndex}
                className={className}
                data-word-idx={actualIndex}
                style={
                  isCurrent
                    ? { '--word-scale': 1 + 0.3 * (word.text.length > 8 ? 0.5 : 1) } as React.CSSProperties
                    : undefined
                }
              >
                {word.text}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default WordDisplay;