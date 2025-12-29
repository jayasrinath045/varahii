import { useState, useCallback, useEffect, useRef } from 'react';
import { useAppStore } from '@/stores/appStore';

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

export const useVoiceRecognition = (onTranscript: (text: string) => void) => {
  const [isSupported, setIsSupported] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const { isVoiceRecording, setIsVoiceRecording } = useAppStore();
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      setIsSupported(true);
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
        let finalTranscript = '';
        let interimTranscriptText = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0].transcript;
          
          if (result.isFinal) {
            finalTranscript += transcript + ' ';
            console.log('Final transcript:', transcript);
          } else {
            interimTranscriptText += transcript;
            console.log('Interim transcript:', transcript);
          }
        }

        if (finalTranscript.trim()) {
          onTranscript(finalTranscript.trim());
        }
        
        setInterimTranscript(interimTranscriptText);
      };

      recognitionRef.current.onerror = (event: Event) => {
        console.error('Speech recognition error:', event);
        setIsVoiceRecording(false);
        setInterimTranscript('');
      };

      recognitionRef.current.onend = () => {
        console.log('Speech recognition ended');
        setIsVoiceRecording(false);
        setInterimTranscript('');
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [onTranscript, setIsVoiceRecording]);

  const startRecording = useCallback(() => {
    if (recognitionRef.current && !isVoiceRecording) {
      try {
        recognitionRef.current.start();
        setIsVoiceRecording(true);
      } catch (error) {
        console.error('Failed to start recording:', error);
      }
    }
  }, [isVoiceRecording, setIsVoiceRecording]);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current && isVoiceRecording) {
      recognitionRef.current.stop();
      setIsVoiceRecording(false);
    }
  }, [isVoiceRecording, setIsVoiceRecording]);

  return { isSupported, isVoiceRecording, interimTranscript, startRecording, stopRecording };
};
