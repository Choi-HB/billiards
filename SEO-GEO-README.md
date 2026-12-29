# CueMaster (당구 사이트) 한국어 전용 SEO · GEO 개선 및 AdSense 심사 점검 — 2026-12-19

대상: `Choi-HB/billiards` → 라이브 `https://billiards-efv.pages.dev/`

이번 개정의 원칙은 **한국어 전용(Korean-only)** 입니다. 이전 작업에서 추가된 다국어(i18n) 코드·라우팅·메타데이터는 모두 제거하고, 한국어 SEO/GEO 개선(메타데이터, JSON-LD, 크롤러용 사전 렌더링 `#root`, `llms.txt`, `robots.txt`, 한국어 전용 `sitemap.xml`, `og-image-cuemaster`, 한눈에 보기·FAQ 확장 섹션)은 그대로 유지했습니다.

> **AdSense·인증 파일 보존**: `public/ads.txt`, `public/google488ff891c0ae2975.html`, `public/naver9ddb9598e4ab31fcb3b5d07c6f7ec56e.html`, `public/BingSiteAuth.xml`, `public/assets/aistudio/*`, 기존 `og-image.png`, `og-image.svg`, `online-image.png`, `{2BEF8B6B-03B4-4CFF-92CC-50C1D738D1CA}.png`는 원본 ZIP과 SHA-256 바이트 동일합니다. `index.html`의 AdSense 스크립트와 `ads.txt` 판매자 ID(`pub-8987431890843095`)도 변경하지 않았습니다.

## 1. 한국어 전용 정리 (i18n 제거)

### 삭제한 파일
- `src/i18n.tsx`
- `src/i18n/en.ts`, `src/i18n/ja.ts`, `src/i18n/zh.ts`
- `src/i18n/guideCopy.ts`, `src/i18n/legalCopy.ts`, `src/i18n/theoryCopy.ts`
- `src/components/LanguageSwitcher.tsx`

### 한국어 원본으로 되돌린 파일
- `src/main.tsx` — `I18nProvider` 제거
- `src/App.tsx` — `useI18n`, `RichText`, `LanguageSwitcher` 제거, 한국어 UI 원본 복원 (해시 라우팅·법적 페이지·실전 가이드 구조는 유지)
- `src/components/BilliardsTable.tsx` — `translate`/`useI18n` 제거, 한국어 UI 복원
- `src/components/LegalPages.tsx` — 한국어 정적 컴포넌트 복원 후 AdSense 보완 사항 반영(아래 3장)
- `src/components/TheorySection.tsx` — 한국어 정적 컴포넌트 복원 후 `#theory-guide` 앵커 유지

### 한국어 전용으로 유지·보완한 파일
- `src/components/GameGuideSection.tsx` — 다국어 데이터 의존 제거, 한국어 데이터로 `CueMaster 한눈에 보기`(5개 항목)와 `자주 묻는 질문 (FAQ)`(6문항) 확장 섹션 및 `#guide`, `#guide-strategies`, `#glance`, `#faq` 앵커 유지
- `index.html` — 다국어 `hreflang`, `?lang=` 링크, `og:locale:alternate`, `inLanguage` 배열, "4개 언어" 문구 제거. 한국어 메타데이터·JSON-LD·사전 렌더링 콘텐츠는 유지
- `public/sitemap.xml` — 한국어 루트 URL 1개, `lastmod 2026-12-19`, `xhtml:link`/`hreflang` 제거
- `public/llms.txt` — 지원 언어를 `한국어`로 정리, 언어별 쿼리 URL 및 다국어 표기 제거
- `public/og-image-cuemaster.svg` / `.png` — 하단 문구를 한국어 전용으로 수정하고 1200×630 PNG 재생성

> 저장소에 이전 i18n 파일이 이미 반영되어 있다면 `src/i18n.tsx`, `src/i18n/` 폴더, `src/components/LanguageSwitcher.tsx`를 삭제해야 합니다. 이 ZIP에는 한국어 전용 `src/main.tsx`, `src/App.tsx`, `src/components/BilliardsTable.tsx`도 포함되어 있어, 기존 i18n 버전 위에 덮어쓰는 경우에도 참조가 완전히 끊깁니다.

## 2. 유지한 한국어 SEO · GEO 개선

