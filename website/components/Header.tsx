'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Menu, X, Chrome, Terminal, Code2, Github } from 'lucide-react'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="bg-dark-surface border-b border-dark-border sticky top-0 z-50 backdrop-blur-sm bg-dark-surface/95">
      <nav className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="text-2xl font-bold text-primary-400">🏓 PingPong</div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <div className="relative group">
              <button className="text-gray-300 hover:text-primary-400 font-medium flex items-center gap-1">
                Products
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <div className="absolute left-0 mt-2 w-64 bg-dark-surface rounded-lg shadow-xl border border-dark-border opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <Link href="/docs/extension/installation" className="flex items-center gap-3 px-4 py-3 hover:bg-dark-bg rounded-t-lg">
                  <Chrome size={20} className="text-primary-400" />
                  <div>
                    <div className="font-semibold text-white">Extension</div>
                    <div className="text-sm text-gray-400">Browser UI</div>
                  </div>
                </Link>
                <Link href="/docs/cli/installation" className="flex items-center gap-3 px-4 py-3 hover:bg-dark-bg">
                  <Terminal size={20} className="text-primary-400" />
                  <div>
                    <div className="font-semibold text-white">CLI</div>
                    <div className="text-sm text-gray-400">Command line tool</div>
                  </div>
                </Link>
                <Link href="/docs/core/installation" className="flex items-center gap-3 px-4 py-3 hover:bg-dark-bg rounded-b-lg">
                  <Code2 size={20} className="text-primary-400" />
                  <div>
                    <div className="font-semibold text-white">Core</div>
                    <div className="text-sm text-gray-400">Node.js library</div>
                  </div>
                </Link>
              </div>
            </div>

            <Link href="/docs" className="text-gray-300 hover:text-primary-400 font-medium">
              Documentation
            </Link>

            <div className="relative group">
              <button className="text-gray-300 hover:text-primary-400 font-medium flex items-center gap-1">
                Blog
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <div className="absolute left-0 mt-2 w-48 bg-dark-surface rounded-lg shadow-xl border border-dark-border opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <Link href="/blog/extension" className="block px-4 py-3 hover:bg-dark-bg rounded-t-lg text-gray-300 hover:text-white">
                  Extension Blog
                </Link>
                <Link href="/blog/cli" className="block px-4 py-3 hover:bg-dark-bg text-gray-300 hover:text-white">
                  CLI Blog
                </Link>
                <Link href="/blog/core" className="block px-4 py-3 hover:bg-dark-bg rounded-b-lg text-gray-300 hover:text-white">
                  Core Blog
                </Link>
              </div>
            </div>

            <a 
              href="https://github.com/0xdps/pingpong-extension" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-gray-300 hover:text-primary-400 font-medium flex items-center gap-2"
            >
              <Github size={18} /> GitHub
            </a>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-gray-300"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 space-y-3">
            <div className="space-y-2">
              <div className="font-semibold text-white text-sm">Products</div>
              <Link href="/docs/extension/installation" className="block pl-4 py-2 text-gray-300 hover:text-primary-400">
                Browser Extension
              </Link>
              <Link href="/docs/cli/installation" className="block pl-4 py-2 text-gray-300 hover:text-primary-400">
                CLI Tool
              </Link>
              <Link href="/docs/core/installation" className="block pl-4 py-2 text-gray-300 hover:text-primary-400">
                Core Library
              </Link>
            </div>

            <Link href="/docs" className="block py-2 text-gray-300 hover:text-primary-400">
              Documentation
            </Link>

            <div className="space-y-2">
              <div className="font-semibold text-white text-sm">Blog</div>
              <Link href="/blog/extension" className="block pl-4 py-2 text-gray-300 hover:text-primary-400">
                Extension Blog
              </Link>
              <Link href="/blog/cli" className="block pl-4 py-2 text-gray-300 hover:text-primary-400">
                CLI Blog
              </Link>
              <Link href="/blog/core" className="block pl-4 py-2 text-gray-300 hover:text-primary-400">
                Core Blog
              </Link>
            </div>

            <a 
              href="https://github.com/0xdps/pingpong-extension" 
              target="_blank" 
              rel="noopener noreferrer"
              className="block py-2 text-gray-300 hover:text-primary-400"
            >
              GitHub
            </a>
          </div>
        )}
      </nav>
    </header>
  )
}
