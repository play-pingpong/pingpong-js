# PingPong Extension Style Guide

This document outlines the design system and styling conventions for the PingPong extension to ensure a consistent, desktop-app-like experience.

## Design Principles

1. **Desktop App Feel**: The extension should feel like a native desktop application, not a website
2. **Consistency**: Use the design system tokens consistently across all components
3. **Compact & Efficient**: Tighter spacing for a professional, efficient interface
4. **Subtle Depth**: Use subtle shadows and borders, not heavy drop shadows
5. **Minimal Rounded Corners**: Prefer sharp corners or minimal rounding (0.375rem default)

## Design Tokens

### Border Radius
- **Default**: `0.375rem` (6px) - Use for most UI elements
- **Small**: `calc(0.375rem - 2px)` - Use for nested elements
- **Minimal**: `calc(0.375rem - 4px)` - Use for very small elements
- ❌ **Avoid**: Large rounded corners (0.5rem+) that look too web-like
- ❌ **Avoid**: `rounded-full` except for specific indicators

### Spacing
Use the spacing scale defined in CSS variables:
- `--space-1`: 0.25rem (4px)
- `--space-2`: 0.5rem (8px)
- `--space-3`: 0.75rem (12px)
- `--space-4`: 1rem (16px) ⭐ **Default for most padding**
- `--space-5`: 1.25rem (20px)
- `--space-6`: 1.5rem (24px)
- `--space-8`: 2rem (32px)
- `--space-10`: 2.5rem (40px)
- `--space-12`: 3rem (48px)

### Typography
- `--text-xs`: 0.75rem (12px)
- `--text-sm`: 0.875rem (14px) ⭐ **Default for body text**
- `--text-base`: 1rem (16px)
- `--text-lg`: 1.125rem (18px) ⭐ **Default for headings**
- `--text-xl`: 1.25rem (20px)
- `--text-2xl`: 1.5rem (24px)

### Shadows
- **Panel Shadow**: Subtle depth for panels `var(--panel-shadow)`
- **Button Shadow**: `shadow-sm` for buttons
- ❌ **Avoid**: Heavy drop shadows

## Component Guidelines

### Buttons

Use the standardized button component with consistent sizes:

```tsx
// Preferred - Using ui/button
<Button size="default" variant="default">Click Me</Button>  // h-9, px-4
<Button size="sm" variant="outline">Small</Button>          // h-8, px-3
<Button size="icon" variant="ghost"><Icon /></Button>       // h-9, w-9

// Alternative - Using utility classes
<button className="btn-app-primary">Primary</button>
<button className="btn-app-secondary">Secondary</button>
<button className="btn-app-ghost">Ghost</button>
<button className="btn-app-outline">Outline</button>
```

**Button Standards:**
- Default height: `h-9` (36px)
- Small height: `h-8` (32px)
- Icon button: `h-9 w-9` (36x36px)
- Focus ring: `ring-1` (not ring-2)
- Add `shadow-sm` to primary/secondary variants
- ❌ **Avoid**: `h-10` or `h-11` (too tall, web-like)

### Cards

```tsx
<Card>
  <CardHeader>           {/* p-4, not p-6 */}
    <CardTitle>Title</CardTitle>  {/* text-lg, not text-2xl */}
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>          {/* p-4 pt-0 */}
    Content here
  </CardContent>
</Card>
```

**Card Standards:**
- Padding: `p-4` (not p-6)
- Border radius: `rounded-md` (0.375rem)
- Title size: `text-lg` (not text-2xl)
- Add `shadow-sm` for elevation

### Form Inputs

```tsx
<div className="form-field">
  <Label className="form-label">Label</Label>
  <Input placeholder="Enter text" />
  <p className="form-description">Helper text</p>
</div>
```

**Input Standards:**
- Height: `h-9` (not h-10)
- Text size: `text-sm`
- Focus ring: `ring-1 ring-offset-0`
- Border radius: `rounded-md`

### Dialogs & Modals

```tsx
<Dialog>
  <DialogContent>        {/* p-4, not p-6 */}
    <DialogHeader>
      <DialogTitle>Title</DialogTitle>  {/* text-lg */}
      <DialogDescription>Description</DialogDescription>
    </DialogHeader>
    {/* Content */}
    <DialogFooter>
      <Button>Action</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

**Dialog Standards:**
- Padding: `p-4` (not p-6)
- Border radius: `rounded-md` (not rounded-lg)
- Title size: `text-lg`

### Tabs

```tsx
<Tabs>
  <TabsList>             {/* h-9, not h-10 */}
    <TabsTrigger>Tab 1</TabsTrigger>
  </TabsList>
  <TabsContent>
    Content
  </TabsContent>