### 메타데이터 (`index.html`)
- `<title>` / `og:title` / `twitter:title`: `CueMaster — 무료 3구·4구·포켓볼 당구 게임 & 쓰리쿠션 시스템 배우기`
- `<meta name="description">`: 무료·브라우저 실행·3종목(3구/4구/포켓볼)·AI 대결·쓰리쿠션 시스템·당점·분리각 키워드 반영
- `keywords` 확장 (3쿠션, 캐롬, 에이트볼, 무료 당구 게임, 노잉글리시 30, 90도 분리각, 당점, 스핀 등)
- `robots`: `index, follow, max-image-preview:large`
- `google-adsense-account`: `ca-pub-8987431890843095`
- `canonical`: `https://billiards-efv.pages.dev/` (한국어 단일 URL)
- Open Graph/Twitter: `og:locale=ko_KR`, `og:image=og-image-cuemaster.png`(1200×630), `og:image:alt`, `og:image:type`, `twitter:image:alt`
- 다국어 `hreflang`·`og:locale:alternate`는 사용하지 않음

### 구조화 데이터 (JSON-LD `@graph`)
- `WebSite` — `inLanguage: "ko"`, `Organization` 참조
- `Organization` — CueMaster Team, 1200×630 로고 (공개 이메일 없음 — 문의는 `/contact/` 문의 양식)
- `WebApplication` — `GameApplication` + `EducationalApplication`, 무료(0 KRW), `inLanguage: "ko"`, `featureList`(모바일 지원 포함), `screenshot`
- `Article` — 당구 이론 & 쓰리쿠션 시스템 가이드 (`#guide`, `dateModified: 2026-12-19`)
- `HowTo` — 게임 조작 방법 3단계 (화면 문구와 동일)
- `FAQPage` — 화면 FAQ 6문항과 질문/답변 문구 완전 일치 (`inLanguage: "ko"`)

### 크롤러·AdSense 검증 봇용 사전 렌더링 콘텐츠 (`#root`)
- `#root` 안에 React 마운트 전부터 한국어 편집 콘텐츠를 정적으로 제공합니다.
  - 사이트 소개 및 `CueMaster 한눈에 보기`(무료·회원가입 없음, 설치 불필요, 3종목, AI 매치, 이론 교재, 모바일 지원)
  - `1. 당구 경기 종목별 정식 규칙` (3구·4구·포켓볼)
  - `2. 쓰리쿠션 필수 공식: 파이브 앤 하프 시스템`
  - `3. 당구공 충돌 물리학과 당점(Spin)의 역학`
  - `4. 게임 조작 방법`
  - `5. 자주 묻는 질문 (FAQ)` 6문항
  - `6. 구글 애드센스 정책 준수 및 개인정보 보호 고지` — Google LLC 쿠키 고지, Google 광고 설정·aboutads.info·개인정보처리방침·이용약관 링크
- 정적 사전 렌더링 텍스트만으로 한국어 1,590자 / 635 토큰 이상이며, React 마운트 후에는 이론 교재 5개 탭, 실전 가이드·한눈에 보기·FAQ, 대시보드, 법적 페이지가 추가로 렌더링됩니다.
- React 마운트 후에도 `/#about`, `/#contact`, `/#terms`, `/#policy` 해시 라우트와 푸터 링크가 모두 동작합니다.

### `public/robots.txt`
- 기존 `*`, `Yeti`, `Googlebot` 허용 유지
- `Mediapartners-Google`, `AdsBot-Google` 명시 허용 추가 (AdSense/광고 크롤러)
- `Bingbot` 및 AI 검색/답변 엔진(`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-Web`, `PerplexityBot`, `Google-Extended`, `Applebot`, `Applebot-Extended`, `CCBot`) 허용
- `Sitemap: https://billiards-efv.pages.dev/sitemap.xml` 유지

### `public/sitemap.xml`
- 한국어 루트 URL 1개만 등록: `https://billiards-efv.pages.dev/`
- `lastmod 2026-12-19`, `changefreq daily`, `priority 1.0`
- `xhtml:link`/`hreflang` 없음

### `public/llms.txt` (GEO)
- CueMaster 정의·사이트 정보·주요 기능·종목별 규칙 요약·쓰리쿠션 3대 시스템 공식·충돌 물리학/당점·FAQ·섹션 앵커·인용 시 참고사항을 한국어로 구조화
- 지원 언어: 한국어. 언어별 쿼리 URL 없음

## 3. Google AdSense 승인 준비도 점검 결과

