---
name: VibeGuard Design System
colors:
  surface: '#0b1326'
  surface-dim: '#0b1326'
  surface-bright: '#31394d'
  surface-container-lowest: '#060e20'
  surface-container-low: '#131b2e'
  surface-container: '#171f33'
  surface-container-high: '#222a3d'
  surface-container-highest: '#2d3449'
  on-surface: '#dae2fd'
  on-surface-variant: '#c2c6d6'
  inverse-surface: '#dae2fd'
  inverse-on-surface: '#283044'
  outline: '#8c909f'
  outline-variant: '#424754'
  surface-tint: '#adc6ff'
  primary: '#adc6ff'
  on-primary: '#002e6a'
  primary-container: '#4d8eff'
  on-primary-container: '#00285d'
  inverse-primary: '#005ac2'
  secondary: '#d0bcff'
  on-secondary: '#3c0091'
  secondary-container: '#571bc1'
  on-secondary-container: '#c4abff'
  tertiary: '#fbabff'
  on-tertiary: '#580065'
  tertiary-container: '#e14ef6'
  on-tertiary-container: '#4d0059'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#adc6ff'
  on-primary-fixed: '#001a42'
  on-primary-fixed-variant: '#004395'
  secondary-fixed: '#e9ddff'
  secondary-fixed-dim: '#d0bcff'
  on-secondary-fixed: '#23005c'
  on-secondary-fixed-variant: '#5516be'
  tertiary-fixed: '#ffd6fd'
  tertiary-fixed-dim: '#fbabff'
  on-tertiary-fixed: '#36003e'
  on-tertiary-fixed-variant: '#7c008e'
  background: '#0b1326'
  on-background: '#dae2fd'
  surface-variant: '#2d3449'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  title-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  code-md:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '450'
    lineHeight: 22px
  label-caps:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  gutter: 24px
  margin: 32px
  max_width: 1440px
---

## Brand & Style
The design system is engineered for a high-performance AI code review platform, targeting senior developers and engineering leaders. The brand personality is **technical, precise, and visionary**. It aims to evoke a sense of "intelligence under the hood" through a sophisticated Modern Dark Mode aesthetic.

The visual style leverages **Glassmorphism** and **Modern Minimalism**. By utilizing semi-transparent surfaces, subtle background blurs, and monochromatic foundations with high-energy accents, the UI feels lightweight yet powerful. The objective is to rival the density and clarity of industry leaders like Linear and Stripe, balancing complex data visualization with an effortless, premium user experience.

## Colors
The palette is rooted in a deep "Obsidian" neutral base (`#0f172a`), providing the necessary contrast for the **Electric Blue** primary color. 

- **Primary:** Electric Blue is used for primary actions, focus states, and active indicators.
- **Secondary Gradient:** A transition from Deep Purple to Magenta is reserved for AI-augmented features, highlighting "Vibe" scores and automated insights.
- **Surface Strategy:** Backgrounds use layered translucency. The base layer is the darkest, with each functional elevation level becoming slightly lighter and more translucent to create a sense of depth.
- **Accents:** Success, Warning, and Critical colors are used sparingly for status badges and inline code diffs to maintain high signal-to-noise ratios.

## Typography
The system uses **Inter** for all UI elements to ensure maximum legibility and a systematic, clean appearance. Tight letter-spacing is applied to larger headlines to achieve a high-end, editorial feel.

For code blocks, logs, and technical metadata, **JetBrains Mono** is utilized. This provides the necessary "technical" texture that developers expect, making code reviews feel native to their existing workflows. Hierarchy is established through weight and color (using secondary neutrals for secondary information) rather than excessive size changes, maintaining a dense but readable information architecture.

## Layout & Spacing
This design system employs a **12-column fluid grid** for dashboard views and a **fixed-center layout** for documentation and code-review threads.

- **Spacing Rhythm:** Based on a 4px baseline grid. Internal component padding typically uses `8px` (sm) or `16px` (md).
- **Responsive Behavior:** 
  - **Desktop (1440px+):** 12 columns, 24px gutters.
  - **Tablet (768px - 1439px):** 8 columns, 16px gutters, margins reduce to 24px.
  - **Mobile (<767px):** 4 columns, 16px gutters, 16px margins.
- **Density:** To mimic premium developer tools, the system favors "Comfortable Density"—generous margins between major sections but compact spacing within functional groups (like a list of commits) to allow more data to be visible at once.

## Elevation & Depth
Elevation is conveyed through **Glassmorphism** rather than traditional drop shadows. This creates a "stacked lens" effect.

1.  **Level 0 (Base):** Deep Obsidian (`#0f172a`).
2.  **Level 1 (Cards/Sections):** Semi-transparent background (White at 5% opacity) with a `16px` backdrop blur and a `1px` subtle border (White at 10% opacity).
3.  **Level 2 (Popovers/Modals):** Semi-transparent background (White at 10% opacity) with a `32px` backdrop blur. A soft, blue-tinted ambient shadow (`rgba(59, 130, 246, 0.1)`) is added to suggest float.
4.  **Interactive States:** Elements slightly increase in opacity on hover, rather than moving physically on a Z-axis, maintaining a flat, digital-first feel.

## Shapes
The shape language is **Rounded**, using an `8px` (0.5rem) base radius. This softens the technical nature of the platform, making it feel more accessible and modern.

- **Small Components (Buttons, Inputs):** 8px radius.
- **Large Containers (Cards, Modals):** 16px (1rem) radius (`rounded-lg`).
- **Inner Elements:** When nesting elements (e.g., a button inside a card), the inner radius should be half the outer radius (4px) to maintain visual harmony.

## Components

- **Buttons:** 
  - *Primary:* Solid Electric Blue with white text. Sublte outer glow on hover.
  - *Secondary:* Ghost style with 1px border (`#3b82f6` at 30%) and subtle blur background.
  - *AI Action:* Gradient background (Purple to Magenta) with high-contrast white text.
- **Inputs:** Darker than the surface level, 1px border that turns Electric Blue on focus. Labels use the `label-caps` typography style.
- **Chips/Badges:** Small, 4px roundedness. Use low-saturation background tints of the status colors with high-saturation text for readability.
- **Cards:** The workhorse of the system. They feature a `1px` top-highlight border to simulate light hitting the top edge of a glass pane.
- **Code Blocks:** Dark theme (monokai-inspired) but customized to use the system's primary and secondary colors for syntax highlighting.
- **Diff View:** Lines added use a 10% Success Green background; lines removed use a 10% Critical Red background. Subtle vertical bars indicate the "Vibe" changes in those lines.