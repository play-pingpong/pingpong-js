
import { Link } from 'react-router-dom'
import { Calendar, User, ArrowLeft, Terminal } from 'lucide-react'

export default function BlogPost() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <Link to="/blog/cli" className="inline-flex items-center text-accent-purple hover:text-accent-purple/80 mb-12 font-semibold transition-all hover:gap-3 gap-2">
            <ArrowLeft size={20} />
            Back to Blog
          </Link>

          <article className="prose prose-invert max-w-none">
            <div className="mb-12 pb-8 border-b border-gray-700/50">
              <div className="inline-flex items-center gap-2 bg-accent-purple/10 border border-accent-purple/20 rounded-full px-4 py-2 mb-6">
                <Terminal className="text-accent-purple" size={18} />
                <span className="text-sm font-semibold text-gray-200">CLI Tool</span>
              </div>
              <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">Load Testing Your APIs with PingPong</h1>
              <div className="flex items-center gap-6 text-gray-400 text-sm">
                <span className="flex items-center gap-2">
                  <Calendar size={18} />
                  November 8, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={18} />
                  Dev Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300 text-lg leading-relaxed">
              <p className="text-xl lg:text-2xl leading-relaxed text-gray-200">
                Can your API handle 1000 concurrent users? Wondering how long it takes to process 10,000 requests? Load testing reveals performance bottlenecks before your users do. Let's explore PingPong's powerful load testing capabilities.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Why Load Test?</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-purple">
                <li>Identify performance bottlenecks before production</li>
                <li>Validate your infrastructure can handle peak load</li>
                <li>Optimize database queries and API endpoints</li>
                <li>Plan capacity requirements</li>
                <li>Ensure SLA compliance</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Simple Load Test</h2>
              <p>Test an endpoint with 100 requests using 10 concurrent connections:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200">
                <div>pingpong load https://api.mockly.codes/users -n 100 -c 10</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Advanced Load Testing</h2>
              <p>Test with ramping load over time:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200">
                <div>pingpong load https://api.mockly.codes/users \</div>
                <div>  --duration 60 \</div>
                <div>  --rate 20 \</div>
                <div>  -c 20</div>
              </div>
              <p className="text-sm text-gray-400">This runs a 60-second test with 20 requests/sec using 20 concurrent connections.</p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Understanding Results</h2>
              <p>PingPong reports:</p>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-purple">
                <li><strong className="text-white">Latency:</strong> min, mean, median, p95, p99, max response times</li>
                <li><strong className="text-white">Throughput:</strong> requests/sec and bytes/sec</li>
                <li><strong className="text-white">Success Rate:</strong> completed vs failed requests</li>
                <li><strong className="text-white">Status Codes:</strong> distribution of 2xx, 4xx, 5xx responses</li>
                <li><strong className="text-white">Virtual Users:</strong> min, max, peak concurrent connections</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Performance Benchmarks</h2>
              <p>Good performance targets:</p>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-purple">
                <li><strong className="text-white">P95 Latency:</strong> &lt; 500ms</li>
                <li><strong className="text-white">Success Rate:</strong> &gt; 99%</li>
                <li><strong className="text-white">Throughput:</strong> Depends on your SLA</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Best Practices</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-purple">
                <li>Test against realistic endpoints (not just /")</li>
                <li>Gradually increase load to find breaking point</li>
                <li>Test multiple scenarios (authenticated, unauthenticated, errors)</li>
                <li>Run tests in staging, not production</li>
                <li>Export results for reporting: <code className="bg-gray-900/50 px-3 py-1.5 rounded-lg text-accent-purple font-mono text-sm">-o results.json</code></li>
              </ul>

              <div className="bg-gradient-to-br from-accent-purple/10 to-primary-400/10 border border-accent-purple/30 rounded-xl p-8 mt-12 backdrop-blur-sm">
                <p className="font-bold text-white text-xl mb-3">⚡ Pro Tip</p>
                <p>
                  Load test your API before production deployments. Document the baseline performance. Compare future tests against the baseline to catch performance regressions.
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}
