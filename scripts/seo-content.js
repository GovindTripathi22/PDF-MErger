/**
 * PDFZen SEO Content Engine
 * - Single source of truth for all 12 Category Hubs
 * - Complete category metadata across all 12 extended + 5 core PDF sub-categories
 * - Handcrafted flagship guides/FAQs covering every category equally
 * - Capability-aware generator producing unique step-by-step guides & 3 specific FAQs per tool
 */

const CATEGORY_HUBS = [
  {
    slug: 'pdf-tools',
    catId: 'pdf',
    name: 'PDF Suite',
    h1: 'Free Online PDF Tools — Merge, Split, Compress & Sign Locally',
    title: 'Free PDF Tools Online (68+ Tools, No Upload) — PDFZen',
    description: 'Use 68+ free PDF tools in local browser RAM: merge, split, compress, sign, redact, rotate, unlock, protect, and convert PDFs with zero server uploads.',
    overview: 'Handle everyday and confidential PDF tasks without uploading contracts, tax forms, or scans to remote servers. Powered by self-hosted pdf-lib and PDF.js right inside your browser.',
    schemaCategory: 'UtilitiesApplication',
    guideSteps: [
      'Choose any PDF workflow below — from merging and splitting to OCR, redaction, signing, or Office conversions.',
      'Drop one or more PDF files from your device; all bytes stay inside your browser tab memory.',
      'Adjust page ranges, passwords, watermarks, compression presets, or annotations with live previews.',
      'Download the finished PDF or ZIP immediately with zero watermarks, quotas, or account sign-ups.'
    ],
    faqs: [
      {
        q: 'Do PDFZen PDF tools upload my documents to any server?',
        a: 'No. Every PDF tool parses, modifies, and exports files directly inside browser memory using local pdf-lib, PDF.js, and WebCrypto code.'
      },
      {
        q: 'Are there page limits, daily caps, or watermarks on free PDF downloads?',
        a: 'Never. You can merge, compress, split, sign, or protect documents without adding PDFZen watermarks or hitting daily usage paywalls.'
      },
      {
        q: 'Can I chain multiple PDF edits together, like merging and then compressing?',
        a: 'Yes. After finishing any core PDF tool, use the next-step workflow buttons on the download screen to jump directly to Compress, Sign, Page Numbers, or Protect.'
      }
    ]
  },
  {
    slug: 'image-tools',
    catId: 'images',
    name: 'Images',
    h1: 'Free Browser Image Tools — Compress, Convert, Resize & Edit',
    title: 'Free Image Tools Online (87+ Tools, No Upload) — PDFZen',
    description: 'Edit, compress, resize, crop, convert PNG/JPG/WebP/AVIF, strip EXIF GPS data, and build mockups locally in browser RAM with zero uploads.',
    overview: 'Process high-resolution photos, screenshots, and web assets at native quality using local HTML5 Canvas acceleration — keeping private camera metadata strictly on your device.',
    schemaCategory: 'MultimediaApplication',
    guideSteps: [
      'Pick an image editor, converter, compressor, EXIF cleaner, or batch resize utility from the grid.',
      'Drop JPG, PNG, WebP, GIF, or AVIF files directly from your computer or phone gallery.',
      'Dial in pixel dimensions, aspect ratio, quality sliders, filters, or padding with instant visual preview.',
      'Export full-resolution images or multi-file ZIP archives cleanly with zero server round-trips.'
    ],
    faqs: [
      {
        q: 'Will my photos lose GPS privacy when compressing or converting?',
        a: 'Your originals never leave your device, and Canvas exports naturally drop sensitive camera metadata. Use Remove Metadata for lossless EXIF stripping on JPEG, PNG, and WebP.'
      },
      {
        q: 'Which image formats are supported across PDFZen image tools?',
        a: 'Most tools accept PNG, JPEG, WebP, GIF, and SVG, and AVIF where supported by your browser decoder and encoder.'
      },
      {
        q: 'Do image tools work well on mobile cameras and screenshots?',
        a: 'Yes. Every image workspace is touch-ready and responsive across iOS Safari, Android Chrome, tablets, and desktop browsers.'
      }
    ]
  },
  {
    slug: 'developer-tools',
    catId: 'developer',
    name: 'Developer',
    h1: 'Free Developer Tools — Format, Debug, Decode & Test Locally',
    title: 'Free Developer Tools (97+ Privacy-First Utilities) — PDFZen',
    description: 'Format JSON/SQL/XML/CSS, convert TOML/YAML, test regex, decode JWTs, encode Base64, and inspect payloads locally without leaking secrets.',
    overview: 'Built for engineers who refuse to paste production tokens, SQL queries, or config files into ad-heavy remote tools. Every parser, linter, and encoder executes 100% locally in JavaScript.',
    schemaCategory: 'DeveloperApplication',
    guideSteps: [
      'Select the formatter, converter, encoder, tester, or inspector you need from the 97 developer utilities.',
      'Paste code, config files, API payloads, regex patterns, or JWT tokens directly into the local editor.',
      'Review live formatted output, syntax diagnostics, match highlights, or converted snippets immediately.',
      'Copy results in one click or export them to a file without sending any payload over the network.'
    ],
    faqs: [
      {
        q: 'Is it safe to paste production JSON, SQL, or JWT tokens here?',
        a: 'Yes. Parsing, formatting, and JWT inspection run completely client-side in browser memory with zero telemetry or payload logging.'
      },
      {
        q: 'Do developer formatters work offline once the page loads?',
        a: 'Yes. All parsing engines are bundled locally inside PDFZen with zero third-party API calls.'
      },
      {
        q: 'Can I convert between configuration and API formats like TOML, YAML, JSON, and SQL?',
        a: 'Yes. Dedicated converters handle TOML-to-JSON, JSON-to-SQL, Base64/URL/HTML codecs, HTTP snippet generation, and more.'
      }
    ]
  },
  {
    slug: 'utility-tools',
    catId: 'utilities',
    name: 'Utilities',
    h1: 'Free Everyday Utility Tools — QR, Calculators, Timers & Converters',
    title: 'Free Online Utility Tools (82+ No-Ad Tools) — PDFZen',
    description: 'Generate QR codes and barcodes, scan codes, convert units and timestamps, calculate math, and run focus timers with zero popups or tracking.',
    overview: 'Fast, clutter-free everyday utilities designed to open instantly on desktop or phone — from QR generation and scientific calculations to unit conversions, timers, and date math.',
    schemaCategory: 'UtilitiesApplication',
    guideSteps: [
      'Choose a generator, calculator, converter, scanner, or timer from the 82 utility tools below.',
      'Enter values, paste URLs, pick source/target units, or upload an image to decode locally.',
      'See instant real-time results with precision formatting and keyboard-friendly controls.',
      'Copy computed values or download high-resolution SVG/PNG outputs with zero ads or popups.'
    ],
    faqs: [
      {
        q: 'Do generated QR codes or barcodes expire?',
        a: 'No. PDFZen builds static, standards-compliant QR and barcode graphics directly in your browser with no redirect trackers or expiration timers.'
      },
      {
        q: 'Are unit and scientific calculators accurate for engineering work?',
        a: 'Yes. Conversions and expressions use a deterministic recursive-descent evaluator with proper operator precedence and standard SI/binary unit definitions.'
      },
      {
        q: 'Do timers and stopwatches require keeping a server connection open?',
        a: 'No. Timers, Pomodoro cycles, and date tools run locally inside your browser tab without external dependencies.'
      }
    ]
  },
  {
    slug: 'text-tools',
    catId: 'text',
    name: 'Text & LaTeX',
    h1: 'Free Text & LaTeX Tools — Clean, Analyze, Diff & Convert Writing',
    title: 'Free Text, Markdown & LaTeX Tools (62+ Tools) — PDFZen',
    description: 'Count words, compare text diffs, clean whitespace, convert Markdown and LaTeX, transform case, and analyze readability privately in browser.',
    overview: 'Draft, sanitize, compare, and typeset writing locally. Ideal for students, technical writers, editors, and researchers working with Markdown, LaTeX math, or plain text drafts.',
    schemaCategory: 'UtilitiesApplication',
    guideSteps: [
      'Open the writing, cleaning, diffing, Markdown, or LaTeX tool matching your task.',
      'Paste or type your draft text directly into the responsive local editor.',
      'Apply casing rules, deduplication, sorting, readability metrics, or live math/HTML rendering.',
      'Copy the cleaned output or export directly to HTML, TXT, or printable document formats.'
    ],
    faqs: [
      {
        q: 'Are drafts or unpublished manuscripts stored anywhere?',
        a: 'No. Everything you paste stays strictly in your browser tab RAM and clears immediately when you reset or close the page.'
      },
      {
        q: 'Can I preview LaTeX math and Markdown formatting live?',
        a: 'Yes. Dedicated Markdown and LaTeX workspaces render sanitized HTML and math symbols side by side as you edit.'
      },
      {
        q: 'Does case conversion handle apostrophes and contractions cleanly?',
        a: 'Yes. Title-case rules preserve contractions such as "Don\'t" and "It\'s" rather than mistakenly capitalizing letters after apostrophes.'
      }
    ]
  },
  {
    slug: 'audio-video-tools',
    catId: 'media',
    name: 'Audio & Video',
    h1: 'Free Audio & Video Tools — Trim, Equalize, Inspect & Convert',
    title: 'Free Audio & Video Tools Online (41+ Tools) — PDFZen',
    description: 'Trim audio, apply clarity EQ, view waveforms & spectrograms, extract frames/GIFs, and inspect media files locally via WebAudio & Canvas.',
    overview: 'Process large audio recordings and video clips right where they already live — on your own CPU — using WebAudio DSP and HTML5 Canvas frame extraction with zero upload wait times.',
    schemaCategory: 'MultimediaApplication',
    guideSteps: [
      'Select an audio DSP, waveform/spectrogram visualizer, video frame extractor, or GIF utility.',
      'Choose a local MP3, WAV, OGG, MP4, or WebM file from your device storage.',
      'Preview playback, scrub timestamps, tweak EQ bands, or pick frame export ranges.',
      'Render and download WAV audio, PNG frames, or GIF animations locally without waiting for cloud queues.'
    ],
    faqs: [
      {
        q: 'Why is local audio and video processing faster than upload sites?',
        a: 'Large recordings never have to upload over your internet connection. WebAudio and Canvas read the file directly from disk into local memory.'
      },
      {
        q: 'Which browsers work best for audio DSP and video frame tools?',
        a: 'Modern Chromium, Firefox, and Safari browsers support WebAudio decoding, Canvas frame capture, and local WAV export cleanly.'
      },
      {
        q: 'Does extracting video frames or audio upload my video clip?',
        a: 'Never. Frame extraction, audio inspection, waveforms, and equalization all execute locally inside your browser session.'
      }
    ]
  },
  {
    slug: 'design-tools',
    catId: 'design',
    name: 'Design & CSS',
    h1: 'Free Design & CSS Tools — Palettes, Contrast, SVG & Gradients',
    title: 'Free Design, SVG & CSS Tools (37+ Tools) — PDFZen',
    description: 'Build color palettes, check WCAG contrast, generate CSS shadows/gradients, inspect fonts, and optimize/sanitize SVGs cleanly in browser.',
    overview: 'Craft accessible interfaces and clean vector assets with instant visual previews. Every design generator outputs copy-ready CSS or sanitized SVG code ready for production repos.',
    schemaCategory: 'DesignApplication',
    guideSteps: [
      'Pick a color, typography, WCAG contrast, CSS generator, or SVG utility below.',
      'Adjust hex colors, sliders, font pairings, border radii, or paste raw SVG markup.',
      'Inspect live previews, accessibility pass/fail ratios, and responsive spacing updates.',
      'Copy production-ready CSS/SVG snippets or download vector files cleanly.'
    ],
    faqs: [
      {
        q: 'Are SVG previews and optimizers safe from embedded scripts?',
        a: 'Yes. PDFZen sanitizes SVG markup using DOMParser to strip script tags, foreignObject nodes, inline event handlers, and unsafe URLs.'
      },
      {
        q: 'Do contrast tools follow WCAG accessibility ratios?',
        a: 'Yes. Contrast checks compute relative luminance ratios to help you validate AA and AAA readability for body and display text.'
      },
      {
        q: 'Can I copy generated CSS directly into Tailwind or plain stylesheets?',
        a: 'Yes. Shadow, gradient, border-radius, and type-scale tools output clean, standard CSS values ready to paste anywhere.'
      }
    ]
  },
  {
    slug: 'data-tools',
    catId: 'data',
    name: 'Data & CSV',
    h1: 'Free Data & CSV Tools — Clean, Chart, Sort & Convert Tables',
    title: 'Free Data, CSV & JSON Tools (25+ Tools) — PDFZen',
    description: 'Clean CSVs, remove duplicates, build charts, inspect missing values, and convert CSV, JSON, YAML, XML, and SQL locally in browser RAM.',
    overview: 'Explore and transform spreadsheets, API exports, and analytics tables privately without uploading company datasets or customer lists to external BI services.',
    schemaCategory: 'UtilitiesApplication',
    guideSteps: [
      'Select a CSV cleaner, chart builder, deduplicator, analyzer, or schema converter.',
      'Drop a CSV/JSON/TSV file or paste tabular data directly into the workspace.',
      'Configure delimiters, target columns, filters, sort orders, or chart axes interactively.',
      'Download cleaned CSV/JSON/SQL outputs or inspect summary metrics right on screen.'
    ],
    faqs: [
      {
        q: 'Can I analyze sensitive customer or financial CSV exports privately?',
        a: 'Yes. All parsing, cleaning, deduplicating, and charting execute synchronously in browser memory with zero network transfer.'
      },
      {
        q: 'Are there server row caps on CSV or JSON conversions?',
        a: 'No server caps apply because no server processes your data; throughput is limited only by your device RAM.'
      },
      {
        q: 'Do data converters handle quoted commas, null values, and nested JSON?',
        a: 'Yes. Parsers preserve quoted CSV fields and cleanly convert nulls and structured objects when generating SQL or tabular outputs.'
      }
    ]
  },
  {
    slug: 'business-tools',
    catId: 'business',
    name: 'Business & PDF',
    h1: 'Free Business Tools — Invoices, Receipts, Quotes & Margin Calculators',
    title: 'Free Business & Invoice Tools (23+ PDF Tools) — PDFZen',
    description: 'Create clean invoices, receipts, quotes, packing slips, expense reports, and profit margin calculations locally with print-ready PDF export.',
    overview: 'Run freelance billing, small-business paperwork, and pricing math privately — no account creation, no subscription paywalls, and no client data stored on remote servers.',
    schemaCategory: 'BusinessApplication',
    guideSteps: [
      'Open an invoice, receipt, quote, packing slip, expense report, or margin calculator.',
      'Fill in line items, quantities, tax rates, discounts, currency, and recipient details.',
      'Review live calculated subtotals, taxes, margins, and formatted print previews.',
      'Export a crisp PDF document or print immediately with zero PDFZen branding.'
    ],
    faqs: [
      {
        q: 'Do exported invoices or quotes include a PDFZen watermark?',
        a: 'Never. All business documents export cleanly for your clients without forced logos or watermarks.'
      },
      {
        q: 'Is my client billing information saved on PDFZen servers?',
        a: 'No. Amounts, client names, and addresses are rendered inside your own browser session and never transmitted anywhere.'
      },
      {
        q: 'Do currency-to-words and tax totals round accurately?',
        a: 'Yes. Rounding converts to integer cents first so boundary values roll over cleanly without 100-cent errors.'
      }
    ]
  },
  {
    slug: 'security-tools',
    catId: 'security',
    name: 'Privacy & Crypto',
    h1: 'Free Security & Crypto Tools — Passwords, Hashing, EXIF & Redaction',
    title: 'Free Privacy & WebCrypto Tools (21+ Tools) — PDFZen',
    description: 'Generate strong passwords, audit entropy, hash files, strip EXIF GPS tags, redact text, and inspect JWTs locally via native WebCrypto.',
    overview: 'Security tools should never require sending secrets over the internet. PDFZen uses your browser\'s built-in cryptographic primitives (`crypto.subtle` and `crypto.getRandomValues`) with zero egress.',
    schemaCategory: 'SecurityApplication',
    guideSteps: [
      'Select a password generator, entropy auditor, hash tool, EXIF stripper, or redactor.',
      'Enter text, pick cryptographic options, or drop an image/file to inspect locally.',
      'Verify digests, bit entropy, metadata fields, or redacted output right in the browser.',
      'Copy secrets or download cleaned files knowing zero bytes crossed the network.'
    ],
    faqs: [
      {
        q: 'How are random passwords and keys generated securely?',
        a: 'All password, passphrase, hex, and Base64 secret generators use cryptographically secure browser entropy (crypto.getRandomValues), never Math.random.'
      },
      {
        q: 'Are hashes and JWT verifications computed locally?',
        a: 'Yes. Native WebCrypto SubtleCrypto handles SHA digests and signature checks directly in RAM with zero server requests.'
      },
      {
        q: 'Does the EXIF remover leak my photo to remove GPS location data?',
        a: 'No. Metadata inspection and stripping operate directly on your local binary file buffer and export a clean copy.'
      }
    ]
  },
  {
    slug: 'social-media-tools',
    catId: 'social',
    name: 'Social Media',
    h1: 'Free Social Media Image Tools — Resize, Frame & Export Fast',
    title: 'Free Social Media Image Tools (17+ Tools) — PDFZen',
    description: 'Create and resize crisp graphics for Instagram, X/Twitter, LinkedIn, YouTube thumbnails, banners, and social posts privately in browser.',
    overview: 'Hit exact platform aspect ratios and pixel dimensions on the first try — from Instagram Stories and YouTube thumbnails to LinkedIn banners and X headers — with zero watermarks.',
    schemaCategory: 'DesignApplication',
    guideSteps: [
      'Choose the exact social platform preset (Instagram, X, LinkedIn, YouTube, or general resizer).',
      'Upload your photo, screenshot, or graphic from desktop or mobile.',
      'Position, crop, pad, or add clean framing matched to the platform\'s recommended resolution.',
      'Download sharp PNG/JPG assets sized correctly for immediate publishing.'
    ],
    faqs: [
      {
        q: 'Are the social image presets sized to current platform dimensions?',
        a: 'Yes. Each preset targets the platform\'s standard aspect ratio and pixel dimensions so banners and thumbnails avoid awkward auto-cropping.'
      },
      {
        q: 'Can I upload draft campaign creatives without sharing them externally?',
        a: 'Yes. Resizing, framing, and exporting all run locally in your browser Canvas with zero cloud uploads.'
      },
      {
        q: 'Does PDFZen add logos or compression blur to exported thumbnails?',
        a: 'No watermarks are ever added, and exports preserve crisp resolution using your chosen output format.'
      }
    ]
  },
  {
    slug: 'file-tools',
    catId: 'files',
    name: 'Files & ZIP',
    h1: 'Free File & ZIP Tools — Archive, Inspect, Compare & Batch Rename',
    title: 'Free File & ZIP Tools Online (12+ Tools) — PDFZen',
    description: 'Create and extract ZIP archives, detect real file types, inspect folder sizes, spot duplicates, compare files, and batch rename locally.',
    overview: 'Organize archives and audit unknown downloads safely inside browser RAM using self-hosted JSZip and binary magic-byte inspection.',
    schemaCategory: 'UtilitiesApplication',
    guideSteps: [
      'Choose ZIP archive, file inspector, duplicate finder, file comparator, or batch rename.',
      'Drop multiple files, a ZIP archive, or a folder directly into the local drop zone.',
      'Review binary type signatures, duplicate hashes, size breakdowns, or rename previews.',
      'Download the packaged ZIP or renamed file bundle directly to your computer.'
    ],
    faqs: [
      {
        q: 'Can I open or create ZIP files without installing desktop software?',
        a: 'Yes. Self-hosted JSZip reads and packages ZIP archives directly inside your browser tab across Windows, Mac, Linux, and mobile.'
      },
      {
        q: 'How does the file type detector check suspicious files safely?',
        a: 'It inspects magic-byte headers inside local memory without executing the file or uploading it to any remote scanner.'
      },
      {
        q: 'Does batch renaming start cleanly from 0 or 1 when configured?',
        a: 'Yes. Prefix, suffix, pattern, and starting index (including 0) update in a live preview before you export.'
      }
    ]
  }
];

