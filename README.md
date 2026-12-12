# Electromagnetic Wave & Photon Energy Calculator

CODATA 2022 정확 상수와 30자리 고정밀 연산(`decimal.js`)을 기반으로 파장($\lambda$), 주파수($f$), 광자 에너지($E$), 파수($\tilde{\nu}$)를 실시간 양방향 변환하고, 전자기파 대역·가시광선 색상·건축자재 6종의 투과 특성을 함께 시각화하는 100% 클라이언트 사이드 웹 애플리케이션입니다.

> 기본 라우트 `/`는 [`/wavelength-to-energy-calculator`](src/pages/wavelength-to-energy-calculator.astro)로 리다이렉트됩니다.

---

## 주요 기능

- **양방향 고정밀 물리량 변환기 (`1 Hz` ~ `10³⁰ Hz` 슬라이더 및 `10⁻³⁰` ~ `10⁵⁰ Hz` 연산 지원)**
  - `decimal.js` (`precision = 30`) 및 2019 SI 재정의 / CODATA 2022 정확 상수 기반 단일 주파수($f\ [\text{Hz}]$) 중심 연산:
    - $c = 299{,}792{,}458\ \text{m/s}$
    - $h = 6.62607015 \times 10^{-34}\ \text{J}\cdot\text{s}$
    - $e = 1.602176634 \times 10^{-19}\ \text{C}$
  - **지원 물리량 및 단위**
    - **Wavelength ($\lambda$):** `pm`, `nm`, `µm`, `mm`, `cm`, `m`, `km`
    - **Frequency ($f$):** `Hz`, `kHz`, `MHz`, `GHz`, `THz`, `PHz`, `EHz`
    - **Photon Energy ($E$):** `eV`, `keV`, `MeV`, `GeV`, `J`
    - **Wavenumber ($\tilde{\nu}$):** `cm⁻¹`, `m⁻¹`
  - **유연한 입력 파싱 & 유효숫자 제어**
    - `1.24 × 10^3`, `1.24 × 10³`, `1.24*10^3`, `1.24e+3`, `10^30`, 천 단위 콤마(`1,064.5`) 입력 지원
    - 유효숫자(`Sig. Figs`) 선택: `3`, `4`, `5` (기본값), `6`, `8`
    - 단위 변경 시 현재 물리량($f$)을 보존한 채 해당 단위로 재환산

- **로그 스케일 스펙트럼 슬라이더 & 가시광선 색상 시각화**
  - $10^0\text{ Hz} \sim 10^{30}\text{ Hz}$ 구간을 `step = 0.001`로 탐색하는 로그 슬라이더 및 9개 전자기파 대역 분류 바(`ELF / Radio`, `Microwave`, `Terahertz (THz)`, `Infrared (IR)`, `Visible`, `Ultraviolet (UV)`, `X-ray`, `Gamma-ray`, `UHE Gamma`)
  - 가시광선 대역(`380 nm – 750 nm`) 진입 시 Dan Bruton 근사 알고리즘($\gamma = 0.8$)으로 실시간 RGB / HEX 색상 스와치 렌더링
  - **7종 퀵 프리셋:** `Wi-Fi 2.4GHz`, `5G 3.5GHz`, `Nd:YAG 1064nm`, `Green Laser 532nm`, `EUV 13.5nm`, `Medical X-ray (70keV)`, `511keV Annihilation`
  - **URL 상태 공유:** `?preset=...` 또는 `?f=...` 쿼리 파라미터로 계산 상태 복원 및 `Copy Share` 지원

- **건축자재 6종 전자기파 투과 가이드 (`Material Penetration Guide`)**
  - 6개 기준 자재의 기준 두께(`Reference Thickness`)별 투과 상태를 4단계(`Transparent / High Penetration`, `Partial / Attenuated`, `Blocked / Absorbed`, `Reflected`)와 물리적 근거 설명으로 실시간 평가:
    - **Water** (`10 cm`, Fresh / Tap Water)
    - **Wood** (`20 cm`, Dry Structural Lumber)
    - **Concrete** (`20 cm`, Unreinforced Structural)
    - **Stone / Brick** (`20 cm`, Clay Brick / Granite)
    - **Glass** (`5 mm`, Soda-Lime Window)
    - **Metal** (`5 mm`, Steel / Aluminum Sheet)

