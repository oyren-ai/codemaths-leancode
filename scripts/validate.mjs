#!/usr/bin/env node
/**
 * Validate manifest.json and every exercise JSON under exercises/.
 * Ensures unique problem numbers, unique slugs, valid topics/difficulties,
 * starter contains `sorry`, and solution has zero forbidden cheat constructs.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard'])
const FORBIDDEN_PATTERNS = [
  [/\bsorry\b/, 'sorry'],
  [/\badmit\b/, 'admit'],
  [/\bsorryAx\b/, 'sorryAx'],
  [/\baxiom\b/, 'axiom'],
  [/\bunsafe\b/, 'unsafe'],
  [/\bimplemented_by\b/, 'implemented_by'],
  [/\bextern\b/, 'extern'],
  [/\bpartial\b/, 'partial'],
  [/^\s*import\s+Mathlib\b/m, 'import Mathlib'],
  [/^\s*import\s+Std\b/m, 'import Std'],
]

export function stripLeanComments(source) {
  let out = ''
  let i = 0
  let blockDepth = 0
  let inString = false
  while (i < source.length) {
    const ch = source[i]
    const next = source[i + 1]
    if (inString) {
      if (ch === '\\' && i + 1 < source.length) {
        out += '  '
        i += 2
        continue
      }
      if (ch === '"') inString = false
      out += ch === '\n' ? '\n' : ' '
      i++
      continue
    }
    if (blockDepth > 0) {
      if (ch === '/' && next === '-') {
        blockDepth++
        out += '  '
        i += 2
        continue
      }
      if (ch === '-' && next === '/') {
        blockDepth--
        out += '  '
        i += 2
        continue
      }
      out += ch === '\n' ? '\n' : ' '
      i++
      continue
    }
    if (ch === '-' && next === '-') {
      while (i < source.length && source[i] !== '\n') {
        out += ' '
        i++
      }
      continue
    }
    if (ch === '/' && next === '-') {
      blockDepth = 1
      out += '  '
      i += 2
      continue
    }
    if (ch === '"') {
      inString = true
      out += ' '
      i++
      continue
    }
    out += ch
    i++
  }
  return out
}

export function loadAllExercises() {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'))
  const topicByTitle = new Map(manifest.topics.map((t) => [t.title, t]))
  const exercisesDir = path.join(root, 'exercises')
  const items = []

  if (!fs.existsSync(exercisesDir)) {
    throw new Error('Missing exercises/ directory')
  }

  for (const entry of fs.readdirSync(exercisesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const topicDir = path.join(exercisesDir, entry.name)
    for (const file of fs.readdirSync(topicDir).sort()) {
      if (!file.endsWith('.json')) continue
      const fullPath = path.join(topicDir, file)
      const relPath = path.relative(root, fullPath)
      const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'))
      items.push({ relPath, topicDirName: entry.name, data })
    }
  }

  items.sort((a, b) => (a.data.number ?? 0) - (b.data.number ?? 0))
  return { manifest, topicByTitle, items }
}

export function validateAll() {
  const { manifest, topicByTitle, items } = loadAllExercises()
  const errors = []
  const seenNumbers = new Map()
  const seenSlugs = new Map()
  const seenTheorems = new Map()

  if (items.length === 0) {
    errors.push('No exercise JSON files found under exercises/*/*.json')
  }

  for (const { relPath, topicDirName, data: ex } of items) {
    const err = (msg) => errors.push(`${relPath}: ${msg}`)

    if (!Number.isInteger(ex.number) || ex.number < 1) err('number must be a positive integer')
    if (typeof ex.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ex.slug)) {
      err(`invalid slug "${ex.slug}"`)
    }
    if (typeof ex.title !== 'string' || ex.title.trim().length < 3) err('title too short')
    if (!DIFFICULTIES.has(ex.difficulty)) err(`invalid difficulty "${ex.difficulty}"`)

    const topicMeta = topicByTitle.get(ex.topic)
    if (!topicMeta) {
      err(`unknown topic "${ex.topic}" (not listed in manifest.json)`)
    } else if (topicMeta.id !== topicDirName) {
      err(`topic "${ex.topic}" expects directory exercises/${topicMeta.id}/, found exercises/${topicDirName}/`)
    }

    if (typeof ex.statement !== 'string' || ex.statement.trim().length < 3) err('missing statement')
    if (typeof ex.theoremName !== 'string' || !/^[A-Za-z_][A-Za-z0-9_']*$/.test(ex.theoremName)) {
      err(`invalid theoremName "${ex.theoremName}"`)
    }
    if (typeof ex.expectedType !== 'string' || ex.expectedType.trim().length < 3) {
      err('missing expectedType')
    }
    if (typeof ex.description !== 'string' || ex.description.trim().length < 15) {
      err('description too short')
    }
    if (!Array.isArray(ex.hints) || ex.hints.length < 2 || ex.hints.some((h) => typeof h !== 'string' || h.trim().length < 8)) {
      err('hints must have at least 2 non-empty strings')
    }
    if (typeof ex.starterCode !== 'string' || !/\bsorry\b/.test(stripLeanComments(ex.starterCode))) {
      err('starterCode must contain `sorry` outside comments')
    }
    if (typeof ex.solutionCode !== 'string' || !ex.solutionCode.includes(ex.theoremName)) {
      err(`solutionCode must define theorem "${ex.theoremName}"`)
    }
    if (typeof ex.starterCode === 'string' && !ex.starterCode.includes(ex.theoremName)) {
      err(`starterCode must declare theorem "${ex.theoremName}"`)
    }

    if (typeof ex.solutionCode === 'string') {
      const cleanedSol = stripLeanComments(ex.solutionCode)
      for (const [pattern, label] of FORBIDDEN_PATTERNS) {
        if (pattern.test(cleanedSol)) {
          err(`solutionCode contains forbidden construct "${label}"`)
        }
      }
    }
    if (typeof ex.starterCode === 'string') {
      const cleanedStart = stripLeanComments(ex.starterCode)
      if (/^\s*import\s+(Mathlib|Std)\b/m.test(cleanedStart)) {
        err('starterCode must be pure Lean 4 (no Mathlib/Std import)')
      }
    }

    const expectedPrefix = String(ex.number).padStart(3, '0')
    const baseName = path.basename(relPath)
    if (baseName !== `${expectedPrefix}-${ex.slug}.json`) {
      err(`filename should be ${expectedPrefix}-${ex.slug}.json`)
    }

    if (seenNumbers.has(ex.number)) err(`duplicate number ${ex.number} (also in ${seenNumbers.get(ex.number)})`)
    seenNumbers.set(ex.number, relPath)

    if (seenSlugs.has(ex.slug)) err(`duplicate slug "${ex.slug}" (also in ${seenSlugs.get(ex.slug)})`)
    seenSlugs.set(ex.slug, relPath)

    if (seenTheorems.has(ex.theoremName)) {
      err(`duplicate theoremName "${ex.theoremName}" (also in ${seenTheorems.get(ex.theoremName)})`)
    }
    seenTheorems.set(ex.theoremName, relPath)
  }

  // Ensure contiguous 1..N numbering
  const sortedNums = Array.from(seenNumbers.keys()).sort((a, b) => a - b)
  for (let i = 0; i < sortedNums.length; i++) {
    if (sortedNums[i] !== i + 1) {
      errors.push(`non-contiguous exercise numbering: expected #${i + 1}, got #${sortedNums[i]}`)
      break
    }
  }

  if (errors.length > 0) {
    console.error(`Validation failed with ${errors.length} error(s):\n  - ${errors.join('\n  - ')}`)
    process.exit(1)
  }

  console.log(
    `Validated ${items.length} pure Lean 4 exercises across ${new Set(items.map((x) => x.data.topic)).size} topics (manifest v${manifest.contentVersion}).`
  )
  return { manifest, items }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  validateAll()
}
