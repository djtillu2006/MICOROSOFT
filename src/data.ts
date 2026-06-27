import { ProjectMetadata, Finding, HistoryRecord } from './types';

export const SAMPLE_PROJECTS: {
  id: string;
  metadata: ProjectMetadata;
  findings: Finding[];
  history: HistoryRecord[];
}[] = [
  {
    id: 'react-retail',
    metadata: {
      name: 'react-retail-portal',
      source: 'upload',
      languages: [
        { name: 'TypeScript', percentage: 74, color: '#3178c6' },
        { name: 'JavaScript', percentage: 21, color: '#f1e05a' },
        { name: 'HTML/CSS', percentage: 5, color: '#e34c26' }
      ],
      framework: 'React (Vite)',
      fileCount: 48,
      dependencyCount: 24,
      linesOfCode: 4820,
      size: '12.4 MB'
    },
    history: [
      { date: 'May 15', healthScore: 68, criticalCount: 4, highCount: 11, mediumCount: 15, lowCount: 8 },
      { date: 'Jun 02', healthScore: 72, criticalCount: 3, highCount: 8, mediumCount: 12, lowCount: 9 },
      { date: 'Jun 18', healthScore: 79, criticalCount: 1, highCount: 6, mediumCount: 10, lowCount: 11 },
      { date: 'Jun 27 (Current)', healthScore: 88, criticalCount: 1, highCount: 3, mediumCount: 5, lowCount: 4 }
    ],
    findings: [
      {
        id: 'sec-1',
        agentId: 'security',
        severity: 'critical',
        filePath: 'src/components/ProductDescription.tsx',
        lineNumber: 42,
        title: 'Potential XSS via dangerouslySetInnerHTML',
        description: 'Rendering unescaped content directly from the database into the DOM without sanitization can lead to Cross-Site Scripting (XSS) if user input is stored and subsequently rendered.',
        codeSnippet: {
          lineStart: 39,
          lines: [
            { num: 39, text: '  const { description, rawHtml } = props;' },
            { num: 40, text: '  return (' },
            { num: 41, text: '    <div className="product-details-container">' },
            { num: 42, text: '      <div dangerouslySetInnerHTML={{ __html: rawHtml }} />', highlight: true },
            { num: 43, text: '      <p>{description}</p>' },
            { num: 44, text: '    </div>' }
          ]
        },
        suggestedFix: {
          lineStart: 39,
          diff: [
            { type: 'deletion', text: '      <div dangerouslySetInnerHTML={{ __html: rawHtml }} />' },
            { type: 'addition', text: '      {/* Use DOMPurify to sanitize HTML content before rendering */}' },
            { type: 'addition', text: '      <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(rawHtml) }} />' }
          ]
        }
      },
      {
        id: 'sec-2',
        agentId: 'security',
        severity: 'high',
        filePath: 'src/utils/auth.ts',
        lineNumber: 15,
        title: 'Sensitive JWT stored in insecure localStorage',
        description: 'Storing access tokens or session tokens in localStorage makes them vulnerable to exfiltration via Cross-Site Scripting (XSS) attacks. Consider storing tokens in a secure, httpOnly cookie.',
        codeSnippet: {
          lineStart: 12,
          lines: [
            { num: 12, text: 'export function saveSession(token: string) {' },
            { num: 13, text: '  // Save access token for api authorization headers' },
            { num: 14, text: '  console.log("Saving user session...");' },
            { num: 15, text: '  localStorage.setItem("user_access_token", token);', highlight: true },
            { num: 16, text: '}' }
          ]
        },
        suggestedFix: {
          lineStart: 14,
          diff: [
            { type: 'deletion', text: '  localStorage.setItem("user_access_token", token);' },
            { type: 'addition', text: '  // Securely request API to set token via an httpOnly, Secure cookie' },
            { type: 'addition', text: '  document.cookie = `access_token=${token}; Secure; SameSite=Strict; Max-Age=3600`;' }
          ]
        }
      },
      {
        id: 'arch-1',
        agentId: 'architecture',
        severity: 'medium',
        filePath: 'src/context/CartContext.tsx',
        lineNumber: 88,
        title: 'Tight Coupling: Direct API call in Context Provider',
        description: 'The CartContextProvider makes direct HTTP requests using fetch inside state modifiers. This tightly couples state management with network layers, violating single-responsibility principles and making testing difficult.',
        codeSnippet: {
          lineStart: 85,
          lines: [
            { num: 85, text: '  const addToCart = async (item: CartItem) => {' },
            { num: 86, text: '    setItems(prev => [...prev, item]);' },
            { num: 87, text: '    // Tight coupling: network logic directly in context' },
            { num: 88, text: '    const res = await fetch("/api/v1/cart/add", { method: "POST", body: JSON.stringify(item) });', highlight: true },
            { num: 89, text: '    const data = await res.json();' },
            { num: 90, text: '  };' }
          ]
        },
        suggestedFix: {
          lineStart: 87,
          diff: [
            { type: 'deletion', text: '    const res = await fetch("/api/v1/cart/add", { method: "POST", body: JSON.stringify(item) });' },
            { type: 'addition', text: '    // Abstract network requests into a separate API service file' },
            { type: 'addition', text: '    const response = await cartApiService.addItem(item);' }
          ]
        }
      },
      {
        id: 'perf-1',
        agentId: 'performance',
        severity: 'high',
        filePath: 'src/pages/Dashboard.tsx',
        lineNumber: 10,
        title: 'Large, unused charting dependency loaded synchronously',
        description: 'Recharts and auxiliary heavy visualization libraries are imported at the top-level of Dashboard.tsx. This increases the main bundle chunk by 340kB, slowing down Time to Interactive.',
        codeSnippet: {
          lineStart: 8,
          lines: [
            { num: 8, text: 'import React from "react";' },
            { num: 9, text: '// Heavy libraries loaded immediately, blocking initial render' },
            { num: 10, text: 'import { LineChart, Line, XAxis, YAxis, Tooltip } from "recharts";', highlight: true },
            { num: 11, text: 'import { Sidebar } from "../components/Sidebar";' }
          ]
        },
        suggestedFix: {
          lineStart: 9,
          diff: [
            { type: 'deletion', text: 'import { LineChart, Line, XAxis, YAxis, Tooltip } from "recharts";' },
            { type: 'addition', text: '// Lazily load the heavy charting component when dashboard is focused' },
            { type: 'addition', text: 'const LazyAnalyticsChart = React.lazy(() => import("../components/AnalyticsChart"));' }
          ]
        }
      },
      {
        id: 'perf-2',
        agentId: 'performance',
        severity: 'low',
        filePath: 'src/components/ProductCard.tsx',
        lineNumber: 22,
        title: 'Unoptimized layout-shifting image markup',
        description: 'Product images are rendered without explicit `width` or `height` aspect-ratio specifications, causing visual Layout Shifts (CLS) during load. Missing dynamic image sizing tags.',
        codeSnippet: {
          lineStart: 20,
          lines: [
            { num: 20, text: 'export function ProductCard({ item }: { item: Product }) {' },
            { num: 21, text: '  return (' },
            { num: 22, text: '    <img src={item.imageUrl} alt={item.name} className="product-thumb" />', highlight: true },
            { num: 23, text: '  );' },
            { num: 24, text: '}' }
          ]
        },
        suggestedFix: {
          lineStart: 21,
          diff: [
            { type: 'deletion', text: '    <img src={item.imageUrl} alt={item.name} className="product-thumb" />' },
            { type: 'addition', text: '    <img src={item.imageUrl} alt={item.name} width={280} height={200} loading="lazy" className="product-thumb object-cover" />' }
          ]
        }
      },
      {
        id: 'maint-1',
        agentId: 'maintainability',
        severity: 'medium',
        filePath: 'src/hooks/useCartCalculator.ts',
        lineNumber: 14,
        title: 'High cognitive complexity in discount rules pipeline',
        description: 'The function `calculateCartDiscount` contains heavily nested logical switches (complexity score: 14), rendering it hard to modify and prone to maintenance regressions. Break this down into strategy maps.',
        codeSnippet: {
          lineStart: 12,
          lines: [
            { num: 12, text: 'export function calculateCartDiscount(cart: Cart, code: string) {' },
            { num: 13, text: '  let discount = 0;' },
            { num: 14, text: '  if (code) { if (code === "SAVE10") { discount = 10; } else if (code === "VIP") { if (cart.total > 500) { discount = 25; } else { discount = 15; } } }', highlight: true },
            { num: 15, text: '  return discount;' },
            { num: 16, text: '}' }
          ]
        },
        suggestedFix: {
          lineStart: 13,
          diff: [
            { type: 'deletion', text: '  if (code) { if (code === "SAVE10") { discount = 10; } else if (code === "VIP") { if (cart.total > 500) { discount = 25; } else { discount = 15; } } }' },
            { type: 'addition', text: '  const DISCOUNT_STRATEGIES: Record<string, (total: number) => number> = {' },
            { type: 'addition', text: '    "SAVE10": () => 10,' },
            { type: 'addition', text: '    "VIP": (total) => total > 500 ? 25 : 15' },
            { type: 'addition', text: '  };' },
            { type: 'addition', text: '  return DISCOUNT_STRATEGIES[code] ? DISCOUNT_STRATEGIES[code](cart.total) : 0;' }
          ]
        }
      }
    ]
  },
  {
    id: 'django-secure',
    metadata: {
      name: 'django-secure-api',
      source: 'github',
      url: 'https://github.com/developer/django-secure-api',
      languages: [
        { name: 'Python', percentage: 89, color: '#3572A5' },
        { name: 'HTML/CSS', percentage: 8, color: '#e34c26' },
        { name: 'Shell', percentage: 3, color: '#89e051' }
      ],
      framework: 'Django & REST Framework',
      fileCount: 32,
      dependencyCount: 15,
      linesOfCode: 3150,
      size: '6.2 MB'
    },
    history: [
      { date: 'May 01', healthScore: 41, criticalCount: 9, highCount: 14, mediumCount: 8, lowCount: 5 },
      { date: 'May 20', healthScore: 59, criticalCount: 5, highCount: 9, mediumCount: 11, lowCount: 7 },
      { date: 'Jun 12', healthScore: 78, criticalCount: 2, highCount: 4, mediumCount: 8, lowCount: 10 },
      { date: 'Jun 27 (Current)', healthScore: 92, criticalCount: 0, highCount: 2, mediumCount: 4, lowCount: 5 }
    ],
    findings: [
      {
        id: 'django-sec-1',
        agentId: 'security',
        severity: 'critical',
        filePath: 'api/views.py',
        lineNumber: 54,
        title: 'Hardcoded Secret Key or Credentials',
        description: 'Never hardcode cryptographic keys or third party tokens in source code. This allows keys to be leaked to git history. Read values from secure environment variables.',
        codeSnippet: {
          lineStart: 51,
          lines: [
            { num: 51, text: 'def process_payment(request):' },
            { num: 52, text: '    # Insecurely stored stripe private keys' },
            { num: 53, text: '    stripe.api_key = ""sk_live_REDACTED_EXAMPLE_KEY_DO_NOT_USE"', highlight: true },
            { num: 54, text: '    return HttpResponse("Processed")' }
          ]
        },
        suggestedFix: {
          lineStart: 52,
          diff: [
            { type: 'deletion', text: '    stripe.api_key = "sk_live_REDACTED_EXAMPLE_KEY_DO_NOT_USE"' },
            { type: 'addition', text: '    import os' },
            { type: 'addition', text: '    stripe.api_key = os.environ.get("STRIPE_SECRET_KEY")' }
          ]
        }
      },
      {
        id: 'django-perf-1',
        agentId: 'performance',
        severity: 'high',
        filePath: 'api/queries.py',
        lineNumber: 112,
        title: 'N+1 Database Query via unoptimized Django ORM calls',
        description: 'Iterating over a queryset and evaluating foreign key relationships sequentially triggers N+1 SQL queries. Use `select_related` or `prefetch_related` to join objects on initial retrieval.',
        codeSnippet: {
          lineStart: 109,
          lines: [
            { num: 109, text: 'def list_user_posts(request):' },
            { num: 110, text: '    posts = Post.objects.all()' },
            { num: 111, text: '    # This accesses user model details dynamically, triggering queries' },
            { num: 112, text: '    serialized = [{"id": p.id, "author": p.author.username} for p in posts]', highlight: true },
            { num: 113, text: '    return JsonResponse(serialized, safe=False)' }
          ]
        },
        suggestedFix: {
          lineStart: 110,
          diff: [
            { type: 'deletion', text: '    posts = Post.objects.all()' },
            { type: 'addition', text: '    # Pre-fetch the author profile details in a single SQL JOIN query' },
            { type: 'addition', text: '    posts = Post.objects.select_related("author").all()' }
          ]
        }
      }
    ]
  }
];

