#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

const HELP = `사용법:
  npm run perf:render -- --before <dist 폴더|URL> --after <dist 폴더|URL> [옵션]

옵션:
  --before, --after     비교할 빌드 폴더(dist) 또는 실행 중인 URL (필수)
  --seconds <초>        한 번 측정할 시간 (기본 10)
  --warmup <초>         측정 전 대기 시간 (기본 3)
  --rounds <횟수>       반복 횟수. 회차마다 before/after 순서를 바꿈 (기본 3)
  --cooldown <초>       측정 사이 대기 시간 (기본 2)
  --viewport <WxH>      화면 크기 (기본 1280x720)
  --dpr <배율>          devicePixelRatio (기본 1)
  --browser <경로>      Chrome/Edge 실행 파일 (기본: 자동 탐색, CHROME_PATH 지원)
  --out <파일>          결과 JSON 저장 경로
  --headless            헤드리스 모드 (기능 확인용, 실제 GPU 측정에 사용하지 말 것)
  --no-gpu-sampler      OS GPU 사용률 샘플링 끄기
  --help                이 도움말

측정 항목:
  displayFps            requestAnimationFrame 기준 화면 FPS
  renderedFps           WebGL 그리기가 실제로 발생한 프레임/초
  drawCallsPerSec       WebGL draw 호출/초
  gpu3dAvgPercent       GPU 3D 사용률 평균 (Windows GPU Engine 또는 nvidia-smi)
  gpuProcessCpuPercent  브라우저 GPU 프로세스 CPU 사용률 (1코어=100%)
  gpuActivePercent      WebGL GPU 시간 비율 (EXT_disjoint_timer_query_webgl2 지원 시)
  gpuFrameTimeMs        렌더 프레임당 평균 WebGL GPU 시간 (ms)

예시:
  npm run perf:render -- --before ../everworld-before/dist --after ../everworld-after/dist --out perf-results/low-spec.json`;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".wasm": "application/wasm",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".map": "application/json",
};

const PROBE_SCRIPT = `(() => {
  if (window.__everworldPerfProbe) return;
  const probe = {
    drawCalls: 0,
    frameSerial: 0,
    gpuSamples: [],
    gpuSupported: false,
    collectGpuResults() {
      for (const state of states) state.poll();
    },
    pendingGpuInRange(startFrame, endFrame) {
      let count = 0;
      for (const state of states) {
        for (const item of state.pending) {
          if (item.frameId > startFrame && item.frameId <= endFrame) count += 1;
        }
      }
      return count;
    },
  };
  window.__everworldPerfProbe = probe;
  const states = [];
  const stateByContext = new WeakMap();
  let activeFrameId = 0;

  function createContextState(gl) {
    if (typeof WebGL2RenderingContext === "undefined" || !(gl instanceof WebGL2RenderingContext)) {
      return null;
    }
    const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    if (!ext) return null;
    const beginQuery =
      typeof ext.beginQuery === "function" ? ext.beginQuery.bind(ext) : gl.beginQuery?.bind(gl);
    const endQuery =
      typeof ext.endQuery === "function" ? ext.endQuery.bind(ext) : gl.endQuery?.bind(gl);
    if (typeof beginQuery !== "function" || typeof endQuery !== "function") return null;
    const state = {
      gl,
      ext,
      beginQuery,
      endQuery,
      activeQuery: null,
      activeFrameId: 0,
      pending: [],
      finishFrame(frameId) {
        if (this.activeQuery === null || this.activeFrameId !== frameId) return;
        this.endQuery(this.ext.TIME_ELAPSED_EXT);
        this.pending.push({ query: this.activeQuery, frameId });
        this.activeQuery = null;
        this.activeFrameId = 0;
      },
      poll() {
        if (this.pending.length === 0) return;
        const disjoint = this.gl.getParameter(this.ext.GPU_DISJOINT_EXT);
        const remaining = [];
        for (const item of this.pending) {
          const available = this.gl.getQueryParameter(
            item.query,
            this.gl.QUERY_RESULT_AVAILABLE,
          );
          if (!available) {
            remaining.push(item);
            continue;
          }
          if (!disjoint) {
            const ms = this.gl.getQueryParameter(item.query, this.gl.QUERY_RESULT) / 1e6;
            if (Number.isFinite(ms) && ms >= 0) {
              probe.gpuSamples.push({ frameId: item.frameId, ms });
              if (probe.gpuSamples.length > 5000) {
                probe.gpuSamples.splice(0, probe.gpuSamples.length - 5000);
              }
            }
          }
          this.gl.deleteQuery(item.query);
        }
        this.pending = remaining;
      },
    };
    states.push(state);
    probe.gpuSupported = true;
    return state;
  }

  const nativeRaf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (callback) {
    if (typeof callback !== "function") return nativeRaf(callback);
    return nativeRaf(function (time) {
      const frameId = ++probe.frameSerial;
      const previousFrameId = activeFrameId;
      activeFrameId = frameId;
      try {
        return callback(time);
      } finally {
        activeFrameId = previousFrameId;
        for (const state of states) state.finishFrame(frameId);
        probe.collectGpuResults();
      }
    });
  };

  const methods = ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"];
  for (const ctor of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!ctor) continue;
    for (const name of methods) {
      const original = ctor.prototype[name];
      if (typeof original !== "function") continue;
      ctor.prototype[name] = function (...args) {
        probe.drawCalls += 1;
        let state = stateByContext.get(this);
        if (state === undefined) {
          state = createContextState(this);
          stateByContext.set(this, state);
        }
        if (state && activeFrameId > 0 && state.activeQuery === null) {
          const query = this.createQuery();
          if (query) {
            state.beginQuery(state.ext.TIME_ELAPSED_EXT, query);
            state.activeQuery = query;
            state.activeFrameId = activeFrameId;
          }
        }
        return original.apply(this, args);
      };
    }
  }
})();`;

