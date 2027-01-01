import type { ContentNavigationItem } from '@nuxt/content'
import type { NavigationMenuItem } from '@nuxt/ui'

export function useDocsAreas() {
  const navigation = inject<Ref<ContentNavigationItem[] | null>>('navigation')
  const route = useRoute()
  const areas = computed(() => navigation?.value?.filter((item) => item.children?.length) ?? [])
  const area = computed(() =>
    areas.value.find((item) => route.path === item.path || route.path.startsWith(`${item.path}/`)),
  )
  const links = computed<NavigationMenuItem[]>(() => [
    ...areas.value.map((item) => ({
      label: item.title,
      icon: typeof item.icon === 'string' ? item.icon : undefined,
      to: item.page === false ? item.children?.[0]?.path : item.path,
      active: item.path === area.value?.path,
    })),
    {
      label: 'Playground',
      to: '/playground',
      icon: 'i-lucide-palette',
      active: route.path.split('/')[1] === 'playground',
    },
  ])

  const sidebar = computed(() => {
    const items: ContentNavigationItem[] = []
    const groups = new Map<string, ContentNavigationItem[]>()

    for (const page of area.value?.children ?? []) {
      if (typeof page.group !== 'string') {
        items.push(page)
        continue
      }

      let children = groups.get(page.group)
      if (!children) {
        children = []
        groups.set(page.group, children)
        items.push({ title: page.group, path: page.path, page: false, children })
      }

      children.push(page)
    }

    return items
  })

  return { area, links, sidebar }
}
