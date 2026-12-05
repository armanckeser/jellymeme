// A Giphy-style id for one moment: which video, where it starts and ends, signed with a secret this server
// keeps. Media URLs carry no api_key (Slack and Discord fetch them anonymously), so the signature is what
// stops anyone from walking the library by guessing ids.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { getConfig, setConfig } from '@/lib/db'

export interface ClipRef {
  videoId: string
  startMs: number
  endMs: number
}

const SECRET_KEY = 'giphy.secret'

function secret(): string {
  let value = getConfig(SECRET_KEY)
  if (!value) {
    value = randomBytes(32).toString('hex')
    setConfig(SECRET_KEY, value)
  }
  return value
}

const sign = (body: string, key: string) => createHmac('sha256', key).update(body).digest('base64url').slice(0, 12)

export function clipId(ref: ClipRef, key = secret()): string {
  const body = Buffer.from(`${ref.videoId}:${Math.round(ref.startMs)}:${Math.round(ref.endMs)}`).toString('base64url')
  return `${body}.${sign(body, key)}`
}

/** The moment an id names, or null when the id is malformed or was not signed by this server. */
export function readClipId(id: string, key = secret()): ClipRef | null {
  const [body, signature] = id.split('.')
  if (!body || !signature) return null
  const expected = Buffer.from(sign(body, key))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  const [videoId, start, end] = Buffer.from(body, 'base64url').toString().split(':')
  const startMs = Number(start)
  const endMs = Number(end)
  if (!videoId || !Number.isFinite(startMs) || !(endMs > startMs)) return null
  return { videoId, startMs, endMs }
}
