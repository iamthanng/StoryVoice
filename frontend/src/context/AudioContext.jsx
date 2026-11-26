import React, { createContext, useState, useRef } from 'react';

export const AudioContext = createContext();

export const AudioProvider = ({ children }) => {
  const [currentAudio, setCurrentAudio] = useState(null);
  // currentAudio: { src, title, storyTitle, chapterId, storyId, voiceName, isVipAudio, timestampsJson, alignment }
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const audioRef = useRef(null);

  const playAudio = (audioInfo) => {
    setCurrentAudio(audioInfo);
  };

  const stopAudio = () => {
    setCurrentAudio(null);
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const seekTo = (time) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const changePlaybackRate = (rate) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  return (
    <AudioContext.Provider
      value={{
        currentAudio,
        playAudio,
        stopAudio,
        isPlaying,
        setIsPlaying,
        currentTime,
        setCurrentTime,
        duration,
        setDuration,
        playbackRate,
        changePlaybackRate,
        seekTo,
        audioRef,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
};
