export const GITHUB_REPO = "https://github.com/conconthecoder/design-palettes"

const RAW_ROOT = "https://raw.githubusercontent.com/conconthecoder/design-palettes/main"

export function designRawUrl(name: string): string {
  return `${RAW_ROOT}/palettes/${name}/DESIGN.md`
}

export function installCommand(name: string): string {
  return `curl -fsSL ${RAW_ROOT}/install.sh | sh -s ${name}`
}

export function claudePrompt(name: string, topic: string): string {
  const subject = topic.trim() || "___"
  return `Create a website about ${subject} using the design palette at ${designRawUrl(name)}`
}

export function claudeHref(prompt: string): string {
  return `https://claude.ai/new?q=${encodeURIComponent(prompt)}`
}
