/**
 * PDFZen Centralized Asynchronous Operation Lifecycle Manager.
 * Prevents stale async results from overwriting newer tool runs, previews, or downloads.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.OperationManager = api.OperationManager;
    root.PDFZEN_OP_STATE = api.OP_STATE;
    root.pdfzenOpManager = new api.OperationManager();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const OP_STATE = Object.freeze({
    IDLE: 'IDLE',
    INPUT_READY: 'INPUT_READY',
    VALIDATING: 'VALIDATING',
    PROCESSING: 'PROCESSING',
    SUCCESS: 'SUCCESS',
    ERROR: 'ERROR',
    CANCELLED: 'CANCELLED'
  });

  let fallbackSeq = 0;
  function makeId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    fallbackSeq += 1;
    return `op-${Date.now()}-${fallbackSeq}`;
  }

  class OperationManager {
    constructor() {
      this.current = null;
      this.state = OP_STATE.IDLE;
      this.listeners = new Set();
    }

    onStateChange(fn) {
      if (typeof fn !== 'function') return () => {};
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    _emit() {
      for (const fn of this.listeners) {
        try { fn(this.state, this.current); } catch (_) {}
      }
    }

    start(toolId, meta = {}) {
      this.cancel('superseded');
      const controller = new AbortController();
      const op = {
        id: makeId(),
        toolId: String(toolId || ''),
        startedAt: Date.now(),
        controller,
        signal: controller.signal,
        cleanups: [],
        meta
      };
      this.current = op;
      this.state = OP_STATE.PROCESSING;
      this._emit();
      return op;
    }

    registerCleanup(op, fn) {
      if (op && typeof fn === 'function') {
        if (op.signal.aborted) {
          try { fn(); } catch (_) {}
          return;
        }
        op.cleanups.push(fn);
      }
    }

    isCurrent(op) {
      return Boolean(op && this.current === op && !op.signal.aborted);
    }

    complete(op) {
      if (!this.isCurrent(op)) return false;
      this.current = null;
      this.state = OP_STATE.SUCCESS;
      this._emit();
      return true;
    }

    fail(op) {
      if (!this.isCurrent(op)) return false;
      this.current = null;
      this.state = OP_STATE.ERROR;
      this._emit();
      return true;
    }

    cancel(reason = 'cancelled') {
      const prev = this.current;
      if (!prev) {
        this.state = OP_STATE.IDLE;
        return;
      }
      this.current = null;
      try { prev.controller.abort(reason); } catch (_) { try { prev.controller.abort(); } catch (__) {} }
      while (prev.cleanups.length) {
        const fn = prev.cleanups.pop();
        try { fn(); } catch (_) {}
      }
      this.state = OP_STATE.CANCELLED;
      this._emit();
    }
  }

  return { OP_STATE, OperationManager };
});
