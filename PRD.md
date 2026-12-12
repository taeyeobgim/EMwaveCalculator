# Product Requirements Document (PRD)
# Electromagnetic Wave & Photon Energy Calculator (`/wavelength-to-energy-calculator`)

- **문서 버전:** v1.0 (MVP Launch-Ready)
- **최종 수정일:** 2026-12-13
- **작성자:** Senior PM & Frontend Architect
- **서비스 URL 슬러그:** `/wavelength-to-energy-calculator`
- **언어 정책:** 웹 UI 및 SEO 콘텐츠는 **English-First** (본 PRD는 한국어로 작성하며, 모든 UI 라벨·상태 배지·SEO 키워드는 영문을 병기)
- **운영 제약:** Client-Side 100% 연산, 서버리스/정적 호스팅($0 Infrastructure Cost — Cloudflare Pages / Vercel)

---

## 1. Product Overview & Goal

### 1.1 핵심 가치 제안 (Core Value Proposition)
기존 웹상의 전자기파·광자 에너지 변환기들은 (1) 단방향 변환만 지원하거나, (2) IEEE 754 부동소수점 정밀도 한계로 $1\text{ Hz} \sim 10^{30}\text{ Hz}$ 극단 범위에서 숫자가 깨지며, (3) 계산된 수치가 물리적·공학적 맥락(스펙트럼 대역, 가시광선 색상, 건축자재 투과성)과 연결되지 않는다는 한계가 있다.

**Electromagnetic Wave & Photon Energy Calculator**는 다음 3가지 가치를 단일 화면(Single-Page Utility)에 통합하여 **글로벌 영문 검색(SEO) 기반의 고체류시간 무료 공학 도구**를 구축한다.
1. **Zero-Friction Bidirectional Physics Engine:** 파장($\lambda$), 주파수($f$), 광자 에너지($E$), 파수($\tilde{\nu}$) 4대 물리량과 다중 단위를 30자릿수($10^0 \sim 10^{30}\text{ Hz}$) 전 구간에서 오차·표시 깨짐 없이 실시간 양방향 변환.
2. **Intuitive Spectrum & Color Contextualization:** 30-decade 로그 스케일 슬라이더, 7대 주요 공학/물리 프리셋, 가시광선 영역($380\text{–}750\text{ nm}$) 실시간 RGB 근사 색상 렌더링.
3. **Practical Material Penetration Guide:** 일상 건축자재 6종(Water, Wood, Concrete, Stone/Brick, Glass, Metal)의 투과·감쇠·차폐·반사 상태를 기준 두께(Reference Thickness) 및 1줄 물리적 근거와 함께 즉각 시각화하여 실무 판단 및 학습 보조.

### 1.2 비즈니스 목표 및 KPI (MVP)
| 구분 | 목표 지표 (Launch + 90일 기준) | 비고 |
| :--- | :--- | :--- |
| **인프라 비용** | `$0 / month` | 100% Browser Client-Side JS, Static Hosting |
| **Core Web Vitals** | LCP < 1.2s, CLS = 0, INP < 50ms | SEO 랭킹 최우선 요건 |
| **유기적 검색 타깃** | `"wavelength to energy calculator"`, `"photon energy calculator"`, `"frequency to wavelength"`, `"em spectrum material penetration"` | 영문 롱테일 키워드 다중 포착 |
| **참여도 (Engagement)** | 평균 체류 시간 > 2m 30s, 세션당 프리셋/슬라이더 인터랙션 >= 3회 | 직관적 시각화 기반 체류 유도 |

### 1.3 핵심 타깃 유저 시나리오 (Target User Personas & Scenarios)
1. **광학·레이저 엔지니어 (Optics & Laser Engineer):**
   - *시나리오:* Nd:YAG 레이저(`1064 nm`)의 2차 조화파(`532 nm`) 변환 시 광자 에너지가 `1.165 eV`에서 `2.331 eV`로 변하는지 확인하고, 보호 고글/소다라임 유리 창(`Glass 5 mm`) 투과 여부를 즉시 검증한다.
2. **RF / 5G 통신 엔지니어 (RF & Microwave Engineer):**
   - *시나리오:* `3.5 GHz` (5G n78)와 `2.4 GHz` (Wi-Fi)의 자유 공간 파장($\lambda$) 및 파수를 비교하고, 실내 `Concrete 20 cm` 벽면과 `Metal 5 mm` 인클로저에서의 감쇠·반사 특성을 확인해 링크 버짓(Link Budget) 설명 자료로 활용한다.
3. **반도체 공정·EUV 및 물리학 전공 대학(원)생 (Semiconductor Process / Physics Student):**
   - *시나리오:* EUV 리소그래피 파장 `13.5 nm`의 광자 에너지(`91.84 eV`)를 계산하거나, 양전자 소멸 방사선 `511 keV`의 주파수(`1.236e+20 Hz`)와 차폐체(`Concrete`, `Water`, `Metal`) 투과 차이를 과제·실험 중 즉시 참조한다.

---

## 2. Functional Specifications

### 2.1 물리 상수 및 기준 수식 (CODATA 2022 / 2019 SI 재정의 정확값)
2019년 SI 단위계 재정의에 따라 아래 3개 기본 상수는 오차가 없는 **정확한 정의값(Exact Defined Constants)**이며, CODATA 2018 및 CODATA 2022에서 동일하다.

| 상수명 | 기호 | 정확값 (CODATA Exact Value) | 단위 | 비고 |
| :--- | :---: | :--- | :---: | :--- |
| 진공 중 빛의 속도 | $c$ | `299792458` | $\text{m}\cdot\text{s}^{-1}$ | Exact |
| 플랑크 상수 | $h$ | `6.62607015e-34` | $\text{J}\cdot\text{s}$ | Exact |
| 기본 전하량 | $e$ | `1.602176634e-19` | $\text{C}$ | Exact ($1\text{ eV} = 1.602176634 \times 10^{-19}\text{ J}$) |

#### 파생 변환 관계식 (내부 기준량: 주파수 $f$ in $\text{Hz}$)
모든 변환은 **단일 진실 공급원(Single Source of Truth)**인 SI 기준 주파수 $f\ (\text{Hz})$를 거쳐 계산하여 다중 단위 간 연쇄 변환 오차를 제거한다.
- **주파수 $\leftrightarrow$ 파장:**
  $$f = \frac{c}{\lambda_{\text{m}}}, \quad \lambda_{\text{m}} = \frac{c}{f}$$
- **주파수 $\leftrightarrow$ 광자 에너지:**
  $$E_{\text{J}} = h \cdot f, \quad f = \frac{E_{\text{J}}}{h}$$
  $$E_{\text{eV}} = \frac{h}{e} \cdot f \approx 4.135667696923859 \times 10^{-15} \cdot f$$
- **주파수 $\leftrightarrow$ 파수 ($\tilde{\nu}$):**
  $$\tilde{\nu}_{\text{m}^{-1}} = \frac{1}{\lambda_{\text{m}}} = \frac{f}{c}, \quad \tilde{\nu}_{\text{cm}^{-1}} = \frac{\tilde{\nu}_{\text{m}^{-1}}}{100} = \frac{f}{100\,c}$$
- **파장-에너지 편의 검산식 (UI 공식 해설용):**
  $$E_{\text{eV}} \cdot \lambda_{\text{nm}} = \frac{hc}{e} \times 10^9 \approx 1239.8419843320026\ \text{eV}\cdot\text{nm}$$

### 2.2 양방향 실시간 물리량 변환기 (Bidirectional Converter)

#### 지원 물리량 및 단위 배율 (Unit Multipliers to SI Base)
| 물리량 | UI 라벨 (English) | 기준 SI 단위 | 지원 단위 및 SI 환산 계수 |
| :--- | :--- | :---: | :--- |
| **파장 ($\lambda$)** | `Wavelength (λ)` | $\text{m}$ | `pm` ($10^{-12}$), `nm` ($10^{-9}$), `µm` ($10^{-6}$), `mm` ($10^{-3}$), `cm` ($10^{-2}$), `m` ($1$), `km` ($10^{3}$) |
| **주파수 ($f$)** | `Frequency (f)` | $\text{Hz}$ | `Hz` ($1$), `kHz` ($10^{3}$), `MHz` ($10^{6}$), `GHz` ($10^{9}$), `THz` ($10^{12}$), `PHz` ($10^{15}$), `EHz` ($10^{18}$) |
| **광자 에너지 ($E$)** | `Photon Energy (E)` | $\text{J}$ | `eV` ($e$), `keV` ($10^3 e$), `MeV` ($10^6 e$), `GeV` ($10^9 e$), `J` ($1$) |
| **파수 ($\tilde{\nu}$)** | `Wavenumber (ν̃)` | $\text{m}^{-1}$ | `cm⁻¹` ($10^{2}\ \text{m}^{-1}$), `m⁻¹` ($1\ \text{m}^{-1}$) |

