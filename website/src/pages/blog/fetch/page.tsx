import { Link } from 'react-router-dom'
import { Calendar, User, ArrowRight } from 'lucide-react'

export default function FetchBlog() {
  const posts = [
    {
      title: "Introducing @pingpong/fetch Library",
      excerpt: "A universal HTTP client for Node.js and browsers with chainable methods and powerful features.",
      date: "November 18, 2025",
      author: "PingPong Team",
      slug: "introducing-fetch-library"
    },
    {
      title: "@pingpong/fetch vs Axios: A Comparison",
      excerpt: "See how our fetch library compares to popular HTTP clients and why you might prefer it.",
      date: "November 14, 2025",
      author: "Dev Team",
      slug: "fetch-vs-axios"
    },
    {
      title: "Building Universal Applications with Fetch",
      excerpt: "Leverage @pingpong/fetch to build applications that work seamlessly on both client and server.",
      date: "November 6, 2025",
      author: "PingPong Team",
      slug: "universal-applications"
    },
  ]

  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="mb-12">
            <h1 className="text-4xl font-bold mb-4 text-white">Fetch Library Blog</h1>
            <p className="text-gray-300">
              Articles and insights about the @pingpong/fetch HTTP client
            </p>
          </div>

          <div className="space-y-6">
            {posts.map((post) => (
              <article key={post.slug} className="pl-6 border-l-4 border-primary-400 hover:border-primary-400/60 transition">
                <h2 className="text-2xl font-semibold mb-3">
                  <Link href={`/blog/fetch/${post.slug}`} className="text-white hover:text-primary-400 transition">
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
                  className="text-primary-400 hover:text-primary-300 font-semibold flex items-center gap-2 transition text-sm"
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
