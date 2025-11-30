import { Link } from 'react-router-dom'
import { Calendar, User, ArrowRight, Terminal, BookOpen } from 'lucide-react'

export default function CLIBlog() {
  const posts = [
    {
      title: "Getting Started with PingPong CLI",
      excerpt: "A comprehensive guide to installing and using PingPong CLI for API testing automation.",
      date: "November 20, 2025",
      author: "PingPong Team",
      slug: "getting-started-cli"
    },
    {
      title: "Load Testing Your APIs with PingPong",
      excerpt: "Learn how to use PingPong CLI for performance testing and load testing your APIs.",
      date: "November 12, 2025",
      author: "Dev Team",
      slug: "load-testing-guide"
    },
    {
      title: "CI/CD Integration: Automate Your API Tests",
      excerpt: "Integrate PingPong CLI into GitHub Actions, Jenkins, and other CI/CD platforms.",
      date: "November 8, 2025",
      author: "PingPong Team",
      slug: "cicd-integration"
    },
  ]

  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-24">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="mb-16 text-center">
            <div className="inline-flex items-center gap-3 bg-gradient-to-r from-accent-purple/5 via-primary-400/5 to-accent-cyan/5 border border-accent-purple/20 rounded-full px-6 py-3 mb-8 backdrop-blur-md">
              <BookOpen className="text-accent-purple" size={20} />
              <span className="text-sm font-semibold text-gray-200">CLI Tool</span>
            </div>
            <h1 className="text-5xl lg:text-6xl font-bold mb-6 text-white">CLI Blog</h1>
            <p className="text-xl text-gray-300 leading-relaxed">
              Tutorials and guides for automating API testing with PingPong CLI
            </p>
          </div>

          {/* Blog Posts */}
          <div className="space-y-8">
            {posts.map((post, index) => (
              <article key={post.slug} className="group relative bg-dark-surface/30 backdrop-blur-sm border border-gray-700/50 rounded-xl p-8 hover:border-accent-purple/50 transition-all hover:shadow-2xl hover:shadow-accent-purple/10 hover:-translate-y-2">
                <div className="absolute inset-0 bg-gradient-to-br from-accent-purple/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-accent-purple/10 rounded-xl flex items-center justify-center border border-accent-purple/20 group-hover:scale-110 transition-transform">
                      <Terminal className="text-accent-purple" size={24} />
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
                  
                  <Link to={`/blog/cli/${post.slug}`}>
                    <h2 className="text-3xl font-bold mb-4 text-white group-hover:text-accent-purple transition-colors">
                      {post.title}
                    </h2>
                  </Link>
                  
                  <p className="text-gray-300 text-lg mb-6 leading-relaxed">{post.excerpt}</p>
                  
                  <Link 
                    to={`/blog/cli/${post.slug}`}
                    className="inline-flex items-center gap-2 text-accent-purple hover:text-accent-purple/80 font-semibold transition-all group-hover:gap-3"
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
