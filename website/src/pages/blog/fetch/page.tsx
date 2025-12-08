import { Link } from 'react-router-dom'
import { Calendar, User, ArrowRight, Code2, BookOpen } from 'lucide-react'

export default function FetchBlog() {
  const posts = [
    {
      title: "Introducing @0xpingpong/fetch Library",
      excerpt: "A universal HTTP client for Node.js and browsers with chainable methods and powerful features.",
      date: "November 18, 2025",
      author: "PingPong Team",
      slug: "introducing-fetch-library"
    },
    {
      title: "@0xpingpong/fetch vs Axios: A Comparison",
      excerpt: "See how our fetch library compares to popular HTTP clients and why you might prefer it.",
      date: "November 14, 2025",
      author: "Dev Team",
      slug: "fetch-vs-axios"
    },
    {
      title: "Building Universal Applications with Fetch",
      excerpt: "Leverage @0xpingpong/fetch to build applications that work seamlessly on both client and server.",
      date: "November 6, 2025",
      author: "PingPong Team",
      slug: "universal-applications"
    },
  ]

  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-24">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="mb-16 text-center">
            <div className="inline-flex items-center gap-3 bg-gradient-to-r from-accent-emerald/5 via-accent-cyan/5 to-primary-400/5 border border-accent-emerald/20 rounded-full px-6 py-3 mb-8 backdrop-blur-md">
              <BookOpen className="text-accent-emerald" size={20} />
              <span className="text-sm font-semibold text-gray-200">Fetch Library</span>
            </div>
            <h1 className="text-5xl lg:text-6xl font-bold mb-6 text-white">Fetch Blog</h1>
            <p className="text-xl text-gray-300 leading-relaxed">
              Articles and insights about the @0xpingpong/fetch HTTP client
            </p>
          </div>

          {/* Blog Posts */}
          <div className="space-y-8">
            {posts.map((post, index) => (
              <article key={post.slug} className="group relative bg-dark-surface/30 backdrop-blur-sm border border-gray-700/50 rounded-xl p-8 hover:border-accent-emerald/50 transition-all hover:shadow-2xl hover:shadow-accent-emerald/10 hover:-translate-y-2">
                <div className="absolute inset-0 bg-gradient-to-br from-accent-emerald/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-accent-emerald/10 rounded-xl flex items-center justify-center border border-accent-emerald/20 group-hover:scale-110 transition-transform">
                      <Code2 className="text-accent-emerald" size={24} />
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <span className="flex items-center gap-2">
                        <Calendar size={16} />
                        {post.date}
                      </span>
                      <span className="flex items-center gap-2">
                        <User size={16} />
                        {post.author}
                      </span>
                    </div>
                  </div>
                  
                  <Link to={`/blog/fetch/${post.slug}`}>
                    <h2 className="text-3xl font-bold mb-4 text-white group-hover:text-accent-emerald transition-colors">
                      {post.title}
                    </h2>
                  </Link>
                  
                  <p className="text-gray-300 text-lg mb-6 leading-relaxed">{post.excerpt}</p>
                  
                  <Link 
                    to={`/blog/fetch/${post.slug}`}
                    className="inline-flex items-center gap-2 text-accent-emerald hover:text-accent-emerald/80 font-semibold transition-all group-hover:gap-3"
                  >
                    Read More <ArrowRight size={18} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
