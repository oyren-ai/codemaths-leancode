#!/usr/bin/env node
/**
 * Kernel-verify EVERY pure Lean 4 exercise under exercises/ using `lean` (no Mathlib):
 *   1. starterCode compiles cleanly (only `sorry` warnings allowed, zero errors)
 *   2. solutionCode + locked `__CodeMathsJudge` type verification compiles with 0 errors and 0 `sorry` warnings.
 *
 * Usage:
 *   node scripts/verify-lean.mjs [--filter <slug-or-number>] [--concurrency <N>]
 */
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { validateAll } from './validate.mjs'

const execFileAsync = promisify(execFile)
const args = process.argv.slice(2)

const filterIdx = args.indexOf('--filter')
const filter = filterIdx !== -1 ? (args[filterIdx + 1] || '').trim().toLowerCase() : ''

const concIdx = args.indexOf('--concurrency')
const concurrency = Math.max(
  1,
  Math.min(
    os.cpus().length || 4,
    concIdx !== -1 ? Number(args[concIdx + 1]) || 4 : Math.min(6, os.cpus().length || 4)
  )
)

function resolveLeanBin() {
  if (process.env.LEAN_BIN) return process.env.LEAN_BIN
  const elanBin = path.join(os.homedir(), '.elan', 'bin', 'lean')
  if (fs.existsSync(elanBin)) return elanBin
  return 'lean'
}

const leanBin = resolveLeanBin()

async function runLeanFile(filePath) {
  try {
    const { stdout, stderr } = await execFileAsync(leanBin, [filePath], {
      maxBuffer: 10 * 1024 * 1024,
      timeout: 60_000,
    })
    return { ok: true, output: `${stdout}${stderr}`.trim() }
  } catch (err) {
    return {
      ok: false,
      output: `${err.stdout || ''}${err.stderr || ''}${err.message || ''}`.trim(),
    }
  }
}

function buildJudgeSource(ex) {
  const extra = ex.extraJudgeChecks ? `${ex.extraJudgeChecks}\n` : ''
  return `${ex.solutionCode.trimEnd()}\n\nnamespace __CodeMathsJudge\n${extra}example : ${ex.expectedType} := @${ex.theoremName}\nend __CodeMathsJudge\n`
}

const { items } = validateAll()
const selected = filter
  ? items.filter(
      ({ data: ex }) =>
        ex.slug.toLowerCase().includes(filter) ||
        String(ex.number) === filter ||
        ex.topic.toLowerCase().includes(filter)
    )
  : items

if (selected.length === 0) {
  console.error(`No exercises matched filter "${filter}"`)
  process.exit(1)
}

const versionRes = await execFileAsync(leanBin, ['--version'])
console.log(`Verifying ${selected.length} pure Lean 4 exercises with ${versionRes.stdout.trim()} (concurrency=${concurrency})...`)

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'codemaths-leancode-verify-'))
const failures = []
let passed = 0
let cursor = 0

async function worker() {
  while (cursor < selected.length) {
    const idx = cursor++
    const { relPath, data: ex } = selected[idx]
    const starterFile = path.join(tmpDir, `${ex.number}_${ex.slug}_starter.lean`)
    const judgeFile = path.join(tmpDir, `${ex.number}_${ex.slug}_judge.lean`)

    fs.writeFileSync(starterFile, ex.starterCode, 'utf8')
    fs.writeFileSync(judgeFile, buildJudgeSource(ex), 'utf8')

    const [starterRes, judgeRes] = await Promise.all([
      runLeanFile(starterFile),
      runLeanFile(judgeFile),
    ])

    const issues = []
    if (!starterRes.ok) {
      issues.push(`starterCode failed to elaborate:\n${starterRes.output}`)
    }
    if (!judgeRes.ok) {
      issues.push(`solutionCode + judge failed:\n${judgeRes.output}`)
    } else if (/uses 'sorry'|sorryAx/i.test(judgeRes.output)) {
      issues.push(`solutionCode emitted sorry warning:\n${judgeRes.output}`)
    }

    if (issues.length > 0) {
      failures.push({ relPath, number: ex.number, slug: ex.slug, issues })
      console.error(`  FAIL #${ex.number} ${ex.slug} (${relPath})`)
    } else {
      passed++
      console.log(`  PASS #${ex.number} ${ex.slug}`)
    }
  }
}

try {
  await Promise.all(Array.from({ length: concurrency }, () => worker()))
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true })
}

if (failures.length > 0) {
  console.error(`\n${failures.length} exercise(s) FAILED Lean 4 verification:\n`)
  for (const f of failures) {
    console.error(`--- #${f.number} ${f.slug} (${f.relPath}) ---`)
    for (const issue of f.issues) console.error(issue)
  }
  process.exit(1)
}

console.log(`\nALL ${passed}/${selected.length} pure Lean 4 exercises kernel-verified (starter + solution + locked judge).`)
