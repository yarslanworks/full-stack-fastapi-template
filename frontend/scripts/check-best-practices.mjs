/**
 * Static best-practices checker for the frontend (mirrors scripts/check-arch.mjs).
 *
 * Enforces the project guidelines from .agents/skills:
 *
 * Errors (exit code 1):
 *   - zustand/no-getstate-action            Do not access store actions via .getState() in React components/hooks.
 *   - zustand/no-getstate-in-render         Do not read store values via .getState() directly during render.
 *   - zustand/no-whole-store-subscription   Do not call a Zustand store hook without a selector.
 *   - zustand/no-unstable-selector          Do not return newly created objects/arrays from a Zustand selector.
 *   - zustand/no-root-spread-set            Do not spread root state in Zustand set((s) => ({ ...s, ... })).
 *   - zustand/no-cross-store-import         Store files must not import other store files.
 *   - naming/no-whitespace                  File and folder names must not contain whitespace.
 *   - naming/hook-prefix                    Files under hooks/ must start with use.
 *   - naming/store-file                     Store files must follow useXStore.ts or *-store.ts.
 *   - naming/component-pascal-case          Component files must use PascalCase (columns.tsx is allowed).
 *   - naming/feature-slice                  Feature folders must be lowercase kebab-case.
 *   - env/use-config-module                 Read VITE_* env vars via lib/env.ts, not import.meta.env.
 *   - arch/api-client-isolation             Runtime @/client imports belong in hooks/ or lib/.
 *   - arch/no-raw-query-in-components       Components/pages must use custom hooks, not raw useQuery/useMutation.
 *   - arch/no-double-record-cast            Do not use `as unknown as Record<...>` casts.
 *   - i18n/locale-parity                    Locale files and keys under src/assets/locales/en and tr must match.
 *   - i18n/no-direct-instance-in-components Use useTranslation() instead of i18n.t() inside .tsx components.
 *   - size/max-store-lines                  Zustand store files must not exceed 150 lines.
 *   - size/max-file-lines                   Source files must not exceed 250 lines (excludes components/ui/*).
 *
 * Warnings (non-failing, for review; hide with --no-warnings):
 *   - zustand/getstate-value-review         On-demand .getState() value read inside a React callback/effect/ref.
 */

import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const FRONTEND_DIR = path.resolve(import.meta.dirname, '..')
const SRC_DIR = path.join(FRONTEND_DIR, 'src')
const HIDE_WARNINGS = process.argv.includes('--no-warnings')
const MAX_FILE_LINES = 250
const MAX_STORE_LINES = 150

const VITE_BUILTIN_ENV_KEYS = new Set([
  'DEV',
  'PROD',
  'MODE',
  'SSR',
  'BASE_URL',
])
const UNSTABLE_ARRAY_METHODS = new Set([
  'filter',
  'map',
  'slice',
  'concat',
  'flatMap',
  'toSorted',
  'toReversed',
  'toSpliced',
])
const RAW_QUERY_HOOKS = new Set([
  'useInfiniteQuery',
  'useMutation',
  'useQueries',
  'useQuery',
  'useSuspenseQuery',
])

const errors = []
const warnings = []

function reportError(rule, location, message) {
  errors.push({ rule, location, message })
}

function reportWarning(rule, location, message) {
  warnings.push({ rule, location, message })
}

function toPosix(filePath) {
  return filePath.split(path.sep).join('/')
}

function lineOf(sf, node) {
  return sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1
}

function isExcludedPath(rel) {
  return (
    rel === 'routeTree.gen.ts' ||
    rel.endsWith('.gen.ts') ||
    rel.endsWith('.d.ts') ||
    rel === 'client' ||
    rel.startsWith('client/')
  )
}

function isPrimitiveUiElement(rel) {
  // Installed shadcn/UI primitives are generated/vendored and exempt from size rules.
  return rel.startsWith('components/ui/')
}

function isStoreFile(rel) {
  return /^store\/[^/]+\.tsx?$/.test(rel) || /-store\.tsx?$/.test(rel)
}

function isHookFile(rel) {
  return /(^|\/)hooks\/[^/]+\.tsx?$/.test(rel)
}

function isComponentFile(rel) {
  if (!rel.endsWith('.tsx')) return false
  if (rel.startsWith('components/ui/')) return false
  return (
    rel.startsWith('components/') ||
    rel.startsWith('pages/') ||
    rel.startsWith('layouts/') ||
    /^features\/[^/]+\/components\//.test(rel)
  )
}

