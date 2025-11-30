import { Link } from 'react-router-dom'
import { Calendar, User, ArrowRight, Chrome, BookOpen } from 'lucide-react'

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
      <div className="container mx-auto px-4 py-24">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="mb-16 text-center">
            <div className="inline-flex items-center gap-3 bg-gradient-to-r from-accent-cyan/5 via-primary-400/5 to-accent-emerald/5 border border-accent-cyan/20 rounded-full px-6 py-3 mb-8 backdrop-blur-md">
              <BookOpen className="text-accent-cyan" size={20} />
              <span className="text-sm font-semibold text-gray-200">Browser Extension</span>
            </div>
            <h1 className="text-5xl lg:text-6xl font-bold mb-6 text-white">Extension Blog</h1>
            <p className="text-xl text-gray-300 leading-relaxed">
              Updates, tips, and tutorials for the PingPong browser extension
            </p>
          </div>

          {/* Blog Posts */}
          <div className="space-y-8">
            {posts.map((post, index) => (
              <article key={post.slug} className="group relative bg-dark-surface/30 backdrop-blur-sm border border-gray-700/50 rounded-xl p-8 hover:border-accent-cyan/50 transition-all hover:shadow-2xl hover:shadow-accent-cyan/10 hover:-translate-y-2">
                <div className="absolute inset-0 bg-gradient-to-br from-accent-cyan/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-accent-cyan/10 rounded-xl flex items-center justify-center border border-accent-cyan/20 group-hover:scale-110 transition-transform">
                      <Chrome className="text-accent-cyan" size={24} />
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
                  
                  <Link to={`/blog/extension/${post.slug}`}>
                    <h2 className="text-3xl font-bold mb-4 text-white group-hover:text-accent-cyan transition-colors">
                      {post.title}
                    </h2>
                  </Link>
                  
                  <p className="text-gray-300 text-lg mb-6 leading-relaxed">{post.excerpt}</p>
                  
                  <Link 
                    to={`/blog/extension/${post.slug}`}
                    className="inline-flex items-center gap-2 text-accent-cyan hover:text-accent-cyan/80 font-semibold transition-all group-hover:gap-3"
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
