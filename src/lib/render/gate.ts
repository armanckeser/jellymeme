// Caps how many ffmpeg processes run at once. Previews, filmstrips and exports all go through ffmpeg(), so
// one gate there bounds the CPU a busy public demo can take. A finished task hands its slot straight to the
// next waiter, so a new caller can never slip in between and push the count over the limit.

export type Gate = <T>(task: () => Promise<T>) => Promise<T>

export function createGate(limit: number): Gate {
  let active = 0
  const waiting: (() => void)[] = []
  return async (task) => {
    if (active < limit) active++
    else await new Promise<void>((resolve) => waiting.push(resolve))
    try {
      return await task()
    } finally {
      const next = waiting.shift()
      if (next) next()
      else active--
    }
  }
}

const jobs = Number(process.env.JELLYMEME_FFMPEG_JOBS)
export const ffmpegGate: Gate = jobs > 0 ? createGate(jobs) : (task) => task()