function isApiClientAllowed(rel) {
  return isHookFile(rel) || rel.startsWith('lib/')
}

function isEnvModule(rel) {
  return rel === 'lib/env.ts' || rel === 'config/env.ts'
}

function countLines(text) {
  if (text.length === 0) return 0
  const lines = text.split(/\r?\n/).length
  return text.endsWith('\n') ? lines - 1 : lines
}

// ---------------------------------------------------------------------------
// 1. Naming conventions
// ---------------------------------------------------------------------------

function checkNaming() {
  const allowedLowercaseComponents = new Set([
    'columns.tsx',
    'theme-provider.tsx',
  ])

  function visit(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      const rel = toPosix(path.relative(SRC_DIR, full))
      if (
        isExcludedPath(rel) ||
        rel === 'assets' ||
        rel.startsWith('assets/') ||
        rel.startsWith('client/') ||
        rel.startsWith('components/ui/')
      ) {
        continue
      }

      if (/\s/.test(entry.name)) {
        reportError(
          'naming/no-whitespace',
          rel,
          `'${entry.name}' must not contain whitespace`,
        )
      }

      if (entry.isDirectory()) {
        if (
          rel.startsWith('features/') &&
          rel.split('/').length === 2 &&
          !/^[a-z][a-z0-9-]*$/.test(entry.name)
        ) {
          reportError(
            'naming/feature-slice',
            rel,
            `feature slice '${entry.name}' must be lowercase kebab-case`,
          )
        }
        visit(full)
        continue
      }

      if (isHookFile(rel) && !/^use(-|[A-Z])/.test(entry.name)) {
        reportError(
          'naming/hook-prefix',
          rel,
          `hook file '${entry.name}' must start with 'use'`,
        )
      }

      if (
        isStoreFile(rel) &&
        !/^(use[A-Z].*Store|.*-store)\.tsx?$/.test(entry.name)
      ) {
        reportError(
          'naming/store-file',
          rel,
          `store file '${entry.name}' must follow useXStore.ts or *-store.ts`,
        )
      }

      if (
        isComponentFile(rel) &&
        !/^[A-Z]/.test(entry.name) &&
        !allowedLowercaseComponents.has(entry.name)
      ) {
        reportError(
          'naming/component-pascal-case',
          rel,
          `component file '${entry.name}' must use PascalCase`,
        )
      }
    }
  }

  visit(SRC_DIR)
}

// ---------------------------------------------------------------------------
// 2. Translations: locale file and key parity (en <-> tr)
// ---------------------------------------------------------------------------

function flattenKeys(obj, prefix = '') {
  const keys = []
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, next))
    } else {
      keys.push(next)
    }
  }
  return keys
}

