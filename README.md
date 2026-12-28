# Ryu Seo Jin 포트폴리오 · 블로그

레벨 디자이너 류서진의 공부 기록과 포트폴리오 — https://ryuseojin.com

Next.js(pages router) 정적 사이트입니다. 글은 노션이 아니라 저장소 안의 마크다운 파일로 관리하고,
작업물 문서는 여러 GitHub 레포에서 목록에 적은 파일만 가져와 한곳에서 보여 줍니다.

| 메뉴 | 주소 | 고치는 곳 |
|---|---|---|
| About me | `/about` | `content/site/about.yaml` |
| 포트폴리오 | `/portfolio` | `content/works/*.yaml`, 각 레포의 `site.yaml` |
| 파이프라인 | `/pipelines` | `content/site/pipelines.yaml` |
| 진행 중인 프로젝트 | `/projects` | 작업물 가운데 `live: true` 인 것 |
| 인사이트 | `/insights` | `content/posts/` (맨 위 세 편은 `site.config.js` 의 `picks`) |

## 글 쓰기

### 방법 1. 글쓰기 화면 (/write)
1. https://ryuseojin.com 에서 블로그 주인 GitHub 계정으로 로그인한 뒤, 헤더의 "새 글 쓰기"를 누릅니다.
2. 노션처럼 블록으로 씁니다. `/` 로 제목·목록·코드·이미지 메뉴, 이미지는 붙여넣기·끌어 놓기.
3. 저장하면 `content/posts/<주소>.md` 로 커밋되고 Vercel 이 다시 배포합니다(1~2분). "임시저장" 상태는 사이트에 보이지 않습니다.
4. 예전 관리자 화면(/admin, Decap CMS)도 그대로 쓸 수 있습니다.

### 방법 2. 마크다운 파일
`content/posts/<주소>.md` 파일을 만들고 push합니다.

```md
---
title: "[Unity] 타일맵 개념 및 설정 방법"
slug: "wiki-unity-tilemap"      # 글 주소: ryuseojin.com/wiki-unity-tilemap
date: "2025-09-18"
status: "public"                # public(목록에 보임) | unlisted(링크로만) | draft(숨김)
category: "👾 Unity"
tags: ["3::유니티::개념"]        # "순서::분류::이름" 형식로 적습니다. 인사이트 주제는 category 와 주소 앞부분(wiki-genre 등)으로 나뉩니다
summary: ""
thumbnail: ""                   # 예) /images/posts/<주소>/thumb.webp
---

본문…
```

이미지는 `public/images/posts/<주소>/` 에 넣고 `![설명](/images/posts/<주소>/01.webp)` 처럼 씁니다.
펼치기 블록은 `<details><summary>제목</summary> … </details>` 를 그대로 쓸 수 있습니다.

## 작업물 추가하기

목록에 적은 파일만 사이트에 나옵니다. 적지 않은 파일은 빌드할 때 읽지도 않습니다.

`content/works/<주소>.yaml` 을 만들면 `/work/<주소>` 화면이 생깁니다.

```yaml
kind: game            # game | program | rule
title: 프로젝트 이름
summary: 한 줄 소개
status: 개발 중
live: true            # 진행 중인 프로젝트에 넣기
repo: 레포-이름        # 문서를 가져올 레포. 없으면 이 블로그 레포에서 찾습니다
color: '#8a5320'
cover: /images/covers/이름.webp
facts: { 기간: 2026.04 –, 엔진: Unreal Engine 5 }
rules: [central-rules]   # 이 프로젝트가 따르는 규칙
sections:
- name: 기획
  docs:
  - { id: combat, title: 전투 기획서, path: docs/combat.md, pin: true }
```

- 열 수 있는 파일: `md`, `html`, `xlsx`, `csv`. `pin: true` 문서는 프로젝트 화면 맨 위 단추로도 나옵니다.
- 포트폴리오 화면에는 문서에 `category`(`QA` · `게임 기획` · `도구`)를 적은 것만 나옵니다. 문서에도 `cover` 를 적으면 표지로 쓰고, 없으면 제목을 표지로 만듭니다.
- 레포가 직접 목록을 관리하게 하려면 그 레포 맨 위에 같은 형식의 `site.yaml` 을 두고(`id` 를 함께 적습니다. 여러 개면 `works:` 아래 나열),
  레포 이름을 `content/site/repos.yaml` 에 적습니다. `id` 가 같으면 레포 쪽 목록이 이깁니다.