const CATEGORY_SEO_META = {
  // 5 Core PDF sub-categories
  organize: {
    hubSlug: 'pdf-tools',
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Restructure PDF pages in local memory without uploading sensitive contracts or financial records.',
    faqQ2: 'Does this preserve original PDF vector text and fonts?',
    faqA2: 'Yes. Lossless page manipulation keeps native vector geometry, embedded fonts, and hyperlinks intact.'
  },
  optimize: {
    hubSlug: 'pdf-tools',
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Shrink PDF file sizes and rebuild damaged xref tables locally on your own CPU.',
    faqQ2: 'Is there any file size limit or watermark added?',
    faqA2: 'No watermarks are ever added, and optimization runs in browser RAM with zero server upload caps.'
  },
  convert: {
    hubSlug: 'pdf-tools',
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Convert between PDF, Word, Excel, PowerPoint, images, and text offline in seconds.',
    faqQ2: 'Are converted documents ever stored on a cloud server?',
    faqA2: 'Never. Conversion engines parse and compile files entirely inside your browser session memory.'
  },
  edit: {
    hubSlug: 'pdf-tools',
    schemaCategory: 'DesignApplication',
    benefit: 'Annotate, rotate, crop, number, watermark, and sign PDFs with pixel-accurate local canvases.',
    faqQ2: 'Does editing or signing work smoothly on phones and tablets?',
    faqA2: 'Yes. Touch gestures, finger signatures, and responsive canvases work cleanly across iOS, Android, and desktop.'
  },
  secure: {
    hubSlug: 'pdf-tools',
    schemaCategory: 'SecurityApplication',
    benefit: 'Encrypt, unlock, inspect, or permanently redact confidential PDFs locally via WebCrypto and raster burn-in.',
    faqQ2: 'How does PDFZen ensure zero-knowledge document security?',
    faqA2: 'No bytes leave your device. Redaction permanently rasterizes and strips metadata directly in local RAM.'
  },
  // All 12 Unified Categories
  pdf: {
    hubSlug: 'pdf-tools',
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Process PDFs instantaneously with self-hosted pdf-lib and PDF.js compiled inside your browser.',
    faqQ2: 'Can I use this PDF utility offline after loading the page?',
    faqA2: 'Yes. All libraries are self-hosted locally with zero external processing dependencies.'
  },
  images: {
    hubSlug: 'image-tools',
    schemaCategory: 'MultimediaApplication',
    benefit: 'Transform, resize, filter, compress, and convert images at full resolution via local HTML5 Canvas.',
    faqQ2: 'Does client-side image processing protect EXIF privacy?',
    faqA2: 'Yes. Images stay strictly on your device, preventing third-party tracking or GPS metadata leaks.'
  },
  developer: {
    hubSlug: 'developer-tools',
    schemaCategory: 'DeveloperApplication',
    benefit: 'Format, minify, test, debug, and encode developer payloads cleanly without pasting secrets into remote forms.',
    faqQ2: 'Is it safe to paste production JSON, SQL, or API tokens here?',
    faqA2: 'Yes. Zero telemetry or payload logging occurs — all parsing executes locally in JavaScript memory.'
  },
  dev: {
    hubSlug: 'developer-tools',
    schemaCategory: 'DeveloperApplication',
    benefit: 'Format, minify, test, debug, and encode developer payloads cleanly without pasting secrets into remote forms.',
    faqQ2: 'Is it safe to paste production JSON, SQL, or API tokens here?',
    faqA2: 'Yes. Zero telemetry or payload logging occurs — all parsing executes locally in JavaScript memory.'
  },
  data: {
    hubSlug: 'data-tools',
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Clean, chart, and convert CSV, JSON, YAML, XML, and SQL datasets in real time.',
    faqQ2: 'How are large datasets handled in the browser?',
    faqA2: 'Transforms execute directly in browser RAM with zero API timeouts or server row restrictions.'
  },
  text: {
    hubSlug: 'text-tools',
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Analyze, format, clean, diff, and render typography, Markdown, or LaTeX expressions locally.',
    faqQ2: 'Can I copy or download processed output in one tap?',
    faqA2: 'Yes. Every text and typography workspace includes instant Copy and Download controls.'
  },
  media: {
    hubSlug: 'audio-video-tools',
    schemaCategory: 'MultimediaApplication',
    benefit: 'Synthesize, equalize, analyze, trim, and convert audio and video via WebAudio and Canvas.',
    faqQ2: 'Do media tools require uploading large video or audio clips?',
    faqA2: 'No. Decoding, spectrogram analysis, and frame capture run directly on your device hardware.'
  },
  security: {
    hubSlug: 'security-tools',
    schemaCategory: 'SecurityApplication',
    benefit: 'Hash, encrypt, verify JWTs, audit passwords, and strip metadata locally with native WebCrypto APIs.',
    faqQ2: 'Are encryption keys or passwords ever transmitted over HTTP?',
    faqA2: 'Never. SubtleCrypto and getRandomValues execute 100% locally with zero network egress.'
  },
  business: {
    hubSlug: 'business-tools',
    schemaCategory: 'BusinessApplication',
    benefit: 'Generate print-ready invoices, quotes, receipts, and margin calculations right in your browser.',
    faqQ2: 'Can generated business documents be exported cleanly as PDFs?',
    faqA2: 'Yes. PDFZen builds crisp, watermark-free PDF outputs ready for immediate sharing or printing.'
  },
  design: {
    hubSlug: 'design-tools',
    schemaCategory: 'DesignApplication',
    benefit: 'Build sanitized SVGs, WCAG contrast audits, gradients, and CSS generators with live previews.',
    faqQ2: 'Can I export clean SVG or CSS production code directly?',
    faqA2: 'Yes. Design tools output copy-ready CSS/SVG code and downloadable vector files cleanly.'
  },
  utilities: {
    hubSlug: 'utility-tools',
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Run fast everyday calculators, QR/barcode generators, timers, and unit converters with zero bloat.',
    faqQ2: 'Why use PDFZen instead of ad-heavy utility sites?',
    faqA2: 'Zero popups, zero tracking pixels, zero daily quotas, and mobile-ready instant controls.'
  },
  social: {
    hubSlug: 'social-media-tools',
    schemaCategory: 'DesignApplication',
    benefit: 'Resize, frame, and export crisp graphics for Instagram, X, LinkedIn, and YouTube in seconds.',
    faqQ2: 'Are social media image exports watermark-free?',
    faqA2: 'Yes. Every thumbnail, banner, and post image exports at full quality with zero PDFZen branding.'
  },
  files: {
    hubSlug: 'file-tools',
    schemaCategory: 'UtilitiesApplication',
    benefit: 'Create ZIP archives, inspect binary file headers, detect duplicates, and batch rename safely in RAM.',
    faqQ2: 'Can I inspect unknown files or create ZIPs without installing software?',
    faqA2: 'Yes. Self-hosted JSZip and magic-byte analyzers run safely inside your browser without executing files.'
  }
};

