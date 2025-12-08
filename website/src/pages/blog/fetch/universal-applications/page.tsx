
import { Link } from 'react-router-dom'
import { Calendar, User, ArrowLeft, Code2 } from 'lucide-react'

export default function BlogPost() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <Link to="/blog/fetch" className="inline-flex items-center text-accent-emerald hover:text-accent-emerald/80 mb-12 font-semibold transition-all hover:gap-3 gap-2">
            <ArrowLeft size={20} />
            Back to Blog
          </Link>

          <article className="prose prose-invert max-w-none">
            <div className="mb-12 pb-8 border-b border-gray-700/50">
              <div className="inline-flex items-center gap-2 bg-accent-emerald/10 border border-accent-emerald/20 rounded-full px-4 py-2 mb-6">
                <Code2 className="text-accent-emerald" size={18} />
                <span className="text-sm font-semibold text-gray-200">Fetch Library</span>
              </div>
              <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">Building Universal Applications with @0xpingpong/fetch</h1>
              <div className="flex items-center gap-6 text-gray-400 text-sm">
                <span className="flex items-center gap-2">
                  <Calendar size={18} />
                  October 31, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={18} />
                  Architecture Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300 text-lg leading-relaxed">
              <p className="text-xl lg:text-2xl leading-relaxed text-gray-200">
                Universal (isomorphic) applications run the same code on both client and server. They're powerful but complex. @0xpingpong/fetch simplifies the HTTP layer. Let's see how.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">What Are Universal Applications?</h2>
              <p>
                A single codebase that executes on both server (Node.js) and browser. The server renders the initial HTML, the browser takes over for interactivity. Benefits:
              </p>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-emerald">
                <li>SEO friendly – server renders HTML</li>
                <li>Fast initial load – no JS waterfall</li>
                <li>Better UX – instant content on load</li>
                <li>Shared code – less duplication</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">The HTTP Challenge</h2>
              <p>
                The tricky part: HTTP clients differ between environments. Browser has fetch, Node.js has various options. You end up with:
              </p>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-emerald">
                <li>Conditional imports</li>
                <li>Environment detection logic</li>
                <li>Different implementations per environment</li>
                <li>Configuration management complexity</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">The @0xpingpong/fetch Solution</h2>
              <p>One HTTP client. One API. Automatic environment detection. No configuration needed.</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200 overflow-x-auto">
                <div>// Shared code – works on server AND browser</div>
                <div>import {'{ HttpClient }'} from &apos;@0xpingpong/fetch&apos;</div>
                <div></div>
                <div>export async function getUser(id: string) {'{'}</div>
                <div>  const client = new HttpClient({'{'}</div>
                <div>    baseURL: &apos;https://api.mockly.codes&apos;</div>
                <div>  {'}'}{')'} </div>
                <div>  return client.getJson(`/users/${'${id}'}`)</div>
                <div>{'}'}</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Next.js Example</h2>
              <p>Use the same function in server and client components:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200 overflow-x-auto space-y-3">
                <div>// Server Component</div>
                <div>export default async function UserPage({'({ id })'}) {'{'}</div>
                <div>  const user = await getUser(id) // ✅ Works on server</div>
                <div>  return &lt;div&gt;{'{user.name}'}&lt;/div&gt;</div>
                <div>{'}'}</div>
                <div></div>
                <div>// Client Component</div>
                <div>export default function UserProfile({'({ id })'}) {'{'}</div>
                <div>  const [user, setUser] = useState(null)</div>
                <div>  useEffect{'(() => {'}</div>
                <div>    getUser(id).then(setUser) // ✅ Works on browser</div>
                <div>  {'}'}, [id])</div>
                <div>  return &lt;div&gt;{'{user?.name}'}&lt;/div&gt;</div>
                <div>{'}'}</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Why This Matters</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-emerald">
                <li><strong className="text-white">No Conditional Imports:</strong> Write code once, use everywhere</li>
                <li><strong className="text-white">Better Performance:</strong> Uses undici on server, native fetch on browser</li>
                <li><strong className="text-white">Type Safety:</strong> Full TypeScript support across both environments</li>
                <li><strong className="text-white">Simpler Testing:</strong> Same client in tests, server, and browser</li>
                <li><strong className="text-white">Reduced Complexity:</strong> One HTTP layer instead of multiple</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Real-World Benefits</h2>
              <p>
                Imagine building a dashboard. You fetch user data on the server for the initial HTML, then refetch on the client for real-time updates. With @0xpingpong/fetch, it's the same function everywhere. No special cases. No environment checks.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Getting Started</h2>
              <p>Build universal applications with confidence:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200">
                <div>npm install @0xpingpong/fetch</div>
              </div>

              <div className="bg-gradient-to-br from-accent-emerald/10 to-accent-cyan/10 border border-accent-emerald/30 rounded-xl p-8 mt-12 backdrop-blur-sm">
                <p className="font-bold text-white text-xl mb-3">🚀 Next Step</p>
                <p className="mb-4">
                  Start building universal applications. Use @0xpingpong/fetch as your HTTP layer.
                </p>
                <Link to="/docs/fetch" className="text-accent-emerald hover:text-accent-emerald/80 font-semibold inline-flex items-center gap-2 transition-all hover:gap-3 text-lg">
                  Read Fetch documentation →
                </Link>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}
