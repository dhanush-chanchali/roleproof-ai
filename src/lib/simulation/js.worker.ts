/// <reference lib="webworker" />
import { runJsTests } from "./core";
import type { SimTest } from "../content/types";

/** Runs candidate code off the main thread so infinite loops can be stopped by terminating the worker. */
self.onmessage = async (e: MessageEvent<{ code: string; entry: string; tests: SimTest[] }>) => {
  const r = await runJsTests(e.data.code, e.data.entry, e.data.tests);
  (self as unknown as { postMessage: (m: unknown) => void }).postMessage(r);
};