const PREPARE_EXPRESSION = `(async () => {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const waitFor = async (check, timeoutMs) => {
    const end = performance.now() + timeoutMs;
    while (performance.now() < end) {
      if (check()) return true;
      await sleep(50);
    }
    return false;
  };
  await waitFor(() => document.readyState === "complete", 15000);
  const startup = document.querySelector("#startBusiness");
  const startupScreen = document.querySelector("#startupScreen");
  const startupVisible = !!(
    startup &&
    !(startupScreen && startupScreen.classList.contains("hidden")) &&
    startup.getBoundingClientRect().width > 0
  );
  if (startupVisible) {
    startup.click();
    await sleep(300);
  }
  const hasCanvas = await waitFor(() => !!document.querySelector("#storeScene canvas"), 15000);
  const scene = document.querySelector("#storeScene");
  if (scene) scene.scrollIntoView({ block: "center" });
  await sleep(150);
  return { hasCanvas, startupDismissed: startupVisible, title: document.title };
})()`;

function measureExpression(durationMs) {
  return `(async () => {
    const probe = window.__everworldPerfProbe || { drawCalls: 0 };
    const durationMs = ${durationMs};
    const hiddenAtStart = document.hidden;
    const start = performance.now();
    const startDrawCalls = probe.drawCalls;
    const startFrameSerial = probe.frameSerial ?? 0;
    let lastTick = start;
    let previousDrawCalls = probe.drawCalls;
    let rafTicks = 0;
    let renderedFrames = 0;
    const frameTimes = [];
    await new Promise((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(finish, durationMs);
      const tick = (now) => {
        if (finished) return;
        rafTicks += 1;
        frameTimes.push(Math.max(0, now - lastTick));
        lastTick = now;
        const currentDraws = probe.drawCalls;
        if (currentDraws > previousDrawCalls) renderedFrames += 1;
        previousDrawCalls = currentDraws;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const elapsedSec = (performance.now() - start) / 1000;
    const drawCalls = probe.drawCalls - startDrawCalls;
    const sorted = frameTimes.slice().sort((a, b) => a - b);
    const pick = (ratio) =>
      sorted.length > 0 ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))] : 0;
    const average = (values) =>
      values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
    const canvas = document.querySelector("#storeScene canvas");
    let gpuVendor = "unknown";
    let gpuRenderer = "unknown";
    try {
      const gl = canvas ? (canvas.getContext("webgl2") || canvas.getContext("webgl")) : null;
      if (gl) {
        const extension = gl.getExtension("WEBGL_debug_renderer_info");
        if (extension) {
          gpuVendor = String(gl.getParameter(extension.UNMASKED_VENDOR_WEBGL));
          gpuRenderer = String(gl.getParameter(extension.UNMASKED_RENDERER_WEBGL));
        }
      }
    } catch {}
    const endFrameSerial = probe.frameSerial ?? 0;
    if (typeof probe.collectGpuResults === "function") {
      probe.collectGpuResults();
      const gpuDeadline = performance.now() + 1000;
      while (
        typeof probe.pendingGpuInRange === "function" &&
        probe.pendingGpuInRange(startFrameSerial, endFrameSerial) > 0 &&
        performance.now() < gpuDeadline
      ) {
        await new Promise((resolve) => setTimeout(resolve, 25));
        probe.collectGpuResults();
      }
      probe.collectGpuResults();
    }
    const gpuSamples = Array.isArray(probe.gpuSamples)
      ? probe.gpuSamples.filter(
          (item) => item.frameId > startFrameSerial && item.frameId <= endFrameSerial,
        )
      : [];
    const gpuMsTotal = gpuSamples.reduce((sum, item) => sum + item.ms, 0);
    const gpuTimedFrames = gpuSamples.length;
    const gpuTimerSupported = probe.gpuSupported === true;
    const gpuPendingFrames =
      typeof probe.pendingGpuInRange === "function"
        ? probe.pendingGpuInRange(startFrameSerial, endFrameSerial)
        : null;
    return {
      elapsedSec,
      displayFps: elapsedSec > 0 ? rafTicks / elapsedSec : 0,
      renderedFps: elapsedSec > 0 ? renderedFrames / elapsedSec : 0,
      drawCallsPerSec: elapsedSec > 0 ? drawCalls / elapsedSec : 0,
      drawCalls,
      rafTicks,
      renderedFrames,
      averageFrameMs: average(frameTimes),
      p95FrameMs: pick(0.95),
      maxFrameMs: sorted.length > 0 ? sorted[sorted.length - 1] : 0,
      gpuVendor,
      gpuRenderer,
      canvas: canvas
        ? {
            cssWidth: canvas.clientWidth,
            cssHeight: canvas.clientHeight,
            pixelWidth: canvas.width,
            pixelHeight: canvas.height,
            devicePixelRatio: window.devicePixelRatio,
          }
        : null,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      hiddenAtStart,
      hiddenAtEnd: document.hidden,
      visibilityState: document.visibilityState,
      gpuTimerSupported,
      gpuTimedFrames,
      gpuPendingFrames,
      gpuFrameTimeMs: gpuTimedFrames > 0 ? gpuMsTotal / gpuTimedFrames : null,
      gpuActivePercent:
        gpuTimerSupported && elapsedSec > 0
          ? (gpuMsTotal / (elapsedSec * 1000)) * 100
          : null,
    };
  })()`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mean(values) {
  const valid = values.filter((value) => typeof value === "number" && Number.isFinite(value));
  return valid.length > 0 ? valid.reduce((sum, value) => sum + value, 0) / valid.length : null;
}

function formatValue(value, digits = 1) {
  return value === null || value === undefined || !Number.isFinite(value)
    ? "n/a"
    : Number(value).toFixed(digits);
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.eventWaiters = new Map();
    ws.addEventListener("message", (event) => {
      const text =
        typeof event.data === "string" ? event.data : Buffer.from(event.data).toString("utf8");
      let message;
      try {
        message = JSON.parse(text);
      } catch {
        return;
      }
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(`${pending.method}: ${message.error.message}`));
        else pending.resolve(message.result);
        return;
      }
      if (message.method) {
        const waiters = this.eventWaiters.get(message.method);
        if (waiters && waiters.length > 0) {
          const waiter = waiters.shift();
          clearTimeout(waiter.timer);
          waiter.resolve(message.params);
        }
      }
    });
    ws.addEventListener("close", () => {
      for (const pending of this.pending.values()) {
        pending.reject(new Error("CDP 연결이 닫혔습니다."));
      }
      this.pending.clear();
    });
  }

  static async connect(url) {
    if (typeof WebSocket === "undefined") {
      throw new Error("Node 22 이상이 필요합니다. (내장 WebSocket 없음)");
    }
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("CDP 연결 시간 초과")), 10000);
      ws.addEventListener(
        "open",
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
      ws.addEventListener(
        "error",
        () => {
          clearTimeout(timer);
          reject(new Error(`CDP 연결에 실패했습니다: ${url}`));
        },
        { once: true },
      );
    });
    return new CdpClient(ws);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  waitForEvent(method, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const waiters = this.eventWaiters.get(method) ?? [];
      const waiter = { resolve, reject, timer: undefined };
      waiter.timer = setTimeout(() => {
        const current = this.eventWaiters.get(method) ?? [];
        this.eventWaiters.set(
          method,
          current.filter((item) => item !== waiter),
        );
        reject(new Error(`${method} 이벤트 대기 시간 초과`));
      }, timeoutMs);
      waiters.push(waiter);
      this.eventWaiters.set(method, waiters);
    });
  }

  async close() {
    for (const waiters of this.eventWaiters.values()) {
      for (const waiter of waiters) {
        clearTimeout(waiter.timer);
        waiter.reject(new Error("CDP 연결이 닫혔습니다."));
      }
    }
    this.eventWaiters.clear();
    try {
      this.ws.close();
    } catch {}
  }
}

