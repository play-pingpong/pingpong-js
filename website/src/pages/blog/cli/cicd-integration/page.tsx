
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
              <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">Integrating PingPong CLI in CI/CD Pipelines</h1>
              <div className="flex items-center gap-6 text-gray-400 text-sm">
                <span className="flex items-center gap-2">
                  <Calendar size={18} />
                  November 2, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={18} />
                  DevOps Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300 text-lg leading-relaxed">
              <p className="text-xl lg:text-2xl leading-relaxed text-gray-200">
                Ensure your APIs work every time you deploy. Integrate PingPong CLI into your GitHub Actions, GitLab CI, or Jenkins pipelines for automated API testing.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Why API Testing in CI/CD?</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-purple">
                <li>Catch API bugs before production</li>
                <li>Validate deployments work correctly</li>
                <li>Test against staging before prod rollout</li>
                <li>Run on every commit for fast feedback</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">GitHub Actions Example</h2>
              <p>Add this to your `.github/workflows/api-tests.yml`:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200 overflow-x-auto">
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
                <div>        run: npm install -g @0xpingpong/cli</div>
              <div>      - name: Health Check</div>
              <div>        run: |</div>
              <div>          pingpong send GET {'${{ secrets.API_URL }}'}/health \</div>
              <div>            --assert &quot;status == 200&quot;</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Using Assertions</h2>
              <p>Assertions validate responses. Fail the build if assertions fail:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200">
                <div>pingpong send GET {'${{ secrets.API_URL }}'}/health \</div>
                <div>  --assert &quot;status == 200&quot; \</div>
                <div>  --assert &quot;time &lt; 1000&quot; \</div>
                <div>  --assert &quot;body.version exists&quot;</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Environment Variables</h2>
              <p>Pass secrets safely:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200">
                <div>export API_KEY={'${{ secrets.API_KEY }}'}</div>
                <div>pingpong send GET https://api.mockly.codes/users \</div>
                <div>  -H &quot;Authorization: Bearer $API_KEY&quot;</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Test Collections in CI</h2>
              <p>Export your collection and test it in CI:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200">
                <div>pingpong collection:run collection.json --file \</div>
                <div>  -e prod \</div>
                <div>  --assert-all</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Exit Codes</h2>
              <p>PingPong exits with appropriate codes:</p>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-purple">
                <li><strong className="text-white">0:</strong> All assertions passed</li>
                <li><strong className="text-white">1:</strong> API returned error</li>
                <li><strong className="text-white">2:</strong> Assertions failed</li>
                <li><strong className="text-white">3:</strong> Network error</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Best Practices</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-purple">
                <li>Test critical paths for every deploy</li>
                <li>Use meaningful assertion messages</li>
                <li>Store collections in git</li>
                <li>Version your tests with your API</li>
                <li>Email team on test failures</li>
                <li>Track test metrics over time</li>
              </ul>

              <div className="bg-gradient-to-br from-accent-purple/10 to-primary-400/10 border border-accent-purple/30 rounded-xl p-8 mt-12 backdrop-blur-sm">
                <p className="font-bold text-white text-xl mb-3">✅ Validation Before Deploy</p>
                <p>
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
