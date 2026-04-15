/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, RefreshCw } from 'lucide-react';

// --- Constants ---
const GRID_SIZE = 20;
const CELL_SIZE = 20; // in pixels
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const GAME_SPEED = 180; // ms per tick

const TRACKS = [
  {
    id: 1,
    title: "Neon Nights (AI Generated)",
    artist: "CyberSynth AI",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  },
  {
    id: 2,
    title: "Digital Horizon (AI Generated)",
    artist: "Neural Beats",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  },
  {
    id: 3,
    title: "Quantum Groove (AI Generated)",
    artist: "AlgoRhythm",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  }
];

// --- Helper Functions ---
const generateFood = (snake: {x: number, y: number}[]) => {
  let newFood;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE)
    };
    // eslint-disable-next-line no-loop-func
    const isOnSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    if (!isOnSnake) break;
  }
  return newFood;
};

export default function App() {
  // --- Game State ---
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 15, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isGamePaused, setIsGamePaused] = useState(false);
  const [highScore, setHighScore] = useState(0);

  // --- Music State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- Refs for Game Loop to avoid dependency issues ---
  const directionRef = useRef(direction);
  directionRef.current = direction;
  
  const snakeRef = useRef(snake);
  snakeRef.current = snake;

  // --- Game Logic ---
  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setFood(generateFood(INITIAL_SNAKE));
    setGameOver(false);
    setScore(0);
    setIsGamePaused(false);
  };

  const moveSnake = useCallback(() => {
    if (gameOver || isGamePaused) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = {
        x: head.x + directionRef.current.x,
        y: head.y + directionRef.current.y
      };

      // Check wall collision
      if (
        newHead.x < 0 ||
        newHead.x >= GRID_SIZE ||
        newHead.y < 0 ||
        newHead.y >= GRID_SIZE
      ) {
        setGameOver(true);
        return prevSnake;
      }

      // Check self collision
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setGameOver(true);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => {
          const newScore = s + 10;
          if (newScore > highScore) setHighScore(newScore);
          return newScore;
        });
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop(); // Remove tail if no food eaten
      }

      return newSnake;
    });
  }, [gameOver, isGamePaused, food, highScore]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys and space
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ') {
        if (gameOver) resetGame();
        else setIsGamePaused(p => !p);
        return;
      }

      const currentDir = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir.y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir.y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir.x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir.x !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver]);

  useEffect(() => {
    const gameInterval = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(gameInterval);
  }, [moveSnake]);

  // --- Music Logic ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => console.error("Audio play failed:", e));
    } else if (!isPlaying && audioRef.current) {
      audioRef.current.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const skipForward = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const skipBack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleTrackEnd = () => {
    skipForward();
  };

  const currentTrack = TRACKS[currentTrackIndex];

  return (
    <div className="min-h-screen bg-[#000000] text-[#ffffff] font-mono flex flex-col items-center justify-center p-8 overflow-hidden relative screen-tear">
      
      {/* CRT Overlays */}
      <div className="scanlines"></div>
      <div className="static-noise"></div>

      {/* Header */}
      <header className="mb-10 text-center z-10 w-full max-w-5xl border-b-4 border-[#ff00ff] pb-4 relative">
        <h1 className="text-4xl md:text-5xl font-black tracking-[4px] text-[#00ffff] uppercase glitch-text" data-text="SYS.SNAKE_PROTOCOL_v1.0">
          SYS.SNAKE_PROTOCOL_v1.0
        </h1>
        <p className="text-[#ff00ff] text-[14px] mt-2 tracking-[4px] uppercase bg-[#000000] inline-block px-2 border border-[#00ffff]">STATUS: ONLINE</p>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-col lg:flex-row gap-12 items-center lg:items-start z-10 w-full max-w-5xl justify-center mt-4">
        
        {/* Game Container */}
        <div className="flex flex-col items-center">
          {/* Score Board */}
          <div className="flex justify-between w-full max-w-[400px] mb-6 px-2 border-b-2 border-[#00ffff] pb-2">
            <div className="flex flex-col text-left">
              <span className="text-[14px] text-[#00ffff] uppercase tracking-[2px]">DATA_YIELD</span>
              <span className="text-3xl font-bold font-mono text-[#ff00ff]">{score}</span>
            </div>
            <div className="flex flex-col text-right">
              <span className="text-[14px] text-[#00ffff] uppercase tracking-[2px]">MAX_YIELD</span>
              <span className="text-3xl font-bold font-mono text-[#ff00ff]">{highScore}</span>
            </div>
          </div>

          {/* Game Board */}
          <div className="relative border-4 border-[#ff00ff] bg-[#000000] p-1">
            <div 
              className="bg-[#000000] overflow-hidden relative border border-[#00ffff]/30"
              style={{
                width: GRID_SIZE * CELL_SIZE,
                height: GRID_SIZE * CELL_SIZE,
                backgroundImage: 'linear-gradient(rgba(0, 255, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px)',
                backgroundSize: `${CELL_SIZE}px ${CELL_SIZE}px`
              }}
            >
              {/* Snake */}
              {snake.map((segment, index) => {
                const isHead = index === 0;
                return (
                  <div
                    key={`${segment.x}-${segment.y}-${index}`}
                    className={`absolute rounded-none ${isHead ? 'bg-[#ff00ff] z-10 border border-[#ffffff]' : 'bg-[#00ffff] border border-[#000000]'}`}
                    style={{
                      left: segment.x * CELL_SIZE,
                      top: segment.y * CELL_SIZE,
                      width: CELL_SIZE,
                      height: CELL_SIZE
                    }}
                  />
                )
              })}

              {/* Food */}
              <div
                className="absolute bg-[#ff00ff] rounded-none border-2 border-[#00ffff] animate-pulse"
                style={{
                  left: food.x * CELL_SIZE,
                  top: food.y * CELL_SIZE,
                  width: CELL_SIZE,
                  height: CELL_SIZE
                }}
              />

              {/* Overlays */}
              {gameOver && (
                <div className="absolute inset-0 bg-[#000000]/90 flex flex-col items-center justify-center z-20 border-4 border-[#ff00ff]">
                  <h2 className="text-4xl font-black text-[#ff00ff] mb-2 uppercase glitch-text" data-text="FATAL_ERR: COLLISION">FATAL_ERR: COLLISION</h2>
                  <p className="text-[#00ffff] mb-6 font-mono text-xl">FINAL_YIELD: {score}</p>
                  <button 
                    onClick={resetGame}
                    className="flex items-center gap-2 px-6 py-3 bg-[#000000] border-2 border-[#00ffff] text-[#00ffff] hover:bg-[#00ffff] hover:text-[#000000] transition-colors uppercase tracking-[4px] text-lg font-bold cursor-pointer"
                  >
                    <RefreshCw size={20} /> EXECUTE_REBOOT
                  </button>
                </div>
              )}

              {isGamePaused && !gameOver && (
                <div className="absolute inset-0 bg-[#000000]/80 flex items-center justify-center z-20 border-4 border-[#00ffff]">
                  <h2 className="text-4xl font-bold text-[#ff00ff] tracking-[6px] uppercase glitch-text" data-text="SYS.SUSPENDED">SYS.SUSPENDED</h2>
                </div>
              )}
            </div>
          </div>
          
          <div className="mt-6 text-[14px] text-[#00ffff] uppercase tracking-[2px] text-center bg-[#000000] p-2 border border-[#ff00ff]">
            INPUT: [ARROWS/WASD] TO NAVIGATE<br/>INPUT: [SPACE] TO SUSPEND
          </div>
        </div>

        {/* Music Player */}
        <div className="w-full max-w-[350px] bg-[#000000] border-4 border-[#00ffff] p-6 flex flex-col relative">
          
          <div className="flex items-center justify-between mb-6 border-b-2 border-[#ff00ff] pb-2">
            <h3 className="text-[16px] uppercase tracking-[2px] text-[#00ffff] flex items-center gap-2">
              <span className={`w-3 h-3 bg-[#ff00ff] ${isPlaying ? 'animate-pulse' : ''}`}></span>
              AUDIO_STREAM
            </h3>
            <div className="flex gap-1">
              {[1, 2, 3, 4].map(i => (
                <div 
                  key={i} 
                  className={`w-2 bg-[#ff00ff] ${isPlaying ? 'animate-[bounce_1s_infinite]' : 'h-2'}`}
                  style={{ 
                    height: isPlaying ? `${Math.random() * 16 + 8}px` : '8px',
                    animationDelay: `${i * 0.15}s` 
                  }}
                ></div>
              ))}
            </div>
          </div>

          {/* Track Info */}
          <div className="mb-8 text-center">
            <div className="w-full aspect-square bg-[#000000] border-2 border-[#ff00ff] mb-6 overflow-hidden relative flex items-center justify-center">
              <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(0,255,255,0.2)_50%,transparent_75%,transparent_100%)] bg-[length:4px_4px] z-10"></div>
              {/* Abstract visualizer placeholder */}
              <div className="absolute inset-0 flex items-center justify-center opacity-80">
                <div className={`w-32 h-32 border-4 border-[#00ffff] ${isPlaying ? 'animate-[spin_2s_steps(4)_infinite]' : ''} flex items-center justify-center`}>
                  <div className={`w-24 h-24 border-4 border-[#ff00ff] ${isPlaying ? 'animate-[spin_1.5s_steps(4)_infinite_reverse]' : ''}`}></div>
                </div>
              </div>
              <div className="text-6xl text-[#00ffff] font-black z-20 glitch-text" data-text="◈">◈</div>
            </div>
            <h4 className="text-[18px] font-bold text-[#ffffff] mb-1 truncate uppercase bg-[#ff00ff] text-[#000000] px-2 inline-block">{currentTrack.title}</h4>
            <p className="text-[14px] text-[#00ffff] truncate uppercase mt-2">SRC: {currentTrack.artist}</p>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-6 mb-8">
            <button 
              onClick={skipBack}
              className="p-2 text-[#00ffff] hover:text-[#ff00ff] hover:bg-[#00ffff]/20 border border-transparent hover:border-[#ff00ff] transition-none cursor-pointer"
            >
              <SkipBack size={28} fill="currentColor" />
            </button>
            
            <button 
              onClick={togglePlay}
              className="w-16 h-16 flex items-center justify-center bg-[#000000] border-4 border-[#00ffff] text-[#ff00ff] hover:bg-[#00ffff] hover:text-[#000000] transition-none cursor-pointer"
            >
              {isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
            </button>

            <button 
              onClick={skipForward}
              className="p-2 text-[#00ffff] hover:text-[#ff00ff] hover:bg-[#00ffff]/20 border border-transparent hover:border-[#ff00ff] transition-none cursor-pointer"
            >
              <SkipForward size={28} fill="currentColor" />
            </button>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-3 px-2 border-t-2 border-[#ff00ff] pt-4">
            <span className="text-[14px] text-[#00ffff] uppercase tracking-[2px]">SYS.VOL</span>
            <button 
              onClick={() => setIsMuted(!isMuted)}
              className="text-[#ff00ff] hover:text-[#00ffff] transition-none cursor-pointer"
            >
              {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                if (isMuted) setIsMuted(false);
              }}
              className="w-full h-2 bg-[#000000] border border-[#00ffff] appearance-none cursor-pointer accent-[#ff00ff]"
            />
          </div>

          {/* Hidden Audio Element */}
          <audio 
            ref={audioRef}
            src={currentTrack.url}
            onEnded={handleTrackEnd}
            preload="auto"
          />
        </div>

      </div>
    </div>
  );
}