function startStaticServer(rootDir) {
  const root = path.resolve(rootDir);
  const server = http.createServer((request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
      const relative = pathname.replace(/^\/+/, "") || "index.html";
      let filePath = path.resolve(root, relative);
      if (filePath !== root && !filePath.startsWith(root + path.sep)) {
        response.writeHead(403);
        response.end("Forbidden");
        return;
      }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }
      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }
      response.writeHead(200, {
        "Content-Type": MIME_TYPES[path.extname(filePath).toLowerCase()] ?? "application/octet-stream",
        "Cache-Control": "no-store",
      });
      fs.createReadStream(filePath).pipe(response);
    } catch {
      response.writeHead(500);
      response.end("Server error");
    }
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      resolve({
        url: `http://127.0.0.1:${port}/`,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });
}

async function resolveTarget(input, label) {
  if (/^https?:\/\//i.test(input)) {
    return { url: input, close: async () => {} };
  }
  const directory = path.resolve(input);
  if (!fs.existsSync(path.join(directory, "index.html"))) {
    throw new Error(`${label} 폴더에서 index.html을 찾지 못했습니다: ${directory}`);
  }
  const server = await startStaticServer(directory);
  return { url: server.url, close: server.close };
}

function findBrowser(explicit) {
  if (explicit) return explicit;
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = [];
  if (process.platform === "win32") {
    const programFiles = process.env.ProgramFiles ?? "C:\\Program Files";
    const programFilesX86 = process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)";
    const localAppData = process.env.LOCALAPPDATA ?? "";
    candidates.push(
      path.join(programFiles, "Google", "Chrome", "Application", "chrome.exe"),
      path.join(programFilesX86, "Google", "Chrome", "Application", "chrome.exe"),
      localAppData ? path.join(localAppData, "Google", "Chrome", "Application", "chrome.exe") : "",
      path.join(programFiles, "Microsoft", "Edge", "Application", "msedge.exe"),
      path.join(programFilesX86, "Microsoft", "Edge", "Application", "msedge.exe"),
    );
  } else if (process.platform === "darwin") {
    candidates.push(
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
    );
  } else {
    candidates.push(
      "/usr/bin/google-chrome",
      "/usr/bin/google-chrome-stable",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
      "/usr/bin/microsoft-edge",
    );
  }
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  for (const command of [
    "google-chrome",
    "google-chrome-stable",
    "chromium",
    "chromium-browser",
    "chrome",
    "msedge",
  ]) {
    const probe = spawnSync(command, ["--version"], {
      stdio: "ignore",
      windowsHide: true,
      timeout: 2000,
    });
    if (!probe.error && probe.status === 0) return command;
  }
  throw new Error(
    "Chrome 또는 Edge를 찾지 못했습니다. --browser \"브라우저 실행 파일 경로\"로 지정하세요.",
  );
}