### 확인되어 이미 충족된 항목
| 점검 항목 | 결과 | 근거 |
| --- | --- | --- |
| `ads.txt` | 충족 | `public/ads.txt` = `google.com, pub-8987431890843095, DIRECT, f08c47fec0942fa0` (원본과 바이트 동일). 빌드 산출물 `dist/ads.txt`에도 포함, 라이브 `https://billiards-efv.pages.dev/ads.txt` 200 확인 |
| AdSense 스크립트 | 충족 | `index.html` `<head>`에 `pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8987431890843095` async 로드 |
| 사이트 소유 확인 메타 | 충족 | `<meta name="google-adsense-account" content="ca-pub-8987431890843095">` |
| 판매자 ID 일치 | 충족 | 스크립트 `ca-pub-8987431890843095` = `ads.txt` `pub-8987431890843095` |
| 개인정보처리방침 | 충족 | `/#policy` — Google AdSense·제3자 쿠키 고지, 맞춤 광고 비활성화 링크(Google Ads Settings, aboutads.info), 브라우저 쿠키 제어, 수집 항목, 보유·파기, 책임자·문의 페이지(`/contact/`) |
| 이용약관 | 충족 | `/#terms` — 목적, 정의, 서비스 제공·변경, 이용자 의무, 면책조항 |
| 서비스 소개 | 충족 | `/#about` — 개발 목적, 물리 엔진·AI 매치·이론 교재 설명, 콘텐츠 품질 관리·피드백 |
| 문의하기 | 충족 | `/#contact` — 문의 양식(Formspree `mkopwvag`), 답변 소요 시간, 문의 접수 안내 (공개 이메일 없음) |
| 법적 페이지 접근성 | 충족 | 정적 사전 렌더링 푸터와 React 푸터 모두 `서비스 소개`, `문의하기`, `이용약관`, `개인정보처리방침` 링크 제공 |
| 독자적 한국어 콘텐츠 | 충족 | 정적 `#root` 6개 섹션(1,590자/635 토큰) + React의 이론 교재 5개 탭·실전 가이드·FAQ·게임 시뮬레이터. 회원가입/로그인 없이 동작하는 기능성 웹앱 |
| 금지 콘텐츠·오해 유발 콘텐츠 | 발견 없음 | 도박·성인·불법·저작권 침해·허위 보증·강제 다운로드·자동 생성 스팸 없음. 무료 교육·시뮬레이터 사이트 |
| 광고 크롤러 접근 | 충족 | `robots.txt`에서 `Mediapartners-Google`, `AdsBot-Google` 명시 허용 |
| 광고 슬롯/테스트 광고 | 문제 없음 | 미사용 `AdSenseBanner.tsx`는 번들에 포함되지 않으며, `index.html`에는 Auto Ads 스크립트만 있고 가짜·테스트 `data-ad-slot`을 렌더링하지 않음 |

### 이번 점검에서 발견해 수정한 부족 사항
1. **한국어 전용 정합성** — 이전 i18n 작업 때문에 `index.html`·`sitemap.xml`·`llms.txt`·OG 이미지에 4개 언어 안내와 `?lang=` 링크가 남아 있었습니다. 다국어 신호와 중복 URL을 제거해 한국어 단일 사이트로 정리했습니다.
2. **개인정보처리방침 표현·제3자 처리 고지** — "CueMaster AI 서비스", "회사는" 같은 불명확한 표현을 "CueMaster 서비스", "운영자는"으로 바로잡고, 문의 폼이 외부 폼 전송 서비스 Formspree를 통해 전달된다는 점을 명시했습니다. 방침 개정일을 `2026-12-19`로 갱신했습니다.
3. **이용약관과 광고 게재의 상충 표현** — 약관 제3조의 "비상업적/교육적 목적" 문구가 광고 게재와 상충할 수 있어 "교육 목적의 무료 서비스이며, 운영 비용 충당을 위해 Google AdSense 광고가 게재될 수 있다"로 수정했습니다.
4. **정적 AdSense 고지의 링크 부족** — 사전 렌더링된 `6. 구글 애드센스 정책 준수` 섹션에 Google 광고 설정, aboutads.info, `/#policy`, `/#terms` 직접 링크를 추가했습니다.
5. **광고 크롤러 명시 허용** — `robots.txt`에 `Mediapartners-Google`, `AdsBot-Google`을 명시적으로 허용했습니다.
6. **문의 폼 접근성** — 모든 입력에 `id`/`htmlFor`, `autocomplete`, `aria-label`을 추가했습니다.