#### 단위 변경 vs 값 입력 동작 규칙
1. **값 입력 (Value Input):** 사용자가 4개 필드 중 하나에 유효한 양수를 입력하면 해당 필드는 `Active Input Lock` 상태가 되어 사용자가 입력 중인 raw string(예: `1.24e`, `0.00`)을 덮어쓰지 않고 유지하며, 나머지 3개 필드와 슬라이더·스펙트럼·자재 카드만 즉시 갱신한다.
2. **단위 드롭다운 변경 (Unit Change):** 사용자가 특정 필드의 단위만 변경할 때, **현재 물리 상태(주파수 $f$)를 유지한 채 표시 수치만 새 단위로 재환산**한다(예: `1064 nm`에서 단위를 `µm`로 바꾸면 `1.064 µm`가 되며, 광자 에너지는 변하지 않음). 단, 사용자가 "Keep number & change unit" 토글을 원치 않는 것이 공학 계산기 표준이므로 기본 동작은 **물리량 보존 재표시(Preserve Physical Value)**로 한다.

#### 정밀도 엔진 및 과학적 표기법 (Precision & Formatting Engine)
$1\text{ Hz} \sim 10^{30}\text{ Hz}$ 구간에서 최소 값은 $E(1\text{ Hz}) \approx 6.626 \times 10^{-34}\text{ J}$, 최대 값은 $\lambda_{\text{pm}}(1\text{ Hz}) \approx 2.998 \times 10^{20}\text{ pm}$ 및 $\tilde{\nu}_{\text{m}^{-1}}(10^{30}\text{ Hz}) \approx 3.336 \times 10^{21}\text{ m}^{-1}$이다.
- **고정밀 연산:** `decimal.js` (precision = 30 digits)를 사용하여 IEEE 754 이진 부동소수점의 `0.30000000000000004` 같은 변환 오차와 $10^{-12} \leftrightarrow 10^{18}$ 단위 곱셈 시의 최하위 비트 드리프트를 원천 차단한다.
- **유효숫자 (Significant Figures) 제어:**
  - UI 상단에 `Sig. Figs` 셀렉터 제공: `3`, `4`, `5 (Default)`, `6`, `8` 선택 가능.
- **표시 포맷 규칙 (Display Formatting):**
  - 절대값이 $[10^{-4}, 10^{6})$ 범위 내일 때: 일반 소수 표기 (`toSignificantDigits(sigFigs)` 후 불필요한 trailing zero 정리, 단 사용자가 지정한 유효숫자 수준 표기 옵션 준수; 예: `1.1651` or `1239.8`).
  - 절대값이 $< 10^{-4}$ 또는 $\ge 10^{6}$일 때: E표기법으로 축약하지 않고 표준 거듭제곱 과학적 표기법(`1.24 × 10^3`, `4.1357 × 10^-15`)으로 출력.
  - 입력 포맷 허용 범위: `1.24 × 10^3`, `1.24×10^3`, `1.24*10^3`, 유니코드 위첨자(`1.24 × 10³`), `10^30`, 천 단위 콤마(`1,064.5`), 및 `1.24e+3` 붙여넣기 호환 파싱.

### 2.3 로그 스케일 주파수 슬라이더 & 스펙트럼 바 (Log-Scale Slider & Spectrum Bar)

#### 로그 매핑 수식
- 슬라이더 내부 제어 변수: $x \in [0, 30]$, `step = 0.001` (총 30,000 스텝으로 $1\text{ nm}$ 미세 조정과 부드러운 드래그 동시 만족).
- **Forward Mapping (Slider $\rightarrow$ Physics):**
  $$f = 10^x\ (\text{Hz})$$
- **Inverse Mapping (Physics $\rightarrow$ Slider):**
  $$x = \log_{10}(f_{\text{Hz}})$$
- **범위 외 입력 처리 (Soft Out-of-Slider-Range Handling):**
  - 사용자가 텍스트 입력으로 $f < 1\text{ Hz}$ (예: $0.5\text{ Hz}$) 또는 $f > 10^{30}\text{ Hz}$ (예: $10^{32}\text{ Hz}$)를 입력한 경우, **양방향 변환 계산 자체는 정상 수행**하되 슬라이더 썸(Thumb)은 경계(`0` 또는 `30`)에 클램프(clamp)하고, 슬라이더 우측에 `Out of slider range (< 1 Hz)` 또는 `(> 10^30 Hz)` 안내 배지를 표시한다.

#### 전자기파 대역 분류 체계 (EM Spectrum Band Classification)
| 대역명 (UI Label) | 주파수 범위 ($f$) | 파장 범위 ($\lambda$) | 대표 용도 / 설명 |
| :--- | :--- | :--- | :--- |
| **ELF / Radio** | $1\text{ Hz} \le f < 300\text{ MHz}$ | $2.998\times 10^8\text{ m} \sim 1\text{ m}$ | Power grid, AM/FM radio, VHF |
| **Microwave** | $300\text{ MHz} \le f < 300\text{ GHz}$ | $1\text{ m} \sim 1\text{ mm}$ | Wi-Fi, 5G, Radar, Satellite |
| **Terahertz (THz)** | $300\text{ GHz} \le f < 10\text{ THz}$ | $1\text{ mm} \sim 30\ \mu\text{m}$ | Security imaging, spectroscopy |
| **Infrared (IR)** | $10\text{ THz} \le f < 399.72\text{ THz}$ | $30\ \mu\text{m} \sim 750\text{ nm}$ | Thermal imaging, optical fiber, Nd:YAG |
| **Visible** | $399.72\text{ THz} \le f \le 788.93\text{ THz}$ | $750\text{ nm} \sim 380\text{ nm}$ | Human vision, lasers, photometry |
| **Ultraviolet (UV)** | $788.93\text{ THz} < f < 30\text{ PHz}$ | $380\text{ nm} \sim 10\text{ nm}$ | Sterilization, lithography (DUV/EUV) |
| **X-ray** | $30\text{ PHz} \le f < 30\text{ EHz}$ | $10\text{ nm} \sim 10\text{ pm}$ | Medical radiography, crystallography |
| **Gamma-ray** | $30\text{ EHz} \le f < 10^{23}\text{ Hz}$ | $10\text{ pm} \sim 2.998\text{ fm}$ | Nuclear decay, PET (511 keV) |
| **UHE Gamma** | $10^{23}\text{ Hz} \le f \le 10^{30}\text{ Hz}$ | $< 2.998\text{ fm}$ | Cosmic rays, PeV astrophysics |

*(주: Visible 경계는 정확히 $\lambda = 750\text{ nm}$ ($f = c / 750\times 10^{-9} \approx 399.723\text{ THz}$) 및 $\lambda = 380\text{ nm}$ ($f = c / 380\times 10^{-9} \approx 788.928\text{ THz}$)를 기준으로 판정한다.)*

#### 가시광선 실시간 RGB 근사 색상 알고리즘 (380 nm – 750 nm)
가시광선 대역 진입 시 스펙트럼 인디케이터, 광자 색상 스와치(Color Swatch), Glow 액센트에 Dan Bruton 알고리즘(구간 선형 근사 + 경계 강도 감쇠, $\gamma = 0.80$)을 적용한다.
- 입력 $\lambda_{\text{nm}} \in [380, 750]$에 대해:
  - $[380, 440)$: $R = -( \lambda - 440 ) / (440 - 380),\ G = 0,\ B = 1$
  - $[440, 490)$: $R = 0,\ G = (\lambda - 440) / (490 - 440),\ B = 1$
  - $[490, 510)$: $R = 0,\ G = 1,\ B = -(\lambda - 510) / (510 - 490)$
  - $[510, 580)$: $R = (\lambda - 510) / (580 - 510),\ G = 1,\ B = 0$
  - $[580, 645)$: $R = 1,\ G = -(\lambda - 645) / (645 - 580),\ B = 0$
  - $[645, 750]$: $R = 1,\ G = 0,\ B = 0$
- 경계 강도 계수 $S$:
  - $[380, 420)$: $S = 0.3 + 0.7 \cdot (\lambda - 380) / (420 - 380)$
  - $[420, 700]$: $S = 1.0$
  - $(700, 750]$: $S = 0.3 + 0.7 \cdot (750 - \lambda) / (750 - 700)$
- 최종 RGB: `round(255 * (Channel * S)^0.80)`. 대역 외에서는 스와치를 중립 비가시광 상태(`Non-visible / Invisible to human eye`)로 표시한다.

#### 퀵 프리셋 버튼 (Quick Presets — 7종)
클릭 시 정확히 해당 기준점을 입력하고 활성 프리셋으로 하이라이트한다.
1. `Wi-Fi 2.4 GHz` $\rightarrow f = 2.4 \times 10^9\text{ Hz}$ ($\lambda \approx 12.49\text{ cm}$)
2. `5G 3.5 GHz` $\rightarrow f = 3.5 \times 10^9\text{ Hz}$ ($\lambda \approx 8.566\text{ cm}$)
3. `Nd:YAG 1064 nm` $\rightarrow \lambda = 1064\text{ nm}$ ($E \approx 1.165\text{ eV}$)
4. `Green Laser 532 nm` $\rightarrow \lambda = 532\text{ nm}$ ($E \approx 2.331\text{ eV}$, Visible RGB)
5. `EUV 13.5 nm` $\rightarrow \lambda = 13.5\text{ nm}$ ($E \approx 91.84\text{ eV}$)
6. `Medical X-ray (70 keV)` $\rightarrow E = 70\text{ keV}$ ($\lambda \approx 17.71\text{ pm}$, $f \approx 1.693\times 10^{19}\text{ Hz}$)
7. `511 keV Annihilation` $\rightarrow E = 511\text{ keV}$ ($\lambda \approx 2.426\text{ pm}$, $f \approx 1.236\times 10^{20}\text{ Hz}$)