async function launchBrowser(browserPath, options) {
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "everworld-perf-"));
  const args = [
    "--remote-debugging-port=0",
    "--remote-allow-origins=*",
    `--user-data-dir=${profileDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
    "--disable-features=CalculateNativeWinOcclusion",
    `--window-size=${options.width},${options.height + 120}`,
    "--window-position=0,0",
    "about:blank",
  ];
  if (options.headless) args.unshift("--headless=new");
  const child = spawn(browserPath, args, {
    stdio: ["ignore", "ignore", "pipe"],
    windowsHide: false,
  });
  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr = (stderr + chunk.toString()).slice(-4000);
  });
  let spawnError;
  child.on("error", (error) => {
    spawnError = error;
  });
  const portFile = path.join(profileDir, "DevToolsActivePort");
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (spawnError) {
      throw new Error(`브라우저를 실행할 수 없습니다: ${spawnError.message}\n경로: ${browserPath}`);
    }
    if (child.exitCode !== null) {
      throw new Error(`브라우저가 일찍 종료되었습니다(코드 ${child.exitCode}).\n${stderr.trim()}`);
    }
    if (fs.existsSync(portFile)) {
      const lines = fs.readFileSync(portFile, "utf8").trim().split(/\r?\n/);
      if (lines.length >= 2) {
        const port = Number(lines[0]);
        const browserWsPath = lines[1];
        if (Number.isFinite(port) && port > 0) {
          return {
            child,
            profileDir,
            httpBase: `http://127.0.0.1:${port}`,
            browserWsUrl: `ws://127.0.0.1:${port}${browserWsPath}`,
          };
        }
      }
    }
    await sleep(100);
  }
  child.kill();
  throw new Error(`브라우저 디버그 포트를 열지 못했습니다.\n${stderr.trim()}`);
}

async function closeBrowser(launched, browserClient) {
  try {
    await browserClient?.send("Browser.close");
  } catch {}
  try {
    await browserClient?.close();
  } catch {}
  if (!launched) return;
  if (launched.child.exitCode === null) {
    await Promise.race([
      new Promise((resolve) => launched.child.once("exit", resolve)),
      sleep(3000),
    ]);
  }
  if (launched.child.exitCode === null) {
    try {
      launched.child.kill();
    } catch {}
  }
  try {
    fs.rmSync(launched.profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch {}
}

function wrapSampler(child, source, parseLine) {
  const samples = [];
  let buffer = "";
  let exited = false;
  child.stdout?.setEncoding("utf8");
  child.stdout?.on("data", (chunk) => {
    buffer += chunk;
    let newlineIndex;
    while ((newlineIndex = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newlineIndex).replace(/\r$/, "");
      buffer = buffer.slice(newlineIndex + 1);
      if (line.trim()) parseLine(line, samples);
    }
  });
  child.on("error", () => {
    exited = true;
  });
  child.on("exit", () => {
    exited = true;
  });
  return {
    source,
    samples,
    stop() {
      if (!exited) {
        try {
          child.kill();
        } catch {}
      }
    },
  };
}

function startWindowsGpuSampler() {
  const script = [
    "$ErrorActionPreference = 'SilentlyContinue'",
    "$inv = [Globalization.CultureInfo]::InvariantCulture",
    "while ($true) {",
    "$items = @(Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction SilentlyContinue)",
    "$now = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()",
    "if ($items.Count -eq 0) { [Console]::Out.WriteLine(('{0} -1 -1' -f $now)) }",
    "else {",
    "$vals = @($items | Where-Object { $_.Name -like '*engtype_3D*' } | ForEach-Object { [double]$_.UtilizationPercentage })",
    "if ($vals.Count -eq 0) { [Console]::Out.WriteLine(('{0} -1 -1' -f $now)) }",
    "else {",
    "$max = ($vals | Measure-Object -Maximum).Maximum",
    "$sum = ($vals | Measure-Object -Sum).Sum",
    "[Console]::Out.WriteLine(('{0} {1} {2}' -f $now, [string]::Format($inv, '{0:F2}', $max), [string]::Format($inv, '{0:F2}', $sum)))",
    "}",
    "}",
    "[Console]::Out.Flush()",
    "Start-Sleep -Milliseconds 500",
    "}",
  ].join(" ");
  try {
    const child = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
      windowsHide: true,
    });
    return wrapSampler(
      child,
      "Windows GPU Engine 3D (가장 바쁜 3D 엔진 사용률)",
      (line, samples) => {
        const match = line.trim().match(/^(\d+)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)$/);
        if (!match) return;
        const maximum = Number(match[2]);
        const sum = Number(match[3]);
        if (!Number.isFinite(maximum) || maximum < 0) return;
        samples.push({
          t: Number(match[1]),
          max: maximum,
          sum: Number.isFinite(sum) ? sum : maximum,
        });
      },
    );
  } catch {
    return null;
  }
}

