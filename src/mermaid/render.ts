import { createHash } from 'node:crypto'
import { Resvg } from '@resvg/resvg-js'
import { loadMermaid } from './env.js'

let diagramIdCounter = 0

export function getMermaidHash(code: string): string {
  return createHash('md5').update(code).digest('hex').slice(0, 12)
}

export function getMermaidFilename(code: string): string {
  return `mermaid-${getMermaidHash(code)}.png`
}

export async function isMermaidAvailable(): Promise<boolean> {
  return true
}

export async function closeBrowser(): Promise<void> {
  // No browser to close - kept for API compatibility
}

export async function renderMermaid(code: string): Promise<Buffer> {
  const m = await loadMermaid()

  // Generate unique ID for this diagram
  const id = `mermaid-${diagramIdCounter++}`

  // Render to SVG (ELK renderer is set globally in loadMermaid)
  let { svg } = await m.render(id, code)

  // Fix SVG dimensions: mermaid outputs width="100%" and NO height attribute on <svg>
  // resvg needs explicit dimensions to render correctly, extract from viewBox
  const viewBoxMatch = svg.match(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/)
  if (viewBoxMatch) {
    const [, width, height] = viewBoxMatch
    // Replace width="100%" and inject height (mermaid doesn't set height on <svg>)
    svg = svg.replace(/<svg([^>]*)width="100%"([^>]*)>/, `<svg$1width="${width}" height="${height}"$2>`)
    // Remove max-width style that can confuse renderers
    svg = svg.replace(/style="[^"]*max-width:[^;]*;?\s*"/, '')
  }

  // resvg doesn't support orient="auto-start-reverse" on markers
  svg = svg.replace(/orient="auto-start-reverse"/g, 'orient="auto"')

  // Convert SVG to PNG with 4x scale for crisp images
  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'zoom',
      value: 4,
    },
    background: 'white',
  })

  const pngData = resvg.render()
  return Buffer.from(pngData.asPng())
}
