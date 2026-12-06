import { createRequire } from 'node:module'
import type { ELKConstructorArguments, ELK as ElkInstance } from 'elkjs/lib/elk-api.js'
import type { Mermaid } from 'mermaid'

const require = createRequire(import.meta.url)

let ready: Promise<Mermaid> | undefined

/** Initialized Mermaid using ELK; the first call installs a process-wide svgdom `window`/`document`
 * and the result, failure included, is memoized. */
export function loadMermaid(): Promise<Mermaid> {
  ready ??= setup()
  return ready
}

async function setup(): Promise<Mermaid> {
  // elkjs binds its GWT $wnd on first construction; before the window swap that is Node's global,
  // which has every builtin GWT expects, unlike svgdom's window.
  const ELK = require('elkjs/lib/elk.bundled.js') as new (args?: ELKConstructorArguments) => ElkInstance
  new ELK()

  const { JSDOM } = await import('jsdom')
  const { createHTMLWindow } = await import('svgdom')
  const { default: createDOMPurify } = await import('dompurify')

  const jsdomWindow = new JSDOM('').window
  // dompurify's Node export is inert without a window; mermaid imports this same instance.
  Object.assign(createDOMPurify, createDOMPurify(jsdomWindow))
  const svgWindow = createHTMLWindow()
  Object.assign(globalThis, { window: svgWindow, document: svgWindow.document })
  // mermaid builds diagram CSS through a bare global CSSStyleSheet, which neither Node nor svgdom has.
  if (!('CSSStyleSheet' in globalThis)) {
    Object.assign(globalThis, { CSSStyleSheet: jsdomWindow.CSSStyleSheet })
  }

  const { default: mermaid } = await import('mermaid')
  mermaid.initialize({
    startOnLoad: false,
    htmlLabels: false, // svgdom has no HTML layout for foreignObject labels
    securityLevel: 'strict',
    logLevel: 'fatal',
    layout: 'elk', // mermaid's default, but the tiny build silently falls back to dagre
    flowchart: { htmlLabels: false },
  })
  return mermaid
}
