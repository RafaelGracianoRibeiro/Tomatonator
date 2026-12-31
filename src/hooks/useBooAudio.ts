import { useCallback, useEffect, useRef, useState } from 'react'

export interface UseBooAudioResult {
  isMuted: boolean
  isPlaying: boolean
  isAutoplayBlocked: boolean
  audioSource: 'file' | 'synth'
  toggleMute: () => void
  unlockAndPlay: () => Promise<void>
  restart: () => void
  stop: () => void
}

const AUDIO_URL = '/audio/vaias.mp3'

interface SynthNodes {
  ctx: AudioContext
  master: GainNode
  timerId: number
  oscillators: OscillatorNode[]
}

function createCrowdBooCycle(ctx: AudioContext, master: GainNode) {
  const now = ctx.currentTime
  const cycleSec = 2.6
  const cycleGain = ctx.createGain()
  cycleGain.gain.setValueAtTime(0.001, now)
  cycleGain.gain.linearRampToValueAtTime(0.28, now + 0.22)
  cycleGain.gain.setValueAtTime(0.26, now + cycleSec - 0.45)
  cycleGain.gain.linearRampToValueAtTime(0.001, now + cycleSec)
  cycleGain.connect(master)

  const voices = [132, 158, 184, 214, 248]
  const created: OscillatorNode[] = []

  voices.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle'
    osc.frequency.setValueAtTime(freq * 1.07, now)
    osc.frequency.exponentialRampToValueAtTime(freq * 0.83, now + cycleSec)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(320 + i * 52, now)
    filter.Q.setValueAtTime(3.0, now)

    const gain = ctx.createGain()
    gain.gain.value = 0.14

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(cycleGain)

    osc.start(now)
    osc.stop(now + cycleSec + 0.05)
    created.push(osc)
  })

  return created
}

export function useBooAudio(active: boolean): UseBooAudioResult {
  const [isMuted, setIsMuted] = useState(true)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isAutoplayBlocked, setIsAutoplayBlocked] = useState(false)
  const [audioSource, setAudioSource] = useState<'file' | 'synth'>('file')

  const audioElRef = useRef<HTMLAudioElement | null>(null)
  const synthRef = useRef<SynthNodes | null>(null)
  const fileUnavailableRef = useRef(false)
  const isMutedRef = useRef(true)

  const stopSynth = useCallback(() => {
    const s = synthRef.current
    if (!s) return
    window.clearInterval(s.timerId)
    s.oscillators.forEach((osc) => {
      try {
        osc.stop()
      } catch {
        // already stopped
      }
    })
    void s.ctx.close()
    synthRef.current = null
  }, [])

  const startSynth = useCallback(async () => {
    stopSynth()
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext
    if (!AudioCtx) return false

    const ctx = new AudioCtx()
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume()
      } catch {
        void ctx.close()
        return false
      }
    }

    if (ctx.state !== 'running') {
      void ctx.close()
      return false
    }

    const master = ctx.createGain()
    master.gain.value = isMutedRef.current ? 0 : 0.85
    master.connect(ctx.destination)

    const oscillators = createCrowdBooCycle(ctx, master)
    const timerId = window.setInterval(() => {
      if (ctx.state === 'running') {
        const nextOscs = createCrowdBooCycle(ctx, master)
        if (synthRef.current) {
          synthRef.current.oscillators = nextOscs
        }
      }
    }, 2400)

    synthRef.current = { ctx, master, timerId, oscillators }
    setAudioSource('synth')
    setIsPlaying(true)
    setIsAutoplayBlocked(false)
    return true
  }, [stopSynth])

  const stopAll = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause()
      audioElRef.current.currentTime = 0
    }
    stopSynth()
    setIsPlaying(false)
  }, [stopSynth])

  const play = useCallback(async () => {
    if (!active || isMutedRef.current) return

    if (!fileUnavailableRef.current) {
      let audio = audioElRef.current
      if (!audio) {
        audio = new Audio(AUDIO_URL)
        audio.loop = true
        audio.preload = 'auto'
        audioElRef.current = audio
      }
      audio.muted = isMutedRef.current

      try {
        await audio.play()
        setAudioSource('file')
        setIsPlaying(true)
        setIsAutoplayBlocked(false)
        return
      } catch (err) {
        const name = err instanceof DOMException ? err.name : ''
        if (name === 'NotAllowedError') {
          setIsPlaying(false)
          setIsAutoplayBlocked(true)
          return
        }
        // Media missing or unsupported — fall back to Web Audio synth
        fileUnavailableRef.current = true
      }
    }

    const started = await startSynth()
    if (!started) {
      setIsPlaying(false)
      setIsAutoplayBlocked(true)
    }
  }, [active, startSynth])

  useEffect(() => {
    if (active && !isMutedRef.current) {
      void play()
    } else {
      stopAll()
      setIsAutoplayBlocked(false)
    }

    return () => {
      stopAll()
    }
  }, [active, play, stopAll])

  const toggleMute = useCallback(() => {
    const next = !isMutedRef.current
    isMutedRef.current = next
    setIsMuted(next)

    if (audioElRef.current) {
      audioElRef.current.muted = next
    }
    if (synthRef.current) {
      synthRef.current.master.gain.value = next ? 0 : 0.85
    }

    if (next) {
      stopAll()
      setIsAutoplayBlocked(false)
    } else if (active) {
      void play()
    }
  }, [active, play, stopAll])

  const unlockAndPlay = useCallback(async () => {
    if (isMutedRef.current) {
      isMutedRef.current = false
      setIsMuted(false)
    }
    await play()
  }, [play])

  const restart = useCallback(() => {
    if (!active || isMutedRef.current) return
    if (audioElRef.current && !fileUnavailableRef.current) {
      audioElRef.current.currentTime = 0
      if (!isPlaying) {
        void play()
      }
      return
    }
    void play()
  }, [active, isPlaying, play])

  return {
    isMuted,
    isPlaying,
    isAutoplayBlocked,
    audioSource,
    toggleMute,
    unlockAndPlay,
    restart,
    stop: stopAll,
  }
}