function startNvidiaSampler() {
  const probe = spawnSync(
    "nvidia-smi",
    ["--query-gpu=utilization.gpu", "--format=csv,noheader,nounits"],
    { encoding: "utf8", timeout: 2000, windowsHide: true },
  );
  if (probe.error || probe.status !== 0) return null;
  const firstValue = probe.stdout.trim().split(/\r?\n/)[0]?.trim();
  if (!firstValue || !Number.isFinite(Number(firstValue))) return null;
  try {
    const child = spawn(
      "nvidia-smi",
      [
        "--query-gpu=utilization.gpu",
        "--format=csv,noheader,nounits",
        "--loop-ms=500",
      ],
      { windowsHide: true },
    );
    return wrapSampler(child, "nvidia-smi GPU 사용률", (line, samples) => {
      const value = Number(line.trim());
      if (!Number.isFinite(value)) return;
      samples.push({ t: Date.now(), max: value, sum: value });
    });
  } catch {
    return null;
  }
}

function startGpuSampler(enabled) {
  if (!enabled) return null;
  if (process.platform === "win32") {
    const windowsSampler = startWindowsGpuSampler();
    if (windowsSampler) return windowsSampler;
  }
  const nvidiaSampler = startNvidiaSampler();
  return nvidiaSampler;
}

function summarizeGpuWindow(sampler, startMs, endMs) {
  if (!sampler || sampler.samples.length === 0) return null;
  const inWindow = sampler.samples.filter((sample) => sample.t >= startMs && sample.t <= endMs);
  if (inWindow.length === 0) return null;
  const maxValues = inWindow.map((sample) => sample.max);
  const sumValues = inWindow.map((sample) => sample.sum);
  return {
    source: sampler.source,
    samples: inWindow.length,
    gpu3dAvgPercent: mean(maxValues),
    gpu3dMaxPercent: Math.max(...maxValues),
    gpu3dSumAvgPercent: mean(sumValues),
  };
}

async function evaluate(client, expression) {
  const result = await client.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    const text =
      result.exceptionDetails.exception?.description ??
      result.exceptionDetails.text ??
      "페이지 스크립트 오류";
    throw new Error(text);
  }
  return result.result?.value;
}

async function gpuProcessCpuSeconds(browserClient) {
  try {
    const info = await browserClient.send("SystemInfo.getProcessInfo");
    const processes = info.processInfo ?? [];
    const gpuProcesses = processes.filter((item) => String(item.type).toLowerCase() === "gpu");
    if (gpuProcesses.length === 0) return null;
    return gpuProcesses.reduce((sum, item) => sum + Number(item.cpuTime ?? 0), 0);
  } catch {
    return null;
  }
}

async function newPage(httpBase) {
  const response = await fetch(`${httpBase}/json/new?about:blank`, { method: "PUT" });
  if (!response.ok) {
    throw new Error(`새 브라우저 페이지를 만들지 못했습니다: HTTP ${response.status}`);
  }
  const target = await response.json();
  const client = await CdpClient.connect(target.webSocketDebuggerUrl);
  await client.send("Page.enable");
  await client.send("Runtime.enable");
  return { targetId: target.id, client };
}

async function closePage(httpBase, targetId, client) {
  try {
    await client.close();
  } catch {}
  try {
    await fetch(`${httpBase}/json/close/${encodeURIComponent(targetId)}`);
  } catch {}
}

