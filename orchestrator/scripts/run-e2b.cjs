// TONY E2B sandbox runner. Runs a shell command in a fresh ephemeral E2B
// sandbox and prints the result as one line of JSON.
// Usage: node run-e2b.js "<command>"
const fs = require('fs')
const { Sandbox } = require('/Users/jnoulowe/deepseek-harness/node_modules/.pnpm/e2b@2.29.1/node_modules/e2b')

function readEnv(key) {
  const txt = fs.readFileSync('/Users/jnoulowe/Desktop/tony/.env', 'utf8')
  const m = txt.match(new RegExp('^' + key + '=(.*)$', 'm'))
  return m ? m[1].trim() : ''
}

async function main() {
  const cmd = process.argv[2]
  if (!cmd) {
    console.error(JSON.stringify({ error: 'usage: node run-e2b.js "<command>"' }))
    process.exit(2)
  }
  const apiKey = readEnv('E2B_API_KEY')
  const sb = await Sandbox.create({ apiKey, timeoutMs: 180000 })
  try {
    const h = await sb.commands.run(cmd)
    console.log(JSON.stringify({
      sandboxId: sb.sandboxId,
      stdout: h.stdout || '',
      stderr: h.stderr || '',
      exitCode: h.exitCode,
      error: h.error ? String(h.error) : null,
    }))
  } finally {
    await sb.kill()
  }
}

main().catch((e) => {
  console.error(JSON.stringify({ error: e && e.message ? e.message : String(e) }))
  process.exit(1)
})
