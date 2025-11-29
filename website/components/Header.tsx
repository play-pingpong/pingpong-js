'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Menu, X, Chrome, Terminal, Code2, Github } from 'lucide-react'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="bg-dark-bg fixed top-0 left-0 right-0 z-[100]">
      <nav className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo - PingPong Minimalist */}
          <Link href="/" className="flex items-center">
            <div className="text-lg font-bold text-white">🏓 pingpong</div>
          </Link>

          {/* Desktop Navigation - Minimalist */}
          <div className="hidden md:flex items-center space-x-6">
            <div className="relative group">
              <button className="text-gray-300 text-sm hover:text-white transition flex items-center gap-1">
                Products
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <div className="absolute left-0 mt-2 w-56 bg-dark-surface rounded-lg shadow-xl border border-dark-border opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <Link href="/products/extension" className="flex items-center gap-3 px-4 py-3 hover:bg-dark-bg rounded-t-lg">
                  <Chrome size={16} className="text-accent-cyan" />
                  <div>
                    <div className="font-semibold text-white text-sm">Extension</div>
                    <div className="text-xs text-gray-400">Browser UI</div>
                  </div>
                </Link>
                <Link href="/products/cli" className="flex items-center gap-3 px-4 py-3 hover:bg-dark-bg">
                  <Terminal size={16} className="text-accent-purple" />
                  <div>
                    <div className="font-semibold text-white text-sm">CLI</div>
                    <div className="text-xs text-gray-400">Command line</div>
                  </div>
                </Link>
                <Link href="/products/fetch" className="flex items-center gap-3 px-4 py-3 hover:bg-dark-bg rounded-b-lg">
                  <Code2 size={16} className="text-primary-400" />
                  <div>
                    <div className="font-semibold text-white text-sm">Fetch</div>
                    <div className="text-xs text-gray-400">HTTP client</div>
                  </div>
                </Link>
              </div>
            </div>

            <Link href="/docs" className="text-gray-300 text-sm hover:text-white transition">
              Documentation
            </Link>

            <div className="relative group">
              <button className="text-gray-300 text-sm hover:text-white transition flex items-center gap-1">
                Blog
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <div className="absolute left-0 mt-2 w-48 bg-dark-surface rounded-lg shadow-xl border border-dark-border opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <Link href="/blog/extension" className="block px-4 py-2 hover:bg-dark-bg rounded-t-lg text-gray-300 hover:text-white text-sm">
                  Extension
                </Link>
                <Link href="/blog/cli" className="block px-4 py-2 hover:bg-dark-bg text-gray-300 hover:text-white text-sm">
                  CLI
                </Link>
                <Link href="/blog/fetch" className="block px-4 py-2 hover:bg-dark-bg rounded-b-lg text-gray-300 hover:text-white text-sm">
                  Fetch
                </Link>
              </div>
            </div>

            <a 
              href="https://github.com/0xdps/pingpong-extension" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-gray-300 hover:text-accent-cyan transition flex items-center gap-1"
            >
              <Github size={16} />
            </a>

            <Link 
              href="/docs/extension/installation" 
              className="bg-accent-cyan text-dark-bg px-4 py-1.5 rounded-full text-sm font-semibold hover:shadow-lg hover:shadow-accent-cyan/40 transition"
            >
              Get Started →
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-gray-300"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-3 pb-3 space-y-2 border-t border-dark-border pt-3">
            <div className="space-y-2">
              <div className="font-semibold text-gray-400 text-xs uppercase">Products</div>
              <Link href="/products/extension" className="block py-2 text-gray-300 text-sm hover:text-white">
                Extension
              </Link>
              <Link href="/products/cli" className="block py-2 text-gray-300 text-sm hover:text-white">
                CLI
              </Link>
              <Link href="/products/fetch" className="block py-2 text-gray-300 text-sm hover:text-white">
                Fetch
              </Link>
            </div>

            <Link href="/docs" className="block py-2 text-gray-300 text-sm hover:text-white">
              Documentation
            </Link>

            <div className="space-y-2">
              <div className="font-semibold text-gray-400 text-xs uppercase">Blog</div>
              <Link href="/blog/extension" className="block py-2 text-gray-300 text-sm hover:text-white">
                Extension
              </Link>
              <Link href="/blog/cli" className="block py-2 text-gray-300 text-sm hover:text-white">
                CLI
              </Link>
              <Link href="/blog/fetch" className="block py-2 text-gray-300 text-sm hover:text-white">
                Fetch
              </Link>
            </div>

            <a 
              href="https://github.com/0xdps/pingpong-extension" 
              target="_blank" 
              rel="noopener noreferrer"
              className="block py-2 text-gray-300 text-sm hover:text-white"
            >
              GitHub
            </a>

            <Link 
              href="/docs/extension/installation" 
              className="block py-2 px-4 bg-accent-cyan text-dark-bg rounded-full text-sm font-semibold hover:shadow-lg hover:shadow-accent-cyan/40 transition text-center mt-3"
            >
              Get Started →
            </Link>
          </div>
        )}
      </nav>
    </header>
  )
}