export const MOCK_TERMINAL_LOGS: {
  id: string;
  logs: { delay: number; agentId: string; message: string; type: 'info' | 'warning' | 'success' | 'error' }[];
}[] = [
  {
    id: 'react-retail',
    logs: [
      { delay: 100, agentId: 'system', message: 'Initializing CodeGuard AI Multi-Agent Scan pipeline...', type: 'info' },
      { delay: 400, agentId: 'system', message: 'Downloading source tree and identifying file topology (48 files)...', type: 'info' },
      { delay: 800, agentId: 'system', message: 'Detected framework React with TypeScript v5.8. Loading local cache.', type: 'info' },
      { delay: 1100, agentId: 'security', message: 'Security Agent booting up. Accessing memory comparing with 2 previous scans.', type: 'info' },
      { delay: 1300, agentId: 'security', message: 'Running Semgrep AST scanner on 12 component files...', type: 'info' },
      { delay: 1600, agentId: 'architecture', message: 'Architecture Blueprint Agent starting structural analysis.', type: 'info' },
      { delay: 1800, agentId: 'performance', message: 'Performance Agent measuring rendering and bundle impact stats.', type: 'info' },
      { delay: 2100, agentId: 'security', message: 'CRITICAL: Potential XSS detected in `ProductDescription.tsx:42` (dangerouslySetInnerHTML).', type: 'error' },
      { delay: 2300, agentId: 'maintainability', message: 'Maintainability Agent executing ESLint & cognitive complexity pass.', type: 'info' },
      { delay: 2600, agentId: 'security', message: 'HIGH: JWT authorization token found in insecure localStorage in `utils/auth.ts:15`.', type: 'warning' },
      { delay: 2900, agentId: 'architecture', message: 'MEDIUM: Tight coupling of API requests inside CartContext provider.', type: 'warning' },
      { delay: 3300, agentId: 'performance', message: 'HIGH: Synchronous imports of chart assets in Dashboard.tsx adds 340kB.', type: 'warning' },
      { delay: 3700, agentId: 'maintainability', message: 'MEDIUM: calculateCartDiscount complexity of 14 exceeds threshold (10).', type: 'warning' },
      { delay: 4100, agentId: 'performance', message: 'LOW: Dynamic layout shift detected in ProductCard.tsx (missing dimension attributes).', type: 'info' },
      { delay: 4500, agentId: 'security', message: 'Security scan complete. Found 1 Critical, 1 High.', type: 'success' },
      { delay: 4700, agentId: 'architecture', message: 'Architecture assessment finalized. Tight coupling highlighted.', type: 'success' },
      { delay: 4900, agentId: 'performance', message: 'Performance scan finished. Identified dynamic import opportunities.', type: 'success' },
      { delay: 5100, agentId: 'maintainability', message: 'Complexity rules evaluated. Code structure score is 89%.', type: 'success' },
      { delay: 5400, agentId: 'system', message: 'Aggregating agent telemetry reports. Hindsight Memory synchronized.', type: 'info' },
      { delay: 5600, agentId: 'system', message: 'CodeGuard AI Analysis Complete! Launching report modules...', type: 'success' }
    ]
  },
  {
    id: 'django-secure',
    logs: [
      { delay: 100, agentId: 'system', message: 'Starting analysis for django-secure-api...', type: 'info' },
      { delay: 400, agentId: 'system', message: 'Mapped Python framework Django with REST Framework.', type: 'info' },
      { delay: 800, agentId: 'security', message: 'Analyzing python backend for static secret vulnerabilities...', type: 'info' },
      { delay: 1200, agentId: 'security', message: 'CRITICAL: Hardcoded stripe keys found in `views.py:53`.', type: 'error' },
      { delay: 1700, agentId: 'performance', message: 'HIGH: N+1 DB query pattern found in `queries.py:112` during ORM post serialization.', type: 'warning' },
      { delay: 2400, agentId: 'security', message: 'Security checks finalized. Flagged 1 Critical.', type: 'success' },
      { delay: 2900, agentId: 'performance', message: 'Performance agent analysis complete.', type: 'success' },
      { delay: 3400, agentId: 'system', message: 'All agents reported back. Report compile finished.', type: 'success' }
    ]
  }
];
