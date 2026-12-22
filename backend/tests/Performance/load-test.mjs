// Response time of the map and dashboard pages under a simulated load.
//
//   node tests/Performance/load-test.mjs [http://localhost:8001/api] [users] [seconds]
//
// Each virtual user sends its next request as soon as the previous one is answered.

const [base = 'http://localhost:8001/api', users = '10', seconds = '6'] = process.argv.slice(2)

const login = await fetch(`${base}/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  body: JSON.stringify({ email: 'admin@rasdplus.dz', password: 'password' }),
})
if (!login.ok) throw new Error(`Sign-in failed: ${login.status}`)
const { token } = await login.json()

const scenarios = {
  'Home counters': '/stats',
  'Map (500 reports)': '/reports?per_page=500',
  'Dashboard list (100 reports)': '/dashboard/reports?per_page=100',
  'Dashboard statistics': '/analytics',
}

async function measure(path, concurrency) {
  const times = []
  let failures = 0
  const end = performance.now() + Number(seconds) * 1000
  const user = async () => {
    while (performance.now() < end) {
      const start = performance.now()
      try {
        const response = await fetch(base + path, { headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } })
        await response.arrayBuffer()
        if (!response.ok) failures++
      } catch {
        failures++
      }
      times.push(performance.now() - start)
    }
  }
  await Promise.all(Array.from({ length: concurrency }, user))
  times.sort((a, b) => a - b)
  const percentile = (p) => Math.round(times[Math.min(times.length - 1, Math.floor(times.length * p))])
  return { users: concurrency, requests: times.length, 'req/s': Math.round(times.length / Number(seconds)), 'median ms': percentile(0.5), 'p95 ms': percentile(0.95), failures }
}

const results = {}
for (const [name, path] of Object.entries(scenarios)) {
  for (const concurrency of [1, Number(users)]) results[`${name} x${concurrency}`] = await measure(path, concurrency)
}
console.table(results)
