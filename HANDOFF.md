# 작업 이어받기

다른 PC에서 이 포트폴리오 작업을 이어갈 때 읽는 문서다. 설치와 실행은 README.md, 디자인 결정은 DESIGN.md에 있다. 이 문서는 그 둘에 없는 작업 방식과 현재 상태를 적는다.

마지막 정리: 2026-12-08

> **다음 작업은 PLAN.md에 있다.** 2026-11-26 피드백으로 정한 개편 방향(UI·시스템 기준, 허즈버그와 카노 모델, 분석서 재분류, 이미지 확대, 다음 챕터 걸치기)과 미정 항목이다. 작업 전에 먼저 읽는다.

## 1. 새 PC에서 시작하기

```powershell
git clone https://github.com/somnium0915/portfolio.git
cd portfolio
npm install
npm run dev
```

- 미리보기: http://localhost:4321/portfolio/
- Node.js 20 이상. 이 문서를 쓴 PC는 v26.
- `NOTION_TOKEN`은 없어도 된다. 분석서는 이미 `src/content/analyses/`에 들어 있고, `import-once`라 빌드할 때 덮어쓰지 않는다.
- Claude Code로 작업한다면 시작할 때 이 문서, PLAN.md, DESIGN.md, README.md 순서로 읽게 한다.

## 2. 작업 규칙

- 답과 문구는 한국어로, 짧고 분명하게.
- **문서에 없는 이유를 지어내지 않는다.** 기획 의도나 판단 근거는 원본(Confluence, 기획서, UI 문서)에 있는 것만 쓴다. 확인 안 된 것은 쓰지 않거나 사용자에게 묻는다.
- **글을 쓰거나 고치면 마지막에 korean-humanizer 기준으로 점검한다.** 기준 문서: https://github.com/NomaDamas/k-skill/blob/main/docs/features/korean-humanizer.md (설치하지 않고 기준만 읽어서 쓴다). 줄표(—, –), 띄어 쓴 가운뎃점, "~을 통해", "~인 것이다", 문두 접속어 남발, 연결어미 뒤 쉼표를 특히 본다.
- 커밋과 푸시는 사용자가 말할 때만 한다. main에 푸시하면 GitHub Actions가 바로 GitHub Pages에 배포한다.
- 메인 화면 챕터(01~05)는 1920×950에서 줄이지 않고 한 화면에 들어가야 한다. 더 낮은 화면은 화면 맞춤(최소 75%)이 줄여 주지만, 문구를 늘리면 1366×650에서 대표 작업이 75% 안에 들어가는지 꼭 확인한다 (DESIGN.md 3절, 2026-12-07).
- 사이트는 PDF로도 잘라 쓴다. 화면을 바꿀 때 8절 규칙을 지킨다.
- 메인에는 AI 활용 문구를 넣지 않는다. 상세 페이지 구현 설명에는 써도 된다. AI 없으면 아무것도 못하는 사람처럼 읽히지 않게 한다.

### 회사에 낸 뒤 고칠 때 (2026-11-28 결정)

사이트 주소는 `https://somnium0915.github.io/portfolio/` 하나만 쓴다. 회사별 고정 주소는 만들지 않는다.

- **푸시 전 미리보기 확인.** 홈 챕터가 한 화면에 들어가는지, 바뀐 부분이 맞는지 보고 올린다.
- **큰 개편은 브랜치에서.** 여러 번에 걸쳐 고치는 작업은 브랜치에서 하고, 다 확인한 뒤 main에 합친다. 고치다 만 상태가 사이트에 올라가지 않게 한다. 한 번에 끝나는 작은 수정은 main에 바로 올려도 된다.
- **잘못 올렸으면 되돌린다.** 그 커밋을 `git revert` 하는 커밋 하나를 올리면 2~3분 뒤 이전 상태로 돌아간다.
- **제출할 때 태그를 붙인다.** 이름은 `submit/날짜-회사`(영문 소문자), 예: `submit/2026-12-01-nexon`. 태그는 기록용이고 사이트를 고정하지 않는다.
  ```
  git tag -a submit/2026-12-01-nexon -m "넥슨 제출"
  git push origin submit/2026-12-01-nexon
  git tag -l "submit/*"                                  # 제출 기록 목록
  git log --oneline submit/2026-12-01-nexon..main        # 그 뒤 바뀐 것
  ```
- 참고: 빌드가 실패하면 배포되지 않아 사이트는 직전 상태로 남는다. 배포 직후 몇 분은 예전 HTML이 캐시된 브라우저에서 스타일이 깨져 보일 수 있지만 새로고침하면 돌아온다.

## 3. 프로젝트 상세 페이지 구성

주인공은 기획 의도다. 구현은 의도를 보여 주는 예시일 뿐이다.

