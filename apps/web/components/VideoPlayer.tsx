'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  Settings, RotateCcw, RotateCw, ChevronDown
} from 'lucide-react';

type Quality = 'auto' | '1080p' | '720p' | '480p' | '360p';

interface VideoPlayerProps {
  streamUrl: string;         // CloudFront signed HLS URL
  title?: string;
  poster?: string;
  onProgressUpdate?: (watchedSeconds: number, totalSeconds: number) => void;
  initialTime?: number;      // Resume from this position (seconds)
  onQualityChange?: (quality: Quality) => void;
}

export default function VideoPlayer({
  streamUrl,
  title,
  poster,
  onProgressUpdate,
  initialTime = 0,
  onQualityChange,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [quality, setQuality] = useState<Quality>('auto');
  const [availableQualities, setAvailableQualities] = useState<Quality[]>(['auto']);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [buffered, setBuffered] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // ── Initialize HLS.js ────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamUrl) return;

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 90,
      });

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        setIsLoading(false);
        // Extract quality levels
        const levels = data.levels.map((level) => {
          if (level.height >= 1080) return '1080p';
          if (level.height >= 720) return '720p';
          if (level.height >= 480) return '480p';
          return '360p';
        }) as Quality[];
        setAvailableQualities(['auto', ...new Set(levels)]);

        // Resume from saved position
        if (initialTime > 0) {
          video.currentTime = initialTime;
        }
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          console.error('[HLS] Fatal error:', data.type, data.details);
          hls.destroy();
        }
      });

      hlsRef.current = hls;
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari native HLS
      video.src = streamUrl;
      video.addEventListener('loadedmetadata', () => {
        setIsLoading(false);
        if (initialTime > 0) video.currentTime = initialTime;
      });
    }

    return () => {
      hlsRef.current?.destroy();
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
  }, [streamUrl, initialTime]);

  // ── Progress reporting (every 30 seconds) ────────────────
  useEffect(() => {
    if (!onProgressUpdate) return;

    progressIntervalRef.current = setInterval(() => {
      const video = videoRef.current;
      if (video && isPlaying) {
        onProgressUpdate(Math.floor(video.currentTime), Math.floor(video.duration || 0));
      }
    }, 30000);

    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
  }, [isPlaying, onProgressUpdate]);

  // ── Video event listeners ─────────────────────────────────
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      // Update buffered amount
      if (video.buffered.length > 0) {
        setBuffered((video.buffered.end(video.buffered.length - 1) / video.duration) * 100);
      }
    };

    const onDurationChange = () => setDuration(video.duration);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsLoading(true);
    const onPlaying = () => setIsLoading(false);

    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('durationchange', onDurationChange);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('playing', onPlaying);

    return () => {
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('durationchange', onDurationChange);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('playing', onPlaying);
    };
  }, []);

  // ── Controls auto-hide ────────────────────────────────────
  const showControlsTemporarily = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  }, [isPlaying]);

  // ── Actions ───────────────────────────────────────────────
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play();
    else video.pause();
  };

  const seek = (seconds: number) => {
    const video = videoRef.current;
    if (video) video.currentTime = Math.max(0, Math.min(video.currentTime + seconds, duration));
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    video.currentTime = ratio * duration;
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      setIsMuted(val === 0);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const changeQuality = (q: Quality) => {
    const hls = hlsRef.current;
    if (!hls) return;
    setQuality(q);
    setShowQualityMenu(false);
    onQualityChange?.(q);

    if (q === 'auto') {
      hls.currentLevel = -1; // ABR auto
    } else {
      const heights: Record<Quality, number> = { '1080p': 1080, '720p': 720, '480p': 480, '360p': 360, auto: -1 };
      const level = hls.levels.findIndex((l) => l.height === heights[q]);
      hls.currentLevel = level;
    }
  };

  const formatTime = (s: number): string => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className="video-player-wrapper aspect-video w-full group bg-black"
      onMouseMove={showControlsTemporarily}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      {/* ── Video Element ─────────────────────────── */}
      <video
        ref={videoRef}
        className="w-full h-full"
        poster={poster}
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        playsInline
      />

      {/* ── Loading Spinner ───────────────────────── */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <div className="w-12 h-12 rounded-full border-4 border-indigo-500/30 border-t-indigo-500 animate-spin" />
        </div>
      )}

      {/* ── Controls Overlay ─────────────────────── */}
      <div
        className={`player-controls transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Title */}
        {title && (
          <p className="text-white text-sm font-medium mb-2 truncate px-1">{title}</p>
        )}

        {/* Progress Bar */}
        <div
          className="relative h-1.5 bg-white/20 rounded-full cursor-pointer mb-3 group/progress"
          onClick={handleProgressClick}
        >
          {/* Buffered */}
          <div
            className="absolute left-0 top-0 h-full bg-white/30 rounded-full"
            style={{ width: `${buffered}%` }}
          />
          {/* Played */}
          <div
            className="absolute left-0 top-0 h-full bg-indigo-500 rounded-full transition-all"
            style={{ width: `${progressPercent}%` }}
          />
          {/* Thumb */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg
                       opacity-0 group-hover/progress:opacity-100 transition-opacity -translate-x-1/2"
            style={{ left: `${progressPercent}%` }}
          />
        </div>

        {/* Controls Row */}
        <div className="flex items-center gap-3">
          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            className="text-white hover:text-indigo-400 transition-colors p-1"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={22} /> : <Play size={22} />}
          </button>

          {/* Skip back/forward */}
          <button onClick={() => seek(-10)} className="text-white/70 hover:text-white transition-colors p-1" aria-label="Rewind 10s">
            <RotateCcw size={18} />
          </button>
          <button onClick={() => seek(10)} className="text-white/70 hover:text-white transition-colors p-1" aria-label="Forward 10s">
            <RotateCw size={18} />
          </button>

          {/* Volume */}
          <div className="flex items-center gap-2 group/vol">
            <button onClick={toggleMute} className="text-white/70 hover:text-white transition-colors p-1">
              {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-0 group-hover/vol:w-20 transition-all duration-200 accent-indigo-500 h-1 cursor-pointer"
              aria-label="Volume"
            />
          </div>

          {/* Time */}
          <span className="text-white/70 text-xs font-mono ml-1">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Quality Selector */}
          <div className="relative">
            <button
              onClick={() => setShowQualityMenu(!showQualityMenu)}
              className="flex items-center gap-1 text-white/70 hover:text-white text-xs font-semibold
                         bg-white/10 hover:bg-white/20 px-2 py-1 rounded transition-colors"
              aria-label="Quality settings"
            >
              <Settings size={14} />
              {quality.toUpperCase()}
              <ChevronDown size={12} />
            </button>

            {showQualityMenu && (
              <div className="absolute bottom-full right-0 mb-2 bg-gray-900 border border-white/10 rounded-xl
                              overflow-hidden shadow-xl min-w-[100px]">
                {availableQualities.map((q) => (
                  <button
                    key={q}
                    onClick={() => changeQuality(q)}
                    className={`w-full text-left px-4 py-2 text-xs font-semibold transition-colors
                               ${quality === q
                                 ? 'bg-indigo-600 text-white'
                                 : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
                  >
                    {q === 'auto' ? 'Auto' : q}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="text-white/70 hover:text-white transition-colors p-1"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}
