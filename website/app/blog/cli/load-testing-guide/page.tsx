'use client'

import Link from 'next/link'
import { Calendar, User, ArrowLeft } from 'lucide-react'

export default function BlogPost() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto">
          <Link href="/blog/cli" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to Blog
          </Link>

          <article className="prose prose-invert max-w-none">
            <div className="mb-8 border-b border-dark-border pb-8">
              <h1 className="text-4xl font-bold text-white mb-4">Load Testing Your APIs with PingPong</h1>
              <div className="flex items-center gap-6 text-gray-400">
                <span className="flex items-center gap-2">
                  <Calendar size={16} />
                  November 8, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={16} />
                  Dev Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300">
              <p className="text-xl leading-relaxed">
                Can your API handle 1000 concurrent users? Wondering how long it takes to process 10,000 requests? Load testing reveals performance bottlenecks before your users do. Let's explore PingPong's powerful load testing capabilities.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Why Load Test?</h2>
              <ul className="space-y-2 ml-6 list-disc">
                <li>Identify performance bottlenecks before production</li>
                <li>Validate your infrastructure can handle peak load</li>
                <li>Optimize database queries and API endpoints</li>
                <li>Plan capacity requirements</li>
                <li>Ensure SLA compliance</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Simple Load Test</h2>
              <p>Test an endpoint with 100 requests using 10 concurrent connections:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300">
                <div>pingpong load https://api.mockly.codes/users -n 100 -c 10</div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Advanced Load Testing</h2>
              <p>Test with ramping load over time:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300">
                <div>pingpong load https://api.mockly.codes/users \</div>
                <div>  --duration 60 \</div>
                <div>  --rate 20 \</div>
                <div>  -c 20</div>
              </div>
              <p className="text-sm text-gray-400">This runs a 60-second test with 20 requests/sec using 20 concurrent connections.</p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Understanding Results</h2>
              <p>PingPong reports:</p>
              <ul className="space-y-2 ml-6 list-disc">
                <li><strong>Latency:</strong> min, mean, median, p95, p99, max response times</li>
                <li><strong>Throughput:</strong> requests/sec and bytes/sec</li>
                <li><strong>Success Rate:</strong> completed vs failed requests</li>
                <li><strong>Status Codes:</strong> distribution of 2xx, 4xx, 5xx responses</li>
                <li><strong>Virtual Users:</strong> min, max, peak concurrent connections</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Performance Benchmarks</h2>
              <p>Good performance targets:</p>
              <ul className="space-y-2 ml-6 list-disc">
                <li><strong>P95 Latency:</strong> &lt; 500ms</li>
                <li><strong>Success Rate:</strong> &gt; 99%</li>
                <li><strong>Throughput:</strong> Depends on your SLA</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Best Practices</h2>
              <ul className="space-y-3 ml-6 list-disc">
                <li>Test against realistic endpoints (not just /")</li>
                <li>Gradually increase load to find breaking point</li>
                <li>Test multiple scenarios (authenticated, unauthenticated, errors)</li>
                <li>Run tests in staging, not production</li>
                <li>Export results for reporting: <code className="bg-gray-900 px-2 py-1 rounded text-primary-300 text-xs">-o results.json</code></li>
              </ul>

              <div className="bg-primary-900/20 border-l-4 border-primary-500 p-6 rounded mt-8">
                <p className="font-semibold text-white mb-2">⚡ Pro Tip</p>
                <p className="text-sm">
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

