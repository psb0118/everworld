# 정적 렌더링 개선 전후 성능 측정 절차

정적인 3D 매장 장면을 매 프레임 그리던 이전 코드와, 크기 변경 때만 그리는 현재 코드의 GPU 사용량과 FPS를 같은 기기에서 비교하는 절차입니다.

## 비교 대상

정적 장면 렌더링 변경만 비교하려면 CSS와 화면 구성이 같은 두 커밋을 사용합니다.

- 변경 전: `e2d3c07` (`8586a6f^`, 매 프레임 `requestAnimationFrame` 렌더링)
- 변경 후: `8586a6f` (크기 변경 때만 렌더링)

현재 작업 트리(`HEAD`)는 이후 기능이 더해져 화면 구성이 달라졌으므로 이 비교에는 사용하지 않습니다.

## 1. 변경 전후 빌드 준비

프로젝트 루트에서 실행합니다. Node 22 이상이 필요합니다.

```bash
git worktree add ../everworld-before e2d3c07
git worktree add ../everworld-after 8586a6f
npm --prefix ../everworld-before install --no-package-lock --no-audit --no-fund
npm --prefix ../everworld-before run build
npm --prefix ../everworld-after install --no-package-lock --no-audit --no-fund
npm --prefix ../everworld-after run build
```

두 과거 커밋에는 `package-lock.json`이 없어 `npm ci`가 실패합니다. `npm install --no-package-lock`을 사용하세요. 두 빌드 모두 성공하는 것을 확인했습니다.

빌드가 끝나면 다음 폴더가 생깁니다.

- 변경 전 빌드: `../everworld-before/dist`
- 변경 후 빌드: `../everworld-after/dist`

저사양 기기에 저장소 전체가 없으면 두 `dist` 폴더와 `scripts/measure-render-performance.mjs` 파일만 복사해도 됩니다. 이때는 `npm run perf:render` 대신 `node scripts/measure-render-performance.mjs ...`로 실행합니다.

## 2. 저사양 기기 설정

측정 전에 같은 조건을 맞춥니다.

1. 전원을 연결하고 고성능 전원 모드를 켭니다.
2. 게임, 다른 브라우저 창, 영상 재생, 백그라운드 업데이트를 끕니다.
3. Chrome 또는 Edge를 최신 상태로 맞춥니다. 측정 스크립트는 임시 프로필로 브라우저를 새로 실행합니다.
4. 디스플레이 새로 고침 빈도와 배율을 고정합니다. 스크립트는 화면 크기를 `1280x720`, `devicePixelRatio`를 `1`로 고정합니다.
5. 측정 중에는 브라우저 창을 최소화하거나 다른 창으로 가리지 않습니다.
6. 기기 정보를 적어 둡니다: CPU, GPU, RAM, OS, 브라우저 버전.

## 3. 측정 실행

프로젝트 루트에서 실행합니다.

```bash
npm run perf:render -- \
  --before ../everworld-before/dist \
  --after ../everworld-after/dist \
  --rounds 3 \
  --seconds 10 \
  --warmup 3 \
  --viewport 1280x720 \
  --dpr 1 \
  --out perf-results/low-spec-YYYYMMDD.json
```

PowerShell이나 cmd에서는 한 줄로 실행합니다.

```powershell
npm run perf:render -- --before ../everworld-before/dist --after ../everworld-after/dist --rounds 3 --seconds 10 --warmup 3 --viewport 1280x720 --dpr 1 --out perf-results/low-spec-YYYYMMDD.json
```

브라우저를 찾지 못하면 실행 파일 경로를 지정합니다.

```powershell
npm run perf:render -- --before ../everworld-before/dist --after ../everworld-after/dist --browser "C:\Program Files\Google\Chrome\Application\chrome.exe" --out perf-results/low-spec.json
```

스크립트는 다음 순서로 동작합니다.

- 변경 전후 빌드를 로컬 HTTP 서버로 엽니다.
- 회차마다 `before`와 `after` 순서를 바꿔 열 편향과 발열 영향을 줄입니다.
- 새 페이지를 열고 앞으로 가져와, 시작 화면이 있으면 시작 버튼을 누르고, 3D 매장 화면을 찾습니다.
- 3초 대기한 뒤 10초 동안 프레임과 draw 호출을 셉니다.
- Windows에서는 GPU Engine 3D 사용률을, NVIDIA 환경에서는 `nvidia-smi` 사용률을 약 0.5초마다 샘플링합니다.
- 페이지가 백그라운드로 바뀌면 잘못된 0 FPS를 막기 위해 그 회차를 실패로 처리합니다.

## 4. 측정 항목

