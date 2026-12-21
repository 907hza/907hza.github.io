# Hae jeong's Blog

공부한 내용을 기록하는 블로그 — https://907hza.github.io

[Stellar](https://github.com/ekmas/stellar) (Astro) 테마 기반

## 로컬 실행

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # 배포 전 빌드 확인
```

## 글 추가하는 법

`src/pages/ko/` 아래에 `.mdx` 파일만 만들면 사이드바에 자동으로 나타난다.

- `src/pages/ko/글.mdx` → 사이드바 맨 위
- `src/pages/ko/<단계 폴더>/글.mdx` → 그 단계 섹션 안
- `src/pages/ko/<섹션 폴더>/<하위 폴더>/글.mdx` → 그 섹션 안의 하위 메뉴 안

```mdx
---
layout: '@/layouts/Markdown.astro'
title: Airflow backfill 정리
description: catchup과 backfill의 차이
order: 1            # (선택) 섹션 안 순서, 작을수록 위. 없으면 맨 뒤 가나다순
sidebarLabel: ...   # (선택) 사이드바에 보일 제목. 없으면 title
draft: true         # (선택) 사이드바에서 숨기기
---

## 본문 제목

![사진 설명](/images/airflow-backfill.png)
```

사진은 `public/images/`에 넣고 `/images/파일명`으로 쓴다.

새 섹션(폴더)을 만들 때는 그 폴더에 `overview.mdx`를 두고 frontmatter에 `sectionName`(섹션 제목), `sectionOrder`(섹션 순서)를 적는다.

하위 메뉴(하위 폴더)도 같은 방식으로, 그 폴더의 `overview.mdx` frontmatter에 `subsectionName`(메뉴 제목), `subsectionOrder`(섹션 안 순서)를 적는다.

로드맵 단계별 폴더: `cs-basics`(0) · `programming-sql`(1) · `db-modeling`(2) · `pipeline`(3) · `distributed-streaming`(4) · `cloud-dataops`(5) · `lakehouse-governance`(6) · `ai-data`(7) · `work`(8, 업무 관련: `semiconductor` 반도체, `mcp` MCP)
