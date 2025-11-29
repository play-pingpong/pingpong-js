import { Link } from 'react-router-dom'
import { Calendar, User, ArrowRight } from 'lucide-react'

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
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="mb-12">
            <h1 className="text-4xl font-bold mb-4 text-white">CLI Tool Blog</h1>
            <p className="text-gray-300">
              Tutorials and guides for automating API testing with PingPong CLI
            </p>
          </div>

          <div className="space-y-6">
            {posts.map((post) => (
              <article key={post.slug} className="pl-6 border-l-4 border-accent-purple hover:border-accent-purple/60 transition">
                <h2 className="text-2xl font-semibold mb-3">
                  <Link href={`/blog/cli/${post.slug}`} className="text-white hover:text-accent-purple transition">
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
                  href={`/blog/cli/${post.slug}`}
                  className="text-accent-purple hover:text-accent-purple/80 font-semibold flex items-center gap-2 transition text-sm"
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