1. 맡은 역할
2. 기획서 (가볍게, 대표 그림)
3. 기획 의도 (`.intent-map` 칸. 누르면 해당 구현 절로 이동)
4. 의도를 구현한 방법 (의도마다 `###` 제목, `.why` 한 줄, 그림·표·`.change`·`.case`)
5. 세부 기획서 (`<details>`로 접은 원본 기획서)
6. 느낀 점

- 의도 이름을 바꾸면 `###` 제목과 `.intent-map`의 `href="#..."`를 같이 바꾼다. 앵커는 제목에서 자동으로 만들어진다(공백은 `-`, 마침표 같은 기호는 빠짐).
- 메인 대표 작업 카드 3줄은 frontmatter `highlights`. 형식은 `"의도: 적용 예"`이고, `: ` 앞이 굵게 나온다.
- 지금 게임에서 사라진 기능은 싣지 않는다 (예: R.A.M.P의 "승부의 긴장은 결과 화면까지"는 10-28에 뒤집혀서 뺐다).

## 4. 프로젝트별 현재 상태

### R.A.M.P (`src/content/projects/trillion-ramp.md`)

- 메인 3줄: 깔끔하고 직관적인 UI / 안내는 공간과 사물로 / 유저 인식의 고려. 메인에는 설문 수치를 넣지 않는다(상세에는 있음).
- 의도 6개: 난전 속에서도 0.1초 안에 읽혀야 한다, 늘 보이는 정보는 최소로, 유저 인식의 고려, 화면의 자리로 의미를 나눈다, 안내는 글이 아니라 공간과 사물로, 돈을 실시간으로 버는 실감.
- "유저 인식의 고려" 이야기 순서: 처음엔 Q(버프)가 오른쪽, 우클릭(마법)이 왼쪽 → Q는 왼손, 우클릭은 오른손이라 위치를 바꿈 → 스킬 칸을 오른쪽 아래 한곳에 모음 → 그 안에서도 Q 왼쪽, 우클릭 오른쪽. 최종 배치는 UI 문서 10-27 기록(오른쪽 아래 왼쪽부터 버프 Q, 마법 우클릭, 다음 칸)과 같다.
- 세부 UI 기획서는 Trillion 저장소 `docs/design/ui/ui.md` 1~7장을 다듬어 넣었다. "정해야 할 것" 목록은 뺐다.

### AXIS7 (`src/content/projects/axis7.md`)

- 의도 4개: 미끄러지는 손맛을 키보드로, 숙련자가 믿을 수 있는 정직한 판정, 처음 하는 사람도 첫 곡에서 막히지 않게, 만들기 전에 손맛부터 확인.
- 세부 기획서는 Google Drive "리듬게임 프로젝트/기획서/리듬게임_기획서"(Ver 0.1, 2026.07.16) 원문. "추후 작성"으로 비어 있던 항목은 뺐고, 가운데 레인 비교표에서 EZ2ON 1+6+1, DJMAX Respect V 두 줄은 사용자 요청으로 뺐다.

### 분석서 (`src/content/analyses/`)

- 노션에서 한 번 가져온 글(`import-once`). 2026-11-25에 korean-humanizer 기준으로 사이트 쪽 문구를 고쳤다(커밋 8322d5a). **노션 원문은 아직 그대로라 서로 다르다.** 노션을 고칠 때 아래 명령으로 바뀐 부분을 본다.

```powershell
git show 8322d5a -- src/content/analyses
```

## 5. 자료 위치

| 자료 | 위치 | 비고 |
| --- | --- | --- |
| R.A.M.P 코드와 문서 | Trillion 저장소 (`docs/design/ui/ui.md`, `docs/api/ui.md` 등) | 읽기만 한다. 그 저장소의 CLAUDE.md가 허락 없는 변경을 막는다 |
| R.A.M.P 작업 기록 | Confluence (projectdv0922), UI/UX 폴더 | "[UI] 작업 기록 (HISTORY)", "[UI 기록]" 페이지 |
| AXIS7 기획서, 채보·UI 설계 | Google Drive "리듬게임 프로젝트" 폴더 | 프로젝트 frontmatter `links.drive` |
| AXIS7 코드 | https://github.com/somnium0915/AXIS7 | |
| 원본 이미지 | 첫 PC의 `바탕화면/새 폴더 (2)/사진` ("덱에 들어간 이미지", "올려 주신 원본") | **git에 없다.** 새 그림이 필요하면 이 폴더를 옮겨 오거나 사용자에게 받는다 |

## 6. 그림 넣는 법

- 원본을 잘라 쓰지 않는다. 화질이 떨어지니 원본 파일을 받아서 쓴다.
- `public/images/projects/<ramp|axis7>/`에 webp로, 폭 최대 2000px.
- 변환은 astro에 딸려 설치되는 sharp로 한다.

```powershell
node -e "require('sharp')('원본.png').resize({width:2000,withoutEnlargement:true}).webp({quality:85}).toFile('public/images/projects/ramp/이름.webp')"
```

