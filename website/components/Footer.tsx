import Link from 'next/link'
import { Chrome, Terminal, Code2, Github, Twitter } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-dark-surface border-t border-dark-border text-gray-300">
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="text-2xl font-bold text-white mb-4">🏓 PingPong</div>
            <p className="text-sm mb-4 text-gray-400">
              Modern API testing ecosystem for developers
            </p>
            <div className="flex space-x-4">
              <a href="https://github.com/0xdps/pingpong-extension" target="_blank" rel="noopener noreferrer" className="hover:text-primary-400 transition">
                <Github size={20} />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:text-primary-400 transition">
                <Twitter size={20} />
              </a>
            </div>
          </div>

          {/* Products */}
          <div>
            <h3 className="text-white font-semibold mb-4">Products</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/docs/extension/installation" className="hover:text-primary-400 transition flex items-center gap-2">
                  <Chrome size={16} /> Browser Extension
                </Link>
              </li>
              <li>
                <Link href="/docs/cli/installation" className="hover:text-primary-400 transition flex items-center gap-2">
                  <Terminal size={16} /> CLI Tool
                </Link>
              </li>
              <li>
                <Link href="/docs/core/installation" className="hover:text-primary-400 transition flex items-center gap-2">
                  <Code2 size={16} /> Core Library
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-white font-semibold mb-4">Resources</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/docs" className="hover:text-primary-400 transition">Documentation</Link></li>
              <li><Link href="/blog/extension" className="hover:text-primary-400 transition">Extension Blog</Link></li>
              <li><Link href="/blog/cli" className="hover:text-primary-400 transition">CLI Blog</Link></li>
              <li><Link href="/blog/core" className="hover:text-primary-400 transition">Core Blog</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-white font-semibold mb-4">Legal</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/privacy" className="hover:text-primary-400 transition">Privacy Policy</Link></li>
              <li><Link href="/support" className="hover:text-primary-400 transition">Support</Link></li>
              <li><Link href="/contributing" className="hover:text-primary-400 transition">Contributing</Link></li>
              <li>
                <a href="https://github.com/0xdps/pingpong-extension/blob/trunk/LICENSE" target="_blank" rel="noopener noreferrer" className="hover:text-primary-400 transition">
                  License (MIT)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-dark-border mt-8 pt-8 text-sm text-center text-gray-400">
          <p>&copy; {new Date().getFullYear()} PingPong. Open source under MIT License.</p>
        </div>
      </div>
    </footer>
  )
}
