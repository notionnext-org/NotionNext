const fs = require('fs')
const path = require('path')

const WORKFLOWS_DIR = path.join(__dirname, '..', '.github', 'workflows')

function readWorkflow(fileName) {
  return fs.readFileSync(path.join(WORKFLOWS_DIR, fileName), 'utf8')
}

function getUncommentedLines(content) {
  return content
    .split(/\r?\n/)
    .filter(line => !line.trimStart().startsWith('#'))
}

function listWorkflowFiles() {
  return fs
    .readdirSync(WORKFLOWS_DIR)
    .filter(name => /\.(yml|yaml)$/i.test(name))
    .sort()
}

describe('GitHub Actions workflows fork safety', () => {
  test('pushUrl only runs on manual dispatch and uses Python 3.12', () => {
    const activeLines = getUncommentedLines(readWorkflow('pushUrl.yml'))
    const hasLine = pattern => activeLines.some(line => pattern.test(line))

    expect(hasLine(/^\s*workflow_dispatch:\s*$/)).toBe(true)
    expect(hasLine(/^\s*schedule:\s*$/)).toBe(false)
    expect(hasLine(/^\s*push:\s*$/)).toBe(false)
    expect(hasLine(/python-version:\s*['"]?3\.12['"]?/)).toBe(true)
    expect(hasLine(/python-version:\s*['"]?3\.8(?:['"\s]|$)/)).toBe(false)
  })

  test.each([
    'deploy-docs-site.yml',
    'stale.yml',
    'codeql-analysis.yml',
    'docker-ghcr.yaml'
  ])('%s guards non-upstream fork runs', fileName => {
    const content = readWorkflow(fileName)
    expect(content).toContain('!github.event.repository.fork')
  })

  test.each(['codeql-analysis.yml', 'docker-ghcr.yaml'])(
    '%s keeps pull_request checks enabled alongside fork guard',
    fileName => {
      const content = readWorkflow(fileName)
      expect(content).toContain('!github.event.repository.fork')
      expect(content).toContain("github.event_name == 'pull_request'")
    }
  )

  test('no workflow uses EOL Python 3.8 or unguarded schedules', () => {
    const workflowFiles = listWorkflowFiles()
    const eolPy38 = /python-version:\s*['"]?3\.8(?:['"\s]|$)/i
    expect(workflowFiles.length).toBeGreaterThan(0)

    for (const fileName of workflowFiles) {
      const activeText = getUncommentedLines(readWorkflow(fileName)).join('\n')

      expect(activeText).not.toMatch(eolPy38)

      if (/^\s*schedule:\s*$/m.test(activeText)) {
        const hasGuard =
          activeText.includes('github.event.repository.fork') ||
          activeText.includes('github.repository') ||
          activeText.includes('vars.')
        expect({ fileName, hasGuard }).toEqual({ fileName, hasGuard: true })
      }
    }
  })
})