async function measureRun({ label, url, round, options, httpBase, browserClient, sampler }) {
  const page = await newPage(httpBase);
  try {
    const { client } = page;
    await client.send("Page.addScriptToEvaluateOnNewDocument", { source: PROBE_SCRIPT });
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: options.width,
      height: options.height,
      deviceScaleFactor: options.dpr,
      mobile: false,
    });
    const loaded = client.waitForEvent("Page.loadEventFired", 20000);
    await client.send("Page.navigate", { url });
    await loaded;
    await client.send("Page.bringToFront");
    const preparation = await evaluate(client, PREPARE_EXPRESSION);
    if (!preparation?.hasCanvas) {
      throw new Error("#storeScene canvas를 찾지 못했습니다. 빌드와 페이지 로딩을 확인하세요.");
    }
    await sleep(options.warmupSec * 1000);
    await client.send("Page.bringToFront");
    const visibility = await evaluate(
      client,
      "({ hidden: document.hidden, visibilityState: document.visibilityState })",
    );
    if (visibility?.hidden) {
      throw new Error(
        "브라우저 페이지가 화면에 표시되지 않아 측정할 수 없습니다. 다른 창으로 가리거나 최소화하지 마세요.",
      );
    }
    const preGpuCpu = await gpuProcessCpuSeconds(browserClient);
    const startMs = Date.now();
    const measurement = await evaluate(client, measureExpression(Math.round(options.seconds * 1000)));
    const endMs = Date.now();
    if (measurement.hiddenAtStart || measurement.hiddenAtEnd) {
      throw new Error(
        "측정 중 페이지가 백그라운드로 바뀌었습니다. 브라우저 창을 앞에 두고 다시 실행하세요.",
      );
    }
    if (!(measurement.displayFps > 0)) {
      throw new Error(
        "화면 프레임을 측정하지 못했습니다. 브라우저 창을 앞에 두고 다시 실행하세요.",
      );
    }
    const postGpuCpu = await gpuProcessCpuSeconds(browserClient);
    const gpu = summarizeGpuWindow(sampler, startMs, endMs);
    const gpuProcessCpuPercent =
      preGpuCpu !== null && postGpuCpu !== null && endMs > startMs
        ? ((postGpuCpu - preGpuCpu) / ((endMs - startMs) / 1000)) * 100
        : null;
    return {
      target: label,
      round,
      ...measurement,
      gpu,
      gpuProcessCpuPercent,
      startupDismissed: preparation.startupDismissed,
    };
  } finally {
    await closePage(httpBase, page.targetId, page.client);
  }
}

function summarizeTarget(runs, label) {
  const successful = runs.filter((run) => run.target === label && !run.error);
  const average = (selector) =>
    mean(successful.map(selector).filter((value) => typeof value === "number" && Number.isFinite(value)));
  return {
    completedRuns: successful.length,
    displayFps: average((run) => run.displayFps),
    renderedFps: average((run) => run.renderedFps),
    drawCallsPerSec: average((run) => run.drawCallsPerSec),
    averageFrameMs: average((run) => run.averageFrameMs),
    p95FrameMs: average((run) => run.p95FrameMs),
    maxFrameMs: average((run) => run.maxFrameMs),
    gpu3dAvgPercent: average((run) => run.gpu?.gpu3dAvgPercent),
    gpu3dMaxPercent: average((run) => run.gpu?.gpu3dMaxPercent),
    gpu3dSumAvgPercent: average((run) => run.gpu?.gpu3dSumAvgPercent),
    gpuProcessCpuPercent: average((run) => run.gpuProcessCpuPercent),
    gpuActivePercent: average((run) => run.gpuActivePercent),
    gpuFrameTimeMs: average((run) => run.gpuFrameTimeMs),
    gpuTimerSupported: successful.some((run) => run.gpuTimerSupported === true),
  };
}

function parseOptions(values) {
  const readNumber = (name, min, options = {}) => {
    const raw = values[name];
    const value = Number(raw);
    if (!Number.isFinite(value) || value < min || (options.integer && !Number.isInteger(value))) {
      throw new Error(`--${name} 값이 올바르지 않습니다: ${raw}`);
    }
    return value;
  };
  const viewportMatch = /^(\d+)x(\d+)$/.exec(values.viewport);
  if (!viewportMatch) {
    throw new Error(`--viewport 형식이 올바르지 않습니다: ${values.viewport} (예: 1280x720)`);
  }
  return {
    before: values.before,
    after: values.after,
    seconds: readNumber("seconds", 1),
    warmupSec: readNumber("warmup", 0),
    rounds: readNumber("rounds", 1, { integer: true }),
    cooldownSec: readNumber("cooldown", 0),
    width: Number(viewportMatch[1]),
    height: Number(viewportMatch[2]),
    dpr: readNumber("dpr", 0.1),
    browser: values.browser,
    out: values.out,
    headless: values.headless,
    noGpuSampler: values["no-gpu-sampler"],
  };
}

