import { useState, useRef, useCallback, useEffect } from 'react';

interface DirectionState {
  angle: number;        // 0-360 degrees — 0 = front, 90 = right, 180 = back, 270 = left
  panValue: number;     // -1 (left) to 1 (right)
  energy: number;       // 0-1 overall energy level
  isStereo: boolean;    // whether stereo input was detected
}

interface UseDirectionAnalyzerReturn {
  direction: DirectionState;
  isActive: boolean;
  error: string | null;
  startAnalyzing: () => void;
  stopAnalyzing: () => void;
}

export function useDirectionAnalyzer(): UseDirectionAnalyzerReturn {
  const [direction, setDirection] = useState<DirectionState>({
    angle: 0,
    panValue: 0,
    energy: 0,
    isStereo: false,
  });
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number>(0);

  const startAnalyzing = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      sourceRef.current = source;

      // Check if the stream has stereo channels
      const trackSettings = stream.getAudioTracks()[0]?.getSettings();
      const channelCount = trackSettings?.channelCount || 1;
      const isStereo = channelCount >= 2;

      // Create analyser for overall energy
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      // For stereo direction, use a ChannelSplitterNode
      let splitter: ChannelSplitterNode | null = null;
      let leftAnalyser: AnalyserNode | null = null;
      let rightAnalyser: AnalyserNode | null = null;

      if (isStereo && audioContext.destination.channelCount >= 2) {
        splitter = audioContext.createChannelSplitter(2);
        source.connect(splitter);

        leftAnalyser = audioContext.createAnalyser();
        leftAnalyser.fftSize = 64;
        splitter.connect(leftAnalyser, 0);

        rightAnalyser = audioContext.createAnalyser();
        rightAnalyser.fftSize = 64;
        splitter.connect(rightAnalyser, 0);
      }

      setDirection(prev => ({ ...prev, isStereo }));
      setIsActive(true);
      setError(null);

      // Animation loop for direction analysis
      const analyze = () => {
        if (!analyser) return;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(dataArray);

        // Overall energy (0-1)
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        const energy = Math.min(1, avg / 128);

        let panValue = 0;

        if (isStereo && leftAnalyser && rightAnalyser) {
          const leftData = new Uint8Array(leftAnalyser.frequencyBinCount);
          const rightData = new Uint8Array(rightAnalyser.frequencyBinCount);
          leftAnalyser.getByteFrequencyData(leftData);
          rightAnalyser.getByteFrequencyData(rightData);

          const leftAvg = leftData.reduce((a, b) => a + b, 0) / leftData.length;
          const rightAvg = rightData.reduce((a, b) => a + b, 0) / rightData.length;
          const total = leftAvg + rightAvg;

          if (total > 0) {
            panValue = (rightAvg - leftAvg) / total; // -1 (left) to 1 (right)
            panValue = Math.max(-1, Math.min(1, panValue));
          }
        } else {
          // Mono input: simulate direction from frequency distribution
          // Low freqs => center-ish, high freqs => shift based on spectral centroid
          const lowFreq = dataArray.slice(0, Math.floor(dataArray.length / 3)).reduce((a, b) => a + b, 0);
          const highFreq = dataArray.slice(Math.floor(dataArray.length * 2 / 3)).reduce((a, b) => a + b, 0);
          const spectralSum = lowFreq + highFreq;

          if (spectralSum > 0 && energy > 0.05) {
            // Map spectral tilt to subtle pan (-0.5 to 0.5 for mono)
            panValue = ((highFreq - lowFreq) / spectralSum) * 0.5;
          } else {
            panValue = 0;
          }
        }

        // Convert pan to angle: -1 = 270° (left), 0 = 0° (front), 1 = 90° (right)
        // With smoothing
        const targetAngle = panValue * 90;
        setDirection(prev => {
          const smoothedAngle = prev.angle * 0.7 + targetAngle * 0.3;
          return {
            ...prev,
            angle: smoothedAngle,
            panValue,
            energy: prev.energy * 0.6 + energy * 0.4,
          };
        });

        animFrameRef.current = requestAnimationFrame(analyze);
      };

      analyze();
    } catch (err: any) {
      setError(err.message || 'Failed to access microphone');
      setIsActive(false);
    }
  }, []);

  const stopAnalyzing = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    sourceRef.current = null;
    analyserRef.current = null;
    setIsActive(false);
    setDirection({ angle: 0, panValue: 0, energy: 0, isStereo: false });
  }, []);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return { direction, isActive, error, startAnalyzing, stopAnalyzing };
}