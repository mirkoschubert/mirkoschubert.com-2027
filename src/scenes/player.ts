const TONES = [21, 27, 33, 39, 45, 51, 57, 63, 69, 75, 81, 87, 93, 99, 105]
/** MIDI number of the lowest key */
const LOWEST_KEY = 21
const VOLUME = 0.9
const TONE_VOLUME = 0.8
/** Seconds, against clicks when a track starts or stops */
const FADE = 0.05
/** Hertz: the part of the sound that makes the light pulse, in three bands */
const BASS = [68, 101, 152, 228]

interface Listener {
  /** A few times per second while a track plays, and after every jump */
  onTime(seconds: number): void
  onEnd(): void
  onError(error: unknown): void
}

export type Player = ReturnType<typeof createPlayer>

/**
 * Plays the tracks and the single tones of the piano. Nothing is created
 * before the first click, browsers would not allow any sound until then.
 */
export function createPlayer() {
  const listeners = new Set<Partial<Listener>>()
  let sound: ReturnType<typeof open> | undefined
  let current: string | undefined
  let stopping: ReturnType<typeof setTimeout> | undefined
  let playing = false

  const reportTime = (seconds: number) =>
    listeners.forEach((listener) => listener.onTime?.(seconds))

  function open() {
    const context = new AudioContext()
    const audio = new Audio()
    const volume = context.createGain()
    const analyser = context.createAnalyser()
    analyser.fftSize = 2048
    analyser.smoothingTimeConstant = 0.72
    context
      .createMediaElementSource(audio)
      .connect(volume)
      .connect(analyser)
      .connect(context.destination)
    audio.addEventListener('timeupdate', () => {
      if (current) reportTime(audio.currentTime)
    })
    audio.addEventListener('ended', () => {
      playing = false
      reportTime(0)
      listeners.forEach((listener) => listener.onEnd?.())
    })
    audio.addEventListener('error', () => {
      if (current) fail(audio.error)
    })
    return {
      context,
      audio,
      volume,
      analyser,
      levels: new Uint8Array(analyser.frequencyBinCount),
      tones: new Map<number, Promise<AudioBuffer>>()
    }
  }

  function wake() {
    sound ??= open()
    // Phones suspend it whenever another app takes over
    if (sound.context.state !== 'running') void sound.context.resume()
    return sound
  }

  function fail(error: unknown) {
    playing = false
    current = undefined
    listeners.forEach((listener) => listener.onError?.(error))
  }

  function loadTone(
    tone: number,
    { context, tones }: NonNullable<typeof sound>
  ) {
    let buffer = tones.get(tone)
    if (!buffer) {
      buffer = fetch(`/piano/${tone}.m4a`)
        .then((response) => {
          if (!response.ok) throw new Error(`Tone ${tone}: ${response.status}`)
          return response.arrayBuffer()
        })
        .then((data) => context.decodeAudioData(data))
      buffer.catch(() => tones.delete(tone))
      tones.set(tone, buffer)
    }
    return buffer
  }

  return {
    /** Returns a function that stops listening */
    listen(listener: Partial<Listener>) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    /** Starts a track, or goes on where it was paused */
    play(url: string) {
      const { audio, context, volume } = wake()
      clearTimeout(stopping)
      if (current !== url) {
        current = url
        audio.src = url
        reportTime(0)
      }
      playing = true
      volume.gain.cancelScheduledValues(context.currentTime)
      volume.gain.setTargetAtTime(VOLUME, context.currentTime, FADE)
      audio.play().catch((error: unknown) => {
        // The next track has been chosen before this one could start
        if (error instanceof DOMException && error.name === 'AbortError') return
        if (current === url) fail(error)
      })
    },

    pause() {
      if (!sound) return
      const { audio, context, volume } = sound
      playing = false
      volume.gain.cancelScheduledValues(context.currentTime)
      volume.gain.setTargetAtTime(0, context.currentTime, FADE)
      stopping = setTimeout(() => audio.pause(), FADE * 4000)
    },

    /** Forgets the track, the next one starts from its beginning */
    clear() {
      current = undefined
      playing = false
      clearTimeout(stopping)
      sound?.audio.pause()
      reportTime(0)
    },

    seek(seconds: number) {
      if (!sound || !current) return
      sound.audio.currentTime = seconds
      reportTime(seconds)
    },

    get playing() {
      return playing
    },

    get time() {
      return sound?.audio.currentTime ?? 0
    },

    /** How strong the bass is right now, 0 to 1 */
    beat() {
      if (!sound || !playing) return 0
      const { analyser, context, levels } = sound
      analyser.getByteFrequencyData(levels)
      const width = context.sampleRate / analyser.fftSize
      let sum = 0
      for (let band = 0; band < BASS.length - 1; band++) {
        const from = Math.floor((BASS[band] ?? 0) / width)
        const to = Math.ceil((BASS[band + 1] ?? 0) / width)
        const loudest = Math.max(...levels.subarray(from, to + 1))
        sum += (loudest / 255) ** 2.2
      }
      return sum / (BASS.length - 1)
    },

    /** Phones only allow sound once a finger is lifted, not when it comes down */
    unlock() {
      if (sound) wake()
    },

    /** Sounds a key, 0 to 87, with the nearest recorded tone */
    strike(key: number) {
      const opened = wake()
      const { context } = opened
      const midi = key + LOWEST_KEY
      const nearest = TONES.reduce((best, tone) =>
        Math.abs(tone - midi) < Math.abs(best - midi) ? tone : best
      )
      loadTone(nearest, opened)
        .then((buffer) => {
          if (context.state === 'closed') return
          const source = context.createBufferSource()
          const volume = context.createGain()
          source.buffer = buffer
          source.playbackRate.value = 2 ** ((midi - nearest) / 12)
          volume.gain.value = TONE_VOLUME
          source.connect(volume).connect(context.destination)
          source.start()
        })
        .catch((error: unknown) => console.warn('The key stays silent:', error))
    },

    dispose() {
      clearTimeout(stopping)
      playing = false
      current = undefined
      if (!sound) return
      sound.audio.pause()
      sound.audio.removeAttribute('src')
      sound.audio.load()
      void sound.context.close()
      sound = undefined
    }
  }
}