function printSummary(before, after) {
  console.log("\n=== 평균 결과 ===");
  const rows = [
    ["화면 FPS (rAF)", before.displayFps, after.displayFps, 1],
    ["WebGL 렌더 FPS", before.renderedFps, after.renderedFps, 2],
    ["draw calls / 초", before.drawCallsPerSec, after.drawCallsPerSec, 1],
    ["GPU 3D 사용률 (%)", before.gpu3dAvgPercent, after.gpu3dAvgPercent, 1],
    ["WebGL GPU 사용률 (%)", before.gpuActivePercent, after.gpuActivePercent, 1],
    ["GPU 프레임 시간 (ms)", before.gpuFrameTimeMs, after.gpuFrameTimeMs, 2],
    ["GPU 프로세스 CPU (%)", before.gpuProcessCpuPercent, after.gpuProcessCpuPercent, 1],
    ["평균 프레임 시간 (ms)", before.averageFrameMs, after.averageFrameMs, 2],
    ["p95 프레임 시간 (ms)", before.p95FrameMs, after.p95FrameMs, 2],
  ];
  console.log(["지표", "변경 전", "변경 후", "변화"].join("\t"));
  for (const [name, beforeValue, afterValue, digits] of rows) {
    let change = "n/a";
    if (
      beforeValue !== null &&
      beforeValue !== undefined &&
      afterValue !== null &&
      afterValue !== undefined
    ) {
      const difference = afterValue - beforeValue;
      change = `${difference >= 0 ? "+" : ""}${difference.toFixed(digits)}`;
    }
    console.log(
      [name, formatValue(beforeValue, digits), formatValue(afterValue, digits), change].join("\t"),
    );
  }
}

