<template>
    <div class="page p-default gap-4">
        <div class="mb-2 flex flex-wrap items-center gap-4">
            <h1 class="uc-text">Recipes</h1>
            <u-select
                v-model="selectedCategory"
                label="Filter by category"
                :items="categoryOptions"
                class="w-full max-w-48"
            />
            <u-input
                v-model="search"
                type="search"
                icon="i-bx-search"
                placeholder="Search recipes"
                aria-label="Search recipes by title"
                class="w-full sm:max-w-64"
            />
        </div>

        <!-- Cross-fade the whole grid when the category changes -->
        <Transition name="fade-scale" mode="out-in">
            <!-- Use the category as a key to trigger the transition -->
            <div :key="selectedCategory ?? 'all'" :class="gridClass">
                <template v-if="loading">
                    <div
                        v-for="n in 8"
                        :key="n"
                        class="aspect-[4/5] w-full animate-pulse rounded-xl bg-gray-200 dark:bg-navy-600"
                    />
                </template>

                <template v-else>
                    <button
                        v-for="item in filteredRecipes"
                        :key="item.sys.id"
                        type="button"
                        class="card-enter group flex flex-col overflow-hidden rounded-xl bg-default text-left ring ring-default transition-shadow hover:shadow-lg"
                        @click="openSlug = item.fields.slug"
                    >
                        <div
                            class="aspect-[4/5] w-full overflow-hidden bg-gray-200 dark:bg-navy-500"
                        >
                            <img
                                v-if="isMedia(item, 'image/')"
                                class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                loading="lazy"
                                :src="`${item.fields.media?.fields?.file?.url}?w=600&h=750&fit=fill&f=center&fm=webp`"
                                :alt="item.fields.title"
                            />
                            <video
                                v-else-if="isMedia(item, 'video/')"
                                class="h-full w-full object-cover"
                                muted
                                playsinline
                                preload="metadata"
                                :src="`${item.fields.media?.fields?.file?.url}#t=0.1`"
                            />
                        </div>
                        <div class="flex flex-col gap-1 p-3">
                            <p
                                v-if="item.fields.category?.fields?.title"
                                class="uc-text uc-text--2xs text-muted"
                            >
                                {{ item.fields.category.fields.title }}
                            </p>
                            <h2 class="leading-snug font-semibold">
                                {{ item.fields.title }}
                            </h2>
                            <p
                                v-if="item.fields.subtitle"
                                class="line-clamp-2 text-xs text-muted"
                            >
                                {{ item.fields.subtitle }}
                            </p>
                        </div>
                    </button>
                    <p
                        v-if="!filteredRecipes.length"
                        class="col-span-full py-8 text-center text-muted"
                    >
                        No recipes match “{{ search.trim() }}”.
                    </p>
                </template>
            </div>
        </Transition>

        <!-- Desktop: wide two-column modal -->
        <u-modal
            v-if="isDesktop"
            v-model:open="detailOpen"
            :title="openRecipe?.fields.title"
            :description="openRecipe?.fields.subtitle ?? undefined"
            :ui="{ content: 'max-w-5xl', body: 'sm:p-8' }"
        >
            <template #body>
                <recipe-detail v-if="openRecipe" :recipe="openRecipe" />
            </template>
        </u-modal>

        <!-- Mobile and tablet: drawer, as before -->
        <u-drawer
            v-else
            v-model:open="detailOpen"
            :title="openRecipe?.fields.title"
            :description="openRecipe?.fields.subtitle ?? ''"
            direction="left"
        >
            <template #body>
                <recipe-detail v-if="openRecipe" :recipe="openRecipe" />
            </template>
        </u-drawer>
    </div>
</template>

<script setup lang="ts">
import type { SelectItem } from '@nuxt/ui'

const route = useRoute()
const router = useRouter()

useHead({ title: 'Recipes - Been Coffee Staff Dashboard' })

/** Filters */
const selectedCategory = ref<string | null>('all')

