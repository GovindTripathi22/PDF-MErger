/**
 * PDFZen Authoritative Capability & Release-Status Policy Registry.
 * Single source of truth consumed by UI cards, search, router, OmniConvert,
 * build-seo.js, sitemap.xml, llms.txt, and automated tests.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.PDFZEN_CAPABILITIES = api.CAPABILITIES;
    root.PDFZEN_RELEASE_STATUS = api.RELEASE_STATUS;
    root.PDFZEN_HOLDS = api.HOLDS;
    root.PDFZEN_POLICY = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const RELEASE_STATUS = Object.freeze({
    STABLE: 'STABLE',
    BETA: 'BETA',
    EXPERIMENTAL: 'EXPERIMENTAL',
    REVIEW_HOLD: 'REVIEW_HOLD',
    UNSUPPORTED: 'UNSUPPORTED',
    COMING_SOON: 'COMING_SOON'
  });

  const CAPABILITIES = Object.freeze({
    pdfEncryption: {
      status: RELEASE_STATUS.REVIEW_HOLD,
      reason: 'Document encryption requires a maintained standards-compliant library (AES-256) verified across independent readers.',
      tools: ['protect', 'unlock', 'pdf-change-password', 'pdf-restrict']
    },
    pdfPermanentRedaction: {
      status: RELEASE_STATUS.REVIEW_HOLD,
      reason: 'Permanent redaction requires verified content-stream removal and independent residual-data auditing.',
      tools: ['redact-pdf', 'text-redactor']
    },
    imageRedaction: {
      status: RELEASE_STATUS.REVIEW_HOLD,
      reason: 'Image redaction requires verified coordinate accuracy and metadata stripping.',
      tools: ['image-redact']
    },
    metadataSanitization: {
      status: RELEASE_STATUS.REVIEW_HOLD,
      reason: 'Full metadata removal requires verified XMP, Info, attachment, and EXIF/WebP stripping.',
      tools: ['pdf-remove-metadata', 'remove-metadata', 'exif-remover']
    },
    htmlDocumentRendering: {
      status: RELEASE_STATUS.REVIEW_HOLD,
      reason: 'HTML-to-PDF rendering requires sandboxed isolation, zero external fetches, and reliable pagination.',
      tools: ['html-to-pdf'],
      conversions: ['html:pdf']
    },
    fullVideoExport: {
      status: RELEASE_STATUS.REVIEW_HOLD,
      reason: 'Full-duration video editing/re-encoding requires WebCodecs or worker-based muxing with audio sync.',
      tools: ['video-trim', 'video-crop', 'video-compress', 'video-resize', 'video-rotate', 'video-speed', 'video-converter', 'mute-video']
    },
    codePlayground: {
      status: RELEASE_STATUS.REVIEW_HOLD,
      reason: 'Interactive code playgrounds require hardened iframe isolation and lifecycle cleanup.',
      tools: ['html-playground', 'css-playground', 'javascript-playground']
    },
    externalHttpClient: {
      status: RELEASE_STATUS.REVIEW_HOLD,
      reason: 'HTTP client requires explicit network-enabled opt-in and CORS/privacy disclosure.',
      tools: ['http-client']
    }
  });

  const heldToolsSet = new Set();
  const heldConversionsSet = new Set();
  const toolCapabilityMap = {};

  for (const [capKey, cfg] of Object.entries(CAPABILITIES)) {
    for (const id of cfg.tools || []) {
      toolCapabilityMap[id] = capKey;
      if (cfg.status === RELEASE_STATUS.REVIEW_HOLD) heldToolsSet.add(id);
    }
    for (const pair of cfg.conversions || []) {
      if (cfg.status === RELEASE_STATUS.REVIEW_HOLD) heldConversionsSet.add(pair);
    }
  }

  const HOLDS = Object.freeze(Array.from(heldToolsSet));
  const HELD_CONVERSIONS = Object.freeze(Array.from(heldConversionsSet));

  function getToolCapability(toolId) {
    const key = toolCapabilityMap[toolId];
    return key ? { key, ...CAPABILITIES[key] } : null;
  }

  function isToolHeld(toolId) {
    return heldToolsSet.has(toolId);
  }

  function isConversionHeld(sourceFmt, targetFmt) {
    const k = `${String(sourceFmt || '').toLowerCase()}:${String(targetFmt || '').toLowerCase()}`;
    return heldConversionsSet.has(k);
  }

  function getReleaseStatus(toolId) {
    const cap = getToolCapability(toolId);
    if (cap) return cap.status;
    return RELEASE_STATUS.BETA;
  }

  return {
    RELEASE_STATUS,
    CAPABILITIES,
    HOLDS,
    HELD_CONVERSIONS,
    getToolCapability,
    isToolHeld,
    isConversionHeld,
    getReleaseStatus
  };
});
