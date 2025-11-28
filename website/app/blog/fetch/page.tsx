'use client'

import Link from 'next/link'
import { Calendar, User, ArrowRight } from 'lucide-react'

export default function FetchBlog() {
  const posts = [
    {
      title: "Universal HTTP Client: Introducing @pingpong/fetch",
      excerpt: "A lightweight HTTP client that works seamlessly in Node.js and browsers. Automatic environment detection with zero configuration.",
      date: "November 12, 2025",
      author: "Fetch Team",
      slug: "introducing-fetch-library"
    },
    {
      title: "Fetch vs Axios: Choosing the Right HTTP Client",
      excerpt: "Compare @pingpong/fetch with axios, node-fetch, and native fetch. Understand the trade-offs and pick the best tool.",
      date: "November 6, 2025",
      author: "Dev Team",
      slug: "fetch-vs-axios"
    },
    {
      title: "Building Universal Applications with @pingpong/fetch",
      excerpt: "Write once, run anywhere. Create isomorphic applications that work on both client and server with the same HTTP client.",
      date: "October 31, 2025",
      author: "Architecture Team",
      slug: "universal-applications"
    },
  ]

  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="mb-12">
            <h1 className="text-4xl font-bold mb-4 text-white">Fetch Library Blog</h1>
            <p className="text-xl text-gray-300">
              Universal HTTP client tips, patterns, and best practices
            </p>
          </div>

          <div className="space-y-8">
            {posts.map((post) => (
              <article key={post.slug} className="bg-dark-surface border border-dark-border rounded-lg p-8 hover:border-primary-600/50 hover:shadow-xl transition-all">
                <h2 className="text-2xl font-semibold mb-3">
                  <Link href={`/blog/fetch/${post.slug}`} className="text-white hover:text-primary-400">
                    {post.title}
                  </Link>
                </h2>
                <div className="flex items-center gap-4 text-sm text-gray-400 mb-4">
                  <span className="flex items-center gap-1">
                    <Calendar size={16} />
                    {post.date}
                  </span>
                  <span className="flex items-center gap-1">
                    <User size={16} />
                    {post.author}
                  </span>
                </div>
                <p className="text-gray-300 mb-4">{post.excerpt}</p>
                <Link 
                  href={`/blog/fetch/${post.slug}`}
                  className="text-primary-400 font-semibold hover:text-primary-300 inline-flex items-center gap-2"
                >
                  Read more <ArrowRight size={16} />
                </Link>
              </article>
            ))}
          </div>

          <div className="mt-12 text-center">
            <p className="text-gray-400">More posts coming soon...</p>
          </div>
        </div>
      </div>
    </div>
  )
}

