'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Menu, X } from 'lucide-react'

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
  const containerRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)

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
        setActiveSection(prev => prev !== mostVisibleSection ? mostVisibleSection : prev)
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

  const scrollToSection = (id: string) => {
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

    return (
      <div key={item.id}>
        <button
          onClick={() => scrollToSection(item.id)}
          className={`w-full text-left px-3 py-2 rounded transition-colors text-sm ${
            isActive
              ? 'text-white bg-dark-surface/50 border-l-2 border-accent-cyan'
              : 'text-gray-400 hover:text-gray-200 hover:bg-dark-surface/20'
          } ${level === 0 ? 'font-medium' : 'ml-4 text-xs'}`}
        >
          {item.title}
        </button>
        {hasChildren && (
          <div className="space-y-0.5">
            {item.children!.map(child => renderNavItem(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="bg-dark-bg min-h-screen pt-16">
      {/* Mobile Header */}
      <div className="md:hidden sticky top-0 z-50 bg-dark-bg border-b border-dark-border px-4 py-3 flex items-center justify-between">
        <div className="text-sm font-medium text-white truncate">{title}</div>
        <button
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          className="text-gray-400 hover:text-white transition"
        >
          {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Navigation Overlay */}
      {mobileNavOpen && (
        <div className="md:hidden fixed inset-0 top-16 z-40 bg-dark-bg border-b border-dark-border">
          <nav className="space-y-0.5 p-6 overflow-y-auto max-h-[calc(100vh-100px)]">
            {navItems.map(item => renderNavItem(item))}
          </nav>
        </div>
      )}

      {/* Main Container */}
      <div ref={containerRef} className="container mx-auto max-w-7xl px-4 py-8 lg:py-12">
        <div className="flex gap-8">
          {/* Left Navigation - Fixed until footer, then moveable */}
          <div className="hidden md:block md:w-80 flex-shrink-0">
            <nav 
              className={`w-80 space-y-0.5 p-6 overflow-y-auto ${
                isNavFixed 
                  ? 'fixed h-screen' 
                  : 'relative'
              }`}
              style={{
                transition: 'position 0.3s ease-in-out'
              }}
            >
              {navItems.map(item => renderNavItem(item))}
            </nav>
          </div>

          {/* Right Content - Scrollable area */}
          <main className="flex-1">
            {/* Header with border */}
            <div className="mb-12 pb-8 border-b border-dark-border">
              <div className="flex items-center gap-3 mb-3">
                <div className="text-accent-cyan text-4xl">{icon}</div>
                <div>
                  <h1 className="text-4xl font-bold text-white">{title}</h1>
                  <p className="text-gray-400 text-sm mt-1">{description}</p>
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
