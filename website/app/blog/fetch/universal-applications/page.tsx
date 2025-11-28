'use client'

import Link from 'next/link'
import { Calendar, User, ArrowLeft } from 'lucide-react'

export default function BlogPost() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto">
          <Link href="/blog/fetch" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to Blog
          </Link>

          <article className="prose prose-invert max-w-none">
            <div className="mb-8 border-b border-dark-border pb-8">
              <h1 className="text-4xl font-bold text-white mb-4">Building Universal Applications with @pingpong/fetch</h1>
              <div className="flex items-center gap-6 text-gray-400">
                <span className="flex items-center gap-2">
                  <Calendar size={16} />
                  October 31, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={16} />
                  Architecture Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300">
              <p className="text-xl leading-relaxed">
                Universal (isomorphic) applications run the same code on both client and server. They're powerful but complex. @pingpong/fetch simplifies the HTTP layer. Let's see how.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">What Are Universal Applications?</h2>
              <p>
                A single codebase that executes on both server (Node.js) and browser. The server renders the initial HTML, the browser takes over for interactivity. Benefits:
              </p>
              <ul className="space-y-2 ml-6 list-disc">
                <li>SEO friendly – server renders HTML</li>
                <li>Fast initial load – no JS waterfall</li>
                <li>Better UX – instant content on load</li>
                <li>Shared code – less duplication</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">The HTTP Challenge</h2>
              <p>
                The tricky part: HTTP clients differ between environments. Browser has fetch, Node.js has various options. You end up with:
              </p>
              <ul className="space-y-2 ml-6 list-disc">
                <li>Conditional imports</li>
                <li>Environment detection logic</li>
                <li>Different implementations per environment</li>
                <li>Configuration management complexity</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">The @pingpong/fetch Solution</h2>
              <p>One HTTP client. One API. Automatic environment detection. No configuration needed.</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300 overflow-x-auto">
                <div>// Shared code – works on server AND browser</div>
                <div>import {"{{"} HttpClient {"}"} from '@pingpong/fetch'</div>
                <div></div>
                <div>export async function getUser(id: string) {"{{"}</div>
                <div>  const client = new HttpClient({"{{"}</div>
                <div>    baseURL: 'https://api.mockly.codes'</div>
                <div>  {"}}"}) </div>
                <div>  return client.getJson(`/users/${{"{{"}}id}}`)</div>
                <div>{"}"}</div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Next.js Example</h2>
              <p>Use the same function in server and client components:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300 overflow-x-auto space-y-3">
                <div>// Server Component</div>
                <div>export default async function UserPage({"{{"}} id {"}}"}) {"{{"}</div>
                <div>  const user = await getUser(id) // ✅ Works on server</div>
                <div>  return {"<"}div{">"}{user.name}{"<"}/div{">"}</div>
                <div>{"}"}</div>
                <div></div>
                <div>// Client Component</div>
                <div>export default function UserProfile({"{{"}} id {"}}"}) {"{{"}</div>
                <div>  const [user, setUser] = useState(null)</div>
                <div>  useEffect(() => {"{{"}</div>
                <div>    getUser(id).then(setUser) // ✅ Works on browser</div>
                <div>  {"}}"}, [id])</div>
                <div>  return {"<"}div{">"}{user?.name}{"<"}/div{">"}</div>
                <div>{"}"}</div>
              </div>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Why This Matters</h2>
              <ul className="space-y-3 ml-6 list-disc">
                <li><strong>No Conditional Imports:</strong> Write code once, use everywhere</li>
                <li><strong>Better Performance:</strong> Uses undici on server, native fetch on browser</li>
                <li><strong>Type Safety:</strong> Full TypeScript support across both environments</li>
                <li><strong>Simpler Testing:</strong> Same client in tests, server, and browser</li>
                <li><strong>Reduced Complexity:</strong> One HTTP layer instead of multiple</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Real-World Benefits</h2>
              <p>
                Imagine building a dashboard. You fetch user data on the server for the initial HTML, then refetch on the client for real-time updates. With @pingpong/fetch, it's the same function everywhere. No special cases. No environment checks.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Getting Started</h2>
              <p>Build universal applications with confidence:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300">
                <div>npm install @pingpong/fetch</div>
              </div>

              <div className="bg-primary-900/20 border-l-4 border-primary-500 p-6 rounded mt-8">
                <p className="font-semibold text-white mb-2">🚀 Next Step</p>
                <p className="text-sm mb-3">
                  Start building universal applications. Use @pingpong/fetch as your HTTP layer.
                </p>
                <Link href="/docs/fetch" className="text-primary-400 hover:text-primary-300 font-semibold">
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

