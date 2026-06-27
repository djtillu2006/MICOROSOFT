---
name: VibeGuard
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
  on-surface-variant: '#e4beba'
  inverse-surface: '#dae2fd'
  inverse-on-surface: '#283044'
  outline: '#ab8986'
  outline-variant: '#5b403e'
  surface-tint: '#ffb3ad'
  primary: '#ffb3ad'
  on-primary: '#68000a'
  primary-container: '#ff5451'
  on-primary-container: '#5c0008'
  inverse-primary: '#b91a24'
  secondary: '#adc6ff'
  on-secondary: '#002e6a'
  secondary-container: '#0566d9'
  on-secondary-container: '#e6ecff'
  tertiary: '#69d8d4'
  on-tertiary: '#003736'
  tertiary-container: '#24a09d'
  on-tertiary-container: '#00302e'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffdad7'
  primary-fixed-dim: '#ffb3ad'
  on-primary-fixed: '#410004'
  on-primary-fixed-variant: '#930013'
  secondary-fixed: '#d8e2ff'
  secondary-fixed-dim: '#adc6ff'
  on-secondary-fixed: '#001a42'
  on-secondary-fixed-variant: '#004395'
  tertiary-fixed: '#87f4f0'
  tertiary-fixed-dim: '#69d8d4'
  on-tertiary-fixed: '#00201f'
  on-tertiary-fixed-variant: '#00504e'
  background: '#0b1326'
  on-background: '#dae2fd'
  surface-variant: '#2d3449'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  code-md:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  code-sm:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-caps:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 32px
  container-max: 1440px
---

## Brand & Style

The brand personality is high-stakes, technical, and authoritative. It is designed for developers and security engineers who require absolute precision when scanning AI-generated code for production-readiness. The emotional response should be one of "vigilant confidence"—a sense that the system is powerful enough to catch subtle vulnerabilities while remaining unobtrusive to the developer's workflow.

The design style is **Corporate / Modern** with a lean toward **Developer-Centric Minimalism**. It prioritizes information density and clarity. The aesthetic utilizes deep obsidian backgrounds to reduce eye strain during long auditing sessions, punctuated by high-vibrancy status indicators that draw immediate attention to critical risks. It avoids decorative flourishes in favor of structural integrity and functional depth.

## Colors

The palette is anchored in a deep-space dark mode. The primary color is a high-alert Red, used sparingly for critical actions and primary branding to maintain its psychological impact.

- **Primary:** Red (#EF4444) for destruction, critical errors, and high-priority branding.
- **Backgrounds:** The foundation is Obsidian (#0F172A), with Slate-toned layering for UI containers.
- **Accents:** A functional spectrum defines severity: Orange for High, Yellow for Medium, and Slate/Blue-gray for Low-risk telemetry.
- **Code:** Syntax highlighting should utilize a high-contrast palette optimized for the Obsidian background, ensuring legibility of variables, strings, and keywords.

## Typography

This design system utilizes a dual-font strategy. **Inter** provides a clean, neutral, and highly legible interface for all UI controls, navigation, and descriptions. **JetBrains Mono** is reserved for code blocks, terminal outputs, and metadata labels, reinforcing the developer-focused nature of the tool.

- **Headlines:** Use tight letter-spacing and bold weights to establish a strong hierarchy.
- **Body:** Standardized at 14px for density, allowing more information to be displayed on screen simultaneously.
- **Monospace:** All technical data, hashes, and code snippets must use JetBrains Mono to ensure character distinction (e.g., 0 vs O, 1 vs l).

## Layout & Spacing

The layout follows a **Fluid Grid** model based on a 4px baseline unit. 

- **Desktop:** 12-column grid with 32px side margins. Large dashboard views utilize the full width to accommodate side-by-side diff viewers.
- **Sidebar:** A fixed 240px navigation sidebar on the left for tool selection.
- **Density:** High density is preferred. Use 8px (2 units) and 16px (4 units) for internal component spacing.
- **Responsive:** On tablets, the sidebar collapses into a drawer. On mobile, the side-by-side diff viewer reflows into a vertical "Before/After" stack.

## Elevation & Depth

This design system uses **Tonal Layers** rather than shadows to define depth. This "Z-stacking" approach creates a modern, flat, but discernible hierarchy.

- **Level 0 (Base):** #0F172A (The main application background).
- **Level 1 (Cards/Sidebar):** #1E293B (Primary surface for content modules).
- **Level 2 (Modals/Popovers):** #334155 (Used for elements that sit on top of the main UI).
- **Borders:** Instead of shadows, use 1px solid borders (color: #334155) to define the edges of cards. For "Critical" items, the border color may change to #EF4444 to draw focus.

## Shapes

The shape language is **Soft** but disciplined. 0.25rem (4px) is the standard radius for buttons and input fields to maintain a professional, sharp look. Larger cards use 0.5rem (8px) to soften the overall interface slightly without appearing "playful."

- **Action Elements:** 4px radius (Buttons, Inputs, Tabs).
- **Containers:** 8px radius (Issue cards, Code blocks, Modals).
- **Status Pills:** Fully rounded (pill-shaped) for severity tags to distinguish them from interactive buttons.

## Components

- **Buttons:** Primary buttons are solid Red (#EF4444) with white text. Secondary buttons use a ghost style (Slate border, transparent background).
- **Issue Cards:** Feature a left-border accent corresponding to severity color. Headers include a monospace "Risk ID" and the Inter-based title.
- **Drag-and-Drop Zones:** Large, dashed-border areas (#334155) with a subtle hover state that transitions the background to a slightly lighter slate.
- **Code Viewers:** Syntax highlighting must be accessible. Line numbers are obligatory. High-risk code lines should be highlighted with a semi-transparent red background tint across the entire line.
- **Progress Indicators:** Real-time scanning uses a thin, linear indeterminate loader at the top of the content area. Fixing progress uses a circular percentage indicator with monospace percentage text.
- **Diff Viewers:** Green (#22C55E) for additions and Red (#EF4444) for deletions, using low-opacity background fills to ensure text remains readable.