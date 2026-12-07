import fs from 'node:fs'
import path from 'node:path'

/**
 * Frontend FSD-lite architecture checker.
 *
 * The template keeps the Feature-Sliced Design flow described in
 * .agents/skills/frontend-architecture:
 *
 *   shared -> components -> features -> layouts -> pages -> routes -> app
 *
 * Rules:
 * - Imports may only point downward.
 * - `features/<slice>` and `components/<slice>` must not import a sibling slice.
 * - Layouts must not import features.
 * - Routes must stay thin: they may use pages, layouts, and shared code, but not
 *   feature or non-shared component slices directly.
 */

const SRC_DIR = path.resolve(import.meta.dirname, '..', 'src')

const LAYERS = [
  'shared',
  'components',
  'features',
  'layouts',
  'pages',
  'routes',
  'app',
]
const LAYER_RANK = Object.fromEntries(LAYERS.map((layer, i) => [layer, i]))

const SHARED_PATHS = [
  'assets',
  'components/Common',
  'components/theme-provider',
  'components/theme-provider.tsx',
  'components/ui',
  'hooks',
  'lib',
  'store',
  'utils',
  'utils.ts',
]

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'client') continue
      walk(full, out)
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !entry.name.endsWith('.gen.ts') &&
      !entry.name.endsWith('.d.ts')
    ) {
      out.push(full)
    }
  }
  return out
}

function toPosix(filePath) {
  return filePath.split(path.sep).join('/')
}

function getLayerAndSlice(relPath) {
  const parts = relPath.split('/')

  if (relPath === 'main.tsx' || parts[0] === 'app') {
    return { layer: 'app', slice: null }
  }
  if (parts[0] === 'routes') {
    return { layer: 'routes', slice: null }
  }
  if (parts[0] === 'pages') {
    return { layer: 'pages', slice: parts[1] ?? null }
  }
  if (parts[0] === 'layouts') {
    return { layer: 'layouts', slice: parts[1] ?? null }
  }
  if (parts[0] === 'features') {
    return { layer: 'features', slice: parts[1] ?? null }
  }
  if (
    SHARED_PATHS.some(
      (sharedPath) =>
        relPath === sharedPath || relPath.startsWith(`${sharedPath}/`),
    )
  ) {
    return { layer: 'shared', slice: null }
  }
  if (parts[0] === 'components') {
    return { layer: 'components', slice: parts[1] ?? null }
  }
  return null
}

const IMPORT_RE = /from\s+['"]([^'"]+)['"]/g
const violations = []

for (const file of walk(SRC_DIR)) {
  const rel = path.relative(SRC_DIR, file).split(path.sep).join('/')
  const source = getLayerAndSlice(rel)
  if (!source) continue

  const content = fs.readFileSync(file, 'utf8')
  for (const match of content.matchAll(IMPORT_RE)) {
    const spec = match[1]
    let targetPath = null

    if (spec.startsWith('@/')) {
      targetPath = spec.slice(2)
    } else if (spec.startsWith('.')) {
      const absolute = path.resolve(path.dirname(file), spec)
      const relative = toPosix(path.relative(SRC_DIR, absolute))
      if (!relative.startsWith('..')) {
        targetPath = relative
      }
    }

    if (!targetPath) continue
    const target = getLayerAndSlice(targetPath)
    if (!target) continue

    const srcRank = LAYER_RANK[source.layer]
    const tgtRank = LAYER_RANK[target.layer]

    // 1. Strictly downward imports.
    if (tgtRank > srcRank) {
      violations.push(
        `${rel}: upward import from '${source.layer}' to '${target.layer}' (@/${targetPath})`,
      )
      continue
    }

    // 2. No cross-slice imports within features or components.
    if (
      (source.layer === 'features' || source.layer === 'components') &&
      target.layer === source.layer &&
      source.slice &&
      target.slice &&
      source.slice !== target.slice
    ) {
      violations.push(
        `${rel}: cross-slice import within '${source.layer}' (${source.slice} -> ${target.slice})`,
      )
    }

    // 3. Layouts are chrome only; they must not orchestrate features.
    if (source.layer === 'layouts' && target.layer === 'features') {
      violations.push(
        `${rel}: layout must not import feature (@/${targetPath})`,
      )
    }

    // 4. Route files stay thin: no feature or non-shared component imports.
    if (
      source.layer === 'routes' &&
      (target.layer === 'features' || target.layer === 'components')
    ) {
      violations.push(
        `${rel}: route must not import ${target.layer} directly (@/${targetPath})`,
      )
    }
  }
}

if (violations.length > 0) {
  for (const violation of violations) {
    console.error(`FSD VIOLATION: ${violation}`)
  }
  process.exit(1)
}

console.log('Frontend FSD architecture checks passed!')
