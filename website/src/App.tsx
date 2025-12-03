import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import ScrollToTop from './components/ScrollToTop'

// Pages
import Home from './pages/page-simple'
import Contributing from './pages/contributing/page'
import Privacy from './pages/privacy/page'
import Support from './pages/support/page'

// Products
import ProductsCLI from './pages/products/cli/page'
import ProductsExtension from './pages/products/extension/page'
import ProductsFetch from './pages/products/fetch/page'

// Docs
import Docs from './pages/docs/page'
import DocsCLI from './pages/docs/cli/page'
import DocsCLIInstallation from './pages/docs/cli/installation/page'
import DocsCore from './pages/docs/core/page'
import DocsExtension from './pages/docs/extension/page'
import DocsExtensionInstallation from './pages/docs/extension/installation/page'
import DocsExtensionMakingRequests from './pages/docs/extension/making-requests/page'
import DocsFetch from './pages/docs/fetch/page'

// Blog
import BlogCLI from './pages/blog/cli/page'
import BlogCLICICD from './pages/blog/cli/cicd-integration/page'
import BlogCLIGettingStarted from './pages/blog/cli/getting-started-cli/page'
import BlogCLILoadTesting from './pages/blog/cli/load-testing-guide/page'

import BlogExtension from './pages/blog/extension/page'
import BlogExtensionEfficient from './pages/blog/extension/efficient-api-testing/page'
import BlogExtensionIntro from './pages/blog/extension/introducing-pingpong-extension/page'
import BlogExtensionCollections from './pages/blog/extension/managing-collections/page'

import BlogFetch from './pages/blog/fetch/page'
import BlogFetchVsAxios from './pages/blog/fetch/fetch-vs-axios/page'
import BlogFetchIntro from './pages/blog/fetch/introducing-fetch-library/page'
import BlogFetchUniversal from './pages/blog/fetch/universal-applications/page'

function App() {
  return (
    <div className="min-h-screen dark">
      <ScrollToTop />
      <Header />
      <main className="min-h-screen">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/contributing" element={<Contributing />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/support" element={<Support />} />
          
          {/* Products */}
          <Route path="/products/cli" element={<ProductsCLI />} />
          <Route path="/products/extension" element={<ProductsExtension />} />
          <Route path="/products/fetch" element={<ProductsFetch />} />
          
          {/* Docs */}
          <Route path="/docs" element={<Docs />} />
          <Route path="/docs/cli" element={<DocsCLI />} />
          <Route path="/docs/cli/installation" element={<DocsCLIInstallation />} />
          <Route path="/docs/core" element={<DocsCore />} />
          <Route path="/docs/extension" element={<DocsExtension />} />
          <Route path="/docs/extension/installation" element={<DocsExtensionInstallation />} />
          <Route path="/docs/extension/making-requests" element={<DocsExtensionMakingRequests />} />
          <Route path="/docs/fetch" element={<DocsFetch />} />
          
          {/* Blog */}
          <Route path="/blog/cli" element={<BlogCLI />} />
          <Route path="/blog/cli/cicd-integration" element={<BlogCLICICD />} />
          <Route path="/blog/cli/getting-started-cli" element={<BlogCLIGettingStarted />} />
          <Route path="/blog/cli/load-testing-guide" element={<BlogCLILoadTesting />} />
          
          <Route path="/blog/extension" element={<BlogExtension />} />
          <Route path="/blog/extension/efficient-api-testing" element={<BlogExtensionEfficient />} />
          <Route path="/blog/extension/introducing-pingpong-extension" element={<BlogExtensionIntro />} />
          <Route path="/blog/extension/managing-collections" element={<BlogExtensionCollections />} />
          
          <Route path="/blog/fetch" element={<BlogFetch />} />
          <Route path="/blog/fetch/fetch-vs-axios" element={<BlogFetchVsAxios />} />
          <Route path="/blog/fetch/introducing-fetch-library" element={<BlogFetchIntro />} />
          <Route path="/blog/fetch/universal-applications" element={<BlogFetchUniversal />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default App

