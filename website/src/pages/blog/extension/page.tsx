import { Link } from 'react-router-dom'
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
            <p className="text-gray-300">
              Updates, tips, and tutorials for the PingPong browser extension
            </p>
          </div>

          <div className="space-y-6">
            {posts.map((post) => (
              <article key={post.slug} className="pl-6 border-l-4 border-accent-cyan hover:border-accent-cyan/60 transition">
                <h2 className="text-2xl font-semibold mb-3">
                  <Link href={`/blog/extension/${post.slug}`} className="text-white hover:text-accent-cyan transition">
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
                  className="text-accent-cyan hover:text-accent-cyan/80 font-semibold flex items-center gap-2 transition text-sm"
                >
                  Read More <ArrowRight size={16} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
