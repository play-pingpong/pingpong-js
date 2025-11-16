import Link from 'next/link'
import { Calendar, User, ArrowRight } from 'lucide-react'

export default function CoreBlog() {
  const posts = [
    {
      title: "Introducing PingPong Core Library",
      excerpt: "Programmatic API testing for Node.js applications. Learn how to integrate PingPong into your code.",
      date: "November 13, 2025",
      author: "Core Team",
      slug: "introducing-core-library"
    },
    {
      title: "TypeScript Best Practices with PingPong Core",
      excerpt: "Leverage TypeScript's type system for safer and more maintainable API testing code.",
      date: "November 7, 2025",
      author: "Dev Team",
      slug: "typescript-best-practices"
    },
    {
      title: "Building Custom API Testing Frameworks",
      excerpt: "Use PingPong Core as the foundation for your own testing tools and frameworks.",
      date: "November 1, 2025",
      author: "Architecture Team",
      slug: "custom-testing-frameworks"
    },
  ]

  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="mb-12">
            <h1 className="text-4xl font-bold mb-4 text-white">Core Library Blog</h1>
            <p className="text-xl text-gray-300">
              Development guides, API tutorials, and library updates
            </p>
          </div>

          <div className="space-y-8">
            {posts.map((post) => (
              <article key={post.slug} className="bg-dark-surface border border-dark-border rounded-lg p-8 hover:border-primary-600/50 hover:shadow-xl transition-all">
                <h2 className="text-2xl font-semibold mb-3">
                  <Link href={`/blog/core/${post.slug}`} className="text-white hover:text-primary-400">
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
                  href={`/blog/core/${post.slug}`}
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
