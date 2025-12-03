import React, { useEffect, useRef, useState } from 'react';

// PCM Decoding utilities based on Google GenAI guidelines
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

interface AudioPlayerProps {
  base64Audio: string | null;
  onFinished?: () => void;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ base64Audio, onFinished }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    if (base64Audio) {
      playAudio(base64Audio);
    }
    return () => stopAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base64Audio]);

  const stopAudio = () => {
    if (sourceRef.current) {
      try {
        sourceRef.current.stop();
      } catch (e) {
        // ignore if already stopped
      }
      sourceRef.current = null;
    }
    setIsPlaying(false);
  };

  const playAudio = async (b64: string) => {
    stopAudio();
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      
      const ctx = audioContextRef.current;
      if(ctx.state === 'suspended') {
        await ctx.resume();
      }

      setIsPlaying(true);
      
      const audioBuffer = await decodeAudioData(
        decode(b64),
        ctx,
        24000,
        1
      );

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => {
        setIsPlaying(false);
        if (onFinished) onFinished();
      };
      source.start();
      sourceRef.current = source;

    } catch (err) {
      console.error("Audio playback error:", err);
      setIsPlaying(false);
    }
  };

  if (!base64Audio) return null;

  return (
    <div className="flex items-center space-x-2 bg-emerald-100 px-3 py-1 rounded-full text-xs text-emerald-800 font-medium">
      {isPlaying ? (
        <>
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
          <span>Ouvindo...</span>
          <button onClick={stopAudio} className="ml-2 hover:text-emerald-950 underline">Parar</button>
        </>
      ) : (
        <button onClick={() => playAudio(base64Audio)} className="flex items-center hover:text-emerald-950">
           <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
           Ouvir novamente
        </button>
      )}
    </div>
  );
};

export default AudioPlayer;