- **화면 FPS (`displayFps`)**: `requestAnimationFrame` 기준 화면 갱신 횟수입니다.
- **WebGL 렌더 FPS (`renderedFps`)**: WebGL draw 호출이 실제로 발생한 프레임 수입니다. 정적 최적화 후에는 유휴 상태에서 0에 가까워야 합니다.
- **draw calls / 초 (`drawCallsPerSec`)**: WebGL draw 호출 횟수입니다.
- **GPU 3D 사용률 (`gpu3dAvgPercent`)**: Windows GPU Engine 3D 엔진 중 가장 바쁜 엔진 사용률 평균 또는 `nvidia-smi` GPU 사용률 평균입니다.
- **WebGL GPU 사용률 (`gpuActivePercent`)**: `EXT_disjoint_timer_query_webgl2`로 잰 WebGL GPU 실행 시간의 합을 측정 시간으로 나눈 비율입니다. OS GPU 3D 사용률을 자동으로 못 얻을 때 쓰는 보조 지표입니다.
- **GPU 프레임 시간 (`gpuFrameTimeMs`)**: GPU draw가 발생한 프레임의 평균 WebGL GPU 실행 시간(ms)입니다.
- **GPU 프로세스 CPU (`gpuProcessCpuPercent`)**: 브라우저 GPU 프로세스가 쓴 CPU 시간입니다. 1코어를 100%로 봅니다. 참고 지표입니다.
- **프레임 시간**: 평균, p95, 최대 프레임 간격입니다.

## 5. GPU 사용률을 자동으로 못 얻을 때

스크립트가 `GPU 3D 사용률: OS 자동 측정값 없음`을 출력하면 운영체제 전체 GPU 3D 사용률을 운영체제 도구로 같은 10초 구간에 기록합니다. 이때 스크립트가 WebGL GPU 사용률(`gpuActivePercent`)을 함께 출력하면 보조 지표로 기록할 수 있습니다.

- **Windows:** 작업 관리자 → 성능 → GPU에서 3D 그래프의 평균 사용률을 읽습니다. 측정 중 다른 GPU 앱을 닫습니다.
- **NVIDIA:** `nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader,nounits --loop-ms=500`을 실행합니다.
- **Linux AMD/Intel:** `radeontop` 또는 `intel_gpu_top`을 사용합니다.
- **macOS:** 활동 모니터의 GPU 기록 또는 `powermetrics`를 사용합니다.

수동으로 읽은 값은 결과 JSON에 직접 적지 말고 기록 표에 함께 남깁니다.

## 6. 결과 기록과 완료 기준

측정이 끝나면 콘솔 요약과 JSON 파일을 확인하고 아래 표를 채웁니다.

- 기기: (CPU / GPU / RAM)
- OS:
- 브라우저 버전:
- 측정일:
- 화면/배율: 1280x720 / DPR 1

| 버전 | 화면 FPS | WebGL 렌더 FPS | draw calls/초 | GPU 3D 사용률(%) | WebGL GPU 사용률(%) | GPU 프레임(ms) | p95 프레임(ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| 변경 전 (`e2d3c07`) | | | | | | | |
| 변경 후 (`8586a6f`) | | | | | | | |

확인할 점:

1. 변경 후 유휴 상태에서 `renderedFps`와 `drawCallsPerSec`가 0에 가까운지 확인합니다.
2. 변경 후 GPU 사용률과 GPU 프로세스 CPU가 변경 전보다 낮은지 확인합니다.
3. 변경 후 화면 FPS가 변경 전보다 낮지 않은지 확인합니다.
4. 결과를 `TODO.md`의 미완료 항목에 기기 정보와 함께 기록한 뒤 체크합니다.
5. 변경 후 빌드에서 브라우저 창 크기를 바꾸면 장면이 다시 그려지는지 눈으로 확인합니다.

## 7. 주의 사항

- `--headless`는 소프트웨어 렌더링으로 동작할 수 있어 실제 GPU 측정에 사용하지 않습니다.
- 브라우저 창이 최소화되거나 가려지면 프레임이 제한될 수 있습니다.
- 측정 중 CPU·GPU를 많이 쓰는 프로그램을 닫고 같은 조건으로 반복합니다.
- 결과 JSON은 개인 기기 정보를 포함할 수 있으므로 필요하면 `perf-results/` 폴더를 커밋하지 않습니다.
- 페이지 주입 코드와 측정식, CDP 흐름은 Chrome 158(Intel HD Graphics 620, ANGLE/D3D11)에서 검증했습니다. 활성 렌더 루프에서는 렌더 FPS 60과 draw 호출 60/초, 유휴 상태에서는 렌더 FPS 0을 확인했습니다.