- 다른 레포의 문서가 바뀌면 이 사이트를 다시 배포할 때 반영됩니다.

### 나만 보는 항목

프로젝트나 문서에 `who: me` 를 적으면 방문자에게는 보이지 않습니다. 주인 계정으로 로그인하고 계정 메뉴에서
"숨긴 항목 함께 보기"를 켜면 같은 화면에 "나만" 표시와 함께 나옵니다.

**이 레포는 공개라서 여기에 `who: me` 를 적으면 GitHub 에서는 누구나 볼 수 있습니다.** 숨길 것은 비공개 레포의 `site.yaml` 에 적고,
레포 이름과 토큰은 Vercel 환경 변수(`SITE_PRIVATE_REPOS`, `SITE_REPOS_TOKEN`)로만 넣습니다.

## 구조

| 경로 | 내용 |
|---|---|
| `content/posts/` | 글 마크다운 |
| `content/works/` | 작업물 목록 (작업물 하나 = 파일 하나) |
| `content/site/` | About me, 파이프라인, 가져올 레포 목록 |
| `content/docs/` | 따로 레포가 없는 기획서 (Lakaya, GIDAM) |
| `public/images/` | 글 이미지 (노션에서 옮긴 것은 `posts/`, 관리자 화면 업로드는 `uploads/`), 작업물 표지 `covers/` |
| `public/fx/` | 도트 이펙트 작업대 (/fx) |
| `public/admin/` | 웹 관리자 화면 (Decap CMS) |
| `src/pages/write.tsx`, `src/pages/api/write/` | 글쓰기 화면과 저장(주인만) |
| `src/pages/api/comments/` | 댓글·방명록 API (GitHub Discussions) |
| `src/pages/api/decap/` | 관리자 화면 GitHub 로그인 |
| `src/pages/api/works/private.ts` | 나만 보는 항목 (주인만) |
| `scripts/collect.mjs` | 빌드 전에 레포를 내려받아 목록에 적은 파일만 모음 → `.generated/`, `public/w/` |
| `scripts/build-feed.mjs` | 빌드 전에 RSS(/feed) · sitemap.xml · robots.txt 생성 |
| `site.config.js` | 프로필, 추천 글, 테마 기본값 |

## 로컬 실행

```bash
npm install
npm run dev
```

레포를 내려받지 않고 옆에 받아 둔 폴더로 확인하려면 `SITE_REPOS_DIR=../ npm run dev` 처럼 실행합니다.

## Vercel 환경변수

| 이름 | 용도 |
|---|---|
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | 관리자 화면(/admin) 로그인용 GitHub OAuth App |
| `GITHUB_COMMENTAPP_ID`, `GITHUB_COMMENTAPP_CLIENT_ID`, `GITHUB_COMMENTAPP_CLIENT_SECRET`, `GITHUB_COMMENTAPP_PRIVATE_KEY` | 댓글·방명록 로그인과 글쓰기 저장용 GitHub App (Discussions · Contents 읽기·쓰기, 공개 앱) |
| `SITE_PRIVATE_REPOS` | (선택) 작업물을 가져올 비공개 레포 이름, 쉼표로 구분 |
| `SITE_REPOS_TOKEN` | (선택) 위 비공개 레포만 읽을 수 있는 GitHub 토큰 (Contents 읽기 전용) |


## 댓글

블로그 자체 댓글 창(`src/components/Comments.tsx`)을 씁니다. 방문자는 GitHub 로 로그인하고, 댓글은 이 저장소의
Discussions(Announcements 분류)에 저장됩니다 — 글 하나가 토론 하나(제목 = 글 주소), 방명록은 `guestbook` 토론.
인기/최신 탭, 좋아요·싫어요, 답글, 내 댓글 수정·삭제를 지원합니다.

## 라이선스

이 저장소의 글·이미지·코드·디자인은 모두 류서진에게 저작권이 있습니다(All rights reserved).
공개 저장소이지만 사용을 허락하는 라이선스는 없으니, 출처를 밝힌 짧은 인용 외에는 허락 없이 쓸 수 없습니다.
자세한 내용은 [LICENSE](LICENSE)를 보세요.
