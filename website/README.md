# PingPong Website

Official documentation and marketing website for the PingPong API testing ecosystem.

## Structure

```
website/
├── app/                    # Next.js 14 App Router
│   ├── page.tsx           # Homepage
│   ├── layout.tsx         # Root layout
│   ├── globals.css        # Global styles
│   ├── docs/              # Documentation sections
│   │   ├── extension/     # Extension docs
│   │   ├── cli/           # CLI docs
│   │   └── core/          # Core library docs
│   └── blog/              # Blog sections
│       ├── extension/     # Extension blog
│       ├── cli/           # CLI blog
│       └── core/          # Core blog
├── components/            # Reusable components
│   ├── Header.tsx        # Navigation header
│   └── Footer.tsx        # Site footer
└── public/               # Static assets
```

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

The site will be available at https://pingpong.codes/

## Features

- **📱 Responsive Design** - Mobile-first, works on all devices
- **⚡ Fast Performance** - Static site generation with Next.js
- **🎨 Modern UI** - Clean design with Tailwind CSS
- **📚 Comprehensive Docs** - Separate docs for Extension, CLI, and Core
- **✍️ Blog Platform** - Three blog sections for updates and tutorials
- **🔍 SEO Optimized** - Meta tags and semantic HTML

## Deployment

The website is configured for static export and can be deployed to:

- **Vercel** (recommended)
- **Netlify**
- **GitHub Pages**
- **Any static hosting**

```bash
# Build static export
npm run build

# The output will be in the `out/` directory
```

## Tech Stack

- **Framework:** Next.js 14 with App Router
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Language:** TypeScript
- **Deployment:** Static export

## Content Management

### Adding Blog Posts

1. Create a new page in `app/blog/{section}/{slug}/page.tsx`
2. Add post metadata to the section's index page
3. Write content using React components

### Adding Documentation

1. Create a new page in `app/docs/{section}/{topic}/page.tsx`
2. Add link to the section's index page
3. Follow the existing doc structure

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md) in the root of the repository.

## License

MIT - See [LICENSE](../LICENSE) for details.
