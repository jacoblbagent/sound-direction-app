import { useState, useRef, useCallback, useEffect } from 'react';

interface Word {
  text: string;
  index: number;
}

interface UseSpeechRecognitionReturn {
  transcript: Word[];
  isListening: boolean;
  isSupported: boolean;
  currentWordIndex: number;
  error: string | null;
  startListening: () => void;
  stopListening: () => void;
  resetTranscript: () => void;
}

export function useSpeechRecognition(): UseSpeechRecognitionReturn {
  const [transcript, setTranscript] = useState<Word[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const wordIndexRef = useRef(0);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript([]);
    setCurrentWordIndex(-1);
    wordIndexRef.current = 0;
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError('Speech recognition not supported in this browser.');
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
    };

    recognition.onresult = (event: any) => {
      let interimWords: string[] = [];
      let finalWords: string[] = [];

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript.trim();

        if (result.isFinal) {
          const words = text.split(/\s+/).filter(Boolean);
          finalWords.push(...words);
        } else {
          const words = text.split(/\s+/).filter(Boolean);
          interimWords.push(...words);
        }
      }

      setTranscript(prev => {
        const updated = [...prev];
        const newWordIndex = wordIndexRef.current;

        // Add final words
        for (const word of finalWords) {
          updated.push({ text: word, index: newWordIndex + updated.length });
        }

        // Set current word index to the last interim word or last final word
        if (interimWords.length > 0) {
          // The current word being spoken is the last interim word
          const currentIdx = updated.length + interimWords.length - 1;
          setCurrentWordIndex(currentIdx);
        } else if (finalWords.length > 0) {
          // If all words are final, current is the last one
          setCurrentWordIndex(updated.length - 1);
        }

        return updated;
      });
    };

    recognition.onerror = (event: any) => {
      if (event.error !== 'no-speech') {
        setError(`Error: ${event.error}`);
        setIsListening(false);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  return {
    transcript,
    isListening,
    isSupported,
    currentWordIndex,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
}