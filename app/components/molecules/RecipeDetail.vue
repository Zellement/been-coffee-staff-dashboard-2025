<template>
    <div
        class="recipe-detail grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8"
    >
        <!-- Media: sticks in place on desktop while the method scrolls -->
        <div v-if="mediaUrl" class="lg:sticky lg:top-0 lg:self-start">
            <img
                v-if="isImage"
                class="w-full rounded-lg object-cover"
                :src="`${mediaUrl}?w=800&fm=webp`"
                :alt="recipe.fields.title"
            />
            <video
                v-else-if="isVideo"
                class="max-h-[70dvh] w-full rounded-lg bg-black"
                controls
                playsinline
                :src="mediaUrl"
            />
        </div>

        <div class="flex min-w-0 flex-col gap-8">
            <section v-if="ingredients.length" class="flex flex-col gap-3">
                <h2 class="uc-text uc-text--sm">Ingredients</h2>
                <ul
                    class="divide-y divide-default rounded-lg border border-default"
                >
                    <li
                        v-for="ingredient in ingredients"
                        :key="ingredient.id"
                        class="flex items-baseline justify-between gap-4 px-3 py-2"
                    >
                        <span>{{ ingredient.key }}</span>
                        <span
                            v-if="ingredient.value"
                            class="shrink-0 text-right font-semibold tabular-nums"
                        >
                            {{ ingredient.value }}
                        </span>
                    </li>
                </ul>
            </section>

            <section
                v-if="recipe.fields.instructions"
                class="flex flex-col gap-3"
            >
                <h2 class="uc-text uc-text--sm">Method</h2>
                <rich-text
                    class="recipe-method prose-sm max-w-none"
                    :content="recipe.fields.instructions"
                />
            </section>
        </div>
    </div>
</template>

<script setup lang="ts">
interface RecipeIngredient {
    id: string
    key: string
    value: string
}

const props = defineProps<{
    recipe: TypeRecipe
}>()

const media = computed(() => props.recipe.fields.media?.fields?.file)
const mediaUrl = computed((): string | undefined => media.value?.url)
const isImage = computed((): boolean =>
    Boolean(media.value?.contentType?.startsWith('image/'))
)
const isVideo = computed((): boolean =>
    Boolean(media.value?.contentType?.startsWith('video/'))
)

/** Trim stray spaces and drop the blank rows editors leave in Contentful */
const ingredients = computed((): RecipeIngredient[] =>
    ((props.recipe.fields.ingredients ?? []) as RecipeIngredient[])
        .map(
            (ingredient: RecipeIngredient): RecipeIngredient => ({
                id: ingredient.id,
                key: (ingredient.key ?? '').trim(),
                value: (ingredient.value ?? '').trim()
            })
        )
        .filter((ingredient: RecipeIngredient): boolean =>
            Boolean(ingredient.key)
        )
)
</script>

<style scoped>
/*
 * Contentful wraps every list item in a <p>, which picks up prose paragraph
 * margins and spreads lists out. Editors also use h2 for each step, which is
 * far too loud at prose size, and soft line breaks that HTML would collapse.
 */
.recipe-method :deep(p) {
    white-space: pre-line;
}

.recipe-method :deep(h2) {
    margin-top: 1.5em;
    margin-bottom: 0.5em;
    font-size: var(--text-base);
    font-weight: var(--font-weight-semibold);
}

.recipe-method :deep(h2:first-child) {
    margin-top: 0;
}

.recipe-method :deep(ul),
.recipe-method :deep(ol) {
    margin-top: 0.5em;
    margin-bottom: 1em;
}

.recipe-method :deep(li) {
    margin-top: 0.25em;
    margin-bottom: 0.25em;
}

.recipe-method :deep(li > p) {
    margin: 0;
}
</style>
