import { useState, useRef, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Mic, MicOff, Send, Volume2, VolumeX, Loader2 } from 'lucide-react';
import { useVoiceRecognition } from '@/hooks/useVoiceRecognition';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { useLegalChat } from '@/hooks/useLegalChat';
import { useAppStore } from '@/stores/appStore';
import type { ChatMessage } from '@/types';
import { useToast } from '@/hooks/use-toast';

interface VoiceAssistantProps {
  documentText: string;
}

export const VoiceAssistant = ({ documentText }: VoiceAssistantProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { speechEnabled, setSpeechEnabled } = useAppStore();

  const { sendMessage, isLoading } = useLegalChat();
  const { speak, stop, isSpeaking, isSupported: ttsSupported } = useTextToSpeech();

  const handleTranscript = async (text: string) => {
    console.log('Voice input:', text);
    await handleSendMessage(text);
  };

  const { isSupported: voiceSupported, isVoiceRecording, interimTranscript, startRecording, stopRecording } = 
    useVoiceRecognition(voiceEnabled ? handleTranscript : () => {});

  const handleVoiceToggle = () => {
    if (isVoiceRecording) {
      stopRecording();
    } else {
      if (!voiceSupported) {
        toast({
          title: 'Voice not supported',
          description: 'Your browser does not support voice recognition',
          variant: 'destructive',
        });
        return;
      }
      if (!voiceEnabled) {
        toast({
          title: 'Voice disabled',
          description: 'Enable voice input to use speech-to-text',
          variant: 'destructive',
        });
        return;
      }
      startRecording();
    }
  };

  const toggleVoiceEnabled = () => {
    if (isVoiceRecording) {
      stopRecording();
    }
    setVoiceEnabled(!voiceEnabled);
    
    toast({
      title: !voiceEnabled ? 'Voice Input Enabled' : 'Voice Input Disabled',
      description: !voiceEnabled ? 'Speech-to-text is now active' : 'Speech-to-text is now off',
    });
  };

  const toggleSpeechEnabled = () => {
    console.log('Toggling speech, current state:', speechEnabled);
    if (isSpeaking) {
      stop();
    }
    const newState = !speechEnabled;
    console.log('Setting speech to:', newState);
    setSpeechEnabled(newState);
    
    toast({
      title: newState ? 'Speech Output Enabled' : 'Speech Output Disabled',
      description: newState ? 'Text-to-speech is now active' : 'Text-to-speech is now off',
    });
  };

  // Check voice support on mount
  useEffect(() => {
    console.log('Voice support check:', {
      speechRecognition: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
      speechSynthesis: 'speechSynthesis' in window,
      https: window.location.protocol === 'https:' || window.location.hostname === 'localhost'
    });

    // Request microphone permission if needed
    if (voiceSupported && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => console.log('Microphone permission granted'))
        .catch(err => console.log('Microphone permission denied:', err));
    }
  }, [voiceSupported]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');

    const chatHistory = [...messages, userMessage].map(m => ({
      role: m.role,
      content: m.content,
    }));

    const reply = await sendMessage(chatHistory, documentText);

    if (reply) {
      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: reply,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
      
      // Auto-speak the response only if speech is enabled
      if (ttsSupported && speechEnabled) {
        speak(reply);
      }
    } else {
      toast({
        title: 'Failed to get response',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  const handleSpeakToggle = (message: ChatMessage) => {
    if (isSpeaking) {
      stop();
    } else if (speechEnabled) {
      speak(message.content);
    } else {
      toast({
        title: 'Speech Output Disabled',
        description: 'Enable speech output to hear messages',
        variant: 'destructive',
      });
    }
  };

  return (
    <Card className="glass-effect p-6 h-[600px] flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Mic className="w-5 h-5 text-primary" />
          Voice Assistant
        </h3>
        <div className="flex items-center gap-2">
          {voiceSupported && (
            <Button
              variant={voiceEnabled ? "default" : "outline"}
              size="sm"
              onClick={toggleVoiceEnabled}
              className="text-xs"
              title="Toggle speech-to-text (voice input)"
            >
              {voiceEnabled ? (
                <>
                  <Mic className="w-3 h-3 mr-1" />
                  Input ON
                </>
              ) : (
                <>
                  <MicOff className="w-3 h-3 mr-1" />
                  Input OFF
                </>
              )}
            </Button>
          )}
          {ttsSupported && (
            <Button
              variant={speechEnabled ? "default" : "outline"}
              size="sm"
              onClick={toggleSpeechEnabled}
              className="text-xs"
              title="Toggle text-to-speech (voice output)"
            >
              {speechEnabled ? (
                <>
                  <Volume2 className="w-3 h-3 mr-1" />
                  Output ON
                </>
              ) : (
                <>
                  <VolumeX className="w-3 h-3 mr-1" />
                  Output OFF
                </>
              )}
            </Button>
          )}
          {!voiceSupported && !ttsSupported && (
            <p className="text-xs text-muted-foreground">Voice features not available</p>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-muted-foreground">
              <Volume2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">Ask questions about your document</p>
              <p className="text-xs mt-1">Use voice or type your questions</p>
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`
                max-w-[80%] rounded-lg p-3 text-sm
                ${message.role === 'user' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-muted'
                }
              `}
            >
              <p>{message.content}</p>
              {message.role === 'assistant' && ttsSupported && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 h-6 px-2 text-xs"
                  onClick={() => handleSpeakToggle(message)}
                  disabled={!speechEnabled}
                  title={!speechEnabled ? 'Speech output is disabled' : 'Speak this response'}
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="w-3 h-3 mr-1" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3 mr-1" />
                      Speak
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-lg p-3 flex items-center gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Speech-to-Text Display */}
      {isVoiceRecording && interimTranscript && (
        <div className="bg-muted/50 rounded-lg p-3 mb-2 border-l-4 border-primary">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Mic className="w-4 h-4 animate-pulse" />
            <span>Listening...</span>
          </div>
          <p className="text-sm mt-1 italic">"{interimTranscript}"</p>
        </div>
      )}

      {/* Input */}
      <div className="flex gap-2">
        {voiceSupported && (
          <Button
            variant={isVoiceRecording ? 'destructive' : voiceEnabled ? 'outline' : 'secondary'}
            size="icon"
            onClick={handleVoiceToggle}
            disabled={isLoading || !voiceEnabled}
            className={isVoiceRecording ? 'recording-pulse' : !voiceEnabled ? 'opacity-50' : ''}
            title={!voiceEnabled ? 'Voice is disabled' : isVoiceRecording ? 'Stop recording' : 'Start voice input'}
          >
            {isVoiceRecording ? (
              <>
                <MicOff className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-ping"></span>
              </>
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </Button>
        )}

        {isVoiceRecording && voiceEnabled && (
          <Button
            variant="outline"
            size="sm"
            onClick={stopRecording}
            className="text-xs"
          >
            Stop
          </Button>
        )}

        <Input
          placeholder="Ask about the document..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSendMessage(inputText);
            }
          }}
          disabled={isLoading || isVoiceRecording}
          className="flex-1"
        />

        <Button
          onClick={() => handleSendMessage(inputText)}
          disabled={!inputText.trim() || isLoading}
          size="icon"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
};