### 남은 운영 측 확인 사항 (코드로 해결되지 않는 항목)
- 수정본을 배포한 뒤 AdSense 계정에서 **사이트 재검토 요청**을 진행하고, `ads.txt` 상태가 "승인됨"으로 표시되는지 확인하세요.
- EEA·영국·스위스 사용자에게 광고를 게재할 계획이라면 AdSense의 **동의 관리 플랫폼(Google 인증 CMP)** 설정을 활성화해야 합니다. (AdSense 대시보드 > 개인정보 보호 및 메시지)
- Google Search Console / Naver Search Advisor / Bing Webmaster의 소유 확인 파일은 그대로 보존되어 있으므로 배포 후 각 도구에서 사이트맵과 색인 상태를 확인하면 됩니다.
- AdSense 승인은 기술 요건 충족과 별개로 Google의 콘텐츠·정책 수동 검토 결과에 달려 있으므로 승인을 보장할 수는 없습니다. 다만 기술·정책 준비도는 높은 편입니다.

## 4. 검증 결과
- `npx tsc --noEmit`: 오류 0
- `npm run build` (Vite 6.4.2): 성공
  - `dist/index.html` 24.68 kB (gzip 6.31 kB)
  - JS 577.72 kB (gzip 174.02 kB), CSS 76.62 kB (gzip 12.34 kB)
- 정적 검증 85개 항목 전부 통과:
  - JSON-LD 6개 타입, `inLanguage: ko`, FAQ 6문항이 정적 `#root`와 완전 일치, HowTo 3단계
  - `hreflang`/`?lang=`/`og:locale:alternate`/`4개 언어`/`简体中文` 제거 확인 (`index.html`, `sitemap.xml`, `llms.txt`, `src`)
  - AdSense 스크립트·메타·`ads.txt` 일치, `Mediapartners-Google`/`AdsBot-Google` 허용
  - `sitemap.xml` 단일 URL·`lastmod 2026-12-19`, `llms.txt` 한국어 전용
  - `dist` 내 AdSense·인증·OG·robots·sitemap·llms 파일 존재
  - `ads.txt`, 구글/네이버/Bing 인증 파일, 기존 PNG·SVG 파일이 원본 ZIP과 SHA-256 동일
  - i18n 파일·참조 제거, `#glance`/`#faq`/`#theory-guide` 앵커 유지
  - OG PNG 1200×630 확인
- jsdom 런타임 스모크 테스트 33개 항목 통과, 런타임 JS 오류 0 / 콘솔 오류 0:
  - 초기 렌더링에서 `#guide`, `#glance`, FAQ 6문항 확인, 언어 선택기 없음, `html lang=ko`
  - 8개 모드(`practice`, `dashboard`, `theory`, `aimatch`, `about`, `contact`, `terms`, `policy`) 렌더링
  - 이론 교재 5개 탭 전환, 실전 연습/AI 매치에서 3구·4구·포켓볼 전환
  - 푸터 법적 링크 4개 확인, `?lang=` 미사용 확인

## 5. ZIP 구성
`billiards-seo-geo.zip`에는 아래 파일만 포함합니다. (`node_modules`, `dist`, 기존 대용량·구형 이미지 제외)

- `index.html`
- `SEO-GEO-README.md`
- `public/robots.txt`
- `public/sitemap.xml`
- `public/llms.txt`
- `public/og-image-cuemaster.png`
- `public/og-image-cuemaster.svg`
- `src/main.tsx`
- `src/App.tsx`
- `src/components/BilliardsTable.tsx`
- `src/components/GameGuideSection.tsx`
- `src/components/LegalPages.tsx`
- `src/components/TheorySection.tsx`

---

## 2026-12-29 추가: Google AdSense 반려 대응 — 독립 가이드 12편·정적 안내 페이지 신설

AdSense 심사 반려 사유("게시자 콘텐츠가 없는 화면에 Google 게재 광고", "가치가 별로 없는 콘텐츠")에 대응해 다음을 추가·수정했습니다. 기존 시뮬레이터 기능과 `ads.txt`, 인증 파일, AdSense 코드(`ca-pub-8987431890843095`), `og-image-cuemaster.png` 등 이미지 자산은 그대로 보존했습니다. 문의 이메일은 공개하지 않고 `/contact/` 페이지의 문의 양식(Formspree)으로만 받습니다.