// Flagship handcrafted guides across ALL 12 categories
const FLAGSHIP_GUIDES = {
  // PDF Suite
  merge: {
    steps: [
      'Drop two or more PDF files into the upload zone (or click Choose Files to pick them in batch).',
      'Drag the document cards to reorder the final sequence; add extra files anytime with Add More.',
      'Click Execute Tool to stitch all pages losslessly into one combined PDF in local RAM.',
      'Download the merged PDF and optionally jump straight to Compress PDF, Page Numbers, or Sign PDF.'
    ],
    bestFor: 'Combining contracts, invoices, application packets, scanned chapters, and multi-part reports.',
    faqs: [
      { q: 'Does merging PDFs keep original text sharpness and links?', a: 'Yes. pdf-lib copies native PDF page trees directly instead of rasterizing them, keeping fonts, vectors, and selectable text intact.' },
      { q: 'Can I rearrange PDF order before merging?', a: 'Yes. Drag and drop loaded file tiles into the exact sequence you want before compiling.' },
      { q: 'How many PDFs can I combine at once?', a: 'There is no artificial server file count cap — merge as many PDFs as your browser memory comfortably holds.' }
    ]
  },
  split: {
    steps: [
      'Load the PDF document you want to split into separate files or extract a slice from.',
      'Choose Range mode (for example "1-3, 5, 8-10") or Every Page mode to burst every page into a ZIP.',
      'Run the splitter to generate either a single extracted PDF or a bundled ZIP of individual PDFs.',
      'Download immediately and continue with Merge, Compress, or Protect if needed.'
    ],
    bestFor: 'Pulling a single signed page from a packet, separating monthly statements, or archiving chapters.',
    faqs: [
      { q: 'Can I extract non-contiguous pages like 1, 4, and 7-9?', a: 'Yes. Enter comma-separated page numbers and hyphen ranges in Range mode.' },
      { q: 'How are multiple single-page PDFs delivered?', a: 'In Every Page mode, PDFZen bundles each page as page_1.pdf, page_2.pdf, etc. inside one convenient ZIP download.' },
      { q: 'Does splitting alter page rotation or embedded fonts?', a: 'No. Pages are copied losslessly with their original orientation, dimensions, and fonts.' }
    ]
  },
  compress: {
    steps: [
      'Drop any heavy PDF containing embedded photos, scans, or exported slide decks.',
      'Pick a compression preset balancing maximum size savings against visual crispness.',
      'Click Execute Tool to optimize object streams and downsample oversized raster assets locally.',
      'Compare the new file size directly on the download card before saving or protecting the PDF.'
    ],
    bestFor: 'Meeting email attachment limits, portal upload caps, and speeding up mobile document sharing.',
    faqs: [
      { q: 'Why does PDF compression work differently for scanned vs text-only PDFs?', a: 'Scanned PDFs contain large bitmap images that shrink dramatically when downsampled. Text-only vector PDFs are already compact, so stream cleanup yields smaller gains.' },
      { q: 'Will compressing add a PDFZen watermark?', a: 'Never. Compressed files stay clean and ready for formal submission.' },
      { q: 'Can I inspect the size reduction before closing the tab?', a: 'Yes. The download screen shows the processed file size and lets you immediately chain to Protect or Sign.' }
    ]
  },
  sign: {
    steps: [
      'Open the PDF document you need to sign and let the page preview render locally.',
      'Draw your signature with a mouse or finger, or type a styled signature.',
      'Place and size your signature cleanly on the target signature line.',
      'Export the signed PDF directly from browser memory with zero third-party e-sign tracking.'
    ],
    bestFor: 'Signing rental agreements, NDAs, permission slips, and vendor forms on phone or desktop.',
    faqs: [
      { q: 'Is my drawn signature uploaded or stored anywhere?', a: 'No. Your signature stays purely in local browser memory and is burned into the exported PDF on your device.' },
      { q: 'Does signing work on touchscreens?', a: 'Yes. The signature pad responds smoothly to fingers and styluses on phones and tablets.' },
      { q: 'Should I protect or flatten the PDF after signing?', a: 'After downloading, you can optionally chain to Protect PDF to add a password before emailing the signed copy.' }
    ]
  },
  protect: {
    steps: [
      'Load the PDF you want to lock down with password encryption.',
      'Enter a strong open (user) password and optional owner password permissions.',
      'Choose print, copy, and modification flags matching how you plan to share the document.',
      'Execute encryption to compile a standard password-protected PDF locally using RC4-128.'
    ],
    bestFor: 'Locking tax returns, payroll slips, medical records, and legal drafts before sending by email.',
    faqs: [
      { q: 'Does PDFZen see or log the password I choose?', a: 'Never. Password derivation and stream encryption execute 100% client-side using pure JavaScript.' },
      { q: 'Can I re-encrypt a PDF that is already locked?', a: 'No — unlock it first with Unlock PDF so it can be cleanly re-encrypted with new settings.' },
      { q: 'Will protected PDFs open in Adobe Reader, Chrome, and Apple Preview?', a: 'Yes. PDFZen writes an ISO 32000-1 standard /Encrypt dictionary compatible with major PDF viewers.' }
    ]
  },
  'pdf-to-word': {
    steps: [
      'Upload a text-based PDF report, resume, letter, or contract.',
      'Run local extraction to parse page text blocks, headings, and paragraph spacing.',
      'Review the generated .docx summary on the completion screen.',
      'Download the editable Word document and open it in Word, LibreOffice, or Google Docs.'
    ],
    bestFor: 'Recovering editable copy from final PDFs when the original Word file is missing.',
    faqs: [
      { q: 'Does PDF to Word work on scanned image PDFs?', a: 'It works best on PDFs with an embedded text layer. For scanned images, try OCR & Extract Text first to inspect readable text.' },
      { q: 'Is the output a real .docx OpenXML file?', a: 'Yes. PDFZen packages valid XML document parts inside a compressed .docx archive using local JSZip.' },
      { q: 'Are my resume or contract contents uploaded during conversion?', a: 'No. Parsing and .docx assembly run entirely inside your browser.' }
    ]
  },
  'jpg-to-pdf': {
    steps: [
      'Select one or more JPG, PNG, or WebP images (receipts, notes, scans, or artwork).',
      'Order the images cleanly and pick page orientation or layout sizing.',
      'Click Execute Tool to embed each image into a unified multi-page PDF document.',
      'Download the compiled PDF and optionally compress or add page numbers next.'
    ],
    bestFor: 'Turning phone photos of receipts, whiteboards, ID cards, or homework into a single PDF.',
    faqs: [
      { q: 'Can I mix PNG and WebP images alongside JPG photos?', a: 'Yes. PDFZen embeds JPG/PNG natively and transcodes compatible WebP/other images through Canvas automatically.' },
      { q: 'Does each image get its own page?', a: 'Yes, images are placed in sequence across pages matching your chosen layout settings.' },
      { q: 'Are photos sent to any external image server?', a: 'No. Image decoding and PDF generation happen directly inside browser memory.' }
    ]
  },
  // Images
  'image-compress': {
    steps: [
      'Drop one or more PNG, JPEG, or WebP images into the compressor workspace.',
      'Adjust the quality slider and output format while watching the live size comparison.',
      'Review the visual preview side by side to ensure crisp edges and clean gradients.',
      'Download the compressed image instantly for faster websites, email, or chat sharing.'
    ],
    bestFor: 'Shrinking hero banners, blog thumbnails, product shots, and large phone photos.',
    faqs: [
      { q: 'Which format usually gives the smallest web file size?', a: 'WebP typically achieves smaller sizes than JPEG or PNG at comparable perceived quality for web photos and graphics.' },
      { q: 'Does compression run at full image resolution?', a: 'Yes, unless you explicitly resize dimensions, output retains your original pixel width and height.' },
      { q: 'Can I compress confidential screenshots safely?', a: 'Yes. Canvas encoding runs locally in browser RAM without uploading screenshots anywhere.' }
    ]
  },
  'image-convert': {
    steps: [
      'Choose a source photo or graphic in PNG, JPEG, WebP, GIF, or AVIF format.',
      'Select your desired target format (PNG, JPEG, WebP, or AVIF where supported).',
      'Fine-tune export quality when saving lossy formats like JPEG or WebP.',
      'Download the converted image cleanly in one click.'
    ],
    bestFor: 'Switching modern WebP/AVIF downloads into universal JPG/PNG files or vice versa.',
    faqs: [
      { q: 'Why does transparent PNG turn solid when converted to JPEG?', a: 'JPEG does not support alpha transparency, so transparent pixels flatten onto a background fill. Choose WebP or PNG to keep transparency.' },
      { q: 'Is AVIF supported on every browser?', a: 'AVIF encoding depends on your browser\'s built-in codec support; PNG, JPEG, and WebP work everywhere.' },
      { q: 'Does converting images require installing Photoshop or desktop apps?', a: 'No. Conversion runs instantaneously inside your browser tab.' }
    ]
  },
  'remove-metadata': {
    steps: [
      'Drop a JPEG, PNG, or WebP photo to strip hidden metadata locally.',
      'Check which EXIF, GPS coordinate, camera model, and software tags are detected.',
      'Click to rebuild a clean image copy with metadata segments removed.',
      'Download the privacy-safe image ready for social sharing or marketplace listings.'
    ],
    bestFor: 'Removing GPS home coordinates and camera serials before posting photos online.',
    faqs: [
      { q: 'Does removing EXIF data reduce image quality?', a: 'No. Lossless segment stripping removes metadata chunks without re-encoding your JPEG, PNG, or WebP pixels.' },
      { q: 'What hidden info can photos contain?', a: 'Smartphone photos frequently embed GPS latitude/longitude, capture timestamps, device model, lens info, and thumbnail previews.' },
      { q: 'Is the original photo uploaded to inspect its tags?', a: 'Never. Binary parsing and cleaning execute locally on your device.' }
    ]
  },
  // Developer
  'json-formatter': {
    steps: [
      'Paste raw or minified JSON from an API response, config file, or log line.',
      'Choose indentation spacing (2 spaces, 4 spaces, or minified single-line output).',
      'Inspect instant syntax validation messages if any comma, quote, or bracket is malformed.',
      'Copy formatted JSON or download it as a clean .json file.'
    ],
    bestFor: 'Debugging REST/GraphQL payloads, inspecting package configs, and minifying JSON fixtures.',
    faqs: [
      { q: 'Is it safe to paste private API responses or user records here?', a: 'Yes. Formatting and validation run strictly in your local browser JavaScript engine with zero logging.' },
      { q: 'Does it flag trailing commas and syntax errors clearly?', a: 'Yes. Invalid JSON immediately displays the native parser error so you can fix the exact issue.' },
      { q: 'Can I minify already-pretty JSON back to one line?', a: 'Yes. Switch to minify mode to strip whitespace cleanly for compact payloads.' }
    ]
  },
  'toml-to-json': {
    steps: [
      'Paste TOML configuration from Cargo.toml, pyproject.toml, Hugo, or app configs.',
      'Let the local parser resolve tables, nested keys, inline comments, arrays, and scalars.',
      'Inspect the structured JSON output immediately inside the preview pane.',
      'Copy the JSON or download it for use in Node.js, Python, or CI scripts.'
    ],
    bestFor: 'Migrating Rust/Python configs into JSON tooling or validating complex TOML sections.',
    faqs: [
      { q: 'Does the parser keep hash symbols (#) inside quoted TOML strings?', a: 'Yes. Comment stripping ignores # characters inside quoted string values.' },
      { q: 'Are TOML arrays and nested tables preserved?', a: 'Yes. Section headers and array values map cleanly into nested JSON objects and arrays.' },
      { q: 'Are config files containing internal URLs kept private?', a: 'Yes. TOML parsing runs completely in local browser memory with zero network calls.' }
    ]
  },
  'sql-formatter': {
    steps: [
      'Paste compact or unformatted SQL queries (SELECT, JOIN, WHERE, GROUP BY, CTEs).',
      'Run the local formatter to indent clauses, align keywords, and improve readability.',
      'Review line breaks and copy clean SQL directly back into your migration or editor.',
      'Optionally download the formatted .sql script for code review.'
    ],
    bestFor: 'Cleaning up production logs, ORM-generated queries, and multi-join analytics SQL.',
    faqs: [
      { q: 'Does formatting change query behavior or string literals?', a: 'No. Formatting adjusts layout and keyword casing while preserving your query logic.' },
      { q: 'Is it safe to format queries referencing internal table schemas?', a: 'Yes. Zero query text leaves your browser.' },
      { q: 'Does it work offline?', a: 'Yes. All SQL token formatting executes locally in JavaScript.' }
    ]
  },
  'jwt-decoder': {
    steps: [
      'Paste any three-part Base64URL JSON Web Token into the token input box.',
      'Inspect the decoded Header (algorithm/type) and Payload claims side by side.',
      'Check human-readable expiry (`exp`), issued-at (`iat`), and issuer metadata.',
      'Optionally supply a shared secret or public JWK to verify the signature locally.'
    ],
    bestFor: 'Debugging OAuth/OIDC tokens, inspecting scopes, and diagnosing expired auth sessions.',
    faqs: [
      { q: 'Is it safe to paste staging or production JWTs into PDFZen?', a: 'Yes. Decoding and WebCrypto signature verification run 100% locally in browser memory — never paste real secrets into remote websites.' },
      { q: 'Which JWT algorithms can be verified?', a: 'HS256, RS256, PS256, ES256, and EdDSA verification are supported via native WebCrypto APIs.' },
      { q: 'Can you decode a JWT without knowing its secret key?', a: 'Yes. The header and payload are Base64URL-encoded JSON, so anyone can inspect claims locally; the key is only needed to verify authenticity.' }
    ]
  },
  // Utilities
  'qr-generator': {
    steps: [
      'Enter a URL, Wi-Fi config, email, phone number, or plain text message.',
      'Customize foreground/background colors and sizing while maintaining strong scan contrast.',
      'Preview the generated static QR matrix directly on screen.',
      'Download a crisp SVG vector (for print) or PNG raster image.'
    ],
    bestFor: 'Printing event posters, business cards, menus, packaging labels, and quick link sharing.',
    faqs: [
      { q: 'Do PDFZen QR codes ever expire or redirect through ads?', a: 'No. Data is encoded directly into the static QR matrix with zero third-party shorteners or scan limits.' },
      { q: 'Should I download SVG or PNG for print materials?', a: 'Use SVG for flyers, signs, and business cards because it scales infinitely without pixelation; PNG works well for screens and slides.' },
      { q: 'What contrast rule helps QR codes scan reliably?', a: 'Keep a dark foreground on a light background with a clean white quiet zone margin around the code.' }
    ]
  },
  'qr-scanner': {
    steps: [
      'Upload a screenshot, photo, or saved PNG/JPG containing a QR code.',
      'Let the local jsQR decoder locate and parse the QR matrix inside browser memory.',
      'Review the decoded URL, text, or payload clearly before opening anything.',
      'Copy the decoded string with one click.'
    ],
    bestFor: 'Reading QR codes inside desktop screenshots, email PDFs, or received photos.',
    faqs: [
      { q: 'Does scanning a QR image upload the screenshot anywhere?', a: 'No. Decoding runs locally via self-hosted jsQR on an HTML5 Canvas.' },
      { q: 'Will it automatically open unknown links?', a: 'No. Decoded text is displayed safely first so you can inspect URLs before visiting them.' },
      { q: 'Why might a blurry QR image fail to decode?', a: 'Low contrast, heavy glare, or cropped quiet zones make detection harder; crop neatly around the QR with a white border.' }
    ]
  },
  'pomodoro-timer': {
    steps: [
      'Pick your focus sprint duration (default 25 min) and break interval.',
      'Press Start to begin the distraction-free countdown inside your browser tab.',
      'Pause, resume, or reset intervals anytime with clean keyboard-friendly controls.',
      'Cycle cleanly between deep work sprints and recovery breaks without popups or accounts.'
    ],
    bestFor: 'Structured studying, coding sprints, writing blocks, and meeting-free deep work.',
    faqs: [
      { q: 'Does the timer work offline or behind strict firewalls?', a: 'Yes. All timing logic runs locally inside your tab with zero external calls.' },
      { q: 'Can I customize sprint and break lengths?', a: 'Yes. Adjust intervals to match your workflow — classic 25/5, 50/10, or custom blocks.' },
      { q: 'Does it require signing up for a productivity account?', a: 'No. Just open the page and press Start.' }
    ]
  },
  // Text & LaTeX
  'word-counter': {
    steps: [
      'Paste or type your essay, blog post, email, or social caption into the editor.',
      'Read live counts for words, characters, sentences, paragraphs, and reading time.',
      'Trim or expand copy until it hits your exact target length.',
      'Copy the finished draft cleanly with zero text uploaded.'
    ],
    bestFor: 'Essays, SEO meta descriptions, tweets, abstracts, speeches, and freelance articles.',
    faqs: [
      { q: 'Are characters counted both with and without spaces?', a: 'Yes. Live metrics show word count alongside character counts so you can hit strict form limits.' },
      { q: 'Is private writing saved on any server?', a: 'Never. Text stays exclusively in your local browser session memory.' },
      { q: 'How is reading time estimated?', a: 'Reading time uses standard average adult silent reading speed (around 200–250 words per minute).' }
    ]
  },
  'markdown-to-html': {
    steps: [
      'Paste Markdown headings, lists, links, tables, or fenced code blocks into the editor.',
      'Preview sanitized rendered HTML immediately as you type or edit.',
      'Copy raw HTML markup or download the converted snippet for your site or CMS.',
      'Keep everything local — zero API conversion round-trips.'
    ],
    bestFor: 'Publishing README docs, blog posts, static site pages, and email templates.',
    faqs: [
      { q: 'Does it support Markdown tables and code blocks?', a: 'Yes. Common Markdown formatting converts cleanly into semantic HTML elements.' },
      { q: 'Is the rendered preview sanitized safely?', a: 'Yes. Unsafe script elements and event attributes are stripped before rendering.' },
      { q: 'Can I copy only the HTML output?', a: 'Yes. One-click copy places the generated HTML cleanly onto your clipboard.' }
    ]
  },
  // Media (Audio & Video)
  'audio-equalizer': {
    steps: [
      'Load a local MP3, WAV, or OGG audio track into the WebAudio DSP workspace.',
      'Adjust clarity equalization bands to boost vocals, trim mud, or brighten highs.',
      'Audition the processed sound directly in browser before exporting.',
      'Render and download the equalized output as a clean uncompressed WAV file.'
    ],
    bestFor: 'Cleaning up podcast voiceovers, lecture recordings, Zoom audio, and demos.',
    faqs: [
      { q: 'Does audio equalization upload my recording to a cloud studio?', a: 'No. Biquad EQ filters process decoded PCM samples directly in your browser using WebAudio.' },
      { q: 'What format does the equalized track export as?', a: 'It exports a lossless PCM WAV file ready for playback or import into any editor.' },
      { q: 'Can I tweak settings without re-uploading the audio file?', a: 'Yes. Once decoded in RAM, changes apply instantaneously.' }
    ]
  },
  'audio-trimmer': {
    steps: [
      'Drop an audio file from your computer or phone to inspect its waveform locally.',
      'Set exact start and end timestamps for the section you want to keep.',
      'Preview the trimmed clip inside the browser player to confirm clean cut points.',
      'Export the trimmed segment cleanly as a local WAV download.'
    ],
    bestFor: 'Cutting intros/outros from voice notes, ringtones, podcast clips, and field recordings.',
    faqs: [
      { q: 'Do I have to wait for large audio files to upload?', a: 'No. Decoding and slicing happen locally in browser RAM.' },
      { q: 'Does trimming overwrite my original file on disk?', a: 'Never. Your source file stays untouched and the trimmed version saves as a new download.' },
      { q: 'Which audio formats can I load?', a: 'Standard formats supported by your browser WebAudio decoder, including MP3, WAV, M4A, and OGG.' }
    ]
  },
  // Design & CSS
  'svg-optimizer': {
    steps: [
      'Paste raw SVG markup exported from Figma, Illustrator, or Inkscape (or load a file).',
      'Let the local optimizer strip redundant whitespace, comments, and unnecessary metadata.',
      'Preview the sanitized vector icon or graphic side by side with size savings.',
      'Copy the streamlined SVG code or download the optimized .svg asset.'
    ],
    bestFor: 'Shrinking UI icons, logos, and inline SVGs to speed up web page loads.',
    faqs: [
      { q: 'Does optimizing break crisp vector scaling?', a: 'No. ViewBox and path geometry remain sharp at any zoom level or DPI.' },
      { q: 'Does the preview safely strip malicious SVG scripts?', a: 'Yes. DOMParser sanitization removes script tags, foreignObject, and inline event handlers.' },
      { q: 'Can I paste proprietary brand logos safely?', a: 'Yes. SVG processing runs 100% locally with zero server transmission.' }
    ]
  },
  'contrast-checker': {
    steps: [
      'Pick or paste foreground text and background hex colors.',
      'Read the live luminance contrast ratio and WCAG AA/AAA pass indicators.',
      'Nudge brightness slightly until body text and buttons pass accessibility checks.',
      'Copy your verified accessible color pair directly into your CSS or design system.'
    ],
    bestFor: 'Validating buttons, dark/light themes, badges, and body copy before launch.',
    faqs: [
      { q: 'What contrast ratio passes WCAG AA?', a: 'Normal text needs at least 4.5:1; large headings (18pt+ or 14pt+ bold) need at least 3.0:1.' },
      { q: 'What ratio passes stricter WCAG AAA?', a: 'AAA requires 7.0:1 for normal text and 4.5:1 for large text.' },
      { q: 'Do I need to install a browser extension to test pairs?', a: 'No. Test any two hex colors immediately inside the browser.' }
    ]
  },
  // Data & CSV
  'csv-to-json': {
    steps: [
      'Drop a .csv file or paste comma/tab-separated rows directly into the input area.',
      'Confirm the header row and delimiter so each column maps to the right JSON property.',
      'Inspect the live structured JSON array output right inside the preview pane.',
      'Copy the JSON array or download it as a clean .json dataset.'
    ],
    bestFor: 'Feeding spreadsheet data into web apps, mock APIs, static sites, and scripts.',
    faqs: [
      { q: 'Are quoted commas inside CSV cells handled accurately?', a: 'Yes. The CSV parser respects RFC-style quotes so addresses and notes stay intact.' },
      { q: 'Is there a row cap on free conversions?', a: 'No server row limits apply because parsing executes directly in your browser memory.' },
      { q: 'Is it safe to convert internal spreadsheets here?', a: 'Yes. Zero rows are transmitted over the internet.' }
    ]
  },
  'json-to-csv': {
    steps: [
      'Paste a JSON array of objects (or upload a .json file).',
      'Review automatically extracted column headers and escaped cell values.',
      'Preview the resulting comma-separated table output locally.',
      'Download the .csv file to open immediately in Excel, Google Sheets, or Numbers.'
    ],
    bestFor: 'Turning API exports, database dumps, and analytics JSON into shareable spreadsheets.',
    faqs: [
      { q: 'How are commas, quotes, or newlines inside JSON strings escaped?', a: 'Fields containing commas, quotes, or line breaks are properly wrapped in double quotes per CSV standards.' },
      { q: 'Does it work with inconsistent keys across objects?', a: 'Yes. Headers are collected across records so optional keys appear cleanly without breaking column alignment.' },
      { q: 'Do sensitive API exports stay on my device?', a: 'Yes. Conversion happens locally in browser RAM.' }
    ]
  },
  // Business & PDF
  'invoice-generator': {
    steps: [
      'Fill in your business details, client contact info, invoice number, and due date.',
      'Add line items with quantities, unit prices, discounts, and applicable tax rates.',
      'Review live calculated totals, currency formatting, and print-ready layout.',
      'Export a clean, watermark-free PDF invoice ready to email to your client.'
    ],
    bestFor: 'Freelancers, consultants, agencies, and small businesses sending fast professional bills.',
    faqs: [
      { q: 'Does the exported invoice add a PDFZen logo or watermark?', a: 'Never. Your invoice displays only your own details and line items.' },
      { q: 'Are my client addresses and rates stored on a server?', a: 'No. Everything renders inside your local browser session with zero backend storage.' },
      { q: 'Do subtotals and tax amounts calculate accurately?', a: 'Yes. Totals update live with proper cent rounding across line items.' }
    ]
  },
  // Security & Crypto
  'password-generator': {
    steps: [
      'Pick your target password length and toggle uppercase, lowercase, numbers, and symbols.',
      'Generate cryptographically random passwords instantly using browser CSPRNG.',
      'Review character strength and optionally avoid ambiguous glyphs like O/0 or l/1.',
      'Copy directly into your password manager with zero network logging.'
    ],
    bestFor: 'Creating unique high-entropy passwords for email, banking, SSH, and admin accounts.',
    faqs: [
      { q: 'Does PDFZen use Math.random or real cryptographic randomness?', a: 'It uses window.crypto.getRandomValues(), your browser\'s OS-backed cryptographic random number generator.' },
      { q: 'Are generated passwords transmitted or saved anywhere?', a: 'Never. Passwords exist strictly inside your local browser tab memory.' },
      { q: 'What password length is recommended for important accounts?', a: 'Aim for at least 16–20 random characters (or a long multi-word passphrase) stored in a password manager.' }
    ]
  },
  'password-strength-audit': {
    steps: [
      'Type or paste a candidate password to audit locally (never sent over the network).',
      'Inspect calculated character pool size, NIST-style bit entropy, and weakness flags.',
      'Spot repeated characters, dictionary patterns, or missing symbol diversity.',
      'Strengthen the candidate until entropy and pattern warnings look solid.'
    ],
    bestFor: 'Checking password policies and verifying whether a chosen passphrase resists brute force.',
    faqs: [
      { q: 'Is it safe to type my password idea into this auditor?', a: 'Yes — every entropy calculation runs locally in browser RAM with zero server requests or analytics.' },
      { q: 'What does bit entropy actually measure?', a: 'Entropy estimates how many guesses an attacker needs; higher bits mean exponentially harder brute-force cracking.' },
      { q: 'Does length beat complexity?', a: 'Usually yes. Adding extra random characters or words boosts entropy much faster than swapping one letter for a symbol.' }
    ]
  },
  'hash-generator': {
    steps: [
      'Paste text or drop a local file into the WebCrypto hash workspace.',
      'Compute SHA-256, SHA-512, SHA-1, or MD5 digests locally in real time.',
      'Compare output hex strings against a published checksum to verify integrity.',
      'Copy the exact digest with one tap.'
    ],
    bestFor: 'Verifying download checksums, comparing file integrity, and testing API signatures.',
    faqs: [
      { q: 'Does hashing a large file upload it to a server?', a: 'No. Bytes are digested directly inside local browser memory via WebCrypto.' },
      { q: 'Which hash algorithm is safest for integrity verification?', a: 'Use SHA-256 or SHA-512. Legacy MD5 and SHA-1 are useful for old checksums but not collision-resistant security.' },
      { q: 'Can you reverse a SHA-256 hash back into the original text?', a: 'No. Cryptographic hashes are one-way digests designed so the original input cannot be recovered mathematically.' }
    ]
  },
  // Social Media
  'social-image-resizer': {
    steps: [
      'Drop your source photo, product graphic, or screenshot locally.',
      'Pick a target preset for Instagram, X, LinkedIn, YouTube, or custom dimensions.',
      'Fine-tune crop framing or background padding inside the live preview.',
      'Export sharp PNG/JPG assets matched to platform dimensions with zero watermarks.'
    ],
    bestFor: 'Repurposing one hero photo into crisp posts, stories, banners, and thumbnails.',
    faqs: [
      { q: 'Will resizing stretch or distort my image?', a: 'No. Aspect-preserving crop and padding options keep faces, logos, and text proportioned cleanly.' },
      { q: 'Are unreleased brand graphics uploaded anywhere?', a: 'No. Every resize renders locally inside HTML5 Canvas.' },
      { q: 'Do exports include watermarks?', a: 'Never. Graphics export cleanly at full target resolution.' }
    ]
  },
  'youtube-thumbnail-image': {
    steps: [
      'Upload your video frame, photo, or artwork to the YouTube thumbnail canvas.',
      'Frame your subject cleanly inside the standard 16:9 (1280×720) safe zone.',
      'Preview clarity at compact feed size so text and faces stay bold and readable.',
      'Download a crisp PNG/JPG ready to upload directly to YouTube Studio.'
    ],
    bestFor: 'Creating sharp 1280×720 YouTube thumbnails without heavy desktop design software.',
    faqs: [
      { q: 'What dimensions are best for YouTube thumbnails?', a: '1280×720 pixels (16:9 aspect ratio) under 2 MB ensures sharp display across desktop, mobile, and TV apps.' },
      { q: 'Can I preview private video stills safely?', a: 'Yes. Thumbnail framing and export execute strictly inside your browser.' },
      { q: 'Is any branding stamped onto my thumbnail?', a: 'No. Your exported thumbnail is completely watermark-free.' }
    ]
  },
  // Files & ZIP
  'zip-create': {
    steps: [
      'Drop multiple files or folders you want to bundle into a single archive.',
      'Review the queued file list, individual sizes, and target archive name.',
      'Click to compress and package everything into a standard .zip inside browser RAM.',
      'Download the completed ZIP ready for email, cloud drive sharing, or archival.'
    ],
    bestFor: 'Bundling client deliverables, photo sets, invoices, and project assets without installing tools.',
    faqs: [
      { q: 'Do ZIP archives created here open on Windows, macOS, and Linux?', a: 'Yes. Self-hosted JSZip creates standard DEFLATE-compressed .zip files compatible with all built-in OS extractors.' },
      { q: 'Are my files uploaded to create the archive?', a: 'Never. Compression runs locally inside your browser tab memory.' },
      { q: 'Is there a daily limit on how many ZIPs I can build?', a: 'No limits, no sign-ups, and zero watermarks.' }
    ]
  },
  'batch-rename': {
    steps: [
      'Select the group of files you want to rename consistently.',
      'Configure prefix, suffix, find/replace, case style, and starting sequence number (0 or 1).',
      'Verify every resulting filename in the live side-by-side preview list.',
      'Download the cleanly renamed bundle packaged in a single ZIP archive.'
    ],
    bestFor: 'Cleaning up camera rolls (IMG_1234), receipts, client assets, and invoice folders.',
    faqs: [
      { q: 'Can numbering start at 0 instead of 1?', a: 'Yes. Both 0-based and 1-based sequence indices are preserved accurately.' },
      { q: 'Does batch renaming modify my original files immediately?', a: 'No. It builds a safe renamed ZIP copy so your originals remain untouched.' },
      { q: 'Are file extensions preserved automatically?', a: 'Yes. Original extensions stay intact while base filenames update cleanly.' }
    ]
  }
};

