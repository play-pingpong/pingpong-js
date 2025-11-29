import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="border-t border-dark-border bg-dark-bg">
      <div className="container mx-auto px-6 py-12 max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 text-sm">
          {/* Column 1: Brand */}
          <div className="space-y-3">
            <p className="text-white font-semibold">🏓 pingpong</p>
            <p className="text-gray-400 text-xs">
              Modern API testing ecosystem for developers
            </p>
            <p className="text-gray-500 text-xs">
              Crafted by{' '}
              <a 
                href="https://dps.codes" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-accent-cyan hover:text-accent-cyan/80 transition-colors"
              >
                0xdps
              </a>
            </p>
          </div>
          
          {/* Column 2: Documentation */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-wider">Docs</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <Link 
                  href="/docs/extension" 
                  className="hover:text-white transition-colors text-sm"
                >
                  Extension
                </Link>
              </li>
              <li>
                <Link 
                  href="/docs/cli" 
                  className="hover:text-white transition-colors text-sm"
                >
                  CLI
                </Link>
              </li>
              <li>
                <Link 
                  href="/docs/fetch" 
                  className="hover:text-white transition-colors text-sm"
                >
                  Fetch
                </Link>
              </li>
            </ul>
          </div>
          
          {/* Column 3: Resources */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-wider">Resources</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <Link 
                  href="/blog/extension" 
                  className="hover:text-white transition-colors text-sm"
                >
                  Blog
                </Link>
              </li>
              <li>
                <a 
                  href="https://github.com/0xdps/pingpong-extension" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors text-sm"
                >
                  GitHub
                </a>
              </li>
            </ul>
          </div>
          
          {/* Column 4: Legal */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-wider">Legal</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <Link 
                  href="/privacy" 
                  className="hover:text-white transition-colors text-sm"
                >
                  Privacy
                </Link>
              </li>
              <li>
                <Link 
                  href="/contributing" 
                  className="hover:text-white transition-colors text-sm"
                >
                  Contributing
                </Link>
              </li>
              <li>
                <a 
                  href="https://github.com/0xdps/pingpong-extension/blob/trunk/LICENSE" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors text-sm"
                >
                  License
                </a>
              </li>
            </ul>
          </div>
          
          {/* Column 5: Projects */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-xs uppercase tracking-wider">Other</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <a 
                  href="https://www.mockly.codes/" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors text-sm"
                >
                  Mockly
                </a>
              </li>
              <li>
                <a 
                  href="https://devutil.dps.codes/" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors text-sm"
                >
                  DevUtil
                </a>
              </li>
            </ul>
          </div>
        </div>
        
        {/* Bottom */}
        <div className="mt-12 pt-8 border-t border-dark-border text-gray-500 text-xs text-center">
          <p>© 2025 PingPong. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