- 본문에서는 `/portfolio/images/projects/ramp/이름.webp`로 쓴다.

## 7. 남은 일

- 분석서 노션 원문을 사이트 문구에 맞게 고치기 (4절).
- AXIS7 의도 "처음 하는 사람도 첫 곡에서 막히지 않게"는 원문에 없는 이름이다. 맞는지 사용자 확인이 필요하다.
- R.A.M.P 세부 UI 기획서(M1 기준)에 Tab을 누르면 코인을 숨긴다는 예전 줄이 남아 있다. 지금 게임과 다르면 고친다.
- AXIS7 원문에서 뜻이 불분명해 뺀 줄: "Bad 범위 이후 입력 누적 시, 굿 판정으로 이어짐. (롱 노트)". 필요하면 사용자 확인 후 다시 넣는다.

## 8. PDF로 뽑기 (2026-12-08)

제출용 PDF는 사이트 화면을 그대로 찍어 만든다. A4에 맞춰 다시 배치하는 인쇄 방식은 글과 그림이 어색하게 잘려서 쓰지 않기로 했다.

```powershell
npm run pdf                                          # 배포된 사이트 기준
node scripts/make-pdf.mjs http://localhost:4321/portfolio/   # 미리보기 기준 (npm run dev 켜 둔 상태)
```

- `npm run pdf`는 package.json에 등록한 짧은 이름일 뿐이고 `node scripts/make-pdf.mjs`와 같다. npm 패키지는 쓰지 않는다.
- 결과는 `pdf/원성민_포트폴리오.pdf`. git에 올리지 않는다.
- 설치된 Edge(없으면 Chrome)를 헤드리스로 띄워 1600×900 화면을 한 장씩 찍고, 한 장을 PDF 한 쪽으로 묶는다. npm 패키지를 더 깔 필요가 없다.
- 홈은 챕터마다 한 쪽. 상세 페이지는 문단, 그림, 표 같은 덩어리 경계에서만 넘기고, 다음 덩어리가 걸친 아랫부분과 앞 덩어리 끝이 보이는 윗부분은 배경색으로 가린다.
- 제목은 쪽 맨 아래에 혼자 남지 않게 다음 쪽으로 넘긴다. 그림 설명은 그림과 같은 쪽에 둔다.
- 찍은 화면을 따로 보고 싶으면 `$env:SHOTS="폴더"`를 주고 실행한다. 쪽마다 jpg가 저장된다.

### PDF를 위해 지킬 것

- 홈 챕터는 1600×900에서도 머리글 아래 높이(약 840px) 안에 들어가게 한다.
- 상세 페이지의 한 덩어리(그림과 설명, 카드 묶음, 표)는 약 750px 이하로 만든다. 더 크면 자식 요소 단위로 나뉘게 구성한다. 그림(`figure`)은 나누지 않으니 그림 하나가 한 화면을 넘지 않게 한다.
- 그림 설명은 그림 바로 뒤에 작은 글씨(`figcaption` 등)로 둔다. 스크립트가 그림과 붙여서 넘긴다.
- 이미지는 `width`, `height`를 적어 로딩 전후 높이가 같게 한다. 등장 연출은 `transform`만 써서 자리 높이가 바뀌지 않게 한다.
- 상세 페이지를 새로 만들면 `scripts/make-pdf.mjs`의 `DETAILS` 목록에 넣는다.
- 화면을 고친 뒤에는 PDF를 다시 뽑아 잘리거나 비어 보이는 쪽이 없는지 본다.

## 9. 미술관 사이트 (`/portfolio/gallery/`, 2026-12-09)

기존 사이트(`/portfolio/`)는 그대로 두고, concepts 브랜치의 W 시안(낮은 조도의 미술관)을 같은 저장소의 하위 주소로 연다.

- 페이지: `public/gallery/index.html`. concepts 브랜치 `concepts/w-gallery.html`을 옮긴 것이고, 이후 수정은 이 파일에 한다. 시안과 달라진 점은 네 가지: 글과 그림 경로, 페이지 제목, 메일 링크(mailto), 시안 전환 버튼 제거. 그리고 오른쪽 위에 "목록으로 보기"(기존 사이트) 링크를 더했다.
- 글: 따로 복사하지 않는다. 빌드할 때 `src/pages/gallery/data/`가 `src/content/` md와 `src/data/site.json`을 `/portfolio/gallery/data/` 아래로 그대로 내보낸다. 웹 편집기에서 고치면 두 사이트에 같이 반영된다.
- 그림: 기존 사이트와 같은 `/portfolio/images/`를 쓴다.
- 확인: `npm run dev`에서는 `/portfolio/gallery/index.html`로 열어야 한다(개발 서버는 폴더 주소를 index.html로 잇지 않는다). 배포와 같은 조건은 `npm run build` 뒤 `npm run preview`에서 `/portfolio/gallery/`.
