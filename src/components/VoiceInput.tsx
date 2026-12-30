import MicIcon from '@mui/icons-material/Mic';
import { IconButton } from '@mui/material';
import { useEffect, useMemo } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const getSpeechRecognitionCtor = (): SpeechRecognitionCtor | undefined => {
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

interface VoiceInputProps {
  setQ: (q: string) => void;
  setInterimTranscript: (transcript: string) => void;
  voiceInput: boolean;
  setVoiceInput: (active: boolean) => void;
}

export default function VoiceInput({ setQ, setInterimTranscript, voiceInput, setVoiceInput }: VoiceInputProps) {
  const recognition = useMemo<SpeechRecognitionLike | null>(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return null;
    const instance = new Ctor();
    instance.continuous = true;
    instance.interimResults = true;
    return instance;
  }, []);

  useEffect(() => {
    if (!recognition) return;

    recognition.onstart = () => {
      setVoiceInput(true);
    };

    recognition.onend = () => {
      setVoiceInput(false);
      setInterimTranscript('');
    };

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (!result) continue;
        const transcript = result[0]?.transcript ?? '';
        if (result.isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript) {
        recognition.stop();
        setQ(finalTranscript);
        setInterimTranscript('');
      } else if (interimTranscript) {
        setInterimTranscript(`${interimTranscript}...`);
      }
    };

    return () => {
      recognition.onstart = null;
      recognition.onend = null;
      recognition.onresult = null;
    };
  }, [recognition, setQ, setInterimTranscript, setVoiceInput]);

  useEffect(() => {
    if (!voiceInput) {
      recognition?.stop();
    }
  }, [voiceInput, recognition]);

  const toggleRecording = () => {
    if (!recognition) return;
    if (voiceInput) {
      setVoiceInput(false);
      recognition.stop();
      return;
    }
    try {
      recognition.start();
    } catch {
      setVoiceInput(false);
    }
  };

  return (
    <IconButton aria-label="voice" size="small" onClick={toggleRecording} disabled={!recognition}>
      <MicIcon />
    </IconButton>
  );
}