/** Data fetching */
const { data, pending } = useFetch('/api/contentful/fetch-entries', {
    key: 'recipe',
    lazy: true,
    server: false,
    watch: [selectedCategory],
    immediate: true,
    params: computed(() => ({
        content_type: 'recipe',
        order: '-sys.createdAt',
        include: 1,
        'fields.category.sys.id':
            selectedCategory.value && selectedCategory.value !== 'all'
                ? selectedCategory.value
                : undefined,
        limit: 100
    }))
})

const { data: cats } = useFetch('/api/contentful/fetch-entries', {
    key: 'recipeCategories',
    lazy: true,
    server: false,
    immediate: true,
    params: {
        content_type: 'recipeCategories',
        order: '-sys.createdAt',
        include: 1,
        limit: 100
    }
})

/** Derived state */
const loading = computed(() => pending.value)

const categoryOptions = computed<SelectItem[]>(() => {
    const base = (cats.value?.items ?? []).map((cat: TypeRecipeCategory) => ({
        label: cat.fields.title,
        value: cat.sys.id
    }))
    return [{ label: 'All categories', value: 'all' }, ...base]
})

const recipes: ComputedRef<TypeRecipe[] | null> = computed(
    () => data.value?.items ?? null
)

/** Simple case-insensitive title search, applied on top of the category */
const search = ref<string>('')

const filteredRecipes = computed((): TypeRecipe[] => {
    const term = search.value.trim().toLowerCase()
    const list = recipes.value ?? []
    if (!term) return list
    return list.filter((recipe: TypeRecipe): boolean =>
        recipe.fields.title.toLowerCase().includes(term)
    )
})

const gridClass =
    'grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8'

function isMedia(recipe: TypeRecipe, prefix: string): boolean {
    const file = recipe.fields.media?.fields?.file
    return Boolean(file?.url && file.contentType?.startsWith(prefix))
}

/** Modal on desktop, drawer below the lg breakpoint */
const viewport = useViewport()
const isDesktop = computed((): boolean => viewport.isGreaterOrEquals('lg'))

/** Detail <-> URL sync (use slug; query param ?r=slug) */
const openSlug = ref<string | null>(null)

const openRecipe = computed((): TypeRecipe | undefined =>
    recipes.value?.find(
        (recipe: TypeRecipe): boolean => recipe.fields.slug === openSlug.value
    )
)

const detailOpen = computed<boolean>({
    get: (): boolean => Boolean(openSlug.value && openRecipe.value),
    set: (open: boolean): void => {
        if (!open) openSlug.value = null
    }
})

/** Keep query string in sync with the open drawer slug */
watch(openSlug, async (slug) => {
    const q = { ...route.query }
    if (slug) q.r = slug
    else delete q.r

    const current = typeof route.query.r === 'string' ? route.query.r : null
    if ((current ?? null) !== (slug ?? null)) {
        await router.replace({ query: q })
    }
})

/** On mount: read ?r=, migrate legacy ?recipe= to ?r=, and open */
onMounted(async () => {
    const legacy =
        typeof route.query.recipe === 'string' ? route.query.recipe : null
    const initial = typeof route.query.r === 'string' ? route.query.r : null

    if (legacy && !initial) {
        const q = { ...route.query }
        q.r = legacy
        delete q.recipe
        await router.replace({ query: q })
        openSlug.value = legacy
    } else if (initial) {
        openSlug.value = initial
    }
})

/** If filters/data change and the open slug isn't present anymore, close it */
watch([recipes, selectedCategory], () => {
    if (!openSlug.value) return
    const list = recipes.value ?? []
    const exists = list.some((r) => r.fields.slug === openSlug.value)
    if (!exists) openSlug.value = null
})
</script>

<style scoped>
/* Cross-fade + subtle scale for whole grid */
.fade-scale-enter-active,
.fade-scale-leave-active {
    transition:
        opacity 180ms ease,
        transform 220ms ease;
}
.fade-scale-enter-from,
.fade-scale-leave-to {
    opacity: 0;
    transform: scale(0.98);
}

/* Slight slide/fade on individual cards (applied via .card-enter class) */
.card-enter {
    opacity: 0;
    transform: translateY(6px);
    animation: cardIn 220ms ease forwards;
}
@keyframes cardIn {
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
</style>
