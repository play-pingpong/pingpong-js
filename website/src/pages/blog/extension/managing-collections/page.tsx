
import { Link } from 'react-router-dom'
import { Calendar, User, ArrowLeft, Chrome } from 'lucide-react'

export default function BlogPost() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <Link to="/blog/extension" className="inline-flex items-center text-accent-cyan hover:text-accent-cyan/80 mb-12 font-semibold transition-all hover:gap-3 gap-2">
            <ArrowLeft size={20} />
            Back to Blog
          </Link>

          <article className="prose prose-invert max-w-none">
            <div className="mb-12 pb-8 border-b border-gray-700/50">
              <div className="inline-flex items-center gap-2 bg-accent-cyan/10 border border-accent-cyan/20 rounded-full px-4 py-2 mb-6">
                <Chrome className="text-accent-cyan" size={18} />
                <span className="text-sm font-semibold text-gray-200">Browser Extension</span>
              </div>
              <h1 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">Managing Collections Like a Pro</h1>
              <div className="flex items-center gap-6 text-gray-400 text-sm">
                <span className="flex items-center gap-2">
                  <Calendar size={18} />
                  November 5, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={18} />
                  PingPong Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300 text-lg leading-relaxed">
              <p className="text-xl lg:text-2xl leading-relaxed text-gray-200">
                Collections are the heart of API testing. A well-organized collection transforms API testing from chaotic to systematic. Let's explore how to organize your collections for maximum efficiency.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">What Are Collections?</h2>
              <p>
                Collections are groups of API requests organized hierarchically. They contain requests, folders, and associated metadata like base URLs and environment variables. Think of them as test suites for your APIs.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Design Your Hierarchy</h2>
              <p>The most effective collections follow this pattern:</p>
              <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 font-mono text-base text-gray-200 space-y-1">
                <div>Project Name</div>
                <div className="ml-4">├── Auth</div>
                <div className="ml-4">│   ├── Login</div>
                <div className="ml-4">│   ├── Logout</div>
                <div className="ml-4">│   └── Refresh Token</div>
                <div className="ml-4">├── Users</div>
                <div className="ml-4">│   ├── List Users</div>
                <div className="ml-4">│   ├── Get User</div>
                <div className="ml-4">│   ├── Create User</div>
                <div className="ml-4">│   ├── Update User</div>
                <div className="ml-4">│   └── Delete User</div>
                <div className="ml-4">├── Products</div>
                <div className="ml-4">│   ├── List Products</div>
                <div className="ml-4">│   ├── Get Product</div>
                <div className="ml-4">│   └── Search Products</div>
                <div className="ml-4">└── Orders</div>
                <div className="ml-4">    ├── Create Order</div>
                <div className="ml-4">    ├── Get Order</div>
                <div className="ml-4">    └── Cancel Order</div>
              </div>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Naming Conventions</h2>
              <p>Use consistent naming:</p>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-cyan">
                <li><strong className="text-white">Action First:</strong> "Get User" instead of "User Get"</li>
                <li><strong className="text-white">Be Specific:</strong> "Get User by ID" instead of just "Get"</li>
                <li><strong className="text-white">Include HTTP Method:</strong> "[GET] List Users", "[POST] Create User"</li>
                <li><strong className="text-white">CamelCase or Snake_case:</strong> Pick one and stick with it</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Setting Base URLs</h2>
              <p>
                Set a base URL for your collection. This saves typing and makes it easy to change environments. All requests in the collection will use this base URL.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Environment Variables</h2>
              <p>
                Define collection-level variables for things that don't change within a collection:
              </p>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-cyan">
                <li>API_BASE_URL: https://api.mockly.codes</li>
                <li>API_VERSION: v1</li>
                <li>TIMEOUT: 5000</li>
              </ul>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Adding Documentation</h2>
              <p>
                Use descriptions in your requests. Explain what the endpoint does, what parameters are required, and what a successful response looks like. This helps teammates understand your testing approach.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Export and Share</h2>
              <p>
                Export your collection as JSON and share with your team. Version it in git. Make it your team's source of truth for testing the API.
              </p>

              <h2 className="text-3xl lg:text-4xl font-bold text-white mt-12 mb-6">Best Practices</h2>
              <ul className="space-y-3 ml-6 list-disc marker:text-accent-cyan">
                <li><strong className="text-white">One Collection Per API:</strong> Don't mix different APIs in one collection</li>
                <li><strong className="text-white">Keep It DRY:</strong> Use folders and base URLs to reduce duplication</li>
                <li><strong className="text-white">Test All Methods:</strong> Include GET, POST, PUT, PATCH, DELETE</li>
                <li><strong className="text-white">Include Error Cases:</strong> Test 400, 401, 404, 500 responses</li>
                <li><strong className="text-white">Regular Updates:</strong> Keep collections in sync with your API changes</li>
                <li><strong className="text-white">Team Collaboration:</strong> Share collections across your team</li>
              </ul>

              <div className="bg-gradient-to-br from-accent-cyan/10 to-primary-400/10 border border-accent-cyan/30 rounded-xl p-8 mt-12 backdrop-blur-sm">
                <p className="font-bold text-white text-xl mb-3">🎯 Collection Template</p>
                <p className="text-gray-300">
                  Create a collection template with your team's standards. Share it as a starter for new API collections. Ensures consistency across all collections.
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}