async function main() {
  let parsed;
  try {
    parsed = parseArgs({
      args: process.argv.slice(2),
      options: {
        before: { type: "string" },
        after: { type: "string" },
        seconds: { type: "string", default: "10" },
        warmup: { type: "string", default: "3" },
        rounds: { type: "string", default: "3" },
        cooldown: { type: "string", default: "2" },
        viewport: { type: "string", default: "1280x720" },
        dpr: { type: "string", default: "1" },
        browser: { type: "string" },
        out: { type: "string" },
        headless: { type: "boolean", default: false },
        "no-gpu-sampler": { type: "boolean", default: false },
        help: { type: "boolean", default: false },
      },
      strict: true,
      allowPositionals: false,
    });
  } catch (error) {
    console.error(`옵션 오류: ${error.message}`);
    console.error("도움말: npm run perf:render -- --help");
    process.exitCode = 1;
    return;
  }
  if (parsed.values.help) {
    console.log(HELP);
    return;
  }
  const options = parseOptions(parsed.values);
  if (!options.before || !options.after) {
    throw new Error("--before와 --after를 모두 지정하세요. 도움말: npm run perf:render -- --help");
  }

  let beforeTarget;
  let afterTarget;
  let launched;
  let browserClient;
  let sampler;
  try {
    beforeTarget = await resolveTarget(options.before, "--before");
    afterTarget = await resolveTarget(options.after, "--after");
    const browserPath = findBrowser(options.browser);
    console.log(`브라우저: ${browserPath}`);
    launched = await launchBrowser(browserPath, options);
    browserClient = await CdpClient.connect(launched.browserWsUrl);
    let browserProduct = "unknown";
    try {
      const version = await browserClient.send("Browser.getVersion");
      browserProduct = version.product ?? "unknown";
    } catch {}
    sampler = startGpuSampler(!options.noGpuSampler);
    if (sampler) console.log(`GPU 샘플러: ${sampler.source}`);
    else if (!options.noGpuSampler) {
      console.log(
        "GPU 샘플러를 찾지 못했습니다. GPU 사용률은 작업 관리자나 OS 도구로 수동 기록하세요.",
      );
    }

    const targets = { before: beforeTarget, after: afterTarget };
    const runs = [];
    for (let round = 1; round <= options.rounds; round += 1) {
      const order = round % 2 === 1 ? ["before", "after"] : ["after", "before"];
      for (const label of order) {
        process.stdout.write(
          `[${round}/${options.rounds}] ${label} 측정 중 (${options.seconds}초)... `,
        );
        try {
          const run = await measureRun({
            label,
            url: targets[label].url,
            round,
            options,
            httpBase: launched.httpBase,
            browserClient,
            sampler,
          });
          runs.push(run);
          const gpuText = run.gpu
            ? `, GPU 3D ${formatValue(run.gpu.gpu3dAvgPercent, 1)}%`
            : run.gpuActivePercent !== null && run.gpuActivePercent !== undefined
              ? `, GPU WebGL ${formatValue(run.gpuActivePercent, 1)}%`
              : ", GPU 3D n/a";
          console.log(
            `완료 (화면 FPS ${formatValue(run.displayFps, 1)}, 렌더 FPS ${formatValue(run.renderedFps, 2)}, draw/s ${formatValue(run.drawCallsPerSec, 1)}${gpuText})`,
          );
        } catch (error) {
          runs.push({ target: label, round, error: error.message });
          console.log(`실패: ${error.message}`);
        }
        await sleep(options.cooldownSec * 1000);
      }
    }

    const beforeSummary = summarizeTarget(runs, "before");
    const afterSummary = summarizeTarget(runs, "after");
    const delta = {
      displayFps: afterSummary.displayFps !== null && beforeSummary.displayFps !== null
        ? afterSummary.displayFps - beforeSummary.displayFps
        : null,
      renderedFps: afterSummary.renderedFps !== null && beforeSummary.renderedFps !== null
        ? afterSummary.renderedFps - beforeSummary.renderedFps
        : null,
      drawCallsPerSec: afterSummary.drawCallsPerSec !== null && beforeSummary.drawCallsPerSec !== null
        ? afterSummary.drawCallsPerSec - beforeSummary.drawCallsPerSec
        : null,
      gpu3dAvgPercent: afterSummary.gpu3dAvgPercent !== null && beforeSummary.gpu3dAvgPercent !== null
        ? afterSummary.gpu3dAvgPercent - beforeSummary.gpu3dAvgPercent
        : null,
      gpuActivePercent:
        afterSummary.gpuActivePercent !== null && beforeSummary.gpuActivePercent !== null
          ? afterSummary.gpuActivePercent - beforeSummary.gpuActivePercent
          : null,
      gpuFrameTimeMs:
        afterSummary.gpuFrameTimeMs !== null && beforeSummary.gpuFrameTimeMs !== null
          ? afterSummary.gpuFrameTimeMs - beforeSummary.gpuFrameTimeMs
          : null,
      gpuProcessCpuPercent:
        afterSummary.gpuProcessCpuPercent !== null && beforeSummary.gpuProcessCpuPercent !== null
          ? afterSummary.gpuProcessCpuPercent - beforeSummary.gpuProcessCpuPercent
          : null,
    };
    const firstMeasuredRun = runs.find((run) => !run.error);
    if (sampler && sampler.samples.length === 0 && !options.noGpuSampler) {
      console.log(
        "\n알림: OS GPU 3D 사용률 샘플을 얻지 못했습니다. WebGL GPU 사용률 또는 작업 관리자 수동 기록을 사용하세요.",
      );
    }
    if (firstMeasuredRun) {
      console.log(
        `\nGPU: ${firstMeasuredRun.gpuRenderer ?? "unknown"} / ${firstMeasuredRun.gpuVendor ?? "unknown"}`,
      );
      if (firstMeasuredRun.canvas) {
        console.log(
          `캔버스: ${firstMeasuredRun.canvas.pixelWidth}x${firstMeasuredRun.canvas.pixelHeight}px (CSS ${firstMeasuredRun.canvas.cssWidth}x${firstMeasuredRun.canvas.cssHeight}, DPR ${firstMeasuredRun.canvas.devicePixelRatio})`,
        );
      }
    }
    printSummary(beforeSummary, afterSummary);
    if (!sampler || sampler.samples.length === 0) {
      const hasWebglGpu =
        beforeSummary.gpuActivePercent !== null || afterSummary.gpuActivePercent !== null;
      console.log(
        hasWebglGpu
          ? "GPU 3D 사용률: OS 자동 측정값 없음. 대신 WebGL GPU 사용률(gpuActivePercent)을 기록했습니다. OS 전체 GPU 사용률이 필요하면 절차서의 수동 측정 방법을 사용하세요."
          : "GPU 3D 사용률: 자동 측정값 없음. 절차서의 수동 측정 방법으로 GPU 사용률을 기록하세요.",
      );
    }
    if (beforeSummary.completedRuns === 0 || afterSummary.completedRuns === 0) {
      process.exitCode = 1;
    }

    const result = {
      generatedAt: new Date().toISOString(),
      environment: {
        platform: process.platform,
        release: os.release(),
        arch: process.arch,
        node: process.version,
        browser: browserProduct,
        gpuRenderer: firstMeasuredRun?.gpuRenderer ?? null,
        gpuVendor: firstMeasuredRun?.gpuVendor ?? null,
        canvas: firstMeasuredRun?.canvas ?? null,
        viewport: firstMeasuredRun?.viewport ?? { width: options.width, height: options.height },
        gpuSamplerSource: sampler?.source ?? null,
        gpuTimerSupported:
          beforeSummary.gpuTimerSupported || afterSummary.gpuTimerSupported,
      },
      options: {
        before: options.before,
        after: options.after,
        seconds: options.seconds,
        warmupSec: options.warmupSec,
        rounds: options.rounds,
        cooldownSec: options.cooldownSec,
        viewport: `${options.width}x${options.height}`,
        dpr: options.dpr,
        headless: options.headless,
      },
      summary: { before: beforeSummary, after: afterSummary, delta },
      runs,
    };
    if (options.out) {
      const outPath = path.resolve(options.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, `${JSON.stringify(result, null, 2)}\n`);
      console.log(`\n결과 저장: ${outPath}`);
    }
  } finally {
    sampler?.stop();
    await closeBrowser(launched, browserClient);
    await beforeTarget?.close();
    await afterTarget?.close();
  }
}

main().catch((error) => {
  console.error(`\n오류: ${error.message}`);
  process.exitCode = 1;
});
