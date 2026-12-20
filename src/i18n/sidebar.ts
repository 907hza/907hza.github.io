import { type LanguageKeys } from '@/i18n/ui'
import type { Section, Subsection } from '@/types'

// 사이드바는 src/pages/<언어>/ 폴더를 읽어서 자동으로 만들어진다.
//
// - src/pages/ko/글.mdx           → 사이드바 맨 위에 링크로 표시
// - src/pages/ko/폴더/글.mdx      → "폴더" 섹션(접히는 메뉴) 안에 표시
// - src/pages/ko/폴더/하위/글.mdx → "폴더" 섹션 안의 "하위" 메뉴 안에 표시
//
// 글의 frontmatter에서 아래 값을 선택적으로 쓸 수 있다.
//   sidebarLabel: 사이드바에 보일 제목 (없으면 title)
//   order:        같은 그룹 안에서의 순서, 작을수록 위 (없으면 맨 뒤, 제목 가나다순)
//   draft: true   사이드바에서 숨김
//
// 섹션 이름과 순서는 그 폴더의 overview.mdx frontmatter에서 가져온다.
//   sectionName:  섹션 제목 (없으면 폴더 이름)
//   sectionOrder: 섹션 순서 (없으면 맨 뒤)
//
// 하위 메뉴 이름과 순서는 그 하위 폴더의 overview.mdx frontmatter에서 가져온다.
//   subsectionName:  하위 메뉴 제목 (없으면 폴더 이름)
//   subsectionOrder: 섹션 안에서의 순서 (없으면 맨 뒤)

type PageFrontmatter = {
  title?: string
  sidebarLabel?: string
  order?: number
  draft?: boolean
  sectionName?: string
  sectionOrder?: number
  subsectionName?: string
  subsectionOrder?: number
}

type PageModule = { frontmatter: PageFrontmatter }

export type Sidebar = { [key: string]: string | Section }

const PAGE_MODULES = {
  ko: import.meta.glob<PageModule>('/src/pages/ko/**/*.{md,mdx}'),
} satisfies Record<LanguageKeys, unknown>

type Entry = { key: string; label: string; order: number }
type Group = { name: string; order: number; items: Entry[] }
type SectionGroup = Group & { subsections: Map<string, Group> }

const byOrderThenLabel = (a: Entry, b: Entry) =>
  a.order - b.order || a.label.localeCompare(b.label, 'ko')

const DEFAULT_ORDER = Number.MAX_SAFE_INTEGER

export async function getSidebar(lang: LanguageKeys): Promise<Sidebar> {
  const modules = PAGE_MODULES[lang]
  const prefix = `/src/pages/${lang}/`

  const topLevel: Entry[] = []
  const sections = new Map<string, SectionGroup>()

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

    // 폴더 두 단계까지만 지원 (src/pages/ko/폴더/하위/글.mdx)
    if (parts.length > 3) continue

    const folder = parts[0]
    const section: SectionGroup = sections.get(folder) ?? {
      name: folder,
      order: DEFAULT_ORDER,
      items: [],
      subsections: new Map(),
    }
    sections.set(folder, section)

    if (parts.length === 3) {
      const subfolder = parts[1]
      const subsection: Group = section.subsections.get(subfolder) ?? {
        name: subfolder,
        order: DEFAULT_ORDER,
        items: [],
      }
      if (entry.key === 'overview') {
        subsection.name = fm.subsectionName ?? subsection.name
        subsection.order = fm.subsectionOrder ?? subsection.order
      }
      subsection.items.push(entry)
      section.subsections.set(subfolder, subsection)
      continue
    }

    if (entry.key === 'overview') {
      section.name = fm.sectionName ?? section.name
      section.order = fm.sectionOrder ?? section.order
    }
    section.items.push(entry)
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
    // 글과 하위 메뉴를 같은 기준(order → 제목)으로 섞어서 정렬한다.
    const items: (Entry & { value: string | Subsection })[] = [
      ...section.items.map((item) => ({ ...item, value: item.label })),
      ...[...section.subsections.entries()].map(([key, sub]) => ({
        key,
        label: sub.name,
        order: sub.order,
        value: {
          subsectionName: sub.name,
          subsectionItems: Object.fromEntries(
            sub.items
              .sort(byOrderThenLabel)
              .map((item) => [item.key, item.label]),
          ),
        },
      })),
    ]
    sidebar[folder] = {
      sectionName: section.name,
      sectionItems: Object.fromEntries(
        items.sort(byOrderThenLabel).map((item) => [item.key, item.value]),
      ),
    }
  }

  return sidebar
}
