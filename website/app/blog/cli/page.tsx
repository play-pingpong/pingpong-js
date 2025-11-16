import Link from 'next/link'
import { Calendar, User, ArrowRight } from 'lucide-react'

export default function CLIBlog() {
  const posts = [
    {
      title: "Getting Started with PingPong CLI",
      excerpt: "Learn how to install and use the PingPong CLI for API testing from your terminal.",
      date: "November 14, 2025",
      author: "CLI Team",
      slug: "getting-started-cli"
    },
    {
      title: "Load Testing Your APIs with PingPong",
      excerpt: "Performance test your APIs using the powerful load-test command.",
      date: "November 8, 2025",
      author: "Dev Team",
      slug: "load-testing-guide"
    },
    {
      title: "Integrating PingPong CLI in CI/CD Pipelines",
      excerpt: "Automate API testing in your GitHub Actions, GitLab CI, or Jenkins workflows.",
      date: "November 2, 2025",
      author: "DevOps Team",
      slug: "cicd-integration"
    },
  ]

  return (
    <div className="bg-dark-bg min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="mb-12">
            <h1 className="text-4xl font-bold mb-4 text-white">CLI Blog</h1>
            <p className="text-xl text-gray-300">
              Command-line tips, automation guides, and CLI updates
            </p>
          </div>

          <div className="space-y-8">
            {posts.map((post) => (
              <article key={post.slug} className="bg-dark-surface border border-dark-border rounded-lg p-8 hover:border-primary-600/50 hover:shadow-xl transition-all">
                <h2 className="text-2xl font-semibold mb-3">
                  <Link href={`/blog/cli/${post.slug}`} className="text-white hover:text-primary-400">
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
