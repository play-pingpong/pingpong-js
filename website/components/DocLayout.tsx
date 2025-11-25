'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Menu, X } from 'lucide-react'

interface NavItem {
  id: string
  title: string
  children?: NavItem[]
  tags?: string[] // Optional tags/badges to display next to nav items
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
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const sidebarScrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sections = navItems.flatMap(item => 
      item.children ? item.children.map(child => child.id) : [item.id]
    )

    // Use Intersection Observer for better scroll detection
    const observerOptions = {
      root: null,
      rootMargin: '-20% 0px -60% 0px', // Trigger when section is in upper portion of viewport
      threshold: 0
    }

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      // Find the most visible section
      let maxIntersection = 0
      let mostVisibleSection = ''

      entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio > maxIntersection) {
          maxIntersection = entry.intersectionRatio
          mostVisibleSection = entry.target.id
        }
      })

      // Fallback: if no section is intersecting, find the one closest to the top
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
        
        // If we're at the top, select the first section
        if (window.scrollY < 200 && sections.length > 0) {
          mostVisibleSection = sections[0]
        }
      }

      if (mostVisibleSection) {
        setActiveSection(prev => prev !== mostVisibleSection ? mostVisibleSection : prev)
      }
    }

    const observer = new IntersectionObserver(observerCallback, observerOptions)

    // Observe all sections
    sections.forEach(sectionId => {
      const element = document.getElementById(sectionId)
      if (element) {
        observer.observe(element)
      }
    })

    // Initial check
    const handleInitialScroll = () => {
      if (sections.length > 0 && window.scrollY < 200) {
        setActiveSection(sections[0])
      } else {
        // Find the first visible section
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


  const scrollToSection = (id: string) => {
    const element = document.getElementById(id)
    if (element) {
      const offset = 100 // Offset for sticky header
      const elementPosition = element.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - offset

      // Scroll main content to the section
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      })
      
      // Update active section immediately
      setActiveSection(id)
      
      // Optionally scroll sidebar to show the clicked item if it's not visible
      if (sidebarScrollRef.current) {
        const activeButton = sidebarScrollRef.current.querySelector(
          `[data-nav-id="${id}"]`
        ) as HTMLElement
        
        if (activeButton) {
          const sidebarContainer = sidebarScrollRef.current
          const buttonRect = activeButton.getBoundingClientRect()
          const containerRect = sidebarContainer.getBoundingClientRect()
          
          // Only scroll sidebar if button is not visible
          const isAboveViewport = buttonRect.top < containerRect.top
          const isBelowViewport = buttonRect.bottom > containerRect.bottom
          
          if (isAboveViewport || isBelowViewport) {
            const buttonOffsetTop = activeButton.offsetTop
            const containerHeight = sidebarContainer.clientHeight
            const buttonHeight = activeButton.offsetHeight
            
            let targetScrollTop: number
            if (isAboveViewport) {
              targetScrollTop = buttonOffsetTop - 20
            } else {
              targetScrollTop = buttonOffsetTop + buttonHeight - containerHeight + 20
            }
            
            sidebarContainer.scrollTo({
              top: Math.max(0, targetScrollTop),
              behavior: 'smooth'
            })
          }
        }
      }
      
      setSidebarOpen(false)
    }
  }

  const renderNavItem = (item: NavItem, level = 0) => {
    const isActive = activeSection === item.id
    const hasChildren = item.children && item.children.length > 0

    return (
      <div key={item.id} className={level > 0 ? 'ml-4' : ''}>
        <button
          data-nav-id={item.id}
          onClick={() => scrollToSection(item.id)}
          className={`w-full text-left px-3 py-1.5 rounded transition-colors group ${
            isActive
              ? 'text-white bg-gray-800/50'
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/30'
          } ${level > 0 ? 'text-sm' : 'text-sm font-medium'}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span>{item.title}</span>
            {item.tags && item.tags.length > 0 && (
              <div className="flex gap-1 flex-wrap">
                {item.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-1.5 py-0.5 text-xs font-mono bg-gray-700/50 text-gray-300 rounded border border-gray-600/50"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </button>
        {hasChildren && (
          <div className="ml-2 mt-0.5 space-y-0.5 border-l border-gray-700/30 pl-2">
            {item.children!.map(child => renderNavItem(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="bg-dark-bg min-h-screen">
      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-50 bg-dark-bg border-b border-gray-800/50 px-4 py-3 flex items-center justify-end">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="text-gray-400 hover:text-white"
        >
          {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`fixed lg:sticky top-0 left-0 h-screen w-72 bg-dark-bg border-r border-gray-800/50 z-40 transform transition-transform duration-300 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          } flex flex-col`}
        >
          <div ref={sidebarScrollRef} className="flex-1 overflow-y-auto overscroll-contain">
            <div className="p-6">
              {/* Navigation */}
              <nav className="space-y-0.5">
                {navItems.map(item => renderNavItem(item))}
              </nav>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1">
          <div className="max-w-4xl mx-auto px-6 py-8 lg:py-12">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-2">
                {icon}
                <h1 className="text-2xl font-bold text-white">{title}</h1>
              </div>
              <p className="text-gray-400">{description}</p>
            </div>

            {/* Documentation Content */}
            <div className="prose prose-invert prose-lg max-w-none">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

