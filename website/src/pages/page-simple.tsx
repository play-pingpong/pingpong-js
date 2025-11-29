import { Link } from 'react-router-dom'
import { ArrowRight, Terminal, Code2, Chrome } from 'lucide-react'

export default function Home() {
  return (
    <div className="bg-dark-bg min-h-screen">
      <section className="container mx-auto px-4 py-20">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-7xl font-black text-white mb-8">
            FLOW<br />THROUGH<br />APIS
          </h1>
          <p className="text-xl text-gray-300 mb-10">
            PingPong is making APIs simple and intuitive for those building the tools of our time.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link 
              to="/docs/extension/installation" 
              className="bg-gradient-to-r from-accent-cyan to-accent-cyan/80 text-dark-bg px-8 py-4 rounded-full font-bold text-lg hover:shadow-xl hover:shadow-accent-cyan/40 transition flex items-center gap-2"
            >
              Get Started <ArrowRight size={20} />
            </Link>
            <Link 
              to="/docs" 
              className="bg-dark-surface text-white px-8 py-4 rounded-full font-bold text-lg border-2 border-accent-cyan hover:bg-dark-surface/80 hover:shadow-lg transition"
            >
              View Docs
            </Link>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-center mb-16 text-white">How it works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <div className="text-center">
            <Chrome className="text-accent-cyan mx-auto mb-4" size={64} />
            <h3 className="text-2xl font-bold mb-3 text-white">Browser Extension</h3>
            <p className="text-gray-300 mb-4">Test APIs directly in your browser</p>
            <Link to="/docs/extension" className="text-accent-cyan font-semibold">
              Learn more →
            </Link>
          </div>
          <div className="text-center">
            <Terminal className="text-accent-purple mx-auto mb-4" size={64} />
            <h3 className="text-2xl font-bold mb-3 text-white">CLI Tool</h3>
            <p className="text-gray-300 mb-4">Powerful command-line interface</p>
            <Link to="/docs/cli" className="text-accent-purple font-semibold">
              Learn more →
            </Link>
          </div>
          <div className="text-center">
            <Code2 className="text-primary-400 mx-auto mb-4" size={64} />
            <h3 className="text-2xl font-bold mb-3 text-white">Fetch Library</h3>
            <p className="text-gray-300 mb-4">Universal HTTP client</p>
            <Link to="/docs/fetch" className="text-primary-400 font-semibold">
              Learn more →
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