function getCategoryHubByCatId(catId) {
  const mapped = catId === 'dev' ? 'developer'
    : ['organize', 'optimize', 'convert', 'edit', 'secure'].includes(catId) ? 'pdf'
    : catId;
  return CATEGORY_HUBS.find(h => h.catId === mapped) || CATEGORY_HUBS.find(h => h.catId === 'utilities');
}

function detectToolArchetype(tool) {
  const id = String(tool.id || '').toLowerCase();
  const nm = String(tool.name || '').toLowerCase();
  const desc = String(tool.desc || '').toLowerCase();
  const blob = `${id} ${nm} ${desc}`;

  const toMatch = id.match(/^([a-z0-9]+)-to-([a-z0-9]+)$/);
  if (toMatch) {
    return {
      kind: 'converter',
      fromFmt: toMatch[1].toUpperCase(),
      toFmt: toMatch[2].toUpperCase()
    };
  }
  if (/compress|optimi|shrink|minif|reduce/.test(blob)) return { kind: 'optimizer' };
  if (/format|beautif|pretty|lint|indent/.test(blob)) return { kind: 'formatter' };
  if (/generat|creat|maker|build|random/.test(blob)) return { kind: 'generator' };
  if (/calc|ratio|margin|break-even|count|score|audit|estimator|bmi|loan|tax/.test(blob)) return { kind: 'calculator' };
  if (/inspect|viewer|detect|analyz|preview|decode|read|check|compare|diff|search|find/.test(blob)) return { kind: 'inspector' };
  if (/encrypt|decrypt|protect|unlock|redact|remove-meta|exif-rem|hash|sign|strip|clean/.test(blob)) return { kind: 'security' };
  if (/trim|crop|resize|rotat|flip|split|merge|combine|extract|burst|batch|rename|sort/.test(blob)) return { kind: 'transform' };
  return { kind: 'general' };
}

