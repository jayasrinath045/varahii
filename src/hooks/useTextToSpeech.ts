import { useCallback, useRef } from 'react';
import { useAppStore } from '@/stores/appStore';

export const useTextToSpeech = () => {
  const { isSpeaking, setIsSpeaking } = useAppStore();
  const speechQueue = useRef<string[]>([]);
  const isProcessingQueue = useRef(false);

  const processQueue = useCallback(() => {
    if (isProcessingQueue.current || speechQueue.current.length === 0) {
      return;
    }

    isProcessingQueue.current = true;
    const text = speechQueue.current.shift()!;

    if (!('speechSynthesis' in window)) {
      console.error('Text-to-speech not supported');
      isProcessingQueue.current = false;
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    utterance.pitch = 1;

    utterance.onstart = () => {
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      isProcessingQueue.current = false;
      // Process next item in queue after a short delay
      setTimeout(() => processQueue(), 100);
    };

    utterance.onerror = (event) => {
      console.log('Speech synthesis event:', event.error);
      // Don't log as error for 'interrupted' - this is normal when stopping speech
      if (event.error !== 'interrupted') {
        console.error('Speech synthesis error:', event);
      }
      setIsSpeaking(false);
      isProcessingQueue.current = false;
      // Continue with next item even if one fails
      setTimeout(() => processQueue(), 100);
    };

    window.speechSynthesis.speak(utterance);
  }, [setIsSpeaking]);

  const speak = useCallback((text: string, lang = 'en-US') => {
    speechQueue.current.push(text);
    if (!isProcessingQueue.current) {
      processQueue();
    }
  }, [processQueue]);

  const stop = useCallback(() => {
    if ('speechSynthesis' in window) {
      // Clear the queue first
      speechQueue.current = [];
      // Cancel current speech
      window.speechSynthesis.cancel();
      // Reset states
      setIsSpeaking(false);
      isProcessingQueue.current = false;
    }
  }, [setIsSpeaking]);

  return { speak, stop, isSpeaking, isSupported: 'speechSynthesis' in window };
};
