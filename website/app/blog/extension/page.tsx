import Link from 'next/link'
import { Calendar, User, ArrowRight } from 'lucide-react'

export default function ExtensionBlog() {
  const posts = [
    {
      title: "Introducing PingPong Browser Extension",
      excerpt: "A new way to test APIs directly in your browser. Learn about the features and how to get started.",
      date: "November 15, 2025",
      author: "PingPong Team",
      slug: "introducing-pingpong-extension"
    },
    {
      title: "10 Tips for Efficient API Testing",
      excerpt: "Maximize your productivity with these browser extension tips and tricks.",
      date: "November 10, 2025",
      author: "Dev Team",
      slug: "efficient-api-testing"
    },
    {
      title: "Managing Collections Like a Pro",
      excerpt: "Organize your API requests effectively using PingPong collections.",
      date: "November 5, 2025",
      author: "PingPong Team",
      slug: "managing-collections"
    },
  ]

  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="mb-12">
            <h1 className="text-4xl font-bold mb-4 text-white">Browser Extension Blog</h1>
            <p className="text-xl text-gray-300">
              Updates, tips, and tutorials for the PingPong browser extension
            </p>
          </div>

          <div className="space-y-8">
            {posts.map((post) => (
              <article key={post.slug} className="bg-dark-surface border border-dark-border rounded-lg p-8 hover:border-primary-600/50 hover:shadow-xl transition-all">
                <h2 className="text-2xl font-semibold mb-3">
                  <Link href={`/blog/extension/${post.slug}`} className="text-white hover:text-primary-400">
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
                  href={`/blog/extension/${post.slug}`}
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
