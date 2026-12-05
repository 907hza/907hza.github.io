import { type LanguageKeys } from '@/i18n/ui'
import type { Section } from '@/types'

// 사이드바는 src/pages/<언어>/ 폴더를 읽어서 자동으로 만들어진다.
//
// - src/pages/ko/글.mdx           → 사이드바 맨 위에 링크로 표시
// - src/pages/ko/폴더/글.mdx      → "폴더" 섹션(접히는 메뉴) 안에 표시
//
// 글의 frontmatter에서 아래 값을 선택적으로 쓸 수 있다.
//   sidebarLabel: 사이드바에 보일 제목 (없으면 title)
//   order:        같은 그룹 안에서의 순서, 작을수록 위 (없으면 맨 뒤, 제목 가나다순)
//   draft: true   사이드바에서 숨김
//
// 섹션 이름과 순서는 그 폴더의 overview.mdx frontmatter에서 가져온다.
//   sectionName:  섹션 제목 (없으면 폴더 이름)
//   sectionOrder: 섹션 순서 (없으면 맨 뒤)

type PageFrontmatter = {
  title?: string
  sidebarLabel?: string
  order?: number
  draft?: boolean
  sectionName?: string
  sectionOrder?: number
}

type PageModule = { frontmatter: PageFrontmatter }

export type Sidebar = { [key: string]: string | Section }

const PAGE_MODULES = {
  ko: import.meta.glob<PageModule>('/src/pages/ko/**/*.{md,mdx}'),
} satisfies Record<LanguageKeys, unknown>

type Entry = { key: string; label: string; order: number }

const byOrderThenLabel = (a: Entry, b: Entry) =>
  a.order - b.order || a.label.localeCompare(b.label, 'ko')

const DEFAULT_ORDER = Number.MAX_SAFE_INTEGER

export async function getSidebar(lang: LanguageKeys): Promise<Sidebar> {
  const modules = PAGE_MODULES[lang]
  const prefix = `/src/pages/${lang}/`

  const topLevel: Entry[] = []
  const sections = new Map<
    string,
    { name: string; order: number; items: Entry[] }
  >()

  for (const [path, load] of Object.entries(modules)) {
    const { frontmatter: fm } = await load()
    if (fm.draft) continue

    const parts = path
      .slice(prefix.length)
      .replace(/\.mdx?$/, '')
      .split('/')

    const entry: Entry = {
      key: parts[parts.length - 1],
      label: fm.sidebarLabel ?? fm.title ?? parts[parts.length - 1],
      order: fm.order ?? DEFAULT_ORDER,
    }

    if (parts.length === 1) {
      topLevel.push(entry)
      continue
    }

    // 폴더 한 단계까지만 지원 (src/pages/ko/폴더/글.mdx)
    if (parts.length > 2) continue

    const folder = parts[0]
    const section = sections.get(folder) ?? {
      name: folder,
      order: DEFAULT_ORDER,
      items: [],
    }
    if (entry.key === 'overview') {
      section.name = fm.sectionName ?? section.name
      section.order = fm.sectionOrder ?? section.order
    }
    section.items.push(entry)
    sections.set(folder, section)
  }

  const sidebar: Sidebar = {}

  for (const page of topLevel.sort(byOrderThenLabel)) {
    sidebar[page.key] = page.label
  }

  const sortedSections = [...sections.entries()].sort(
    ([aKey, a], [bKey, b]) =>
      a.order - b.order || aKey.localeCompare(bKey),
  )
  for (const [folder, section] of sortedSections) {
    sidebar[folder] = {
      sectionName: section.name,
      sectionItems: Object.fromEntries(
        section.items
          .sort(byOrderThenLabel)
          .map((item) => [item.key, item.label]),
      ),
    }
  }

  return sidebar
}