### 신설한 정적 페이지 (`public/` → `vite build` 시 `dist/`로 그대로 복사)
- `/guide/` — 당구 이론·실전 가이드 허브 (`public/guide/index.html`)
- `/guide/{slug}/` — 주제별 가이드 12편 (각 3,100자 이상 본문, 목차, 표·공식·예시, FAQ 5문항, 관련 가이드 링크, 메인 시뮬레이터 링크)
  1. `three-cushion-rules` — 3구(쓰리쿠션) 정식 규칙과 득점 원리
  2. `four-ball-rules` — 4구(캐롬) 규칙과 세리(모아치기) 공략
  3. `eight-ball-rules` — 포켓볼(에이트볼) 규칙과 브레이크·포지션
  4. `five-and-half-system` — 파이브 앤 하프 시스템 계산법과 실전 예시
  5. `plus-two-system` — 플러스 투(Plus 2) 시스템 원리와 응용
  6. `no-english-30-system` — 노잉글리시 30 시스템과 기준선
  7. `collision-physics-90-degree` — 당구공 충돌 물리학과 90도 분리각 법칙
  8. `spin-and-tip-understanding` — 당점과 팁 수 이해하기
  9. `avoid-kiss-and-thickness` — 키스(쫑) 방지와 제1적구 두께 조절법
  10. `bank-shot-angles` — 빈쿠션 각도 계산과 쿠션 반발력
  11. `stroke-bridge-cue-basics` — 스트로크·브리지·큐 관리 기본기
  12. `billiards-terms-and-fouls` — 당구 용어 사전 및 초보자 실수·파울 정리
- `/about/`, `/contact/`, `/terms/`, `/privacy/` — 독립 정적 안내 페이지
- 각 가이드 페이지: `Article` + `BreadcrumbList` + `FAQPage` JSON-LD, canonical, OG/Twitter 메타, AdSense 스크립트, 공통 헤더/푸터 내비게이션 포함
- `public/sitemap.xml` — 18 URL(홈·가이드 허브·가이드 12편·안내 4편), `lastmod 2026-12-29`
- `public/llms.txt` — 가이드 12편 URL과 최신 내용 반영, `public/404.html` 링크 갱신

### 앱 내비게이션·메인 화면
- `src/App.tsx`: 상단 내비게이션의 `이론 학습`→`/guide/`, `소개`→`/about/`, `문의`→`/contact/`, 모바일 하단 메뉴의 `이론 학습`→`/guide/`, `소개`→`/about/`, 푸터의 `당구 이론 & 시스템`→`/guide/`, `소개 (About)`→`/about/`, `문의하기 (Contact)`→`/contact/`, `이용약관`→`/terms/`, `개인정보처리방침`→`/privacy/`를 실제 `<a href>` 링크로 연결
- `src/components/GuideLinksSection.tsx` 신설: 가이드 12편 카드를 `/guide/{slug}/`로 직접 연결. 메인(대시보드·실전 연습·AI 매치·이론) 화면의 시뮬레이터 아래에 배치
- `src/components/GameGuideSection.tsx`: "주제별 가이드 12편 전체 보기"(`/guide/`) 링크 추가
- `src/components/TheorySection.tsx`: 가이드 허브 링크 추가, 두께별 분리각 표기를 이상적 기하값(1/2 적구 30°·수구 60°, 1/3 약 42°·48°, 1/4 약 49°·41°, 3/4 약 14°·76°)으로 정정
- `index.html`: 사전 렌더링 콘텐츠의 내비게이션·푸터 링크를 새 정적 페이지로 갱신하고 가이드 12편 목록 섹션 추가, `dateModified 2026-12-29`

### 빌드·검증
- `npm install` 없이 기존 의존성으로 `npm run build`(Vite 6.4.2) 성공, `tsc --noEmit` 오류 0
- `dist/`에 신규 17개 HTML 경로 전부 생성, 내부 링크 무결성·중복 title/description/canonical 없음, JSON-LD 파싱 정상, `sitemap.xml` 18 URL ↔ 파일 매칭, `404.html`·`ads.txt` 보존 확인
- jsdom 스모크 테스트: 홈 및 `#dashboard`·`#theory`·`#aimatch` 모드에서 React 마운트 정상, 콘솔 오류 0, `/guide/{slug}/` 카드 12개와 `/about/`·`/contact/`·`/terms/`·`/privacy/` 앵커 렌더링 확인
