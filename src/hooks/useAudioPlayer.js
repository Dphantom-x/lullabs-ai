import { useState, useRef, useEffect, useCallback } from 'react';

export function useAudioPlayer(audioUrl, options = {}) {
  const { fadeStartTime, onComplete } = options;
  const audioRef = useRef(null);
  const fadeIntervalRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!audioUrl) return;

    const audio = new Audio();
    audioRef.current = audio;

    audio.addEventListener('loadedmetadata', () => {
      setDuration(audio.duration);
    });

    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime);
    });

    audio.addEventListener('ended', () => {
      setIsPlaying(false);
      onComplete?.();
    });

    audio.addEventListener('error', (e) => {
      console.warn('[AudioPlayer] Failed to load audio URL:', audioUrl, e);
    });

    audio.src = audioUrl;

    return () => {
      audio.pause();
      audio.src = '';
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
    };
  }, [audioUrl, onComplete]);

  // Volume fade effect
  useEffect(() => {
    if (!fadeStartTime || !isPlaying || !audioRef.current) return;

    if (currentTime >= fadeStartTime && !fadeIntervalRef.current) {
      const audio = audioRef.current;
      const remainingTime = duration - fadeStartTime;
      const fadeSteps = 30;
      const stepInterval = (remainingTime * 1000) / fadeSteps;
      const volumeStep = audio.volume / fadeSteps;

      fadeIntervalRef.current = setInterval(() => {
        if (audio.volume > volumeStep) {
          audio.volume = Math.max(0, audio.volume - volumeStep);
        } else {
          audio.volume = 0;
          clearInterval(fadeIntervalRef.current);
          fadeIntervalRef.current = null;
        }
      }, stepInterval);
    }
  }, [currentTime, fadeStartTime, isPlaying, duration]);

  const play = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = 1;
    audioRef.current.play()
      .then(() => {
        console.log('[AudioPlayer] Playback started');
        setIsPlaying(true);
      })
      .catch((err) => {
        console.warn('[AudioPlayer] Play failed:', err.message);
        // Try loading and playing again
        audioRef.current.load();
        audioRef.current.play()
          .then(() => setIsPlaying(true))
          .catch((err2) => console.error('[AudioPlayer] Retry failed:', err2.message));
      });
    setIsPlaying(true);
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
    setIsPlaying(false);
  }, []);

  const toggle = useCallback(() => {
    isPlaying ? pause() : play();
  }, [isPlaying, play, pause]);

  const restart = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = 0;
    audioRef.current.volume = 1;
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
    play();
  }, [play]);

  const seekTo = useCallback((time) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = time;
  }, []);

  return {
    isPlaying,
    currentTime,
    duration,
    play,
    pause,
    toggle,
    restart,
    seekTo,
    audioRef
  };
}