</Tabs>
```

**Tab Standards:**
- List height: `h-9` (not h-10)
- Border radius: `rounded-md`
- Focus ring: `ring-1`

### Badges

```tsx
<Badge variant="default">Badge</Badge>    {/* rounded-md, not rounded-full */}
<Badge variant="outline">Outline</Badge>
<Badge variant="secondary">Secondary</Badge>
```

**Badge Standards:**
- Border radius: `rounded-md` (not rounded-full)
- Text size: `text-xs`
- Font weight: `font-medium` (not font-semibold)
- Add `shadow-sm` to solid variants

### Panels & Sections

```tsx
<div className="panel-header">        {/* px-4 py-3 */}
  <h3>Section Title</h3>
</div>
<div className="panel-content">       {/* p-4 space-y-4 */}
  <div className="panel-section">     {/* space-y-2 */}
    Section content
  </div>
</div>
```

## Focus States

All interactive elements should have consistent focus states:

```css
focus-visible:outline-none 
focus-visible:ring-1 
focus-visible:ring-ring 
focus-visible:ring-offset-0
```

- Use `ring-1` (not ring-2) for subtle focus indication
- Use `ring-offset-0` (not ring-offset-2) for tighter focus rings
- ❌ **Avoid**: Large focus rings that look web-like

## Color Usage

### Semantic Colors
- Use design tokens: `bg-primary`, `text-foreground`, `border-border`
- For inline styles, use CSS variables: `var(--bg-primary)`, `var(--text-primary)`

### HTTP Method Colors
```css
.method-get    { color: hsl(142 71% 45%); }  /* Green */
.method-post   { color: hsl(48 96% 53%); }   /* Yellow */
.method-put    { color: hsl(25 95% 53%); }   /* Orange */
.method-patch  { color: hsl(262 52% 47%); }  /* Purple */
.method-delete { color: hsl(0 72% 51%); }    /* Red */
```

### Status Colors
```css
.status-2xx { color: hsl(142 71% 45%); }  /* Success - Green */
.status-3xx { color: hsl(48 96% 53%); }   /* Redirect - Yellow */
.status-4xx { color: hsl(25 95% 53%); }   /* Client Error - Orange */
.status-5xx { color: hsl(0 72% 51%); }    /* Server Error - Red */
```

## Common Pitfalls to Avoid

❌ **Don't use:**
- `rounded-lg` or `rounded-xl` (too rounded, web-like)
- `rounded-full` (except for specific indicators)
- `h-10` or `h-11` for inputs/buttons (too tall)
- `p-6` for cards/dialogs (too spacious)
- `text-2xl` for card titles (too large)
- `ring-2` or `ring-offset-2` for focus states (too prominent)
- Heavy drop shadows
- Large gaps/spacing

✅ **Do use:**
- `rounded-md` (0.375rem) as default
- `h-9` for inputs/buttons
- `p-4` for cards/dialogs
- `text-lg` for card titles
- `ring-1` and `ring-offset-0` for focus
- Subtle `shadow-sm` for elevation
- Compact spacing with `space-y-2` or `space-y-4`

## Migration Checklist

When updating existing components:

- [ ] Replace `rounded-lg` → `rounded-md`
- [ ] Replace `h-10` → `h-9` (inputs/buttons)
- [ ] Replace `h-11` → `h-10` (larger buttons)
- [ ] Replace `p-6` → `p-4` (cards/dialogs)
- [ ] Replace `text-2xl` → `text-lg` (card titles)
- [ ] Replace `ring-2` → `ring-1` (focus states)
- [ ] Replace `ring-offset-2` → `ring-offset-0`
- [ ] Add `shadow-sm` to buttons/badges (if missing)
- [ ] Replace `font-semibold` → `font-medium` (badges)
- [ ] Replace `rounded-full` → `rounded-md` (badges)

## Examples

### Before (Web-like)
```tsx
<Card className="rounded-lg">
  <CardHeader className="p-6">
    <CardTitle className="text-2xl">Title</CardTitle>
  </CardHeader>
  <CardContent className="p-6">
    <Input className="h-10 focus:ring-2 focus:ring-offset-2" />
    <Button className="h-11">Submit</Button>
  </CardContent>
</Card>
```

### After (Desktop App-like)
```tsx
<Card className="rounded-md shadow-sm">
  <CardHeader className="p-4">
    <CardTitle className="text-lg">Title</CardTitle>
  </CardHeader>
  <CardContent className="p-4 pt-0">
    <Input className="h-9 focus:ring-1 focus:ring-offset-0" />
    <Button className="h-9 shadow-sm">Submit</Button>
  </CardContent>
</Card>
```

## Testing

When making style changes, verify:
1. Component appears compact and efficient
2. Focus states are visible but subtle
3. Spacing is consistent with other components
4. Border radius is minimal (0.375rem default)
5. Shadows are subtle, not prominent
6. Overall appearance is professional and app-like