### 2.4 예외 처리 및 입력 검증 (Edge Cases & Error Handling)
| 입력 케이스 | 처리 로직 | UI 피드백 |
| :--- | :--- | :--- |
| **빈 문자열 (`""`)** | 변환 중단, 마지막 유효 계산 상태 유지 또는 타 필드 플레이스홀더(`—`) 표시 | 에러 메시지 미노출 (Neutral 대기 상태) |
| **0 또는 음수 (`0`, `-532`)** | 물리적으로 유효하지 않은 파장/주파수/에너지 차단, 계산 미갱신 | 입력창 테두리 경고 + 인라인 에러: `"Value must be strictly greater than 0 (> 0)."` |
| **비정상 문자열 (`abc`, `1.2.3`, `1e`)** | 타이핑 중간 상태(`1.24 ×`, `1.24 × 10^`, `1e`, `1.`)는 입력창만 허용하고 계산 보류; 완전히 잘못된 문자는 계산 차단 | 입력 완료(blur) 또는 명백한 문자 입력 시: `"Enter a valid positive number or scientific notation (e.g., 1.24 × 10^3)."` |
| **극단적 지수 (`1e500`, `1e-500`)** | 파서 오버플로/언더플로 방어 (`exponent > 100` 또는 `< -100` 제한) | 인라인 경고: `"Input exceeds supported calculation bounds (10^-30 to 10^50 Hz equivalent)."` |
| **슬라이더 범위 외 ($<1\text{ Hz}$ or $>10^{30}\text{ Hz}$)** | 수치 변환은 정상 출력, 슬라이더 썸만 `0` 또는 `30`에 고정 | 슬라이더 배지: `"Outside 1 Hz – 10³⁰ Hz slider range"` |

---

## 3. Material Penetration Data Model

### 3.1 투과 상태 4단계 정의 (Penetration Status Tiers)
| 상태 코드 (`status`) | UI 배지 라벨 (English) | 권장 컬러 토큰 | 물리적 의미 |
| :--- | :--- | :--- | :--- |
| `transparent` | `Transparent / High Penetration` | Emerald (`#10B981`) | 기준 두께 투과율 > ~50%, 감쇠 최소 |
| `partial` | `Partial / Attenuated` | Amber (`#F59E0B`) | 부분 투과 (유전 손실, 수분 흡수, 콤프턴 산란 등에 의한 감쇠) |
| `blocked` | `Blocked / Absorbed` | Rose (`#EF4444`) | 광전 효과, 분자 진동/회전, 밴드갭 흡수 등으로 차폐 (투과 < ~1–5%) |
| `reflected` | `Reflected` | Sky/Slate (`#0EA5E9`) | 자유 전자 집단 진동(플라즈마 진동수 이하)으로 표면에서 반사 |

### 3.2 6개 자재 기준 두께(Reference Thickness) 및 대역별 투과성 매핑 테이블
> **주의:** 실제 물질 투과성은 주파수 대역 경계 내부에서도 세부 전이점(예: 유리의 $2.7\ \mu\text{m}$ IR 차단, 물의 $\sim 1\text{ GHz}$ 쌍극자 완화, 금속의 MHz vs Hz 표피 깊이)에 따라 달라진다. 따라서 **엔진 JSON 모델은 세부 주파수 구간(`minHz` ~ `maxHz`)**으로 평가하고, 아래 표는 주요 대역 대표 판정 및 세부 전이를 요약한다.

