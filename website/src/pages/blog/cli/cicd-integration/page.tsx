
import { Link } from 'react-router-dom'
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
              <h1 className="text-4xl font-bold text-white mb-4">Integrating PingPong CLI in CI/CD Pipelines</h1>
              <div className="flex items-center gap-6 text-gray-400">
                <span className="flex items-center gap-2">
                  <Calendar size={16} />
                  November 2, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={16} />
                  DevOps Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300">
              <p className="text-xl leading-relaxed">
                Ensure your APIs work every time you deploy. Integrate PingPong CLI into your GitHub Actions, GitLab CI, or Jenkins pipelines for automated API testing.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Why API Testing in CI/CD?</h2>
              <ul className="space-y-2 ml-6 list-disc">
                <li>Catch API bugs before production</li>
                <li>Validate deployments work correctly</li>
                <li>Test against staging before prod rollout</li>
                <li>Run on every commit for fast feedback</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">GitHub Actions Example</h2>
              <p>Add this to your `.github/workflows/api-tests.yml`:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300 overflow-x-auto">
                <div>name: API Tests</div>
                <div></div>
                <div>on: [push, pull_request]</div>
                <div></div>
                <div>jobs:</div>
                <div>  test:</div>
                <div>    runs-on: ubuntu-latest</div>
                <div>    steps:</div>
                <div>      - uses: actions/checkout@v2</div>
                <div>      - name: Install PingPong</div>
                <div>        run: npm install -g @pingpong/cli</div>
              <div>      - name: Health Check</div>
              <div>        run: |</div>
              <div>          pingpong send GET {'${{ secrets.API_URL }}'}/health \</div>
              <div>            --assert &quot;status == 200&quot;</div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Using Assertions</h2>
              <p>Assertions validate responses. Fail the build if assertions fail:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300">
                <div>pingpong send GET {'${{ secrets.API_URL }}'}/health \</div>
                <div>  --assert &quot;status == 200&quot; \</div>
                <div>  --assert &quot;time &lt; 1000&quot; \</div>
                <div>  --assert &quot;body.version exists&quot;</div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Environment Variables</h2>
              <p>Pass secrets safely:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300">
                <div>export API_KEY={'${{ secrets.API_KEY }}'}</div>
                <div>pingpong send GET https://api.mockly.codes/users \</div>
                <div>  -H &quot;Authorization: Bearer $API_KEY&quot;</div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Test Collections in CI</h2>
              <p>Export your collection and test it in CI:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300">
                <div>pingpong collection:run collection.json --file \</div>
                <div>  -e prod \</div>
                <div>  --assert-all</div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Exit Codes</h2>
              <p>PingPong exits with appropriate codes:</p>
              <ul className="space-y-2 ml-6 list-disc">
                <li><strong>0:</strong> All assertions passed</li>
                <li><strong>1:</strong> API returned error</li>
                <li><strong>2:</strong> Assertions failed</li>
                <li><strong>3:</strong> Network error</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Best Practices</h2>
              <ul className="space-y-3 ml-6 list-disc">
                <li>Test critical paths for every deploy</li>
                <li>Use meaningful assertion messages</li>
                <li>Store collections in git</li>
                <li>Version your tests with your API</li>
                <li>Email team on test failures</li>
                <li>Track test metrics over time</li>
              </ul>

              <div className="bg-primary-900/20 border-l-4 border-primary-500 p-6 rounded mt-8">
                <p className="font-semibold text-white mb-2">✅ Validation Before Deploy</p>
                <p className="text-sm">
                  Your CI should validate the API before allowing production deployments. Run comprehensive tests. Only deploy if all tests pass.
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}

