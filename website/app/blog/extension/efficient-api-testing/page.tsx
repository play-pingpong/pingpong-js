'use client'

import Link from 'next/link'
import { Calendar, User, ArrowLeft } from 'lucide-react'

export default function BlogPost() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto">
          <Link href="/blog/extension" className="inline-flex items-center text-primary-400 hover:text-primary-300 mb-8">
            <ArrowLeft size={20} className="mr-2" />
            Back to Blog
          </Link>

          <article className="prose prose-invert max-w-none">
            <div className="mb-8 border-b border-dark-border pb-8">
              <h1 className="text-4xl font-bold text-white mb-4">10 Tips for Efficient API Testing</h1>
              <div className="flex items-center gap-6 text-gray-400">
                <span className="flex items-center gap-2">
                  <Calendar size={16} />
                  November 10, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={16} />
                  Dev Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300">
              <p className="text-xl leading-relaxed">
                API testing shouldn't be tedious. With the right techniques and tools, you can test APIs faster, more reliably, and with less frustration. Here are our top 10 tips for maximizing your efficiency with PingPong.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">1. Master Collections</h2>
              <p>
                Don't test APIs randomly. Organize related endpoints into collections. Group authentication flows, user endpoints, product endpoints, etc. This makes it easy to find endpoints and run related tests together.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">2. Use Environments Effectively</h2>
              <p>
                Set up separate environments for dev, staging, and production. Store base URLs, API keys, and other variables in environments. Switch environments with one click instead of manually editing URLs and headers.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">3. Chain Your Requests</h2>
              <p>
                Use request chaining to extract values from one request and use them in the next. Perfect for auth flows: login to get a token, use that token in subsequent requests.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">4. Write Assertions Early</h2>
              <p>
                Don't just check the response manually. Write assertions to validate status codes, response times, headers, and body content. Catch bugs faster and document expected behavior.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">5. Use the History Panel</h2>
              <p>
                All your requests are automatically saved in the history. Quickly recall a previous request, modify it, and send again. No more typing the same URL multiple times.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">6. Import cURL Commands</h2>
              <p>
                Got a cURL command from documentation or Stack Overflow? Copy-paste it directly into PingPong. The extension auto-parses headers, body, and parameters. No manual copying needed.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">7. Leverage Keyboard Shortcuts</h2>
              <p>
                Learn the keyboard shortcuts. Send requests faster, switch environments quicker, navigate panels with keyboard. Check the help panel (?) for all available shortcuts.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">8. Organize with Folders</h2>
              <p>
                Collections support folders. Create a clear hierarchy: API_Name → Resource → Operation. Makes navigation intuitive and keeps large collections organized.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">9. Test Edge Cases</h2>
              <p>
                Don't just test the happy path. Test 400, 401, 404, 500 errors. Send invalid data, missing parameters, malformed JSON. Use assertions to verify error responses.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">10. Share Collections</h2>
              <p>
                Export your collections as JSON and share with your team. Import collections from teammates. Ensure everyone is testing the same endpoints the same way.
              </p>

              <div className="bg-dark-surface border border-dark-border rounded-lg p-6 mt-8">
                <h3 className="text-lg font-semibold text-white mb-3">💡 Pro Tip</h3>
                <p>
                  Create a collection for each API you regularly test. Include all endpoints, common assertions, and environment variables. Share it with your team. This becomes your API testing standard for that service.
                </p>
              </div>

              <p className="pt-4 text-center text-gray-400 text-sm">
                Have more tips? Share them with the community on <a href="https://github.com/0xdps/pingpong-extension/discussions" target="_blank" className="text-primary-400 hover:text-primary-300">GitHub Discussions</a>.
              </p>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}