- **정적 SEO 콘텐츠 및 개발자 테마 툴바**
  - 하단 정적 섹션에 물리 공식 및 CODATA 2022 상수 요약, 9대 대역 레퍼런스 테이블, 자재별 상호작용 해설, FAQ(`WebApplication` & `FAQPage` JSON-LD 포함) 제공
  - Astro Dev Toolbar에 `Dark Mode` 전환 패널(`src/dev-toolbar/theme-app.ts`) 통합

---

## 기술 스택

| 구분 | 기술 |
| :--- | :--- |
| **Framework / SSG** | Astro 5 (`output: 'static'`) |
| **Interactive UI** | React 19 (`@astrojs/react`), Radix UI primitives, Lucide Icons |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`) |
| **Precision Math** | `decimal.js` (30-digit precision) |
| **Language & Test** | TypeScript, Vitest |

---

## 시작하기

### 사전 요구사항

- Node.js & npm

### 설치 및 실행

```bash
# 의존성 설치
npm install

# 개발 서버 실행
npm run dev

# 프로덕션 정적 빌드 (./dist 생성)
npm run build

# 빌드 결과 미리보기
npm run preview
```

> Windows PowerShell 실행 정책(`ExecutionPolicy`)으로 인해 `npm` 스크립트가 차단되는 경우 `npm.cmd`를 사용할 수 있습니다.

---

## 테스트

물리 엔진 경계값·파싱·대역 분류(`src/lib/__tests__/physics.test.ts`) 및 6개 자재 룰 무결성 검증(`src/lib/__tests__/materials.test.ts`, `[1 Hz, 10³⁰ Hz]` 구간 1,000포인트 샘플링 포함)을 Vitest로 실행합니다.

```bash
# 전체 단위 테스트 1회 실행
npm test

# 감시(Watch) 모드 실행
npm run test:watch
```

---

## 프로젝트 구조

```text
.
├── astro.config.mjs                # Astro 정적 빌드 및 Dark Mode Dev Toolbar 설정
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── PRD.md                          # 제품 요구사항 정의서
└── src
    ├── components
    │   ├── CalculatorApp.tsx       # 메인 계산기 React Island (변환기, 슬라이더, 프리셋, 자재 카드)
    │   └── ui/                     # Radix 기반 공용 UI 컴포넌트 (button, card, input, select, slider 등)
    ├── data
    │   └── materials.json          # 6개 자재별 주파수 구간 투과 룰 데이터
    ├── dev-toolbar
    │   └── theme-app.ts            # Astro Dev Toolbar 다크 모드 토글 앱
    ├── layouts
    │   └── BaseLayout.astro        # 메타 태그, Canonical/OG/JSON-LD, 테마 초기화 스크립트
    ├── lib
    │   ├── physics.ts              # CODATA 2022 상수, 양방향 변환, 파서, 포매터, 로그 슬라이더 매핑
    │   ├── spectrum.ts             # 9대 전자기파 대역, 가시광선 RGB 변환, 7종 프리셋 정의
    │   ├── materials.ts            # 자재 투과 상태 평가 및 룰 무결성 검증
    │   ├── utils.ts                # 클래스명 병합 유틸리티
    │   └── __tests__/
    │       ├── physics.test.ts     # 물리 엔진 및 경계값 테스트 (TC-01 ~ TC-10)
    │       └── materials.test.ts   # 자재 룰 커버리지 및 무결성 테스트 (TC-11)
    ├── pages
    │   ├── index.astro             # /wavelength-to-energy-calculator 리다이렉트
    │   └── wavelength-to-energy-calculator.astro  # 메인 페이지 및 SEO 섹션
    └── styles
        └── global.css              # 디자인 토큰 및 라이트/다크 테마 변수
```

---

## 참고 문서

- 상세 기획, 물리 사양 및 디자인 시스템 명세는 [PRD.md](PRD.md)를 참고하세요.
