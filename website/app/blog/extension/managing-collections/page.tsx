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
              <h1 className="text-4xl font-bold text-white mb-4">Managing Collections Like a Pro</h1>
              <div className="flex items-center gap-6 text-gray-400">
                <span className="flex items-center gap-2">
                  <Calendar size={16} />
                  November 5, 2025
                </span>
                <span className="flex items-center gap-2">
                  <User size={16} />
                  PingPong Team
                </span>
              </div>
            </div>

            <div className="space-y-6 text-gray-300">
              <p className="text-xl leading-relaxed">
                Collections are the heart of API testing. A well-organized collection transforms API testing from chaotic to systematic. Let's explore how to organize your collections for maximum efficiency.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">What Are Collections?</h2>
              <p>
                Collections are groups of API requests organized hierarchically. They contain requests, folders, and associated metadata like base URLs and environment variables. Think of them as test suites for your APIs.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Design Your Hierarchy</h2>
              <p>The most effective collections follow this pattern:</p>
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 font-mono text-sm text-gray-300 space-y-1">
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

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Naming Conventions</h2>
              <p>Use consistent naming:</p>
              <ul className="space-y-2 ml-6 list-disc">
                <li><strong>Action First:</strong> "Get User" instead of "User Get"</li>
                <li><strong>Be Specific:</strong> "Get User by ID" instead of just "Get"</li>
                <li><strong>Include HTTP Method:</strong> "[GET] List Users", "[POST] Create User"</li>
                <li><strong>CamelCase or Snake_case:</strong> Pick one and stick with it</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Setting Base URLs</h2>
              <p>
                Set a base URL for your collection. This saves typing and makes it easy to change environments. All requests in the collection will use this base URL.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Environment Variables</h2>
              <p>
                Define collection-level variables for things that don't change within a collection:
              </p>
              <ul className="space-y-2 ml-6 list-disc">
                <li>API_BASE_URL: https://api.mockly.codes</li>
                <li>API_VERSION: v1</li>
                <li>TIMEOUT: 5000</li>
              </ul>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Adding Documentation</h2>
              <p>
                Use descriptions in your requests. Explain what the endpoint does, what parameters are required, and what a successful response looks like. This helps teammates understand your testing approach.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Export and Share</h2>
              <p>
                Export your collection as JSON and share with your team. Version it in git. Make it your team's source of truth for testing the API.
              </p>

              <h2 className="text-2xl font-bold text-white mt-8 mb-4">Best Practices</h2>
              <ul className="space-y-3 ml-6 list-disc">
                <li><strong>One Collection Per API:</strong> Don't mix different APIs in one collection</li>
                <li><strong>Keep It DRY:</strong> Use folders and base URLs to reduce duplication</li>
                <li><strong>Test All Methods:</strong> Include GET, POST, PUT, PATCH, DELETE</li>
                <li><strong>Include Error Cases:</strong> Test 400, 401, 404, 500 responses</li>
                <li><strong>Regular Updates:</strong> Keep collections in sync with your API changes</li>
                <li><strong>Team Collaboration:</strong> Share collections across your team</li>
              </ul>

              <div className="bg-primary-900/20 border-l-4 border-primary-500 p-6 rounded mt-8">
                <p className="font-semibold text-white mb-2">🎯 Collection Template</p>
                <p className="text-sm text-gray-400">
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