function buildToolSeoContent(tool, catMetaObj) {
  const flagship = FLAGSHIP_GUIDES[tool.id];
  const hub = getCategoryHubByCatId(tool.category);
  const name = tool.name;
  const desc = String(tool.desc || '').replace(/\.$/, '');
  const catLabel = hub ? hub.name : 'Browser Tools';
  const acceptHint = tool.accept ? ` (${String(tool.accept).toUpperCase().replace(/\./g, '')})` : '';
  const multiHint = tool.allowMultiple ? 'one or more files' : 'your file';

  if (flagship) {
    return {
      hub,
      steps: flagship.steps,
      bestFor: flagship.bestFor,
      faqs: flagship.faqs
    };
  }

  const arch = detectToolArchetype(tool);
  let steps;
  let bestFor;
  let faqs;

  if (arch.kind === 'converter') {
    steps = [
      `Open ${name} and add your ${arch.fromFmt} input${tool.accept ? acceptHint : ' by pasting text or dropping a file'}.`,
      `Verify any conversion options (formatting, delimiters, quality, or layout) before running.`,
      `Convert ${arch.fromFmt} to ${arch.toFmt} locally inside browser memory with zero upload queue.`,
      `Inspect the converted ${arch.toFmt} output and download or copy it immediately.`
    ];
    bestFor = `Fast ${arch.fromFmt} → ${arch.toFmt} conversion when privacy, zero queues, and watermark-free output matter.`;
    faqs = [
      {
        q: `How does ${name} convert ${arch.fromFmt} to ${arch.toFmt} without uploading?`,
        a: `PDFZen parses ${arch.fromFmt} data and compiles the ${arch.toFmt} result right inside your browser tab RAM — your files never touch an external server.`
      },
      {
        q: `Are there file size caps or watermarks on ${arch.toFmt} exports?`,
        a: `No watermarks or daily conversion paywalls apply. Output speed depends only on your device CPU and memory.`
      },
      {
        q: `Which other ${catLabel.toLowerCase()} workflows pair well with ${name}?`,
        a: `Browse the full ${catLabel} hub linked below to chain follow-up edits, inspections, or reverse conversions.`
      }
    ];
  } else if (arch.kind === 'optimizer') {
    steps = [
      `Add ${tool.accept ? multiHint + acceptHint : 'your source input or code'} to ${name}.`,
      `Choose your target compression, minification, or optimization settings in the live control panel.`,
      `Run local processing to trim redundant bytes cleanly inside browser RAM.`,
      `Compare before/after results and download or copy the streamlined output.`
    ];
    bestFor = `Reducing payload sizes, speeding up sharing, and removing bloat — ${desc.toLowerCase()}.`;
    faqs = [
      {
        q: `Does ${name} send my files to a remote compression API?`,
        a: `Never. All optimization executes locally inside your browser using client-side algorithms with zero cloud uploads.`
      },
      {
        q: `How do I verify quality after running ${name}?`,
        a: `Check the live preview or output metrics directly in the workspace before downloading or copying your optimized result.`
      },
      {
        q: catMetaObj.faqQ2,
        a: catMetaObj.faqA2
      }
    ];
  } else if (arch.kind === 'formatter') {
    steps = [
      `Paste raw or unformatted input directly into the ${name} editor.`,
      `Pick indentation, wrapping, or formatting preferences tailored to your output style.`,
      `Inspect the cleanly formatted result and watch for any inline syntax warnings.`,
      `Copy the formatted code/text in one click or save it as a file locally.`
    ];
    bestFor = `Code reviews, documentation cleanup, and debugging — ${desc.toLowerCase()}.`;
    faqs = [
      {
        q: `Is it safe to paste private configs or internal code into ${name}?`,
        a: `Yes. Formatting runs locally in JavaScript with zero telemetry, payload storage, or network requests.`
      },
      {
        q: `Can I undo or adjust formatting styles instantly?`,
        a: `Yes. Update formatting controls at any time and the local editor re-renders cleanly without waiting on a server.`
      },
      {
        q: catMetaObj.faqQ2,
        a: catMetaObj.faqA2
      }
    ];
  } else if (arch.kind === 'generator') {
    steps = [
      `Configure your inputs, labels, styling, or randomness options inside ${name}.`,
      `Generate output locally and inspect the live preview right on screen.`,
      `Fine-tune parameters until the generated result matches your exact spec.`,
      `Copy ready-to-use output or download a crisp local file with zero watermarks.`
    ];
    bestFor = `Creating clean, ready-to-share results fast — ${desc.toLowerCase()}.`;
    faqs = [
      {
        q: `Are results created by ${name} watermark-free and free to use?`,
        a: `Yes. Everything generated in ${name} exports cleanly without PDFZen branding, account gates, or daily quotas.`
      },
      {
        q: `Does ${name} store any values or assets I enter?`,
        a: `No. Generation runs strictly inside your browser session memory and clears when you leave or reset the tool.`
      },
      {
        q: catMetaObj.faqQ2,
        a: catMetaObj.faqA2
      }
    ];
  } else if (arch.kind === 'calculator') {
    steps = [
      `Enter your source values, text, or parameters in the ${name} input controls.`,
      `Review real-time calculated metrics, breakdowns, or scores as values change.`,
      `Test multiple scenarios by tweaking inputs without losing speed or reloading.`,
      `Copy summary figures cleanly for reports, specs, or quick decisions.`
    ];
    bestFor = `Fast, ad-free calculations and audits — ${desc.toLowerCase()}.`;
    faqs = [
      {
        q: `Do calculations in ${name} happen locally and accurately?`,
        a: `Yes. Deterministic JavaScript formulas compute results immediately in your browser with zero tracking or server delay.`
      },
      {
        q: `Are financial, text, or private inputs logged by PDFZen?`,
        a: `Never. Nothing you type or measure leaves your device.`
      },
      {
        q: catMetaObj.faqQ2,
        a: catMetaObj.faqA2
      }
    ];
  } else if (arch.kind === 'inspector') {
    steps = [
      `Load ${tool.accept ? multiHint + acceptHint : 'your text, token, code, or file'} into ${name}.`,
      `Run local inspection to extract metadata, differences, matches, or structural details.`,
      `Review highlighted findings clearly inside the responsive browser workspace.`,
      `Copy extracted results or jump to a related cleaning or export tool below.`
    ];
    bestFor = `Safe local inspection without exposing files or payloads — ${desc.toLowerCase()}.`;
    faqs = [
      {
        q: `Why inspect files locally with ${name} instead of uploading?`,
        a: `Uploading unknown or sensitive files exposes metadata, tokens, and internal content to third-party servers. ${name} analyzes everything safely in browser RAM.`
      },
      {
        q: `Does ${name} alter or overwrite my original file?`,
        a: `No. Inspection is read-only and never modifies your source file on disk.`
      },
      {
        q: catMetaObj.faqQ2,
        a: catMetaObj.faqA2
      }
    ];
  } else if (arch.kind === 'security') {
    steps = [
      `Load ${tool.accept ? multiHint + acceptHint : 'the text, key, or file'} you want to secure with ${name}.`,
      `Set passwords, redaction rules, hash algorithms, or cleaning options in the local panel.`,
      `Execute processing inside browser RAM using native WebCrypto or local buffer routines.`,
      `Download or copy the secured result while keeping your original untouched.`
    ];
    bestFor = `Privacy-sensitive protection and sanitization — ${desc.toLowerCase()}.`;
    faqs = [
      {
        q: `Can PDFZen view my passwords, keys, or redacted content in ${name}?`,
        a: `Never. All cryptographic, redaction, and metadata routines execute 100% locally with zero network egress.`
      },
      {
        q: `Does cleaning or protecting modify my source copy on disk?`,
        a: `No. You always download a newly generated output file while the original stays untouched.`
      },
      {
        q: catMetaObj.faqQ2,
        a: catMetaObj.faqA2
      }
    ];
  } else if (arch.kind === 'transform') {
    steps = [
      `Select ${tool.accept ? multiHint + acceptHint : 'your source files or input'} inside ${name}.`,
      `Configure ordering, dimensions, ranges, angles, or batch rules with live feedback.`,
      `Apply the transformation directly inside local browser RAM with zero server queue.`,
      `Download the updated file or archive cleanly and continue to related ${catLabel} tools.`
    ];
    bestFor = `Everyday editing and batch organization — ${desc.toLowerCase()}.`;
    faqs = [
      {
        q: `Does ${name} work on both desktop and mobile devices?`,
        a: `Yes. Controls and drop zones adapt cleanly to phones, tablets, and desktop screens with zero app install required.`
      },
      {
        q: `Are original files uploaded during processing?`,
        a: `No. Transformation runs locally in browser memory with zero server storage or forced watermarks.`
      },
      {
        q: catMetaObj.faqQ2,
        a: catMetaObj.faqA2
      }
    ];
  } else {
    steps = [
      `Launch ${name} and add your input${acceptHint ? acceptHint : ' by pasting text or dropping a file'}.`,
      `Adjust tool settings inside the clean local workspace until the preview matches your goal.`,
      `Run processing directly inside browser RAM — zero sign-up or upload delay.`,
      `Copy or download the finished output cleanly and explore related ${catLabel} tools.`
    ];
    bestFor = `${desc}. Built for fast, private, zero-ad browser workflows.`;
    faqs = [
      {
        q: `How does ${name} protect my privacy?`,
        a: `All processing inside ${name} executes in your local browser session memory using client-side web APIs, so no bytes are uploaded to PDFZen servers.`
      },
      {
        q: `Is ${name} free with no daily limits or account required?`,
        a: `Yes. Use ${name} as often as you need with zero watermarks, zero popups, and zero login screens.`
      },
      {
        q: catMetaObj.faqQ2,
        a: catMetaObj.faqA2
      }
    ];
  }

  return { hub, steps, bestFor, faqs };
}

module.exports = {
  CATEGORY_HUBS,
  CATEGORY_SEO_META,
  FLAGSHIP_GUIDES,
  getCategoryHubByCatId,
  buildToolSeoContent
};
