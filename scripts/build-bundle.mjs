#!/usr/bin/env node
/**
 * Compile validated exercise JSON files under exercises/ into dist/exercises.bundle.json
 * and per-topic dist/topics/<topic-id>.json bundles.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateAll } from './validate.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(root, 'dist')
const topicsDistDir = path.join(distDir, 'topics')

const { manifest, items } = validateAll()
fs.mkdirSync(topicsDistDir, { recursive: true })

const exercises = items.map(({ data }) => data)
const bundle = {
  schemaVersion: manifest.schemaVersion,
  contentVersion: manifest.contentVersion,
  leanVersion: manifest.leanVersion,
  topics: manifest.topics,
  exercises,
}

fs.writeFileSync(
  path.join(distDir, 'exercises.bundle.json'),
  JSON.stringify(bundle, null, 2) + '\n',
  'utf8'
)

// Clean stale topic files and emit per-topic bundles
for (const existing of fs.readdirSync(topicsDistDir)) {
  if (existing.endsWith('.json')) fs.unlinkSync(path.join(topicsDistDir, existing))
}

for (const topic of manifest.topics) {
  const topicExercises = exercises.filter((ex) => ex.topic === topic.title)
  fs.writeFileSync(
    path.join(topicsDistDir, `${topic.id}.json`),
    JSON.stringify({ topic, exercises: topicExercises }, null, 2) + '\n',
    'utf8'
  )
}

console.log(`Built dist/exercises.bundle.json (${exercises.length} exercises) and ${manifest.topics.length} topic bundles.`)
