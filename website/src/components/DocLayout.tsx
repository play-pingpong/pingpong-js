
import React, { useState, useEffect, useRef } from 'react'
import { Menu, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'

interface NavItem {
  id: string
  title: string
  children?: NavItem[]
  tags?: string[]
}

interface DocLayoutProps {
  title: string
  description: string
  icon: React.ReactNode
  navItems: NavItem[]
  children: React.ReactNode
  backLink?: string
}

export default function DocLayout({ 
  title, 
  description, 
  icon, 
  navItems, 
  children,
  backLink = '/docs'
}: DocLayoutProps) {
  const [activeSection, setActiveSection] = useState<string>('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [isNavFixed, setIsNavFixed] = useState(true)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set())
  const containerRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)
  const location = useLocation()

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileNavOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const sections = navItems.flatMap(item => 
      item.children ? item.children.map(child => child.id) : [item.id]
    )
    
    const observerOptions = {
      root: null,
      rootMargin: '-20% 0px -60% 0px',
      threshold: 0
    }

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      let maxIntersection = 0
      let mostVisibleSection = ''

      entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio > maxIntersection) {
          maxIntersection = entry.intersectionRatio
          mostVisibleSection = entry.target.id
        }
      })

      if (!mostVisibleSection && sections.length > 0) {
        const scrollPosition = window.scrollY + 150
        for (let i = sections.length - 1; i >= 0; i--) {
          const sectionId = sections[i]
          const element = document.getElementById(sectionId)
          if (element) {
            const elementTop = element.getBoundingClientRect().top + window.scrollY
            if (scrollPosition >= elementTop) {
              mostVisibleSection = sectionId
              break
            }
          }
        }
        
        if (window.scrollY < 200 && sections.length > 0) {
          mostVisibleSection = sections[0]
        }
      }
      
      if (mostVisibleSection) {
        setActiveSection(prev => {
          if (prev !== mostVisibleSection) {
            // Auto-expand parent section when child becomes active
            navItems.forEach(item => {
              if (item.children) {
                const childIds = item.children.map(c => c.id)
                if (childIds.includes(mostVisibleSection)) {
                  setExpandedSections(prevExpanded => {
                    const newExpanded = new Set(prevExpanded)
                    newExpanded.add(item.id)
                    return newExpanded
                  })
                }
              }
            })
            return mostVisibleSection
          }
          return prev
        })
      }
    }

    const observer = new IntersectionObserver(observerCallback, observerOptions)

    sections.forEach(sectionId => {
      const element = document.getElementById(sectionId)
      if (element) {
        observer.observe(element)
      }
    })

    const handleInitialScroll = () => {
      if (sections.length > 0 && window.scrollY < 200) {
        setActiveSection(sections[0])
      } else {
        for (const sectionId of sections) {
          const element = document.getElementById(sectionId)
          if (element) {
            const rect = element.getBoundingClientRect()
            if (rect.top <= 200 && rect.bottom >= 0) {
              setActiveSection(sectionId)
              break
            }
          }
        }
      }
    }

    handleInitialScroll()

    return () => {
      observer.disconnect()
    }
  }, [navItems])

  // Handle scroll to detect when near footer
  useEffect(() => {
    const handleScroll = () => {
      if (footerRef.current) {
        const footerRect = footerRef.current.getBoundingClientRect()
        const footerDistanceFromTop = footerRect.top
        
        // When footer is less than 600px from top of viewport, make nav moveable
        // Otherwise keep it fixed
        if (footerDistanceFromTop < 600) {
          setIsNavFixed(false)
        } else {
          setIsNavFixed(true)
        }
      }
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const toggleSection = (id: string) => {
    setExpandedSections(prev => {
      const newExpanded = new Set(prev)
      if (newExpanded.has(id)) {
        newExpanded.delete(id)
      } else {
        newExpanded.add(id)
      }
      return newExpanded
    })
  }

  const scrollToSection = (id: string, hasChildren: boolean = false) => {
    // If it has children, toggle expansion
    if (hasChildren) {
      toggleSection(id)
    }
    
    // Always scroll to the section (both parent and child)
    const element = document.getElementById(id)
    if (element) {
      const offset = 100
      const elementPosition = element.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - offset

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      })
      
      setActiveSection(id)
      setMobileNavOpen(false)
    }
  }

  const renderNavItem = (item: NavItem, level = 0) => {
    const isActive = activeSection === item.id
    const hasChildren = item.children && item.children.length > 0
    const isExpanded = expandedSections.has(item.id)
    
    // Check if any child is active
    const hasActiveChild = hasChildren && item.children!.some(child => child.id === activeSection)
    const isParentActive = isActive || hasActiveChild

    return (
      <div key={item.id}>
        <button
          onClick={() => scrollToSection(item.id, hasChildren)}
          className={`w-full text-left px-4 py-2.5 rounded-lg transition-all text-sm relative group flex items-center justify-between ${
            isParentActive
              ? 'text-white bg-gradient-to-r from-accent-cyan/15 to-accent-cyan/5 border-l-2 border-accent-cyan shadow-md shadow-accent-cyan/10'
              : 'text-gray-400 hover:text-white hover:bg-dark-surface/30 hover:translate-x-1'
          } ${level === 0 ? 'font-semibold' : 'ml-4 text-xs font-normal'}`}
        >
          {!isParentActive && level === 0 && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-0 bg-accent-cyan group-hover:h-full transition-all duration-300 rounded-full"></div>
          )}
          <span>{item.title}</span>
          {hasChildren && level === 0 && (
            <svg 
              className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          )}
        </button>
        {hasChildren && isExpanded && (
          <div className="space-y-1 mt-1 ml-2">
            {item.children!.map(child => renderNavItem(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="bg-dark-bg min-h-screen pt-16 relative overflow-hidden">
      {/* Subtle background decoration */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-accent-cyan/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent-emerald/5 rounded-full blur-3xl pointer-events-none"></div>
      {/* Mobile Header */}
      <div className="md:hidden sticky top-0 z-50 bg-dark-surface/80 backdrop-blur-md border-b border-gray-700/50 px-4 py-4 flex items-center justify-between shadow-lg">
        <div className="text-sm font-semibold text-white truncate">{title}</div>
        <button
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          className="text-gray-400 hover:text-accent-cyan transition-colors p-2 rounded-lg hover:bg-dark-surface/50"
        >
          {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Navigation Overlay */}
      {mobileNavOpen && (
        <div className="md:hidden fixed inset-0 top-16 z-40 bg-dark-surface/95 backdrop-blur-lg border-b border-gray-700/50">
          <nav className="space-y-1 p-6 overflow-y-auto max-h-[calc(100vh-100px)]">
            {navItems.map(item => renderNavItem(item))}
          </nav>
        </div>
      )}

      {/* Main Container */}
      <div ref={containerRef} className="container mx-auto max-w-7xl px-4 py-8 lg:py-12 relative z-10">
        <div className="flex gap-12">
          {/* Left Navigation - Fixed until footer, then moveable */}
          <div className="hidden md:block md:w-80 flex-shrink-0">
            <nav 
              className={`w-80 space-y-1 p-6 overflow-y-auto bg-dark-surface/20 backdrop-blur-sm rounded-xl border border-gray-700/30 ${
                isNavFixed 
                  ? 'fixed h-[calc(100vh-120px)] top-24' 
                  : 'relative'
              }`}
              style={{
                transition: 'all 0.3s ease-in-out'
              }}
            >
              {navItems.map(item => renderNavItem(item))}
            </nav>
          </div>

          {/* Right Content - Scrollable area */}
          <main className="flex-1">
            {/* Header with modern styling */}
            <div className="mb-16 pb-10 border-b border-gray-700/50">
              <div className="flex items-center gap-5 mb-4">
                <div className="w-16 h-16 bg-gradient-to-br from-accent-cyan/10 to-accent-cyan/5 rounded-2xl flex items-center justify-center border border-accent-cyan/20">
                  <div className="text-accent-cyan">{icon}</div>
                </div>
                <div>
                  <h1 className="text-5xl font-bold text-white mb-2">{title}</h1>
                  <p className="text-gray-400 text-lg">{description}</p>
                </div>
              </div>
            </div>

            <div className="max-w-4xl">
              {/* Documentation Content */}
              <div className="prose prose-invert prose-lg max-w-none">
                {children}
              </div>

              {/* Footer Reference Point - Hidden but tracks position */}
              <div ref={footerRef} className="mt-20 pt-20" />
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
