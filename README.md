# RE:CELL 14 — 폐배터리 활용방안 14개 주제

폐배터리 리사이클링 기술 조사를 바탕으로 만든 소개 웹사이트입니다(학생 과제). 참고문헌은 DOI · PMID · KCI 등재번호로 하나씩 확인했고,
문헌 수는 `data/references.ts`에서 자동으로 셉니다.
메인 풀페이지 스크롤(첫 화면 영상 → 해부도 → 네 층위 → 열네 개의 주제 → WHY NOW → ARCHIVE) → 주제 상세 페이지 구조입니다.

- 프레임워크: Next.js 16 (App Router) + TypeScript + React 19, 외부 UI 라이브러리 없음 (실험실 3D 화면에만 three.js)
- 그림 · 영상: 외부 사진 · 3D 모델 · AI 이미지 없이 직접 만듦 — 주제 지도 · 해부도 · 첫 화면 영상 · 네 층위 그림은
  Blender(bpy)를 파이썬 코드로 움직여 렌더, 작은 도식 · 아이콘은 SVG 코드. 만드는 코드는 `tools/`에 주제별로 있습니다(각 폴더 README).
- 폰트: Pretendard 가변 글꼴(SIL OFL 1.1)을 사이트에서 직접 제공 (`app/fonts`)
- 자동 검사: ESLint · 주요 페이지 점검(Playwright, `tests/`) · GitHub Actions

## 폴더 구조

```
app/
  page.tsx                 메인 (풀페이지 + 푸터)
  topics/page.tsx          14개 주제 한눈에
  topics/[slug]/page.tsx   주제 상세 (14페이지 정적 생성, 개편한 주제는 components/<주제>/의 전용 페이지)
  anatomy/                 배터리팩 해부도
  lab/                     실험실 (LAB 01 실측 · LAB 02 가상 ESP32 · LAB 03 관제실)
  about/page.tsx           사이트 소개
  references/page.tsx      참고문헌 + 정책 · 기업 자료
  globals.css · rc.css · hero.css · anatomy.css   스타일
components/
  rc/                      주제 페이지 공통 틀 (지도 · 공정 재생 · 인용 · 문헌 목록)
  rm · rs · rc · up · sh · sf · ad · bp · tr · ce · lc · te · sc · df   주제별 페이지 · 데이터 · 지도 좌표
  home/ · about/ · anatomy/ · lab/   메인 · 소개 · 해부도 · 실험실
data/
  topics.ts                14개 주제 요약 (메인 카드 · 주제 목록 · 메가메뉴에 쓰임)
  layers.ts                네 층위(경로 · 지원 기술 · 평가 · 설계)와 색
  references.ts            참고문헌
tools/                     Blender · 영상 · 그림 제작 코드 (사이트 빌드에는 쓰이지 않음)
tests/                     주요 페이지 점검
```

주제 페이지의 숫자와 문장은 `components/<주제>/data.ts`에 출처 번호(src)와 근거 수준(level)과 함께 들어 있습니다.

## 내 컴퓨터에서 실행

Node.js 20 이상이 필요합니다.

```bash
npm install
npm run dev
# http://localhost:3000
```

올리기 전 점검: `npm run lint` · `npm run typecheck` · `npm run build && npm run test:smoke`

## 배포 — GitHub + Vercel

### 1. GitHub에 올리기

1. https://github.com/new 에서 새 저장소 생성 (예: `battery-recycling-14`). README 추가는 체크하지 않습니다.
2. 이 폴더에서 터미널을 열고:

```bash
git init            # 이미 .git 폴더가 있으면 생략
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<내아이디>/battery-recycling-14.git
git push -u origin main
```

> 터미널이 익숙하지 않다면 GitHub Desktop 앱으로 이 폴더를 "Add existing repository" 한 뒤 Publish 해도 됩니다.
> 웹에서 직접 올릴 경우 `node_modules`, `.next` 폴더는 올리지 마세요.

### 2. Vercel에 연결

1. https://vercel.com 에 GitHub 계정으로 로그인
2. **Add New… → Project** → 방금 만든 저장소 **Import**
3. Framework Preset이 **Next.js**로 자동 인식되는지 확인 (다른 설정은 그대로)
4. **Deploy** → 1~2분 후 `https://<프로젝트명>.vercel.app` 주소가 생깁니다

이후에는 GitHub에 `git push`할 때마다 Vercel이 자동으로 다시 배포합니다.

### 공개 범위에 관하여

- 검색 노출을 막기 위해 `robots: noindex`를 설정해 두었습니다 (`app/layout.tsx`).
- 링크를 아는 사람만 보게 하려면 Vercel 프로젝트 **Settings → Deployment Protection**에서 보호 옵션을 켤 수 있습니다(요금제별 제공 범위 상이).

## 고지

학생 과제물 · 비영리 교육 목적. 언급된 기업과 관련이 없으며 기업 로고를 사용하지 않았습니다.
기업 발표 수치는 자체 발표 기준(외부 검증 전)으로 따로 표시했고, 정책 수치는 인용 시점에 따라 달라질 수 있습니다.