function checkLocaleParity() {
  const localesDir = path.join(SRC_DIR, 'assets', 'locales')
  const enDir = path.join(localesDir, 'en')
  const trDir = path.join(localesDir, 'tr')
  if (!fs.existsSync(enDir) || !fs.existsSync(trDir)) return

  const enFiles = fs.readdirSync(enDir).filter((f) => f.endsWith('.json'))
  const trFiles = fs.readdirSync(trDir).filter((f) => f.endsWith('.json'))

  for (const file of new Set([...enFiles, ...trFiles])) {
    const enPath = path.join(enDir, file)
    const trPath = path.join(trDir, file)
    if (!fs.existsSync(enPath)) {
      reportError(
        'i18n/locale-parity',
        `assets/locales/tr/${file}`,
        `missing matching locale file assets/locales/en/${file}`,
      )
      continue
    }
    if (!fs.existsSync(trPath)) {
      reportError(
        'i18n/locale-parity',
        `assets/locales/en/${file}`,
        `missing matching locale file assets/locales/tr/${file}`,
      )
      continue
    }

    const enKeys = new Set(
      flattenKeys(JSON.parse(fs.readFileSync(enPath, 'utf8'))),
    )
    const trKeys = new Set(
      flattenKeys(JSON.parse(fs.readFileSync(trPath, 'utf8'))),
    )

    for (const key of enKeys) {
      if (!trKeys.has(key)) {
        reportError(
          'i18n/locale-parity',
          `assets/locales/tr/${file}`,
          `missing translation key '${key}' present in en/${file}`,
        )
      }
    }
    for (const key of trKeys) {
      if (!enKeys.has(key)) {
        reportError(
          'i18n/locale-parity',
          `assets/locales/en/${file}`,
          `missing translation key '${key}' present in tr/${file}`,
        )
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 3. TypeScript AST + TypeChecker checks
// ---------------------------------------------------------------------------

function createTsProgram() {
  const configPath = ts.findConfigFile(
    FRONTEND_DIR,
    ts.sys.fileExists,
    'tsconfig.build.json',
  )
  if (!configPath) {
    throw new Error('Could not locate tsconfig.build.json')
  }
  const configFile = ts.readConfigFile(configPath, ts.sys.readFile)
  if (configFile.error) {
    throw new Error(
      ts.flattenDiagnosticMessageText(configFile.error.messageText, '\n'),
    )
  }
  const parsed = ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    path.dirname(configPath),
  )
  return ts.createProgram({
    rootNames: parsed.fileNames,
    options: parsed.options,
  })
}

function isZustandStoreType(type) {
  if (!type) return false
  return Boolean(
    type.getProperty('getState') &&
      type.getProperty('setState') &&
      type.getProperty('subscribe'),
  )
}

function isCallableType(type) {
  return Boolean(type && type.getCallSignatures().length > 0)
}

function isReactName(name, isTsx) {
  if (/^use[A-Z]/.test(name)) return true
  if (isTsx && /^[A-Z]/.test(name)) return true
  return false
}

function findEnclosingReactFunction(node, isTsx) {
  let cur = node.parent
  while (cur) {
    if (
      ts.isFunctionDeclaration(cur) &&
      cur.name &&
      isReactName(cur.name.text, isTsx)
    ) {
      return { name: cur.name.text, fn: cur }
    }
    if (ts.isArrowFunction(cur) || ts.isFunctionExpression(cur)) {
      if (
        ts.isFunctionExpression(cur) &&
        cur.name &&
        isReactName(cur.name.text, isTsx)
      ) {
        return { name: cur.name.text, fn: cur }
      }
      if (
        ts.isVariableDeclaration(cur.parent) &&
        ts.isIdentifier(cur.parent.name) &&
        isReactName(cur.parent.name.text, isTsx)
      ) {
        return { name: cur.parent.name.text, fn: cur }
      }
      // Handles memo(() => ...), forwardRef(() => ...), etc.
      if (
        ts.isCallExpression(cur.parent) &&
        ts.isVariableDeclaration(cur.parent.parent) &&
        ts.isIdentifier(cur.parent.parent.name) &&
        isReactName(cur.parent.parent.name.text, isTsx)
      ) {
        return { name: cur.parent.parent.name.text, fn: cur }
      }
    }
    cur = cur.parent
  }
  return null
}

function isDeferredExecution(node, reactFn) {
  let cur = node.parent
  while (cur && cur !== reactFn) {
    if (
      ts.isArrowFunction(cur) ||
      ts.isFunctionExpression(cur) ||
      ts.isFunctionDeclaration(cur) ||
      ts.isMethodDeclaration(cur)
    ) {
      return true
    }
    if (
      ts.isCallExpression(cur) &&
      ts.isIdentifier(cur.expression) &&
      cur.expression.text === 'useRef'
    ) {
      return true
    }
    cur = cur.parent
  }
  return false
}

function unwrapParens(expr) {
  let cur = expr
  while (ts.isParenthesizedExpression(cur)) {
    cur = cur.expression
  }
  return cur
}

function isUnstableSelectorExpression(expr) {
  const unwrapped = unwrapParens(expr)
  if (
    ts.isObjectLiteralExpression(unwrapped) ||
    ts.isArrayLiteralExpression(unwrapped)
  ) {
    return 'new object/array literal'
  }
  if (
    ts.isCallExpression(unwrapped) &&
    ts.isPropertyAccessExpression(unwrapped.expression) &&
    UNSTABLE_ARRAY_METHODS.has(unwrapped.expression.name.text)
  ) {
    return `.${unwrapped.expression.name.text}() creates a new array reference`
  }
  return null
}

function findUnstableSelectorReason(fn) {
  if (!ts.isBlock(fn.body)) {
    return isUnstableSelectorExpression(fn.body)
  }
  let reason = null
  function scanBlock(node) {
    if (reason) return
    if (
      node !== fn &&
      (ts.isArrowFunction(node) ||
        ts.isFunctionExpression(node) ||
        ts.isFunctionDeclaration(node))
    ) {
      return
    }
    if (ts.isReturnStatement(node) && node.expression) {
      reason = isUnstableSelectorExpression(node.expression)
      return
    }
    ts.forEachChild(node, scanBlock)
  }
  scanBlock(fn.body)
  return reason
}

function reportGetStateValueAccess(rel, line, storeName, propDesc, isDeferred) {
  if (isDeferred) {
    reportWarning(
      'zustand/getstate-value-review',
      `${rel}:${line}`,
      `${storeName}.getState() reads ${propDesc} inside a callback/effect/ref — keep only if an on-demand non-subscribing read is strictly necessary; otherwise use ${storeName}((s) => s.${propDesc})`,
    )
  } else {
    reportError(
      'zustand/no-getstate-in-render',
      `${rel}:${line}`,
      `do not read ${storeName}.getState().${propDesc} during render — use a selector hook ${storeName}((s) => s.${propDesc})`,
    )
  }
}

function checkTypeScriptBestPractices() {
  const program = createTsProgram()
  const checker = program.getTypeChecker()

  for (const sf of program.getSourceFiles()) {
    if (sf.isDeclarationFile) continue
    const full = path.resolve(sf.fileName)
    if (!full.startsWith(SRC_DIR + path.sep)) continue

    const rel = toPosix(path.relative(SRC_DIR, full))
    if (isExcludedPath(rel)) continue
    if (/\.(test|spec)\.tsx?$/.test(rel)) continue

    const isTsx = rel.endsWith('.tsx')
    const storeFile = isStoreFile(rel)
    const componentFile = isComponentFile(rel)

    // --- File size checks (exempt installed/primitive UI elements) ---
    if (!isPrimitiveUiElement(rel)) {
      const lineCount = countLines(sf.text)
      if (storeFile && lineCount > MAX_STORE_LINES) {
        reportError(
          'size/max-store-lines',
          rel,
          `${lineCount} lines exceeds max ${MAX_STORE_LINES} lines for a Zustand store — split by responsibility`,
        )
      } else if (!storeFile && lineCount > MAX_FILE_LINES) {
        reportError(
          'size/max-file-lines',
          rel,
          `${lineCount} lines exceeds max ${MAX_FILE_LINES} lines — split into smaller components, hooks, or helpers`,
        )
      }
    }

    function visit(node) {
      // --- Import checks ---
      if (
        ts.isImportDeclaration(node) &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        const spec = node.moduleSpecifier.text
        const clause = node.importClause
        const isTypeOnly =
          Boolean(clause?.isTypeOnly) ||
          Boolean(
            clause &&
              !clause.name &&
              clause.namedBindings &&
              ts.isNamedImports(clause.namedBindings) &&
              clause.namedBindings.elements.length > 0 &&
              clause.namedBindings.elements.every((el) => el.isTypeOnly),
          )

        if (storeFile && /-store(\.tsx?)?$|^@\/store\//.test(spec)) {
          reportError(
            'zustand/no-cross-store-import',
            `${rel}:${lineOf(sf, node)}`,
            `store file must not import another store ('${spec}'); coordinate stores in an orchestrator hook`,
          )
        }

        if (
          !isTypeOnly &&
          !isApiClientAllowed(rel) &&
          (spec === '@/client' || spec.startsWith('@/client/'))
        ) {
          reportError(
            'arch/api-client-isolation',
            `${rel}:${lineOf(sf, node)}`,
            `runtime import from '${spec}' is only allowed in hooks/ or lib/; move it into a custom hook`,
          )
        }
      }

      // --- import.meta.env check ---
      if (
        ts.isPropertyAccessExpression(node) &&
        node.name.text === 'env' &&
        ts.isMetaProperty(node.expression) &&
        node.expression.keywordToken === ts.SyntaxKind.ImportKeyword &&
        !isEnvModule(rel)
      ) {
        const parent = node.parent
        const accessedKey =
          ts.isPropertyAccessExpression(parent) && parent.expression === node
            ? parent.name.text
            : null
        if (!accessedKey || !VITE_BUILTIN_ENV_KEYS.has(accessedKey)) {
          reportError(
            'env/use-config-module',
            `${rel}:${lineOf(sf, node)}`,
            `read ${accessedKey ? `import.meta.env.${accessedKey}` : 'import.meta.env'} via '@/lib/env' instead of import.meta.env directly`,
          )
        }
      }

      // --- as unknown as Record<...> check ---
      if (
        ts.isAsExpression(node) &&
        ts.isAsExpression(node.expression) &&
        node.expression.type.kind === ts.SyntaxKind.UnknownKeyword &&
        /^Record\s*</.test(node.type.getText(sf))
      ) {
        const typeText = node.type.getText(sf).replace(/\s+/g, ' ')
        reportError(
          'arch/no-double-record-cast',
          `${rel}:${lineOf(sf, node)}`,
          `avoid '${typeText}' double cast via 'as unknown as'; serialize/validate with typed helpers`,
        )
      }

      // --- Call expression checks ---
      if (ts.isCallExpression(node)) {
        const expr = node.expression

        // 1. Raw TanStack Query hooks in components/pages.
        if (
          componentFile &&
          ts.isIdentifier(expr) &&
          RAW_QUERY_HOOKS.has(expr.text)
        ) {
          reportError(
            'arch/no-raw-query-in-components',
            `${rel}:${lineOf(sf, node)}`,
            `do not call ${expr.text}() in a component; expose it through a custom hook`,
          )
        }

        // 2. i18n.t(...) inside .tsx React components.
        if (
          isTsx &&
          ts.isPropertyAccessExpression(expr) &&
          ts.isIdentifier(expr.expression) &&
          expr.expression.text === 'i18n' &&
          expr.name.text === 't' &&
          findEnclosingReactFunction(node, isTsx)
        ) {
          reportError(
            'i18n/no-direct-instance-in-components',
            `${rel}:${lineOf(sf, node)}`,
            'use useTranslation() instead of calling i18n.t() directly in a React component',
          )
        }

        // 3. Zustand useXStore.getState() checks inside React components/hooks.
        if (
          ts.isPropertyAccessExpression(expr) &&
          expr.name.text === 'getState'
        ) {
          const storeType = checker.getTypeAtLocation(expr.expression)
          if (isZustandStoreType(storeType)) {
            const reactCtx = findEnclosingReactFunction(node, isTsx)
            if (reactCtx) {
              const storeName = expr.expression.getText(sf)
              const line = lineOf(sf, node)
              const deferred = isDeferredExecution(node, reactCtx.fn)
              const parent = node.parent

              // Case A: useXStore.getState().prop
              if (
                ts.isPropertyAccessExpression(parent) &&
                parent.expression === node
              ) {
                const propName = parent.name.text
                const propType = checker.getTypeAtLocation(parent)
                if (isCallableType(propType)) {
                  reportError(
                    'zustand/no-getstate-action',
                    `${rel}:${line}`,
                    `do not access action '${propName}' via ${storeName}.getState() in ${reactCtx.name} — select it with ${storeName}((s) => s.${propName})`,
                  )
                } else {
                  reportGetStateValueAccess(
                    rel,
                    line,
                    storeName,
                    propName,
                    deferred,
                  )
                }
              }
              // Case B: const { a, b } = useXStore.getState()
              else if (
                ts.isVariableDeclaration(parent) &&
                ts.isObjectBindingPattern(parent.name)
              ) {
                const stateType = checker.getTypeAtLocation(node)
                for (const el of parent.name.elements) {
                  const propName = (el.propertyName ?? el.name).getText(sf)
                  const sym = stateType.getProperty(propName)
                  const propType = sym
                    ? checker.getTypeOfSymbolAtLocation(sym, el)
                    : null
                  if (isCallableType(propType)) {
                    reportError(
                      'zustand/no-getstate-action',
                      `${rel}:${line}`,
                      `do not destructure action '${propName}' from ${storeName}.getState() in ${reactCtx.name} — select it with ${storeName}((s) => s.${propName})`,
                    )
                  } else {
                    reportGetStateValueAccess(
                      rel,
                      line,
                      storeName,
                      propName,
                      deferred,
                    )
                  }
                }
              }
              // Case C: const state = useXStore.getState(); state.prop
              else if (
                ts.isVariableDeclaration(parent) &&
                ts.isIdentifier(parent.name)
              ) {
                const varSym = checker.getSymbolAtLocation(parent.name)
                const scope =
                  parent.parent?.parent?.parent ?? reactCtx.fn.body ?? sf
                let sawPropAccess = false
                function scanAliasUses(n) {
                  if (
                    ts.isPropertyAccessExpression(n) &&
                    ts.isIdentifier(n.expression) &&
                    checker.getSymbolAtLocation(n.expression) === varSym
                  ) {
                    sawPropAccess = true
                    const propName = n.name.text
                    const propType = checker.getTypeAtLocation(n)
                    const accessLine = lineOf(sf, n)
                    if (isCallableType(propType)) {
                      reportError(
                        'zustand/no-getstate-action',
                        `${rel}:${accessLine}`,
                        `do not call action '${propName}' via ${storeName}.getState() in ${reactCtx.name} — select it with ${storeName}((s) => s.${propName})`,
                      )
                    } else {
                      reportGetStateValueAccess(
                        rel,
                        accessLine,
                        storeName,
                        propName,
                        deferred,
                      )
                    }
                  }
                  ts.forEachChild(n, scanAliasUses)
                }
                if (varSym) scanAliasUses(scope)
                if (!sawPropAccess && !deferred) {
                  reportError(
                    'zustand/no-getstate-in-render',
                    `${rel}:${line}`,
                    `do not read ${storeName}.getState() during render — use selector hooks instead`,
                  )
                }
              }
            }
          }
        }

        // 4. Direct Zustand store hook call: useXStore(...)
        const calleeType = checker.getTypeAtLocation(expr)
        if (isZustandStoreType(calleeType)) {
          const storeName = expr.getText(sf)
          const line = lineOf(sf, node)
          if (node.arguments.length === 0) {
            reportError(
              'zustand/no-whole-store-subscription',
              `${rel}:${line}`,
              `do not call ${storeName}() without a selector; select individual fields/actions`,
            )
          } else {
            const firstArg = node.arguments[0]
            if (
              ts.isArrowFunction(firstArg) ||
              ts.isFunctionExpression(firstArg)
            ) {
              const reason = findUnstableSelectorReason(firstArg)
              if (reason) {
                reportError(
                  'zustand/no-unstable-selector',
                  `${rel}:${line}`,
                  `selector on ${storeName} returns ${reason}; select stable raw state and derive with useMemo (or useShallow)`,
                )
              }
            }
          }
        }

        // 5. Root-level state spread in Zustand set((s) => ({ ...s, ... }))
        if (
          storeFile &&
          ts.isIdentifier(expr) &&
          expr.text === 'set' &&
          node.arguments.length > 0
        ) {
          const updater = node.arguments[0]
          if (
            ts.isArrowFunction(updater) &&
            updater.parameters.length > 0 &&
            ts.isIdentifier(updater.parameters[0].name)
          ) {
            const paramName = updater.parameters[0].name.text
            const body = unwrapParens(updater.body)
            if (ts.isObjectLiteralExpression(body)) {
              for (const prop of body.properties) {
                if (
                  ts.isSpreadAssignment(prop) &&
                  ts.isIdentifier(prop.expression) &&
                  prop.expression.text === paramName
                ) {
                  reportError(
                    'zustand/no-root-spread-set',
                    `${rel}:${lineOf(sf, prop)}`,
                    `do not spread '${paramName}' at root level in set(); Zustand shallow-merges root state automatically`,
                  )
                }
              }
            }
          }
        }
      }

      ts.forEachChild(node, visit)
    }

    visit(sf)
  }
}

// ---------------------------------------------------------------------------
// Run all checks
// ---------------------------------------------------------------------------

checkNaming()
checkLocaleParity()
checkTypeScriptBestPractices()

if (!HIDE_WARNINGS && warnings.length > 0) {
  for (const w of warnings) {
    console.warn(`WARN  [${w.rule}] ${w.location}: ${w.message}`)
  }
}

if (errors.length > 0) {
  for (const e of errors) {
    console.error(`ERROR [${e.rule}] ${e.location}: ${e.message}`)
  }
  console.error(
    `\nFrontend best-practices check failed: ${errors.length} error(s), ${warnings.length} warning(s).`,
  )
  process.exit(1)
}

console.log(
  `Frontend best-practices checks passed!${warnings.length > 0 ? ` (${warnings.length} warning(s))` : ''}`,
)