| 자재 (Reference Thickness) | ELF / Radio (`1 Hz–300 MHz`) | Microwave (`0.3–300 GHz`) | Terahertz (`0.3–10 THz`) | Infrared (`10 THz–750 nm`) | Visible (`750–380 nm`) | UV (`380–10 nm`) | X-ray (`10 nm–10 pm`) | Gamma-ray (`30 EHz–10²³ Hz`) | UHE Gamma (`10²³–10³⁰ Hz`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Water** (`10 cm`, Fresh/Tap) | `Transparent` (저주파 이온 손실 경미, 10cm 투과) | `Blocked` (>1 GHz $\text{H}_2\text{O}$ 쌍극자 완화 강흡수) | `Blocked` (수소결합 네트워크 진동 흡수) | `Blocked` ($\text{O-H}$ 신축/굽힘 진동 강흡수) | `Transparent` (전자 밴드갭 ~6.5 eV로 가시광 투과 창) | `Partial` (UVA) $\rightarrow$ `Blocked` (<190 nm VUV 흡수) | `Blocked` (<15 keV) $\rightarrow$ `Partial` (>30 keV 경X선) | `Partial` (콤프턴 산란, HVL ~7–10 cm) | `Partial` ($X_0\approx 36\text{ cm}$, 10cm는 상당수 투과하나 샤워 개시) |
| **2. Wood** (`20 cm`, Dry Lumber) | `Transparent` (저손실 비자성 유전체) | `Partial` (<10 GHz, 8–20 dB) $\rightarrow$ `Blocked` (mmWave >15 GHz) | `Blocked` (20 cm 두께에서 다공성 산란·흡수) | `Blocked` (다공성 섬유 산란 및 $\text{C-H/O-H}$ 흡수) | `Blocked` (세포벽 미 산란 및 리그닌 발색단 흡수) | `Blocked` (표면 리그닌 광흡수 및 분해) | `Blocked` (<30 keV) $\rightarrow$ `Partial` (>40 keV 저 $Z$ 부분 투과) | `Partial` (<2 MeV) $\rightarrow$ `Transparent` (>2 MeV 고투과) | `Transparent` (저밀도 $X_0\approx 67\text{ cm}$ 대비 20 cm 1차 광자 통과) |
| **3. Concrete** (`20 cm`, Unreinforced) | `Transparent` (단, 철근 배근 시 반사/감쇠) | `Partial` (0.3–2 GHz) $\rightarrow$ `Blocked` (>2.4 GHz 고감쇠) | `Blocked` (골재 산란 및 내부 수분 흡수) | `Blocked` (규산염 격자 진동 및 표면 거칠기 산란) | `Blocked` (불투명 무기 매트릭스 완전 차단) | `Blocked` (시멘트 산화물·규산염 전자 흡수) | `Blocked` (20 cm $46\text{ g/cm}^2$로 <124 keV X선 차폐) | `Blocked` (<600 keV, 511 keV ~5.7 HVL) $\rightarrow$ `Partial` (>1 MeV) | `Partial` ($X_0\approx 11.5\text{ cm}$ 대비 $1.74\,X_0$, 전자쌍 샤워) |
| **4. Stone / Brick** (`20 cm`, Clay/Granite) | `Transparent` (건조 광물 유전체 투과) | `Partial` (0.3–3 GHz) $\rightarrow$ `Blocked` (>5 GHz 감쇠 심화) | `Blocked` (광물 입자 산란 및 포논 흡수) | `Blocked` (이온 결정 격자 진동 흡수) | `Blocked` (불투명 다결정 광물 흡수·산란) | `Blocked` (표면 광물 밴드갭 흡수) | `Blocked` (20 cm 두께에서 <124 keV X선 차폐) | `Blocked` (<600 keV) $\rightarrow$ `Partial` (>1 MeV 콤프턴 산란) | `Partial` (원자핵 전기장 내 전자쌍 생성 캐스케이드) |
| **5. Glass** (`5 mm`, Soda-Lime) | `Transparent` (무정형 실리케이트 절연체) | `Transparent` (Low-E 코팅 시 반사 주의) | `Blocked` (무정형 $\text{SiO}_2$ 보손 피크 강흡수) | `Partial` (Near-IR $<2.7\mu\text{m}$) $\rightarrow$ `Blocked` (Mid-IR $\text{Si-O}$ 흡수) | `Transparent` (밴드갭 ~3.9 eV 이상으로 완전 투과) | `Blocked` (<310 nm $\text{Fe}^{3+}$ 불순물·$\text{SiO}_2$ 흡수) | `Blocked` (<15 keV) $\rightarrow$ `Transparent` (>35 keV 5mm 박판 투과) | `Transparent` (5mm 박판 저지력 미미) | `Transparent` (5mm 두께에서 1차 광자 대부분 통과) |
| **6. Metal** (`5 mm`, Steel / Al Sheet) | `Partial` (<300 Hz Al 표피깊이) $\rightarrow$ `Reflected` ($\ge 1\text{ kHz}$) | `Reflected` (플라즈마 진동수 이하 자유전자 반사) | `Reflected` (고전도 자유전자 반사) | `Reflected` (적외선 고반사율) | `Reflected` (자유전자 가시광 반사) | `Reflected` (Near-UV) $\rightarrow$ `Blocked` (EUV <100 nm) | `Blocked` (<50 keV) $\rightarrow$ `Partial` (50–124 keV 경X선 부분 투과) | `Partial` (124–400 keV) $\rightarrow$ `Transparent` (>500 keV 5mm 통과) | `Transparent` (5mm 두께는 $X_0$ 대비 얇아 1차 광자 대부분 통과) |

### 3.3 Material Penetration JSON 데이터 스키마 설계
정적 번들에 포함될 `materials.json` 구조는 UI 렌더링, 필터링, 다국어/영문 1줄 물리 근거 제공을 위해 **자재 메타데이터 + 정렬된 주파수 구간 룰 배열(`rules`)** 형태로 설계한다.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "version": "1.0.0",
  "materials": [
    {
      "id": "glass",
      "name": "Glass (Soda-Lime)",
      "referenceThickness": "5 mm",
      "materialNote": "Standard uncoated soda-lime window glass",
      "rules": [
        {
          "minHz": 1,
          "maxHz": 3e11,
          "status": "transparent",
          "label": "Transparent / High Penetration",
          "rationale": "Amorphous silicate insulator transmits radio and microwave bands (uncoated; Low-E metallic coatings reflect RF)."
        },
        {
          "minHz": 3e11,
          "maxHz": 1.11e14,
          "status": "blocked",
          "label": "Blocked / Absorbed",
          "rationale": "Strong Si-O vibrational modes and hydroxyl impurities absorb THz and Mid/Far-IR (> 2.7 µm), creating the greenhouse effect."
        },
        {
          "minHz": 1.11e14,
          "maxHz": 3.997e14,
          "status": "partial",
          "label": "Partial / Attenuated",
          "rationale": "Near-IR (0.75–2.7 µm) transmits well, while wavelengths beyond ~2.7 µm are sharply absorbed."
        },
        {
          "minHz": 3.997e14,
          "maxHz": 9.37e14,
          "status": "transparent",
          "label": "Transparent / High Penetration",
          "rationale": "Optical bandgap (~3.9 eV) exceeds visible photon energy, allowing lossless transmission down to ~320 nm."
        },
        {
          "minHz": 9.37e14,
          "maxHz": 3.6e18,
          "status": "blocked",
          "label": "Blocked / Absorbed",
          "rationale": "UVB/UVC (<310 nm) and soft X-rays (<15 keV) are absorbed by Fe3+ impurities, SiO2 band edge, and photoelectric effect."
        },
        {
          "minHz": 3.6e18,
          "maxHz": 1e31,
          "status": "transparent",
          "label": "Transparent / High Penetration",
          "rationale": "Hard X-rays (>35 keV) and gamma rays experience minimal attenuation across a thin 5 mm glass sheet."
        }
      ]
    }
  ]
}
```
*(구현 시 6개 자재 모두 `[1, 1e31)` 전 구간에 빈틈(gap)이나 중복(overlap)이 없도록 유닛 테스트로 검증한다.)*

---

## 4. UI/UX & Layout Architecture

### 4.1 Above the Fold 우선순위 전략
검색 유입 유저는 페이지 진입 후 **1초 이내**에 값을 입력하고 결과를 얻어야 한다. 따라서 데스크톱(`1280px+`) 기준 뷰포트 첫 화면(Above the Fold, 약 `750px` 높이) 안에 다음 3개 모듈을 100% 배치한다:
1. **Header & Compact Title + SigFig/Copy Utility** (초슬림 `56px` 높이, 광고 배제)
2. **Primary Interactive Workspace:**
   - **4-Field Bidirectional Converter Grid** (Wavelength, Frequency, Photon Energy, Wavenumber)
   - **Log-Scale Spectrum Bar + Slider ($1\text{ Hz} \sim 10^{30}\text{ Hz}$) + Visible RGB Indicator + 7 Quick Presets**
3. **Material Penetration Grid (6 Cards)** (스크롤 없이 바로 보이거나 카드 상단이 노출되어 즉시 가치 인지)

### 4.2 데스크톱 반응형 와이어프레임 (`>= 1024px`)
```text
+-----------------------------------------------------------------------------------+
| [Logo] EM Wave & Photon Energy Calculator        Sig.Figs: [ 5 v ]  [Copy Share]  |
+-----------------------------------------------------------------------------------+
|  CURRENT BAND: [ Visible Light ]   [● #44FF00 Swatch]   1 eV · λ ≈ 1239.84 eV·nm  |
|                                                                                   |
|  +------------------------------------+   +------------------------------------+  |
|  | Wavelength (λ)                     |   | Frequency (f)                      |  |
|  | [ 532               ] [ nm     v ] |   | [ 5.6352 × 10^14   ] [ Hz     v ]  |  |
|  +------------------------------------+   +------------------------------------+  |
|  +------------------------------------+   +------------------------------------+  |
|  | Photon Energy (E)                  |   | Wavenumber (ν̃)                     |  |
|  | [ 2.3305            ] [ eV     v ] |   | [ 18797            ] [ cm⁻¹   v ]  |  |
|  +------------------------------------+   +------------------------------------+  |
|                                                                                   |
|  LOG SPECTRUM SLIDER (1 Hz ─────────────────────────────────────────── 10³⁰ Hz)   |
|  [ELF/Radio][MW][THz][IR][VIS|🌈][UV][X-ray][Gamma][UHE Gamma]                    |
|   ───────────●─────────────────────────────────────────────────────────────────   |
|  Quick Presets:                                                                   |
|  [Wi-Fi 2.4GHz] [5G 3.5GHz] [Nd:YAG 1064nm] [*Green Laser 532nm*] [EUV 13.5nm]    |
|  [Medical X-ray 70keV] [511keV Annihilation]                                      |
+-----------------------------------------------------------------------------------+
|  MATERIAL PENETRATION GUIDE (At 532 nm · 2.33 eV)                                 |
|  +----------------------+  +----------------------+  +----------------------+     |
|  | 💧 Water (Ref: 10 cm)|  | 🪵 Wood (Ref: 20 cm) |  | 🧱 Concrete (20 cm)  |     |
|  | [● Transparent]      |  | [● Blocked]          |  | [● Blocked]          |     |
|  | Bandgap ~6.5eV lets  |  | Lignin & cell walls  |  | Opaque mineral matrix|     |
|  | visible light pass.  |  | scatter/absorb light.|  | blocks visible light.|     |
|  +----------------------+  +----------------------+  +----------------------+     |
|  +----------------------+  +----------------------+  +----------------------+     |
|  | 🪨 Stone/Brick(20cm) |  | 🪟 Glass (Ref: 5 mm) |  | 🔩 Metal (Ref: 5 mm) |     |
|  | [● Blocked]          |  | [● Transparent]      |  | [● Reflected]        |     |
|  | ...                  |  | ...                  |  | ...                  |     |
|  +----------------------+  +----------------------+  +----------------------+     |
+-----------------------------------------------------------------------------------+
|  [ Ad Slot 1: Responsive Leaderboard 728x90 — Below Tool, Above Content ]         |
+-----------------------------------------------------------------------------------+
|  [Digital Product CTA Card] Download Python EM & Penetration Toolkit ($9 / Free)  |
+-----------------------------------------------------------------------------------+
|  SEO CONTENT: Formulas, CODATA 2022 Constants, EM Band Table, FAQ (Accordion)     |
+-----------------------------------------------------------------------------------+
```

### 4.3 모바일 반응형 와이어프레임 (`< 640px`)
- **Single-Column Stack:** 4개 물리량 입력 카드가 세로 1열로 스택되되, 콤팩트 패딩(`12px`)을 적용하여 **입력창 4개 + 스펙트럼 슬라이더**가 모바일 첫 화면에 들어오도록 설계.
- **Quick Presets:** 가로 스크롤 칩(Horizontal Snap Scroll Row)으로 배치하여 수직 공간 낭비 방지.
- **Material Cards:** 1열 또는 2열 컴팩트 카드(`2x3` 그리드 또는 `1x6` 아코디언/스택)로 표시하며, `Ref. Thickness` 배지와 상태 배지를 최상단 1줄에 고정.
- **터치 타깃:** 모든 드롭다운, 프리셋 칩, 슬라이더 썸(Thumb `>= 28px`)은 모바일 터치 접근성(최소 `44x44px` 히트 영역) 준수.

---

## 5. Tech Stack Recommendation

무료 정적 호스팅($0), 극초고속 초기 로딩(LCP < 1.2s), 완벽한 SEO(SSG HTML + Meta/Schema)를 만족하기 위한 최적 경량 스택을 제안한다.

| 계층 | 추천 기술 | 선정 이유 |
| :--- | :--- | :--- |
| **Framework / SSG** | **Astro 5.x** + **Prettier/TypeScript** (또는 **Next.js Static Export** / **Vite + Preact**) | **Astro**는 기본적으로 Zero-JS 정적 HTML을 생성하여 하단 SEO 해설·FAQ·공식 문서를 완벽히 사전 렌더링하고, 계산기 위젯만 `client:load` **Preact / React Island**로 마운트하여 JS 번들을 30~45KB 이내로 억제한다. |
| **UI Library (Island)** | **React 19** (또는 **Preact** via `@astrojs/preact`) | 상태 관리(`activeField`, `decimal`, `slider`) 반응성이 빠르고 컴포넌트 테스트가 용이. |
| **Precision Math** | **`decimal.js-light`** (~4KB min+gzip) 또는 **`decimal.js`** | 30-digit 정밀도로 $1\text{ Hz} \sim 10^{30}\text{ Hz}$ 및 `1e-34`~`1e+21` 단위 변환을 부동소수점 표시 깨짐 없이 처리. |
| **Styling** | **Tailwind CSS v4** | 유틸리티 퍼스트 빌드타임 CSS 추출로 런타임 오버헤드 제로, 반응형 그리드 및 다크/라이트 공학 테마 신속 구현. |
| **SEO & Structured Data** | Astro Head + **JSON-LD (`WebApplication`, `FAQPage`)** | Google Rich Results 대응 (`SoftwareApplication` / `FAQPage` 스키마, Canonical URL, OpenGraph). |
| **Testing** | **Vitest** + **Playwright** | 물리 엔진 단위 테스트(경계값, 유효숫자, 자재 룰 무결성) 및 E2E 반응형/슬라이더 동기화 검증. |
| **Hosting & CI/CD** | **Cloudflare Pages** (1순위) 또는 **Vercel** | 무제한 대역폭 무료 정적 호스팅, 글로벌 Edge CDN, 자동 HTTPS 및 Git push 자동 배포. |

---

## 6. SEO & Monetization Placement

### 6.1 SEO 아키텍처 (Organic Search Strategy)
- **URL & Meta Structure:**
  - Canonical Path: `/wavelength-to-energy-calculator`
  - `<title>`: `Wavelength to Energy Calculator — EM Spectrum & Material Penetration`
  - `<meta name="description">`: `Convert wavelength, frequency, photon energy (eV, J), and wavenumber across 1 Hz to 10³⁰ Hz. Explore visible colors and EM penetration through 6 building materials.`
- **페이지 하단 SEO 콘텐츠 영역 (Below the Fold):**
  1. **Core Physics Equations & CODATA 2022 Constants:** $E = hf$, $E = hc/\lambda$, $\tilde{\nu} = 1/\lambda$ 수식(KaTeX 정적 빌드 렌더링 또는 시맨틱 MathML/HTML)과 `1239.842 eV·nm` 근사 유도 과정 설명.
  2. **Electromagnetic Spectrum Reference Table:** 9개 대역별 파장·주파수·에너지 범위 및 산업 응용 표 (구글 Featured Snippet 타깃).
  3. **How EM Waves Interact with Everyday Materials:** 유전체 손실(Water/Concrete), 밴드갭 흡수(Glass), 플라즈마 진동수 반사(Metal), 광전/콤프턴 산란(X-ray/Gamma) 심화 해설.
  4. **FAQ Section (`FAQPage` JSON-LD 연동):**
     - *"How do you convert wavelength in nm to energy in eV?"*
     - *"Why does glass block UV and mid-infrared light but transmit visible light?"*
     - *"Why do 2.4 GHz microwaves heat water while visible light passes through?"*
     - *"How accurate are the material penetration estimates?"*

### 6.2 수익화 배치 전략 (Ad & Digital Product CTA Placement)
계산기 사용성(UX)과 Core Web Vitals(CLS=0)를 해치지 않도록 **Above the Fold 내에는 광고와 팝업을 일절 배치하지 않는다.**

1. **Ad Slot 1 (Tool-to-Content Bridge):**
   - 위치: 자재 투과성 카드 그리드 하단 ↔ SEO 해설 섹션 상단 사이.
   - 규격: 고정 높이 컨테이너(`min-height: 90px` Desktop Leaderboard `728×90`, Mobile `320×100`)로 CLS 방지.
2. **Digital Product CTA Banner (1인 수익화 고마진 상품):**
   - 위치: Ad Slot 1 바로 아래 또는 공식 해설 섹션 상단.
   - 상품 예시: **`EM Wave & Attenuation Python Toolkit (.py + Jupyter Notebook + CSV)`** (CODATA 정밀 변환 CLI, Beer-Lambert / NIST XCOM 감쇠 곡선 플롯 스크립트 번들, `$9` Gumroad/Lemon Squeezy 링크 또는 이메일 리드 마그넷).
3. **Ad Slot 2 (In-Article / Pre-FAQ):**
   - 위치: 스펙트럼 레퍼런스 테이블과 FAQ 섹션 사이 (`Responsive Display Ad`, `min-height: 250px`).
4. **URL Query State Sharing (`?f=5.635e14` or `?preset=532nm`):**
   - 사용자가 계산 결과를 동료/학생에게 링크로 공유할 수 있어 자연 백링크 및 재방문 유입 증대.

---

## 7. Acceptance Criteria (완료 조건 및 검증 테스트 케이스)

개발 완료 후 다음 기능·물리·UI 검증 항목을 **100% 통과**해야 MVP 배포가 가능하다.

### 7.1 물리 연산 및 경계값 테스트 케이스 (Unit / Integration)
| TC ID | 테스트 시나리오 | 입력 조건 | 기대 출력 (Expected Result) |
| :--- | :--- | :--- | :--- |
| **TC-01** | **하한 경계값 ($1\text{ Hz}$)** | `Frequency = 1 Hz` | $\lambda = 2.9979 \times 10^8\text{ m}$ (`2.9979 × 10^8 m`), $E = 4.1357 \times 10^{-15}\text{ eV}$ (`6.6261 × 10^-34 J`), $\tilde{\nu} = 3.3356 \times 10^{-11}\text{ cm}^{-1}$, Band = `ELF / Radio`, Slider $x = 0$ |
| **TC-02** | **상한 경계값 ($10^{30}\text{ Hz}$)** | `Frequency = 1 × 10^30 Hz` | $\lambda = 2.9979 \times 10^{-22}\text{ m}$ (`2.9979 × 10^-10 pm`), $E = 4.1357 \times 10^{15}\text{ eV}$ (`4.1357 × 10^6 GeV`), $\tilde{\nu} = 3.3356 \times 10^{19}\text{ cm}^{-1}$, Band = `UHE Gamma`, Slider $x = 30$ |
| **TC-03** | **가시광선 장파장 경계 (`750 nm`)** | `Wavelength = 750 nm` | Band = `Visible`, RGB = 적색 계열 (`R > 0, G = 0, B = 0`, 감쇠 계수 반영), Glass = `Transparent`, Water = `Transparent`, Metal = `Reflected` |
| **TC-04** | **가시광선 단파장 경계 (`380 nm`)** | `Wavelength = 380 nm` | Band = `Visible`, RGB = 보라색 계열 (`R > 0, G = 0, B > 0`), `379.9 nm` 입력 시 즉시 Band = `Ultraviolet (UV)` 및 RGB 스와치 `Non-visible` 전환 |
| **TC-05** | **가시광선 외곽 경계 (`750.1 nm`)** | `Wavelength = 750.1 nm` | Band = `Infrared (IR)`, RGB 스와치 `Non-visible` 전환 |
| **TC-06** | **역방향 변환 (Energy $\rightarrow$ All)** | `Photon Energy = 511 keV` (`511keV Annihilation` 프리셋) | $f = 1.2356 \times 10^{20}\text{ Hz}$ (`1.2356 × 10^20`), $\lambda = 2.4263\text{ pm}$, Band = `Gamma-ray`, Concrete/Stone(20 cm) = `Blocked` (~2% 투과), Wood(20 cm) = `Partial`, Glass/Metal(5 mm) = `Transparent` |
| **TC-07** | **파수 입력 변환 (Wavenumber $\rightarrow$ All)** | `Wavenumber = 10000 cm⁻¹` | $\lambda = 1\ \mu\text{m}$ (`1000 nm`), $f = 2.9979 \times 10^{14}\text{ Hz}$ (`2.9979 × 10^14`), $E = 1.2398\text{ eV}$, Band = `Infrared (IR)` |
| **TC-08** | **단위 변경 시 물리량 보존** | `1064 nm` 상태에서 단위를 `µm`로 변경 | Wavelength 입력값이 `1.064 µm`로 갱신되며, Frequency·Energy·Wavenumber 값은 변동 없음 |
| **TC-09** | **과학적 표기법 파싱 및 타이핑 락** | `1.24 × 10^3`, `1.24 × 10³`, `1.24e+3` 파싱, `1.24 × 10^` 타이핑 중 상태 | 표준 거듭제곱·위첨자·E표기 모두 정상 파싱; `1.24 × 10^` 입력 중 커서 튕김이나 입력값 초기화 미발생 |
| **TC-10** | **예외 입력 방어** | `0`, `-10`, `abc`, `1e500` 입력 | 인라인 에러 메시지 출력, 이전 유효 상태 또는 안전한 경계 유지, `NaN` / `Infinity` 화면 노출 0건 |
| **TC-11** | **자재 룰 커버리지 무결성** | `[1 Hz, 10^30 Hz]` 구간 샘플링 1,000포인트 | 6개 자재 모두 모든 포인트에서 정확히 1개의 룰에 매칭(`status`, `label`, `rationale` 누락 0건) |

### 7.2 UI/UX, 반응형 및 SEO 검증 (E2E & Audit)
- **E2E-01 (Bidirectional Sync):** 슬라이더를 $x = 14.751$ 부근으로 드래그 시 4개 입력창·대역 배지·가시광선 RGB·6개 자재 카드가 60fps 수준으로 지연 없이 동기화된다.
- **E2E-02 (Presets & URL Query):** 7개 프리셋 버튼 각각 클릭 시 정확한 목표값 반영 및 `?f=...` 공유 URL 복사 후 새 탭 진입 시 동일 상태 복원.
- **E2E-03 (Responsive & Above the Fold):** Desktop(`1440×900`) 및 Mobile(`390×844`) 뷰포트에서 가로 스크롤(`overflow-x`) 없음, 입력창 4개와 슬라이더가 첫 화면에 수납.
- **AUDIT-01 (Lighthouse / Core Web Vitals):** 프로덕션 정적 빌드 기준 Lighthouse **Performance ≥ 95**, **SEO = 100**, **Accessibility ≥ 95**, **CLS = 0**.
- **AUDIT-02 (Zero Backend Dependency):** 브라우저 DevTools Network 탭에서 계산·프리셋·자재 전환 시 외부 API 호출 **0건** 확인.

---

## 8. Design System & Visual Specification (shadcn/ui Implementation Reference)

> 본 섹션은 제품 UI 구현에 적용되는 공식 디자인 시스템 명세이며, `shadcn/ui` 컴포넌트 프리미티브와 Tailwind CSS v4 토큰으로 구현한다.

### Overview

Ollama's site is the most aggressively under-designed marketing surface in the AI tooling space, and that is the entire point. The home page reads like a Markdown README rendered with care: a 36px center-aligned heading sits above an inline `curl` install snippet inside a soft-gray pill, a single black "Download" CTA, and a hand-drawn llama mascot as the only ornament. Everything else — automate-your-work block, "Start local. Scale cloud." pricing pair, "Your data stays yours" guarantee strip, FAQ wall on `/pricing` — sits on the same paper-white canvas (`{colors.canvas}`) with quiet `{colors.body}` neutrals carrying the prose. The system is the documentation, and the documentation is the system.

The design philosophy is geometric: every interactive element collapses to `{rounded.full}` (9999px) — buttons, search pills, install-snippet pills, text inputs, and the terminal-traffic-light dots. There are no decorative drop shadows, no gradients, no hero illustrations beyond the llama. Cards (the rare ones, on `/pricing`) use a soft `{rounded.lg}` (12px) and a 1px hairline. The single inverted moment in the entire system is the dark "Max" pricing tier — `{colors.surface-dark}` with white text — which acts as the only attention-grabbing surface in an otherwise studiously flat layout.

Typography pairs SF Pro Rounded (display headings, weight 500–600) with the operating system's default sans (`ui-sans-serif`) for body and `ui-monospace` for code. The roundness of the heading face is the only "personality" the chrome carries — it gently echoes the `{rounded.full}` button geometry without being decorative about it.

**Key Characteristics:**
- Paper-white `{colors.canvas}` end-to-end with no surface alternation — the whole page is one continuous sheet
- Center-aligned hero with `{typography.display-xl}` SF Pro Rounded headline, no eyebrow, no subhead beyond a small "Power OpenClaw with Ollama" line under the llama
- Pill geometry everywhere: every button and pill input is `{rounded.full}`; cards use `{rounded.lg}`; nothing is sharp-cornered except section dividers
- Single-color CTA system: pure black `{colors.primary}` pills carry every action; "Get Pro" / "Get Max" inside pricing cards are the only variations
- Inline `curl` install snippet rendered as a pill with `{typography.code-md}` — the most signature element, sitting directly under the hero headline
- Terminal-mockup card with macOS traffic-light dots and inline `ollama launch openclaw` example — the home page's only "product preview"
- Inverted dark `{component.pricing-card-dark}` for the highest-tier "Max" plan, breaking the flat-white rhythm exactly once per page

### Colors

> **Source pages:** `/` (home) and `/pricing`. The chrome palette is identical across both — only content changes.

#### Brand & Accent
- **Pure Black** (`{colors.primary}` — `#000000`): the brand. Every primary CTA, every black pill, every link in the nav, and every solid icon. There is no other "brand color."
- **Ink Deep** (`{colors.ink-deep}` — `#090909`): pressed-state black for the primary pill — a single notch below pure.

#### Surface
- **Canvas** (`{colors.canvas}` — `#ffffff`): the page itself. Nearly every surface in the system.
- **Soft Surface** (`{colors.surface-soft}` — `#fafafa`): install-snippet pill background, search pill, secondary chip backgrounds, alternating row fill where one is needed.
- **Surface Dark** (`{colors.surface-dark}` — `#171717`): the dark "Max" pricing card and dark CTA strips. The single inverted surface in the system.
- **Hairline** (`{colors.hairline}` — `#e5e5e5`): 1px card border, divider line above footer, divider between FAQ rows.
- **Hairline Strong** (`{colors.hairline-strong}` — `#d4d4d4`): rare slightly stronger divider where extra separation is needed (e.g., between unrelated FAQ groups).

#### Text
- **Ink** (`{colors.ink}` — `#000000`): all headlines, primary nav links, button text on light surfaces, prices on pricing cards.
- **Charcoal** (`{colors.charcoal}` — `#525252`): list-item text and disabled-state secondary copy.
- **Body** (`{colors.body}` — `#737373`): default body color for paragraph copy, FAQ answers, footer link text — the system's most-used text color after pure black.
- **Mute** (`{colors.mute}` — `#a3a3a3`): caption text, command-line "comment" gray inside terminal mockups, lowest-emphasis utility text.
- **On Dark** (`{colors.on-dark}` — `#ffffff`): primary text on `{colors.surface-dark}`.
- **On Dark Mute** (`{colors.on-dark-mute}` — `rgba(255,255,255,0.7)`): secondary copy inside the dark "Max" pricing card.

#### Semantic
The system has effectively no error/success/warning palette in its public marketing surfaces — there are no validation states, no destructive flows, no banners. The only "semantic" colors are the macOS terminal traffic lights inside the terminal mockup:

- **Terminal Red** (`{colors.terminal-red}` — `#ff5f56`): close-window dot.
- **Terminal Yellow** (`{colors.terminal-yellow}` — `#ffbd2e`): minimize dot.
- **Terminal Green** (`{colors.terminal-green}` — `#27c93f`): zoom dot.

These appear only inside `{component.terminal-card}` and have no other use.

#### Focus
- **Focus Ring** (`{colors.focus-ring}` — `rgba(59,130,246,0.5)`): translucent blue browser-default focus ring around interactive elements. The only blue in the system.

### Typography

#### Font Family
- **SF Pro Rounded** (display headings) — Apple's rounded geometric sans, used at weights 500 and 600 for headlines from `{typography.display-xl}` (36px) down to `{typography.heading-lg}` (24px). Falls back to `system-ui` → `-apple-system`.
- **ui-sans-serif** (body, links, buttons, captions) — the operating system's default sans-serif. Carries every non-display text role at 12–20px. Falls back through `system-ui` and platform emoji families.
- **ui-monospace** (code, install snippet, command tags) — the OS default monospace. Used inside the terminal mockup, the inline `curl` install pill, and any inline `<code>` formatting. Falls back to SFMono-Regular → Menlo → Monaco → Consolas.

The pairing of SF Pro Rounded display + system sans body + system mono code is intentionally "stock Apple" — the design decision is to not have a typography decision. Branded display faces would compete with the system's documentation feel.

#### Hierarchy

| Token | Size | Weight | Line Height | Letter Spacing | Use |
|---|---|---|---|---|---|
| `{typography.display-xl}` | 36px | 500 | 1.11 | 0 | Hero headline ("The easiest way to build with open models") |
| `{typography.display-lg}` | 30px | 500 | 1.2 | 0 | Major section headlines ("Pricing", "Frequently asked questions") |
| `{typography.heading-lg}` | 24px | 600 | 1.33 | 0 | Section subheading inside body ("Automate your work", "Start local. Scale cloud.") |
| `{typography.heading-md}` | 20px | 500 | 1.4 | 0 | Pricing tier name ("Free", "Pro", "Max"), card title |
| `{typography.heading-sm}` | 18px | 500 | 1.56 | 0 | FAQ question label, in-card subtitle |
| `{typography.body-md}` | 16px | 400 | 1.5 | 0 | Default body, FAQ answers, paragraph copy |
| `{typography.body-strong}` | 16px | 500 | 1.5 | 0 | Inline emphasis, primary-nav link |
| `{typography.body-sm}` | 14px | 400 | 1.43 | 0 | Feature bullet ("Access larger models on data-center-grade hardware"), footer link |
| `{typography.body-sm-strong}` | 14px | 500 | 1.43 | 0 | Button label, pricing-card eyebrow ("Solve harder tasks, faster") |
| `{typography.caption-sm}` | 12px | 400 | 1.33 | 0 | Footer copyright row, smallest meta text |
| `{typography.code-md}` | 16px | 400 | 1.5 | 0 | Install-snippet `curl` line, in-terminal command |
| `{typography.code-sm}` | 14px | 400 | 1.43 | 0 | Terminal output line, inline `<code>` chips |
| `{typography.button-md}` | 14px | 500 | 1 | 0 | Every button label across the system |

#### Principles
The typography is built for legibility at small sizes on a flat-white canvas. SF Pro Rounded's softened terminals on the heading face do almost all of the brand expression; everything below 20px collapses into the operating system's default sans, which renders identically to the way docs.ollama.com and the Ollama CLI's own help text would appear in a terminal. There is almost no letter-spacing variation, no display-only weights, no italic, and the heading-to-body ratio compresses tightly (36 → 30 → 24 → 20 → 16) so the page reads as a single readable column rather than a marketing pyramid.

#### Note on Font Substitutes
SF Pro Rounded is Apple-licensed and ships only on macOS/iOS. On other systems it falls back to `system-ui` (Segoe UI / Roboto / DejaVu Sans depending on platform) — Ollama explicitly accepts that the heading face will look slightly different on Windows/Linux. The closest open-source substitute is **Nunito** (rounded geometric sans, weights 500/600). For the body face, **Inter** is a near-perfect match for `system-ui` rendered metrics. For code, **JetBrains Mono** or **Fira Code** are the canonical open-source substitutes for `ui-monospace`.

### Layout

#### Spacing System
- **Base unit:** 8px (with finer 2/4/6px steps available for tight inline gaps)
- **Tokens (front matter):** `{spacing.xxs}` (2px) · `{spacing.xs}` (4px) · `{spacing.sm}` (8px) · `{spacing.md}` (12px) · `{spacing.lg}` (16px) · `{spacing.xl}` (24px) · `{spacing.xxl}` (32px) · `{spacing.section}` (88px)
- **Universal section rhythm:** every page uses `{spacing.section}` (88px) as the vertical gap between major content blocks (hero → automate → start local/scale cloud → your data stays yours → get-started footer call). This is the single largest spacing token in the system and it is used liberally.
- **Card internal padding:** pricing cards sit at `{spacing.xxl}` (32px) all around; FAQ rows use `{spacing.lg}` (16px) vertical with no horizontal padding.

#### Grid & Container
- **Max width:** ~720px content column on the home page (the whole page is laid out as a single narrow reading column with optional 2-column splits inside specific sections).
- **Pricing grid:** 3-up cards at desktop with a max content width of ~960px; collapses to 1-up below 768px.
- **Automate-your-work split:** desktop 50/50 left-text/right-terminal-mockup; mobile stacks vertical with the terminal below the text.
- **FAQ:** single-column stacked rows, full-width within the 720px content column.
- **Footer:** single-row of small body-sm links, center-aligned at desktop, wrapping to two rows on narrow screens.

#### Whitespace Philosophy
Whitespace is the entire layout. Sections are separated by 88px of plain white air, never by decorative dividers, never by colored bands. Inside a section, content sits in a tight reading column with no decorative columns, callout boxes, or lifted cards. The site treats the page as a long-form Markdown document, and the air between sections is the equivalent of a blank line in Markdown source.

### Elevation & Depth

| Level | Treatment | Use |
|---|---|---|
| 0 — Flat | No border, no shadow | Hero, automate-your-work, your-data-stays-yours, footer — the dominant treatment across the page |
| 1 — Hairline border | 1px solid `{colors.hairline}` | Pricing cards, FAQ row dividers, terminal mockup card |
| 2 — Inverted dark | `{colors.surface-dark}` fill | Dark "Max" pricing card and dark CTA strip — the system's only "elevated" surfaces use color, not shadow |

The system has no drop-shadow elevation at all. Nothing lifts, nothing floats, nothing layers. The only depth cue beyond hairline borders is the single dark surface used on the highest-tier pricing card to draw attention to it.

#### Decorative Depth
The site has effectively zero decorative depth in the traditional sense. The "depth" comes entirely from two recurring devices:
- **The hand-drawn llama mascot** — appearing once at the top of the hero, once at the top of each pricing card, and once next to the lock icon in the "Your data stays yours" section. It is the only illustration in the system.
- **A single line-drawn lock icon** — used in the data-privacy section. Stroke-only, no fill, drawn in `{colors.ink}`.

### Shapes

#### Border Radius Scale

| Token | Value | Use |
|---|---|---|
| `{rounded.none}` | 0px | Nav, footer, FAQ row dividers — flat structural lines |
| `{rounded.sm}` | 6px | Inline code chips, command tags |
| `{rounded.md}` | 8px | Rare medium-radius surfaces (e.g., dropdown panels) |
| `{rounded.lg}` | 12px | Pricing cards, terminal mockup card |
| `{rounded.full}` | 9999px | Every button, every pill input, install-snippet pill, search pill, traffic-light dots |

The dominant shape vocabulary is just two values: pills (`{rounded.full}`) for everything interactive and 12px (`{rounded.lg}`) for the few cards in the system. There are no medium-radius "soft cards" — surfaces are either pills or rectangles with corners large enough to read as deliberately soft.

#### Photography Geometry
There is no photography. The only image-like elements are:
- **The llama mascot** — a hand-drawn line illustration, ~80–120px on the hero, ~32–48px when it appears as a pricing-card eyebrow icon.
- **The lock icon** — single stroke line drawing in the privacy section.
- **macOS traffic-light dots** — three filled circles at 12px (`{rounded.full}`) inside the terminal mockup card.

### Components

> **No hover states documented** per system policy. Each spec covers Default and Active/Pressed only.

#### Buttons

**`button-primary`** — the universal Ollama CTA
- Background `{colors.primary}`, text `{colors.on-primary}`, type `{typography.button-md}`, padding `8px 20px`, height `36px`, rounded `{rounded.full}`.
- Used for "Download" (top nav), "Sign in" (top nav, paired with Download), "Create account", "Get Pro", "Get Max" — every primary action in the system.
- Pressed state lives in `button-primary-active` — background drops to `{colors.ink-deep}`.

**`button-secondary`** — outline alternative on light canvas
- Background `{colors.canvas}`, text `{colors.ink}`, 1px solid `{colors.hairline-strong}`, type `{typography.button-md}`, padding `8px 20px`, height `36px`, rounded `{rounded.full}`.
- Used as a secondary affordance — e.g., the "Sign in" pill in the top nav when paired with the black "Download" pill, "See more apps →" arrow link in compact form.

**`button-pill-on-dark`** — white pill on dark surface
- Background `{colors.canvas}`, text `{colors.ink}`, type `{typography.button-md}`, rounded `{rounded.full}`.
- Sits inside the dark "Max" pricing card as the "Get Max" CTA — inverts the standard primary so the dark card itself becomes the visual anchor and the white pill reads as the CTA.

**`button-disabled`**
- Background `{colors.surface-soft}`, text `{colors.mute}`, rounded `{rounded.full}` — flat soft gray.

#### Inputs & Forms

**`search-pill`** + **`search-pill-focused`**
- Default: background `{colors.surface-soft}`, text `{colors.ink}`, type `{typography.body-sm}`, padding `8px 16px`, height `36px`, rounded `{rounded.full}`. Anchored in the center of the primary nav with a small magnifier icon prefix and "Search models" placeholder.
- Focused: background flips to `{colors.canvas}` and the browser-default `{colors.focus-ring}` translucent blue ring appears.

**`text-input`** + **`text-input-focused`**
- Default: background `{colors.canvas}`, 1px solid `{colors.hairline}`, type `{typography.body-md}`, padding `8px 16px`, height `40px`, rounded `{rounded.full}`.
- Focused: 1px ink border + browser-default focus ring.

**`install-snippet`** — the signature install pill
- Background `{colors.surface-soft}`, text `{colors.ink}` rendered in `{typography.code-md}`, padding `12px 20px`, height `48px`, rounded `{rounded.full}`.
- Contains the literal `curl -fsSL https://ollama.com/install.sh | sh` install command with a small copy-icon at the right edge. Sits directly below the hero headline as the page's most prominent "CTA."

**`command-tag`** — small inline command chip
- Background `{colors.surface-soft}`, text `{colors.ink}` in `{typography.code-sm}`, padding `6px 12px`, rounded `{rounded.full}`.
- Used inside the "Automate your work" section for the `ollama launch openclaw` example chip and similar inline-command demos.

#### Cards & Containers

**`terminal-card`** — the home page's only "product preview"
- Container: background `{colors.canvas}`, 1px solid `{colors.hairline}`, padding `{spacing.lg}` (16px), rounded `{rounded.lg}`.
- Header: three `{component.terminal-traffic-lights}` dots (red/yellow/green at 12px) anchored to the top-left of the card.
- Body: terminal output rendered in `{typography.code-sm}` with comments in `{colors.mute}` and active commands in `{colors.ink}`.

**`terminal-traffic-lights`**
- Three 12px filled circles at `{rounded.full}`: `{colors.terminal-red}`, `{colors.terminal-yellow}`, `{colors.terminal-green}`. Sits as a row of three with `{spacing.xs}` gaps between dots inside the terminal card header.

**`pricing-card`** — Free / Pro tiers
- Container: background `{colors.canvas}`, 1px solid `{colors.hairline}`, padding `{spacing.xxl}` (32px), rounded `{rounded.lg}`.
- Layout: small llama mascot icon (~32px) at top, tier name in `{typography.heading-md}`, one-line tier description, large price in `{typography.display-lg}` (`$0` / `$20`), single `{component.button-primary}` CTA, divider, `{typography.body-sm-strong}` "Everything in Free, plus:" header, list of `{component.feature-bullet}` rows.

**`pricing-card-dark`** — Max tier (inverted)
- Identical layout to `pricing-card` but with `{colors.surface-dark}` background, `{colors.on-dark}` text, `{colors.on-dark-mute}` secondary text, and `{component.button-pill-on-dark}` CTA. The inversion is the system's single "look here" cue.

**`feature-bullet`** — pricing card list item
- Inline `✓` checkmark at `{colors.ink}` followed by `{typography.body-sm}` text in `{colors.charcoal}`. No background, no border, just stacked rows with `{spacing.sm}` between them.

**`faq-row`** — `/pricing` FAQ entry
- Container: background `{colors.canvas}`, padding `16px 0`, 1px bottom border `{colors.hairline}`.
- Question: `{typography.heading-sm}` (18px / 500) in `{colors.ink}`.
- Answer: `{typography.body-md}` (16px / 400) in `{colors.body}`, sitting directly below the question with `{spacing.xs}` gap. Always expanded — no accordion collapse.

**`cta-strip-dark`** — rare dark CTA band
- Background `{colors.surface-dark}`, text `{colors.on-dark}` in `{typography.heading-lg}`, padding `24px 32px`, rounded `{rounded.lg}`. Used sparingly between sections.

#### Inline

**`link-inline`** — body-prose anchor link
- `{colors.ink}` text with underline. Default decoration is `text-decoration: underline`.

**`link-mute`** — secondary anchor in long-form prose
- `{colors.body}` text with underline appearing on default — used in FAQ answers ("see [hello@ollama.com](mailto:)") and footer.

#### Navigation

**`primary-nav`**
- Background `{colors.canvas}`, text `{colors.ink}`, height 56px, type `{typography.body-sm-strong}`, rounded `{rounded.none}`.
- Layout (desktop): llama icon (left) followed by "Models · Docs · Pricing" text links, centered `{component.search-pill}`, and a right cluster of "Sign in" + black `{component.button-primary}` "Download".

**Top Nav (Mobile)**
- Llama icon at left, hamburger drawer trigger at right. Search pill expands to full-width when triggered. The drawer lists "Models · Docs · Pricing · Sign in · Download" stacked vertically with `{spacing.lg}` row gaps.

#### Footer

**`footer-section`**
- Background `{colors.canvas}`, 1px top border `{colors.hairline}`, padding `32px 24px`, type `{typography.caption-sm}` `{colors.body}`.
- Single horizontal row of small links: "Download · Blog · Docs · GitHub · Discord · X · Contact · Privacy · Terms" + a "© 2026 Ollama" copyright at the right edge. Wraps to two rows on narrow screens.

### Do's and Don'ts

#### Do
- Treat the page like a Markdown document: single reading column, plenty of `{spacing.section}` air between sections, no decorative dividers.
- Use `{component.button-primary}` (black pill) for every primary action. There is no green, no blue, no brand-tinted CTA.
- Default to `{rounded.full}` for any interactive element. Cards get `{rounded.lg}` (12px) and that is the only exception.
- Use `{typography.display-xl}` SF Pro Rounded for the hero headline and `{typography.body-md}` system sans for everything else. Avoid intermediate display sizes.
- Reserve `{component.pricing-card-dark}` (the inverted dark surface) for exactly one "look here" moment per page — never use it twice.
- Render install commands and CLI examples inside `{component.install-snippet}` or `{component.terminal-card}` with `{typography.code-md}` / `{typography.code-sm}`. Code is a first-class component.
- Keep the llama mascot the only illustration in the system. It is the brand.

#### Don't
- Don't introduce gradients, drop shadows, or atmospheric backgrounds. The canvas is pure `{colors.canvas}`.
- Don't add brand colors. The system is `{colors.primary}` (black) on `{colors.canvas}` (white) with `{colors.body}` (gray) text. That is it.
- Don't soften pills or sharpen cards — pills stay `{rounded.full}`, cards stay `{rounded.lg}`. Don't introduce `{rounded.md}` for buttons or `{rounded.full}` for cards.
- Don't lift cards with shadows. Use a 1px `{colors.hairline}` border or invert to `{colors.surface-dark}` — those are the only two card treatments.
- Don't replace `ui-sans-serif` with a branded display body face. The system relies on `system-ui` rendering to feel native.
- Don't fill long-form pages with marketing chrome. FAQ answers stay in `{colors.body}` body-md prose with no decorative containers.

### Responsive Behavior

#### Breakpoints

| Name | Width | Key Changes |
|---|---|---|
| desktop-large | 1280px+ | Default desktop — 720px content column, 3-up pricing grid |
| desktop | 1024px | Same layout; nav remains horizontal |
| tablet | 850px | Pricing collapses from 3-up to 2-up + 1; nav search pill compresses |
| tablet-narrow | 768px | Pricing collapses to 1-up stacked; primary nav becomes hamburger |
| mobile | 640px | Hero headline drops from `{typography.display-xl}` (36px) to ~28px; install-snippet wraps; section padding tightens |

#### Touch Targets
All interactive elements meet WCAG AA at the 36–40px height range. `{component.button-primary}` and `{component.button-secondary}` sit at 36px height with 20px horizontal padding, giving an effective tappable area of ~36×80px which exceeds the 44×44px AAA threshold via the inline padding. `{component.text-input}` sits at 40px. `{component.search-pill}` sits at 36px height with 16px padding. Footer links use `{typography.caption-sm}` (12px) but receive ~12px line-height + ~8px vertical padding for a tappable row of ~32–36px.

#### Collapsing Strategy
- **Primary nav:** desktop horizontal → tablet-narrow hamburger drawer at 768px. The black "Download" CTA stays visible at all widths; it never collapses into the menu.
- **Search pill:** desktop fixed width ~360px → tablet compressed to ~240px → mobile collapses to icon-only with a full-width overlay on tap.
- **Pricing grid:** 3-up → 2+1 → 1-up stacked at 850, 768, and below. The dark "Max" card stays in its inverted treatment at every breakpoint.
- **Automate-your-work split:** desktop 50/50 → tablet stacks vertical with text above terminal mockup.
- **Hero headline:** `{typography.display-xl}` (36px) at desktop, scaling to ~28px at mobile with line-height holding at ~1.15.
- **Section spacing:** `{spacing.section}` (88px) desktop → 64px tablet → 48px mobile.
- **Install-snippet pill:** wraps `curl` text to a second line on narrow screens rather than truncating; the copy-icon stays anchored to the right edge.

#### Image Behavior
The only image asset is the llama mascot (raster PNG at multiple resolutions: 16/32/48/64/180/192/512px). It is rendered at fixed pixel sizes on the hero and pricing cards rather than scaling responsively — the brand asset is treated like a logo, not a hero image.

### Iteration Guide

1. Focus on ONE component at a time. Pull its YAML entry from the front matter and verify every property resolves.
2. Reference component names and tokens directly (`{colors.primary}`, `{component.button-primary-active}`, `{rounded.full}`) — do not paraphrase.
3. Run `npx @google/design.md lint DESIGN.md` after edits — `broken-ref`, `contrast-ratio`, and `orphaned-tokens` warnings flag issues automatically.
4. Add new variants as separate component entries (`-active`, `-disabled`, `-focused`) — do not bury them inside prose.
5. Default body to `{typography.body-md}`; reach for `{typography.body-sm}` for footer/utility text; reserve `{typography.display-xl}` strictly for the page-top headline.
6. Keep `{colors.primary}` scarce per viewport — there should be at most one black pill per fold (counting nav, hero CTA, and pricing-card CTA together). The design's restraint is the design.
7. When introducing a new component, ask whether it can be expressed with the existing pill + flat-card + terminal-mockup vocabulary before adding new tokens. The system's strength is that it almost never needs new ones.

### Known Gaps

- **Mobile screenshots not captured** — responsive behavior synthesizes Ollama's known mobile pattern (hamburger drawer, 1-up pricing stack, install-snippet wrap) from desktop evidence and the extracted breakpoint stack.
- **Hover states not documented** by system policy.
- **Form field styling** beyond search and install-snippet is not present in the captured surfaces — there is no visible long-form form on the home or pricing pages.
- **Authenticated chrome** (account dropdown, billing settings, model dashboard) not in the captured pages.
- **Models / Docs pages** not in the captured set — those surfaces likely add a sidebar and a docs typography tier that this document does not describe.
