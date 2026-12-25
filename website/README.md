# PingPong website

[pingpong.codes](https://pingpong.codes/): the product pages, the documentation and the blog. It is a React app built with Vite and Tailwind CSS.

```
src/
├── main.tsx, App.tsx     start and routes
├── components/           header, footer and shared parts
└── pages/                a folder for each address, with its page.tsx
public/                   images and other files that are served as they are
```

Run these in the root of the repository, after `pnpm install`:

```bash
pnpm dev:website      # start it with live changes
pnpm build:website    # write website/dist
```

A new page needs its `page.tsx` and a route in `App.tsx`. Vercel hosts the built site.
